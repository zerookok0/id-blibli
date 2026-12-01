/**
 * 构建：site + data + public + bp → dist/
 *
 * 🔴 关键：每个页面同时产出 `<name>/index.html`（目录形式）。
 *    Cloudflare Pages 对 `.html` 请求会 301 到干净路径，如果 `_redirects` 再把
 *    `/catalog` 改写到 `/catalog.html`，就会形成无限重定向（ERR_TOO_MANY_REDIRECTS）。
 *    目录形式天然规避：/catalog、/catalog/ 都由 catalog/index.html 直出，不需要任何 _redirects。
 *
 * Cloudflare Pages: Build command `npm run build`，Output `dist`，NODE_VERSION=22
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');

/* 需要「目录形式」的页面（不带 .html 扩展名的路由） */
const DIR_PAGES = [
  'catalog', 'search', 'cart', 'checkout', 'product', 'order',
  'login', 'register', 'account', 'policy',
];

function rm(p) { fs.rmSync(p, { recursive: true, force: true }); }
function cp(src, dest) {
  const st = fs.statSync(src);
  if (st.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const e of fs.readdirSync(src)) cp(path.join(src, e), path.join(dest, e));
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}
function countFiles(dir) {
  let n = 0, bytes = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { const r = countFiles(p); n += r.n; bytes += r.bytes; }
    else { n++; bytes += fs.statSync(p).size; }
  }
  return { n, bytes };
}

rm(DIST);
fs.mkdirSync(DIST, { recursive: true });

// 1) 页面与前端资源
cp(path.join(ROOT, 'site'), DIST);
// 2) 数据
if (fs.existsSync(path.join(ROOT, 'data'))) cp(path.join(ROOT, 'data'), path.join(DIST, 'data'));
// 3) public（_headers 等）
if (fs.existsSync(path.join(ROOT, 'public'))) cp(path.join(ROOT, 'public'), DIST);
// 4) /bp 结账接管包（原样）
if (fs.existsSync(path.join(ROOT, 'bp'))) cp(path.join(ROOT, 'bp'), path.join(DIST, 'bp'));

// 5) 每个页面额外产出目录形式：<name>/index.html
for (const name of DIR_PAGES) {
  const src = path.join(ROOT, 'site', name + '.html');
  if (!fs.existsSync(src)) continue;
  const dir = path.join(DIST, name);
  fs.mkdirSync(dir, { recursive: true });
  fs.copyFileSync(src, path.join(dir, 'index.html'));
}

// 6) robots / sitemap
fs.writeFileSync(path.join(DIST, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: /sitemap.xml\n', 'utf8');
const cats = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'categories.json'), 'utf8'));
const urls = ['/', '/catalog', '/search', '/cart', '/login', '/register', '/policy'];
for (const r of cats.roots) {
  if (r.alias) urls.push('/c1/' + r.alias + '/' + r.code);
  for (const c of r.children) urls.push('/c' + (c.level || 2) + '/' + c.alias + '/' + c.code);
}
fs.writeFileSync(path.join(DIST, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.slice(0, 900).map((u) => '  <url><loc>' + u.replace(/&/g, '&amp;') + '</loc></url>').join('\n') +
  '\n</urlset>\n', 'utf8');

const { n, bytes } = countFiles(DIST);
console.log(`[build] dist/ ${n} files, ${(bytes / 1e6).toFixed(1)} MB`);
console.log(`[build] 商品 ${cats.totalProducts} 件，类目根 ${cats.roots.length} 个，目录形式页面 ${DIR_PAGES.length} 个`);
if (n > 20000) console.warn('[build] 文件数超过 Cloudflare Pages 单次部署上限 20,000！');
