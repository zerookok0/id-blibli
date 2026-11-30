/**
 * 商品枚举：对每个类目调 /backend/search/products（sort=16 Terlaris），按类目层级决定翻页深度。
 * 产物：raw/listing/<code>.json（每类目一个文件，断点续跑）
 */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, fetchBatch } from './lib-cdp.mjs';

const RAW = path.join(ROOT, 'raw');
const OUT = path.join(RAW, 'listing');
fs.mkdirSync(OUT, { recursive: true });

const PAGES = { 1: 6, 2: 4, 3: 2 };
const PER = 60;
const CONCURRENCY = 6;

const args = process.argv.slice(2);
const arg = (k, d) => {
  const hit = args.find((a) => a.startsWith('--' + k + '='));
  return hit ? hit.split('=')[1] : d;
};
const onlyLevel = Number(arg('level', 0)) || 0;
const limitCats = Number(arg('limit', 0)) || 0;

const { cats } = JSON.parse(fs.readFileSync(path.join(RAW, 'categories.json'), 'utf8'));
let list = cats.filter((c) => !onlyLevel || c.level === onlyLevel);
if (limitCats) list = list.slice(0, limitCats);

const KEEP = ['id', 'sku', 'merchantCode', 'status', 'name', 'price', 'images', 'rootCategory', 'brand', 'review', 'itemCount', 'defaultSku', 'itemSku', 'tags', 'formattedId', 'url', 'allCategories', 'location', 'badge', 'numLocations', 'promoEndTime'];
function trim(p) {
  const o = {};
  for (const k of KEEP) if (p[k] !== undefined) o[k] = p[k];
  return o;
}

const state = { started: Date.now(), cats: 0, reqs: 0, rows: 0, fail: 0, done: 0 };
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

async function doBatch(jobs) {
  // jobs: [{code, urls:[...]}]
  const urls = jobs.flatMap((j) => j.urls);
  const res = await fetchBatch(urls, { concurrency: CONCURRENCY, timeoutMs: 600000 });
  state.reqs += urls.length;
  const byUrl = new Map(res.map((r) => [r.u, r]));
  for (const j of jobs) {
    const products = [];
    let total = 0;
    let okAny = false;
    for (const u of j.urls) {
      const r = byUrl.get(u);
      if (!r || r.status !== 200) { state.fail++; continue; }
      let jd;
      try { jd = JSON.parse(r.body); } catch { state.fail++; continue; }
      const d = jd.data || {};
      const arr = d.products || [];
      if (d.paging?.total_item) total = d.paging.total_item;
      okAny = okAny || arr.length > 0;
      for (const p of arr) products.push(trim(p));
    }
    const seen = new Set();
    const uniq = products.filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));
    state.rows += uniq.length;
    state.cats++;
    if (okAny || uniq.length === 0) state.done++;
    fs.writeFileSync(path.join(OUT, j.code.replace(/[^\w-]/g, '_') + '.json'),
      JSON.stringify({ code: j.code, name: j.name, level: j.level, total, count: uniq.length, fetchedAt: Date.now(), products: uniq }), 'utf8');
  }
}

let queue = [];
for (const c of list) {
  const file = path.join(OUT, c.code.replace(/[^\w-]/g, '_') + '.json');
  if (fs.existsSync(file)) continue;
  const pages = PAGES[c.level] || 2;
  const urls = [];
  for (let i = 0; i < pages; i++) {
    urls.push(`/backend/search/products?category=${encodeURIComponent(c.code)}&start=${i * PER}&itemPerPage=${PER}&sort=16&showFacet=false`);
  }
  queue.push({ code: c.code, name: c.name, level: c.level, urls });
}

log(`类目待抓 ${queue.length} 个（并发 ${CONCURRENCY}，每批 6 类目）`);

const BATCH_CATS = 6;
let lastTick = Date.now();
while (queue.length) {
  const batch = queue.splice(0, BATCH_CATS);
  await doBatch(batch);
  if (Date.now() - lastTick > 15000) {
    lastTick = Date.now();
    const el = ((Date.now() - state.started) / 1000 / 60).toFixed(1);
    log(`类目 ${state.cats} / 请求 ${state.reqs} / 商品行 ${state.rows} / 失败 ${state.fail} / 用时 ${el}min / 剩余 ${queue.length}`);
    fs.writeFileSync(path.join(RAW, 'listing-progress.json'), JSON.stringify({ ...state, remaining: queue.length }), 'utf8');
  }
}

log(`完成：类目 ${state.cats} / 请求 ${state.reqs} / 商品行 ${state.rows} / 失败 ${state.fail}`);
fs.writeFileSync(path.join(RAW, 'listing-progress.json'), JSON.stringify({ ...state, remaining: 0, finished: true }), 'utf8');
process.exit(0);
