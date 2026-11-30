/**
 * 类目树：sitemap（level/alias/code）+ /backend/common/categories 的一级类目正式名
 * 产物：raw/categories.json
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { ROOT, fetchJson } from './lib-cdp.mjs';

const RAW = path.join(ROOT, 'raw');
fs.mkdirSync(RAW, { recursive: true });

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

// sitemap 不需要 cf_clearance，但 node fetch 的 TLS 指纹会被拦 → 走 curl.exe
function getGz(url) {
  const tmp = path.join(RAW, '_tmp_' + Math.random().toString(36).slice(2) + '.gz');
  execFileSync('curl.exe', ['-s', '--max-time', '120', '-A', UA, '-o', tmp, url], { maxBuffer: 8 << 20 });
  const buf = fs.readFileSync(tmp);
  fs.unlinkSync(tmp);
  if (!buf.length) throw new Error('empty sitemap ' + url);
  try { return zlib.gunzipSync(buf).toString('utf8'); } catch { return buf.toString('utf8'); }
}

const catXml = getGz('https://www.blibli.com/sitemap/category/blibli-category-1.xml.gz');
const urls = [...catXml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
console.log('sitemap category urls:', urls.length);

const cats = [];
const seen = new Set();
for (const u of urls) {
  const href = u.replace('https://www.blibli.com', '');
  const m = href.match(/^\/(c[123])\/([^/?#]+)\/([^/?#]+)/);
  if (!m) continue;
  const level = Number(m[1][1]);
  const alias = m[2];
  const code = m[3];
  if (seen.has(code)) continue;
  seen.add(code);
  cats.push({ code, level, alias, url: href });
}
console.log('unique categories:', cats.length, 'by level:', [1, 2, 3].map((l) => cats.filter((c) => c.level === l).length).join('/'));

let roots = [];
try {
  const j = await fetchJson('/backend/common/categories');
  roots = (j.data || []).map((r) => ({ code: r.categoryCode, name: r.name, alias: r.alias, level: r.level }));
  console.log('api roots:', roots.length);
} catch (e) {
  console.log('root api fail:', e.message);
}

const nameOfAlias = (alias) => alias.split('-').map((w) => (w.length <= 2 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1))).join(' ');
for (const c of cats) {
  const r = roots.find((x) => x.alias === c.alias);
  c.name = r ? r.name : nameOfAlias(c.alias);
}

fs.writeFileSync(path.join(RAW, 'categories.json'), JSON.stringify({ roots, cats }), 'utf8');
console.log('written raw/categories.json');
