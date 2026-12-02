/**
 * 图片可用性校验：把候选商品的图片并发探测一遍，结果缓存到 raw/img-ok.json。
 * 构建时只把「图片 200」的商品放进首页/兜底列表，避免出现空白图。
 * 用法：node scripts/validate-images.mjs [limit]
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { ROOT } from './lib-cdp.mjs';

const RAW = path.join(ROOT, 'raw');
const CACHE = path.join(RAW, 'img-ok.json');
const CDN = 'https://www.static-src.com/wcsstore/Indraprastha/images/catalog';
const LIMIT = Number(process.argv[2] || process.env.IMG_LIMIT || 3000);

const abs = (u) => (!u ? '' : (/^https?:/.test(u) ? u : CDN + (u[0] === '/' ? '' : '/') + u));

let cache = {};
if (fs.existsSync(CACHE)) { try { cache = JSON.parse(fs.readFileSync(CACHE, 'utf8')); } catch { cache = {}; } }

// 候选：按评论数排的头部商品 + 每个类目分片的前 N 个（用户实际会看到的）
const tsv = fs.readFileSync(path.join(RAW, 'index.tsv'), 'utf8').split('\n');
const cands = [];
for (const line of tsv) {
  if (!line) continue;
  const p = line.split('\t');
  if (!p[6]) continue;
  cands.push({ id: p[0], img: p[6], rc: Number(p[8]) || 0 });
}
cands.sort((a, b) => b.rc - a.rc);
const pool = cands.slice(0, LIMIT);

// 类目分片前 PER_CAT 个
const PER_CAT = Number(process.env.PER_CAT || 24);
const byId = new Map(cands.map((c) => [c.id, c]));
const shardIds = new Set();
try {
  for (const f of fs.readdirSync(path.join(ROOT, 'data', 'cat'))) {
    if (!f.endsWith('.json.gz')) continue;
    const j = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'data', 'cat', f))).toString('utf8'));
    for (const it of (j.products || []).slice(0, PER_CAT)) {
      const id = it.i || it.id;
      const img = it.img;
      if (!id || !img) continue;
      shardIds.add(id);
      if (!byId.has(id)) { const c = { id, img, rc: 0 }; byId.set(id, c); cands.push(c); }
    }
  }
} catch (e) { console.log('shard scan skipped:', e.message); }
console.log(`类目分片前 ${PER_CAT} 个商品：${shardIds.size} 个 id`);

const all = [...pool, ...[...shardIds].map((id) => byId.get(id)).filter(Boolean)];
const uniqProd = new Map();
for (const c of all) if (!uniqProd.has(c.id) && c.img) uniqProd.set(c.id, c);

const urls = [];
const seen = new Set();
for (const c of uniqProd.values()) {
  const variants = [c.img, c.img.replace('/medium/', '/full/')];
  for (const v of variants) {
    const u = abs(v);
    if (!seen.has(u)) { seen.add(u); urls.push({ id: c.id, url: u }); }
  }
}
const todo = urls.filter((x) => cache[x.url] === undefined);
console.log(`候选商品 ${uniqProd.size}，URL ${urls.length}，待探测 ${todo.length}（已有缓存 ${urls.length - todo.length}）`);

let idx = 0, done = 0;
const t0 = Date.now();
async function worker() {
  while (idx < todo.length) {
    const x = todo[idx++];
    let status = -1;
    try {
      const r = await fetch(x.url, { method: 'GET' });
      status = r.status;
      if (status === 200) { try { await r.arrayBuffer(); } catch (e) {} }
    } catch (e) { status = -2; }
    cache[x.url] = status;
    if (++done % 400 === 0) {
      const el = ((Date.now() - t0) / 1000).toFixed(0);
      console.log(`  ${done}/${todo.length}  ${el}s`);
      fs.writeFileSync(CACHE, JSON.stringify(cache), 'utf8');
    }
  }
}
await Promise.all(Array.from({ length: 16 }, worker));
fs.writeFileSync(CACHE, JSON.stringify(cache), 'utf8');

const okIds = new Set();
for (const c of uniqProd.values()) {
  if (cache[abs(c.img)] === 200) okIds.add(c.id);
}
const badCount = uniqProd.size - okIds.size;
console.log(`完成：图片正常的商品 ${okIds.size} / ${uniqProd.size}（异常 ${badCount}），缓存 ${Object.keys(cache).length} 条 → raw/img-ok.json`);
