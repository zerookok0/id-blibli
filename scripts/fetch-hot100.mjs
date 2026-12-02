/**
 * 生成首页「热卖专区」数据：TOP100 热销商品 + 真实评价 + 5 折价
 *   - 价格：source salePrice × 0.5（取整到 50 盾），listPrice 用源站原价（划线价）
 *   - 评价：/backend/product-review/public-reviews 拉真实评论
 *   - 图片：逐个实测 200 才收
 * 产物：data/hot100.json（明文 JSON，不依赖 gzip）
 * 用法：node scripts/fetch-hot100.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const PORT = Number(process.env.CDP_PORT || 9340);
const OUT = path.join(ROOT, 'data', 'hot100.json');
const CDN = 'https://www.static-src.com/wcsstore/Indraprastha/images/catalog';

const all = JSON.parse(fs.readFileSync(path.join(ROOT, 'raw', 'bestsellers-wide.json'), 'utf8'));

// 图片路径从本地全量索引补齐（bestsellers 记录里没带图）
const imgById = new Map();
for (const line of fs.readFileSync(path.join(ROOT, 'raw', 'index.tsv'), 'utf8').split('\n')) {
  if (!line) continue;
  const c = line.split('\t');
  imgById.set(c[0], c[6] || '');
}
for (const p of all) if (!p.img) p.img = imgById.get(p.id) || '';
const withMonthly = all.filter((p) => p.monthly > 0);
withMonthly.sort((a, b) => b.monthly - a.monthly || b.soldTotal - a.soldTotal || b.reviewCount - a.reviewCount);
const top = withMonthly.slice(0, 100);
console.log('热卖 TOP100 选取完成，开始拉真实评价 + 校验图片');

const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const page = list.find((t) => t.type === 'page' && /blibli\.com/.test(t.url));
if (!page) { console.error('浏览器会话不可用（需 cf_clearance）'); process.exit(1); }
const ws = new WebSocket(page.webSocketDebuggerUrl);
let id = 0; const pend = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result); pend.delete(m.id); } });
await new Promise((r) => ws.addEventListener('open', r));
const send = (m, p = {}) => new Promise((res) => { const i = ++id; pend.set(i, res); ws.send(JSON.stringify({ id: i, method: m, params: p })); });
const ev = async (x, t = 600000) => {
  const r = await Promise.race([send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }), new Promise((res) => setTimeout(() => res({}), t))]);
  return r && r.result ? r.result.value : null;
};
await send('Runtime.enable');

const skus = top.map((p) => p.id);
const reviewUrls = skus.map((s) => `/backend/product-review/public-reviews?itemPerPage=5&page=1&productSku=${encodeURIComponent(s)}`);
console.log('评论请求:', reviewUrls.length);

const rawReviews = await ev(`(async () => {
  const list = ${JSON.stringify(reviewUrls)};
  const out = new Array(list.length);
  let i = 0;
  const worker = async () => {
    while (i < list.length) {
      const k = i++;
      try {
        const r = await fetch(list[k], { headers: { accept: 'application/json' }, credentials: 'include' });
        out[k] = { status: r.status, body: await r.text() };
      } catch (e) { out[k] = { status: -1, body: String(e) }; }
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  return JSON.stringify(out);
})()`, 600000);

const rv = JSON.parse(rawReviews);

/* 本地索引里缺图的 SKU：用源站搜索接口补齐（实测得到的真实图），必须在校验之前应用 */
const IMG_PATCH = {
  'NAS-70195-00004': '/medium/catalog-image/MTA-12030154/nice_nice_facial_tissue_360_sheets_-_2_ply_-pcs-_full01_o23923me.jpg',
};
for (const p of top) {
  if (!p.img && IMG_PATCH[p.id]) p.img = IMG_PATCH[p.id];
}

const imgUrls = top.map((p) => (p.img && p.img[0] === '/' ? CDN + p.img : p.img)).filter(Boolean);
// 图片校验放在 Node 侧做（浏览器里 fetch 图片会被 CORS 拦）
const imgOk = {};
let ii = 0;
async function imgWorker() {
  while (ii < imgUrls.length) {
    const u = imgUrls[ii++];
    try { const r = await fetch(u); imgOk[u] = r.status; if (r.status === 200) { try { await r.arrayBuffer(); } catch (e) {} } }
    catch (e) { imgOk[u] = -1; }
  }
}
await Promise.all(Array.from({ length: 10 }, imgWorker));

const clean = (s) => String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const items = [];
let withReviews = 0, imgsOkCount = 0, dropped = 0;
top.forEach((p, i) => {
  const url = p.img && p.img[0] === '/' ? CDN + p.img : p.img;
  if (imgOk[url] !== 200) { dropped++; return; }
  imgsOkCount++;
  let reviews = [], summary = null;
  const r = rv[i];
  if (r && r.status === 200) {
    try {
      const j = JSON.parse(r.body);
      summary = j.summary || null;
      reviews = (j.data || []).map((x) => ({
        u: clean(x.name || x.username || 'Pembeli Blibli').slice(0, 30),
        r: Number(x.rating) || 0,
        t: clean(x.content || x.reviewText || '').slice(0, 220),
        d: x.createdDate || x.updatedDate || 0,
      })).filter((x) => x.t.length > 8).slice(0, 3);
      if (reviews.length) withReviews++;
    } catch (e) {}
  }
  const src = p.salePrice || 0;
  const sale = Math.max(50, Math.round((src * 0.5) / 50) * 50);
  items.push({
    id: p.id,
    n: p.name,
    s: p.slug,
    img: p.img,
    src,                                  // 源站售价
    list: p.listPrice || src,             // 源站划线价
    price: sale,                          // 本店价 = 源站售价 5 折
    disc: 50,
    r: p.rating || 0,
    rc: p.reviewCount || 0,
    sold: p.soldTotal || 0,
    monthly: p.monthly,
    ml: p.monthlyLabel,
    b: p.brand || '',
    cat: p.rootCategory || '',
    rv: reviews,
    rvTotal: (summary && summary.count) || p.reviewCount || 0,
  });
});

fs.writeFileSync(OUT, JSON.stringify({
  builtAt: Date.now(),
  source: 'blibli.com Terlaris(sort=16) TOP100，按 monthlySoldCountLabel 排序',
  discount: 0.5,
  total: items.length,
  items,
}), 'utf8');

console.log('图片可用:', imgsOkCount, '| 剔除(图坏):', dropped, '| 带真实评论:', withReviews, '/', items.length);
console.log('示例:');
items.slice(0, 3).forEach((x) => console.log('  ', x.price, '(源站', x.src + ')', x.n.slice(0, 34), '| 评价', x.rc, '| 评论条数', x.rv.length));
console.log('写出:', OUT, (fs.statSync(OUT).size / 1024).toFixed(0) + 'KB');
process.exit(0);
