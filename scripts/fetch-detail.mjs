/**
 * 详情增强：描述 / 规格 / 评论（走原站三个 JSON 接口，比抓 400KB SSR 快一个数量级）
 *   /backend/product-detail/products/<itemSku>/description
 *   /backend/product-detail/products/<itemSku>/specifications
 *   /backend/product-review/public-reviews?productSku=<productSku>
 * 产物：raw/detail/<productId>.json（断点续跑）
 */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, evaluate } from './lib-cdp.mjs';

const RAW = path.join(ROOT, 'raw');
const OUT = path.join(RAW, 'detail');
fs.mkdirSync(OUT, { recursive: true });

const args = process.argv.slice(2);
const arg = (k, d) => { const hit = args.find((a) => a.startsWith('--' + k + '=')); return hit ? hit.split('=').slice(1).join('=') : d; };
const LIMIT = Number(arg('limit', 2000));
const MIN_REVIEWS = Number(arg('minReviews', 1));
const BATCH = Number(arg('batch', 8));
const CONCURRENCY = Number(arg('concurrency', 6));

// 从全量索引里挑「有评论的」商品（评论数降序）
const tsv = fs.readFileSync(path.join(RAW, 'index.tsv'), 'utf8').split('\n');
const rows = [];
for (const line of tsv) {
  if (!line) continue;
  const p = line.split('\t');
  const rc = Number(p[8]) || 0;
  if (rc < MIN_REVIEWS) continue;
  rows.push({ id: p[0], name: p[1], rc, brand: p[2], rating: Number(p[7]) || 0 });
}
rows.sort((a, b) => b.rc - a.rc);
const todo = rows.slice(0, LIMIT).filter((r) => !fs.existsSync(path.join(OUT, r.id.replace(/[^\w-]/g, '_') + '.json')));
console.log(`候选 ${rows.length}，待抓 ${todo.length}（上限 ${LIMIT}）`);

const clean = (html) => String(html || '')
  .replace(/<\s*br\s*\/?>/gi, '\n')
  .replace(/<\/(p|div|li|tr)>/gi, '\n')
  .replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/\n{3,}/g, '\n\n')
  .trim();

const started = Date.now();
let done = 0, ok = 0, fail = 0;

function chunk(arr, n) { const out = []; for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n)); return out; }

for (const group of chunk(todo, BATCH)) {
  const reqs = [];
  for (const r of group) {
    const item = r.id + '-00001';
    reqs.push({ id: r.id, kind: 'desc', u: `/backend/product-detail/products/${item}/description?pickupPointCode=PP-3462036` });
    reqs.push({ id: r.id, kind: 'spec', u: `/backend/product-detail/products/${item}/specifications?pickupPointCode=PP-3462036&filterDuplicate=true&showProductCodeAndSku=true` });
    reqs.push({ id: r.id, kind: 'rev', u: `/backend/product-review/public-reviews?itemPerPage=7&page=1&hasMedia=false&productSku=${encodeURIComponent(r.id)}` });
  }
  const expr = `(async () => {
    const list = ${JSON.stringify(reqs.map((x) => x.u))};
    const out = new Array(list.length);
    let idx = 0;
    const worker = async () => {
      while (idx < list.length) {
        const i = idx++;
        try {
          const r = await fetch(list[i], { headers: { accept: 'application/json' }, credentials: 'include' });
          out[i] = { status: r.status, body: await r.text() };
        } catch (e) { out[i] = { status: -1, body: String(e) }; }
      }
    };
    await Promise.all(Array.from({ length: ${CONCURRENCY} }, worker));
    return JSON.stringify(out);
  })()`;

  let res;
  try { res = JSON.parse(await evaluate(expr, { timeoutMs: 300000 })); } catch (e) { console.log('batch fail', e.message); continue; }

  const byId = new Map();
  reqs.forEach((req, i) => {
    const r = res[i] || {};
    if (!byId.has(req.id)) byId.set(req.id, { id: req.id });
    const rec = byId.get(req.id);
    if (r.status !== 200) { fail++; return; }
    let j; try { j = JSON.parse(r.body); } catch { return; }
    if (req.kind === 'desc') {
      const v = j?.data?.value || '';
      if (v) { rec.desc = clean(v).slice(0, 2600); ok++; }
    } else if (req.kind === 'spec') {
      const arr = Array.isArray(j?.data) ? j.data : [];
      if (arr.length) {
        rec.specs = arr.map((x) => [String(x.name || ''), String(x.value || '')]).filter((x) => x[0] && x[1]).slice(0, 14);
        ok++;
      }
    } else if (req.kind === 'rev') {
      const list = Array.isArray(j?.data) ? j.data : [];
      const s = j?.summary;
      if (s && s.rating) rec.review = { count: s.count || 0, avg: s.rating.average || 0, counts: s.rating.counts || {} };
      if (list.length) {
        rec.reviews = list.slice(0, 7).map((rv) => ({
          u: String(rv.name || rv.username || 'Pembeli Blibli').slice(0, 40),
          r: Number(rv.rating || 0),
          d: rv.createdDate || rv.updatedDate || 0,
          t: clean(rv.content || rv.reviewText || '').slice(0, 600),
          imgs: (rv.media || rv.images || rv.attachments || []).map((m) => (typeof m === 'string' ? m : (m.url || m.thumbUrl || m.imageUrl || ''))).filter(Boolean).slice(0, 3),
          h: Number(rv.likes || rv.helpfulCount || 0),
        })).filter((rv) => rv.t || rv.imgs.length);
        ok++;
      }
    }
  });
  for (const [id, rec] of byId) {
    fs.writeFileSync(path.join(OUT, id.replace(/[^\w-]/g, '_') + '.json'), JSON.stringify(rec), 'utf8');
  }
  done += group.length;
  if (done % 80 === 0 || done >= todo.length) {
    const min = ((Date.now() - started) / 60000).toFixed(1);
    console.log(`${done}/${todo.length}  ok=${ok} fail=${fail}  ${min}min`);
  }
}

console.log(`完成 ${done} 个商品，ok=${ok} fail=${fail}`);
process.exit(0);
