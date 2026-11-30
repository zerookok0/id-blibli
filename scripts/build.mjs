/**
 * 构建：site + data + public + bp → dist/
 * Cloudflare Pages: Build command `npm run build`，Output `dist`，NODE_VERSION=22
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');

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
// 3) public（_headers / _redirects / 静态文件）
if (fs.existsSync(path.join(ROOT, 'public'))) cp(path.join(ROOT, 'public'), DIST);
// 4) /bp 结账接管包（原样）
if (fs.existsSync(path.join(ROOT, 'bp'))) cp(path.join(ROOT, 'bp'), path.join(DIST, 'bp'));

// 5) /checkout 目录形式（/checkout 与 /checkout/ 都 200，不 301）
fs.mkdirSync(path.join(DIST, 'checkout'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'site', 'checkout.html'), path.join(DIST, 'checkout', 'index.html'));

// 6) robots / sitemap（类目页 + 首页，商品页由 Functions 动态出）
fs.writeFileSync(path.join(DIST, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: /sitemap.xml\n', 'utf8');
const cats = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'categories.json'), 'utf8'));
const urls = ['/', '/catalog', '/search', '/cart', '/login', '/register', '/policy'];
for (const r of cats.roots) for (const c of r.children) urls.push('/catalog?cat=' + encodeURIComponent(c.code));
fs.writeFileSync(path.join(DIST, 'sitemap.xml'),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.slice(0, 500).map((u) => '  <url><loc>' + u.replace(/&/g, '&amp;') + '</loc></url>').join('\n') +
  '\n</urlset>\n', 'utf8');

const { n, bytes } = countFiles(DIST);
console.log(`[build] dist/ ${n} files, ${(bytes / 1e6).toFixed(1)} MB`);
console.log(`[build] 商品 ${cats.totalProducts} 件，类目根 ${cats.roots.length} 个`);
if (n > 20000) console.warn('[build] 文件数超过 Cloudflare Pages 单次部署上限 20,000！');
