/**
 * 浏览器桥：Blibli 全站被 Cloudflare 托管挑战拦住（curl 带 cookie 也 403，TLS 指纹判定），
 * 因此所有数据请求都通过「有头 Edge + CDP」在页面上下文里 fetch。
 *
 * - 自动寻找/启动 9333 调试端口的 Edge（profile 与 TEMP 都指向项目内，不写 C 盘）
 * - fetchBatch(urls, {concurrency})：一次 evaluate 内并发拉多个 URL，摊薄 CDP 往返
 * - 检测到验证页 / 非预期 content-type 时自动重新导航并重试
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const ROOT = path.resolve(import.meta.dirname, '..');
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PORT = Number(process.env.CDP_PORT || 9333);
const PROFILE = path.join(ROOT, '_browser', 'profile');
const TMP = path.join(ROOT, '_browser', 'tmp');
const BASE = 'https://www.blibli.com';

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function listTargets() {
  const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
  return res.json();
}

export async function ensureBrowser() {
  for (let i = 0; i < 2; i++) {
    try {
      const list = await listTargets();
      const page = list.find((t) => t.type === 'page' && t.url.includes('blibli.com'));
      if (page) return page;
      // 没有 blibli 页面就新开一个
      const u = encodeURIComponent(BASE + '/');
      await fetch(`http://127.0.0.1:${PORT}/json/new?${u}`, { method: 'PUT' }).catch(() => {});
      await sleep(6000);
    } catch {
      fs.mkdirSync(PROFILE, { recursive: true });
      fs.mkdirSync(TMP, { recursive: true });
      const child = spawn(EDGE, [
        `--user-data-dir=${PROFILE}`,
        `--remote-debugging-port=${PORT}`,
        '--no-first-run', '--no-default-browser-check', '--disable-features=msEdgeSidebarV2',
        '--window-size=1366,900', '--window-position=40,40',
        BASE + '/',
      ], { detached: true, stdio: 'ignore', env: { ...process.env, TEMP: TMP, TMP: TMP } });
      child.unref();
      await sleep(12000);
    }
  }
  const list = await listTargets().catch(() => []);
  const page = list.find((t) => t.type === 'page' && t.url.includes('blibli.com'));
  if (!page) throw new Error('浏览器没起来（CDP ' + PORT + ' 无 blibli 页面）');
  return page;
}

function cdpClient(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
    }
  });
  const ready = new Promise((res, rej) => {
    ws.addEventListener('open', res);
    ws.addEventListener('error', () => rej(new Error('ws error')));
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const mid = ++id;
    pending.set(mid, { resolve, reject });
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  return { ready, send, close: () => { try { ws.close(); } catch {} } };
}

async function connect() {
  const page = await ensureBrowser();
  const c = cdpClient(page.webSocketDebuggerUrl);
  await c.ready;
  return c;
}

export async function evaluate(expression, { timeoutMs = 300000 } = {}) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const c = await connect();
    try {
      const r = await Promise.race([
        c.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }),
        new Promise((_, rej) => setTimeout(() => rej(new Error('evaluate timeout')), timeoutMs)),
      ]);
      if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 500));
      return r.result?.value;
    } finally {
      c.close();
    }
  }
  throw new Error('evaluate failed');
}

/** 页面内并发拉取一批 URL，返回 [{url, status, ct, body}]；自带 403/验证页重试 */
export async function fetchBatch(urls, { concurrency = 6, accept = 'application/json', retries = 2, timeoutMs = 300000 } = {}) {
  let pending = urls.map((u) => ({ u, status: 0, ct: '', body: '' }));
  for (let round = 0; round <= retries; round++) {
    const todo = pending.filter((p) => p.status !== 200);
    if (!todo.length) break;
    const expr = `(async () => {
      const list = ${JSON.stringify(todo.map((p) => p.u))};
      const ACCEPT = ${JSON.stringify(accept)};
      const out = new Array(list.length);
      let idx = 0;
      const worker = async () => {
        while (idx < list.length) {
          const i = idx++;
          const u = list[i];
          try {
            const r = await fetch(u, { headers: { accept: ACCEPT }, credentials: 'include' });
            const body = await r.text();
            out[i] = { u, status: r.status, ct: r.headers.get('content-type') || '', body };
          } catch (e) {
            out[i] = { u, status: -1, ct: '', body: String(e) };
          }
        }
      };
      await Promise.all(Array.from({ length: ${concurrency} }, worker));
      return JSON.stringify(out);
    })()`;
    const raw = await evaluate(expr, { timeoutMs });
    const got = JSON.parse(raw);
    for (const g of got) {
      const slot = pending.find((p) => p.u === g.u && p.status !== 200);
      if (slot) Object.assign(slot, g);
    }
    const stillBad = pending.filter((p) => p.status !== 200);
    if (stillBad.length) {
      // 很可能又撞上挑战页：重新导航一次再重试
      await evaluate(`location.href='https://www.blibli.com/'`).catch(() => {});
      await sleep(12000);
    }
  }
  return pending;
}

export async function fetchOne(url, opts = {}) {
  const [r] = await fetchBatch([url], { concurrency: 1, ...opts });
  return r;
}

export async function fetchJson(url, opts = {}) {
  const r = await fetchOne(url, opts);
  if (r.status !== 200) throw new Error(`HTTP ${r.status} ${url}`);
  try { return JSON.parse(r.body); } catch { throw new Error(`非 JSON（可能撞挑战页）: ${url}`); }
}

export function slugOfUrl(href) {
  const m = href.match(/^\/(c[123])\/([^/]+)\/([^/?#]+)/);
  return m ? { level: Number(m[1][1]), alias: m[2], code: m[3] } : null;
}

export const paths = {
  raw: path.join(ROOT, 'raw'),
  data: path.join(ROOT, 'data'),
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  evaluate(`JSON.stringify({title: document.title, url: location.href})`)
    .then((v) => { console.log(v); process.exit(0); })
    .catch((e) => { console.error('ERR', e.message); process.exit(1); });
}
