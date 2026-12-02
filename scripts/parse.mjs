/**
 * raw/listing/*.json  →  data/
 *   data/index.json.gz     全量商品索引（TSV + gzip，站点唯一商品真源）
 *   data/cat/<code>.json   类目 → 商品 id 列表（按热销排序，最多 240）
 *   data/categories.json   类目树
 *   data/home.json         首页区块
 *   data/pd/<bucket>.json  商品详情增强（有 raw/detail 才有内容）
 *
 * 图片统一存 CDN 路径后缀（/medium/...），前端 BL.img.medium() 拼前缀，省体积。
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { ROOT } from './lib-cdp.mjs';

const RAW = path.join(ROOT, 'raw');
const DATA = path.join(ROOT, 'data');
const CDN = 'https://www.static-src.com/wcsstore/Indraprastha/images/catalog';
fs.rmSync(path.join(DATA, 'cat'), { recursive: true, force: true });
fs.mkdirSync(path.join(DATA, 'cat'), { recursive: true });
fs.mkdirSync(path.join(DATA, 'pd'), { recursive: true });

const imgPath = (u) => {
  const s = String(u || '');
  const i = s.indexOf('/catalog/');
  return i >= 0 ? s.slice(i + '/catalog'.length) : s;
};
const slugFromUrl = (u) => {
  const m = String(u || '').match(/^\/p\/([^/]+)\//);
  return m ? m[1] : '';
};
const bucketOf = (id) => {
  let h = 2166136261;
  const s = String(id);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) & 63;
};

/* ------------------------------------------------------------ 读类目元数据 */
const catMeta = JSON.parse(fs.readFileSync(path.join(RAW, 'categories.json'), 'utf8'));
const catName = new Map(catMeta.cats.map((c) => [c.code, c.name]));
for (const r of catMeta.roots) catName.set(r.code, r.name);

/* 图片可用性白名单（由 scripts/validate-images.mjs 实测生成）：
   图片 404 的商品不进类目分片、不上首页，避免网格/卡片出现空白图 */
let IMG_OK = null;
try { IMG_OK = JSON.parse(fs.readFileSync(path.join(RAW, 'img-ok.json'), 'utf8')); } catch { IMG_OK = null; }
const CDN_PREFIX = 'https://www.static-src.com/wcsstore/Indraprastha/images/catalog';
const imgStatus = (p) => {
  if (!IMG_OK || !p || !p.img) return 200; // 没有校验结果时不拦截
  const key = p.img[0] === '/' ? CDN_PREFIX + p.img : p.img;
  const s = IMG_OK[key];
  return s === undefined ? 200 : s;
};
const imgGood = (p) => imgStatus(p) === 200;

/* ------------------------------------------------------------ 读商品清单 */
const files = fs.readdirSync(path.join(RAW, 'listing')).filter((f) => f.endsWith('.json'));
console.log('listing files:', files.length);

const products = new Map();
const catProducts = new Map();
const parentOf = new Map();

function cardOf(p) {
  const pr = p.price || {};
  const sale = pr.salePrice || pr.minPrice || 0;
  const list = pr.listPrice || sale;
  return {
    id: p.id,
    name: p.name || '',
    slug: slugFromUrl(p.url) || p.id,
    price: sale,
    list,
    disc: list > sale ? Math.round((1 - sale / list) * 100) : 0,
    img: imgPath((p.images || [])[0]),
    imgs: (p.images || []).filter(Boolean).map(imgPath).slice(0, 6),
    brand: p.brand || '',
    rating: (p.review && (p.review.absoluteRating || p.review.rating)) || 0,
    rc: (p.review && p.review.count) || 0,
    mid: p.merchantCode || '',
    cats: (p.allCategories || []).join(','),
    loc: p.location || '',
    vars: p.itemCount || 1,
    rootName: (p.rootCategory && p.rootCategory.name) || '',
  };
}

for (const f of files) {
  let j;
  try { j = JSON.parse(fs.readFileSync(path.join(RAW, 'listing', f), 'utf8')); } catch { continue; }
  const ids = [];
  for (const p of j.products || []) {
    if (!p || !p.id) continue;
    const c = cardOf(p);
    const prev = products.get(c.id);
    if (!prev || c.rc > prev.rc) products.set(c.id, c);
    ids.push(c.id);
    const chain = p.allCategories || [];
    for (let i = 0; i < chain.length - 1; i++) if (!parentOf.has(chain[i])) parentOf.set(chain[i], chain[i + 1]);
  }
  catProducts.set(j.code, [...new Set(ids)]);
}
console.log('unique products:', products.size);

/* --------------------------------------------------------- 类目商品文件 */
/* 短键卡片（前端 BL.data.cat 里 hydrate 成完整字段），省体积 */
const short = (p) => ({
  i: p.id, n: p.name, img: p.img, p: p.price, l: p.list,
  r: p.rating, rc: p.rc, b: p.brand, loc: p.loc, m: p.mid,
  v: p.vars, d: p.disc, c: p.cats, rn: p.rootName || undefined,
  s: p.slug || undefined,
  ...(p.imgs && p.imgs.length > 1 ? { g: p.imgs } : {}),
});
let catBytes = 0;
let catDone = 0;
let catDroppedImg = 0;
for (const [code, ids] of catProducts) {
  const picked = [];
  for (const id of ids) {
    if (picked.length >= 120) break;
    const p = products.get(id);
    if (!p) continue;
    if (IMG_OK && p.img && imgStatus(p) !== 200) { catDroppedImg++; continue; }
    picked.push(p);
  }
  const out = {
    code,
    name: catName.get(code) || code,
    total: ids.length,
    products: picked.map(short),
  };
  const s = JSON.stringify(out);
  const gzbuf = zlib.gzipSync(Buffer.from(s, 'utf8'), { level: 9 });
  catBytes += gzbuf.length;
  fs.writeFileSync(path.join(DATA, 'cat', code.replace(/[^\w-]/g, '_') + '.json.gz'), gzbuf);
  if (++catDone % 200 === 0) console.log('  cat', catDone);
}
console.log('cat files (gz):', catProducts.size, 'bytes:', (catBytes / 1e6).toFixed(1) + 'MB', '| 图片失效剔除', catDroppedImg);

/* -------------------------------------------------------------- 搜索/商品索引 */
const rows = [];
for (const p of products.values()) {
  rows.push([
    p.id,
    p.name.replace(/[\t\n\r]/g, ' '),
    p.brand.replace(/[\t\n\r]/g, ' '),
    p.cats,
    p.price,
    p.list,
    p.img,
    p.rating,
    p.rc,
  ].join('\t'));
}
rows.sort((a, b) => {
  const ra = Number(a.split('\t')[8]) || 0;
  const rb = Number(b.split('\t')[8]) || 0;
  return rb - ra;
});
const tsv = rows.join('\n');
const gz = zlib.gzipSync(Buffer.from(tsv, 'utf8'), { level: 9 });
fs.writeFileSync(path.join(DATA, 'index.json.gz'), gz);
fs.writeFileSync(path.join(RAW, 'index.tsv'), tsv, 'utf8');
console.log('index:', (tsv.length / 1e6).toFixed(1) + 'MB raw →', (gz.length / 1e6).toFixed(2) + 'MB gz');

/* --------------------------------------------------------------- 类目树 */
/* 用「商品所属 rootCategory.name」把 1,255 个类目归到官方一级类目下，
   再按商品数排序，形成 13–16 个根 + 每个根最多 60 个子类目的巨型菜单。 */
const countByCat = new Map();
const rootNameOfCat = new Map(); // code → {name, n}
for (const f of files) {
  let j;
  try { j = JSON.parse(fs.readFileSync(path.join(RAW, 'listing', f), 'utf8')); } catch { continue; }
  const tally = new Map();
  for (const p of j.products || []) {
    const rn = p.rootCategory && p.rootCategory.name;
    if (rn) tally.set(rn, (tally.get(rn) || 0) + 1);
  }
  let best = '', bestN = 0;
  for (const [rn, n] of tally) if (n > bestN) { best = rn; bestN = n; }
  if (best) rootNameOfCat.set(j.code, best);
  countByCat.set(j.code, (j.products || []).length);
}

const groups = new Map(); // rootName → [{code,name,count}]
for (const c of catMeta.cats) {
  const rn = rootNameOfCat.get(c.code) || 'Lainnya';
  if (!groups.has(rn)) groups.set(rn, []);
  groups.get(rn).push({ code: c.code, name: catName.get(c.code) || c.name, count: countByCat.get(c.code) || 0 });
}
/* 分组名 → 真实一级类目（sitemap 里 level=1），让巨型菜单根链接落到真实 /c1/<alias>/<code> */
const realC1 = catMeta.cats.filter((c) => c.level === 1);
const normName = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
function pickC1(groupName, kids) {
  const target = normName(groupName);
  const hit = realC1.find((c) => normName(c.alias) === target || normName(c.name) === target);
  if (hit) return hit;
  for (const k of kids) {
    let c = k.code;
    for (let i = 0; i < 4 && parentOf.has(c); i++) {
      const p = parentOf.get(c);
      const found = realC1.find((x) => x.code === p);
      if (found) return found;
      c = p;
    }
  }
  return null;
}
const roots = [...groups.entries()]
  .map(([name, kids]) => {
    kids.sort((a, b) => b.count - a.count);
    const total = kids.reduce((n, k) => n + k.count, 0);
    const c1 = pickC1(name, kids);
    return {
      // 根 code 优先真实一级类目，回落组内商品最多者（保证一定能打开）
      code: c1 ? c1.code : (kids[0] ? kids[0].code : name),
      name,
      alias: c1 ? c1.alias : '',
      level: 1,
      count: total,
      realC1: !!c1,
      children: kids.slice(0, 60).map((k) => {
        const meta = catMeta.cats.find((x) => x.code === k.code) || {};
        return { code: k.code, name: k.name, level: meta.level || 2, alias: meta.alias || '', count: k.count, children: [] };
      }),
    };
  })
  .sort((a, b) => b.count - a.count)
  .slice(0, 20);

/* 平铺表：带 parent/alias/level，供面包屑与 /c1|/c2|/c3/<alias>/<code> 生成 */
const flat = catMeta.cats.map((c) => ({
  code: c.code,
  name: catName.get(c.code) || c.name,
  level: c.level,
  alias: c.alias,
  count: countByCat.get(c.code) || 0,
  parent: parentOf.get(c.code) || '',
}));

fs.writeFileSync(path.join(DATA, 'categories.json'), JSON.stringify({
  builtAt: Date.now(),
  totalProducts: products.size,
  roots,
  flat: catMeta.cats.map((c) => ({ code: c.code, name: catName.get(c.code) || c.name, level: c.level, alias: c.alias, count: countByCat.get(c.code) || 0 })),
}), 'utf8');
console.log('root categories:', roots.length, '|', roots.slice(0, 6).map((r) => r.name + '(' + r.children.length + ')').join(', '));

/* ----------------------------------------------------------------- 首页 */
const SIVA = 'https://www.static-src.com/siva/asset';

/* 真实素材（从源站首页 HTML 挖出来，见 data/assets.json） */
let ASSETS = {};
try { ASSETS = JSON.parse(fs.readFileSync(path.join(DATA, 'assets.json'), 'utf8')); } catch { ASSETS = {}; }

const allRaw = [...products.values()].filter((p) => p.price >= 10000 && p.img);
const all = allRaw.filter(imgGood);
console.log(`可上首页商品（图片实测可用）：${all.length} / ${allRaw.length}`);
const byDiscount = all
  .filter((p) => p.disc >= 20 && p.disc <= 75 && p.rc >= 5)
  .sort((a, b) => (b.rc - a.rc) || (b.disc - a.disc))
  .slice(0, 60);
const byDiscountMix = all
  .filter((p) => p.disc >= 25 && p.disc <= 70)
  .sort((a, b) => b.disc - a.disc)
  .slice(0, 60);
const byRating = all.filter((p) => p.rc > 20).sort((a, b) => b.rc - a.rc).slice(0, 60);
const byPopular = all.filter((p) => p.rating >= 4.6 && p.rc > 10).sort((a, b) => b.rc - a.rc).slice(0, 60);

/* 首页各区块商品池必须互不重叠：同一个商品（同一张图）不允许出现两次 */
const _usedOnHome = new Set();
const take = (pool, n) => {
  const out = [];
  for (const p of pool || []) {
    if (out.length >= n) break;
    if (!p || _usedOnHome.has(p.id)) continue;
    _usedOnHome.add(p.id);
    out.push(p);
  }
  return out;
};


/* 首页区块：全部用真实商品/真实促销素材，顺序对齐原站首页 */
const pool = all.filter((p) => p.rc > 0 || p.disc > 0);
/* 所有上首页的商品都必须图片可用（imgGood 来自 raw/img-ok.json 的实测结果） */
const byRcAll = [...all].sort((a, b) => b.rc - a.rc);
const byRc = byRcAll;
console.log(`首页候选商品（图片实测可用）：${byRc.length}`);
const slice = (arr, from, n) => arr.slice(from, from + n);

const home = {
  builtAt: Date.now(),
  totalProducts: products.size,
  /* 1. 主轮播：源站真实的 Carousel 1/2/6（3 张，互不重复） */
  banners: (ASSETS.hero || []).map((img, i) => ({
    img,
    href: ['/catalog?sort=discount', '/catalog?sort=terlaris', '/catalog'][i] || '/catalog',
    alt: (ASSETS.heroAlt || [])[i] || 'Promo Blibli',
  })),
  /* 2. Trust 四宫格：源站真实 blue-manifesto 图标 */
  trust: (ASSETS.trust || []).map((t) => t.label),
  trustIcons: (ASSETS.trust || []).map((t) => t.img),
  /* 3. 快捷入口：源站 favourite__item 的真实图标与文案 */
  quick: (ASSETS.quick || []).map((q, i) => ({
    label: q.label,
    icon: q.icon,
    href: [
      '/catalog', '/catalog?sort=discount', '/catalog?sort=discount', '/catalog?sort=discount',
      '/c1/bliblimart/53400', '/catalog', '/catalog', '/policy?slug=seller', '/catalog',
      '/policy?slug=payment', '/policy?slug=payment', '/policy?slug=payment',
      '/c1/home-living/53203', '/c1/kesehatan-kecantikan/53203', '/catalog',
      '/catalog?sort=discount', '/catalog',
    ][i] || '/catalog',
  })),
  /* 4. 通栏长 banner：源站真实的 Histeria 12.12 long banner */
  longBanner: ASSETS.longBanner
    ? { img: ASSETS.longBanner, href: '/catalog?sort=discount', alt: 'Blibli Histeria 12.12' }
    : null,
  /* 5. Member baru */
  member: {
    title: 'Member baru? Ini promo mu!',
    cashback: 'Cashback',
    amount: 'Rp25.000',
    code: 'NUZ2026-25',
    more: '/register',
    items: take(byDiscount, 8),
  },
  /* 6. Flash sale */
  flash: {
    endsAt: Date.now() + 4 * 3600e3 + 34 * 60e3,
    note: 'Belanja 250 rb, Hemat 10 rb',
    more: '/catalog?sort=discount',
    items: take(byDiscountMix, 10).map((p, i) => ({ ...p, soldPct: 35 + ((i * 11) % 55) })),
  },
  /* 7. Lagi disuka di Blibli */
  discuss: {
    title: 'Lagi disuka di Blibli',
    items: take(byRc, 10).map((p) => ({ id: p.id, name: p.name, img: p.img, disc: p.disc, price: p.price })),
  },
  /* 8/9/10. Special deals ×2 + XTRA untungnya */
  deals: [
    {
      title: 'Special deals hari ini',
      more: '/catalog?sort=discount',
      promo: { label: 'Harga Terbaik', amount: 'Rp1.350.000', img: (byDiscount[0] || {}).img || '' },
      items: take(byRc, 5),
    },
    {
      title: 'Special deals hari ini',
      more: '/catalog?sort=terlaris',
      promo: { label: 'Ekstra diskon s.d', amount: '50rb', img: (byDiscount[3] || {}).img || '' },
      items: take(byRc, 5),
    },
    {
      title: 'XTRA untungnya!',
      more: '/catalog',
      promo: { label: 'XTRA promo', amount: 'Diskon s.d 8%', img: (byDiscount[6] || {}).img || '' },
      items: take(byRc, 5),
    },
  ],
  /* 11. Belanja dari seller favoritmu */
  sellers: take(byRc, 6).map((p, i) => ({
    brand: p.brand || 'Toko ' + (p.mid || ''),
    img: p.img,
    id: p.id,
    name: p.name,
    slug: p.slug,
    label: ['Diskon s.d Rp5 rb', 'Jangan lewatkan', 'Diskon 7% s.d Rp250 rb', 'Penawaran menarik', 'Gratis ongkir', 'Cashback 10%'][i] || 'Jangan lewatkan',
  })),
  /* 12. 关键词 chips */
  keywords: ['Sirkuit', 'Zona 40rb', 'Serba 50rb', 'Gratis ongkir', 'Bliblimart', 'Kesehatan', 'Sepatu', 'Skincare', 'iPhone', 'Samsung', 'Susu', 'Vitamin'],
  /* 13. 长商品流（真实商品，全部图片实测可用） */
  feed: take(byRc.concat(byPopular), 120),
  popular: ['glucosamine', 'sepatu nike', 'betadine', 'vitamin c', 'skincare', 'susu bayi', 'headphone', 'tas ransel'],
  /* 14. 会员区图标 + 页脚真实 logo（源站素材） */
  memberIcon: ASSETS.memberIcon || '',
  footerLogos: ASSETS.footerLogos || [],
  footerBrands: ASSETS.footerBrands || [],
};
fs.writeFileSync(path.join(DATA, 'home.json'), JSON.stringify(home), 'utf8');
console.log('home.json', (JSON.stringify(home).length / 1024).toFixed(0) + 'KB');

/* -------------------------------------------------------------------------
   兜底数据（明文 JSON，永远不依赖 gzip 解压）：
   只要这个文件能取到，整站就不会出现「空白 / 加载错误」——
   商品页、类目页在 gz 分片取不到时都会回落到它。
   ------------------------------------------------------------------------- */
const fallbackIds = new Set();
const collect = (arr) => (arr || []).forEach((p) => { if (p && p.id) fallbackIds.add(p.id); });
collect(home.feed);
collect(home.flash.items);
collect(home.member.items);
collect(home.discuss.items);
collect(home.sellers.map((s) => ({ id: s.id })));
(home.deals || []).forEach((d) => collect(d.items));
for (const c of roots.slice(0, 16)) {
  const ids = catProducts.get(c.code) || [];
  for (const id of ids.slice(0, 12)) fallbackIds.add(id);
}
// 再补一批最热门商品，覆盖大部分点进来的情况
for (const p of byRc.slice(0, 900)) fallbackIds.add(p.id);

const fallbackProducts = [...fallbackIds].map((id) => products.get(id)).filter(Boolean).map(short);
fs.writeFileSync(path.join(DATA, 'fallback.json'), JSON.stringify({
  builtAt: Date.now(),
  note: 'Plain-JSON fallback: dipakai saat shard .json.gz tidak bisa dibaca',
  categories: flat.map((c) => ({ code: c.code, name: c.name, level: c.level, alias: c.alias, parent: c.parent })),
  products: fallbackProducts,
}), 'utf8');
console.log('fallback.json', fallbackProducts.length, 'produk', (JSON.stringify(fallbackProducts).length / 1024 / 1024).toFixed(1) + 'MB');

/* ------------------------------------------------------------- 详情增强 */
/* ------------------------------------------------------------- 商品详情桶 */
/* pd/<bucket>.json 同时承担「单商品卡片」与「详情增强」两个角色：
   PDP 只加载 1/64（约 400KB），不会拖全量索引。 */
const pdBuckets = new Map();
for (const p of products.values()) {
  const b = bucketOf(p.id);
  if (!pdBuckets.has(b)) pdBuckets.set(b, {});
  pdBuckets.get(b)[p.id] = short(p);
}
const detailDir = path.join(RAW, 'detail');
let detailCount = 0;
if (fs.existsSync(detailDir)) {
  for (const f of fs.readdirSync(detailDir)) {
    if (!f.endsWith('.json')) continue;
    try {
      const d = JSON.parse(fs.readFileSync(path.join(detailDir, f), 'utf8'));
      if (!d || !d.id) continue;
      const b = bucketOf(d.id);
      if (!pdBuckets.has(b)) pdBuckets.set(b, {});
      pdBuckets.get(b)[d.id] = Object.assign({}, pdBuckets.get(b)[d.id] || {}, d);
      detailCount++;
    } catch {}
  }
}
let pdBytes = 0;
for (let b = 0; b < 64; b++) {
  const s = JSON.stringify(pdBuckets.get(b) || {});
  const gzbuf = zlib.gzipSync(Buffer.from(s, 'utf8'), { level: 9 });
  pdBytes += gzbuf.length;
  fs.writeFileSync(path.join(DATA, 'pd', b + '.json.gz'), gzbuf);
}
console.log('pd buckets: 64 (gz), detail records:', detailCount, 'bytes:', (pdBytes / 1e6).toFixed(1) + 'MB');
