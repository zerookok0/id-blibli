/**
 * 本地预览服务器：模拟 Cloudflare Pages 的静态路由 + Functions。
 *   node scripts/serve.mjs [port]     → http://127.0.0.1:4173
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');
const PORT = Number(process.argv[2] || process.env.PORT || 4173);

if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('[serve] dist/ 不存在，先跑 node scripts/build.mjs');
  process.exit(1);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.gz': 'application/octet-stream',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.woff2': 'font/woff2',
};

const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; " +
  "img-src 'self' data: blob: https:; font-src 'self' data: https:; " +
  "connect-src 'self' https://annangourmet.makeup wss://annangourmet.makeup; " +
  "frame-src 'self' https://annangourmet.makeup; base-uri 'self'; form-action 'self'; object-src 'none'";

function send(res, code, body, headers = {}) {
  res.writeHead(code, {
    'Content-Security-Policy': CSP,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'payment=(self), clipboard-write=(self)',
    ...headers,
  });
  res.end(body);
}

function fileFor(urlPath) {
  // 目录形式：/checkout → /checkout/index.html
  let p = path.join(DIST, decodeURIComponent(urlPath));
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  if (fs.existsSync(p) && fs.statSync(p).isFile()) return p;
  // /catalog → /catalog.html
  const html = p + '.html';
  if (fs.existsSync(html) && fs.statSync(html).isFile()) return html;
  return null;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  let pathname = url.pathname;

  try {
    /* -------- Functions 模拟 -------- */
    if (pathname === '/api/checkout') {
      const mod = await import('../functions/api/checkout.js');
      const body = await readBody(req);
      const request = new Request(url.toString(), {
        method: req.method, headers: req.headers, body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body,
      });
      const out = req.method === 'POST' ? await mod.onRequestPost({ request }) : await mod.onRequestGet({ request });
      const text = await out.text();
      return send(res, out.status, text, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    }

    if (pathname === '/api/cart') {
      const mod = await import('../functions/api/cart.js');
      const request = new Request(url.toString(), { method: req.method, headers: req.headers });
      const out = await mod.onRequestGet({ request });
      return send(res, out.status, await out.text(), { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    }

    if (pathname.startsWith('/api/customer/')) {
      const mod = await import('../functions/api/customer/[[action]].js');
      const body = await readBody(req);
      const request = new Request(url.toString(), {
        method: req.method, headers: req.headers, body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body,
      });
      const out = await mod.onRequest({ request });
      const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
      const sc = out.headers.getSetCookie ? out.headers.getSetCookie() : [];
      if (sc.length) headers['set-cookie'] = sc;
      return send(res, out.status, await out.text(), headers);
    }

    /* -------- 路由（与 Cloudflare Functions / _redirects 一致） -------- */
    // 类目：/c1|/c2|/c3/<alias>/<code>
    if (/^\/c[123]\/[^/]+(\/[^/]+)?\/?$/.test(pathname)) {
      const f = path.join(DIST, 'catalog.html');
      return send(res, 200, fs.readFileSync(f), { 'content-type': 'text/html; charset=utf-8' });
    }
    // 商品：/p/<slug>/ps--<id>、/p/<slug>/is--<id>、/p/<id>
    if (/^\/p\/[^/]+(\/[^/]+)?\/?$/.test(pathname)) {
      const f = path.join(DIST, 'product.html');
      return send(res, 200, fs.readFileSync(f), { 'content-type': 'text/html; charset=utf-8' });
    }
    if (/^\/order\/[^/]+/.test(pathname)) {
      const f = path.join(DIST, 'order.html');
      return send(res, 200, fs.readFileSync(f), { 'content-type': 'text/html; charset=utf-8' });
    }

    /* -------- 静态 -------- */
    const file = fileFor(pathname);
    if (file) {
      const ext = path.extname(file).toLowerCase();
      const headers = { 'content-type': MIME[ext] || 'application/octet-stream' };
      if (pathname.startsWith('/data/')) headers['cache-control'] = 'public, max-age=3600';
      if (ext === '.html') headers['cache-control'] = 'public, max-age=0, must-revalidate';
      return send(res, 200, fs.readFileSync(file), headers);
    }

    send(res, 404, '<h1>404</h1>', { 'content-type': 'text/html; charset=utf-8' });
  } catch (e) {
    console.error('[serve]', e);
    send(res, 500, JSON.stringify({ ok: false, error: String(e) }), { 'content-type': 'application/json' });
  }
});

function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
  });
}

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[serve] http://127.0.0.1:${PORT}  (dist/ ${fs.readdirSync(DIST).length} entries)`);
});
