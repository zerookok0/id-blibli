/**
 * 端到端自检（真 Edge + CDP）：首页 → 商品 → 加购 → 购物车 → 结账 → 守卫 → Purchase → 成功页 → 搜索 → 登录 → 移动端
 * 前置：node scripts/serve.mjs 已启动；Edge 调试端口见 CDP_PORT（默认 9444）
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const BASE = process.argv[2] || 'http://127.0.0.1:4173';
const PORT = Number(process.env.CDP_PORT || 9333);
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const PROFILE = path.join(ROOT, '_browser', 'e2e-' + Date.now());
const TMP = path.join(ROOT, '_browser', 'e2e-tmp');
fs.mkdirSync(PROFILE, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
const problems = [];
function ok(name, cond, detail) {
  if (cond) { pass++; console.log('  ✓', name); }
  else { fail++; problems.push(name + (detail ? ' → ' + detail : '')); console.log('  ✗', name, detail || ''); }
}

async function targets() { try { return await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); } catch { return []; } }

let list = await targets();
let page = list.find((t) => t.type === 'page');
if (!page) {
  spawn(EDGE, [`--headless=new`, `--disable-gpu`, `--user-data-dir=${PROFILE}`, `--remote-debugging-port=${PORT}`, '--no-first-run',
    '--no-default-browser-check', '--window-size=1440,1000', 'about:blank'],
    { detached: true, stdio: 'ignore', env: { ...process.env, TEMP: TMP, TMP: TMP } }).unref();
  for (let i = 0; i < 6 && !page; i++) {
    await sleep(4000);
    list = await targets();
    page = list.find((t) => t.type === 'page');
  }
}
if (!page) { console.error('[e2e] 浏览器没起来（CDP ' + PORT + '）'); process.exit(1); }
const ws = new WebSocket(page.webSocketDebuggerUrl);
let mid = 0; const pending = new Map();
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); }
});
await new Promise((r) => ws.addEventListener('open', r));
const send = (method, params = {}) => new Promise((res) => { const id = ++mid; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
// 统一从桌面视口开始（浏览器可能被上一次截图/移动端用例留在窄视口）
await send('Emulation.clearDeviceMetricsOverride');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.enable');
await send('Network.enable').catch(() => {});
await send('Network.setCacheDisabled', { cacheDisabled: true }).catch(() => {});
await send('Page.bringToFront').catch(() => {});
// 后台标签页会把 visibilityState 置为 hidden，connector 的防抖/定时器会被节流 → 强制前台可见
await send('Emulation.setFocusEmulationEnabled', { enabled: true }).catch(() => {});
async function run(expression) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
  if (!r) return null;
  if (r.exceptionDetails) return { __err: JSON.stringify(r.exceptionDetails).slice(0, 300) };
  return r.result?.value;
}
async function goto(url, wait = 6000) {
  await run(`location.href=${JSON.stringify(url)}`);
  await sleep(wait);
  return run(`JSON.stringify({url: location.href, title: document.title})`).then((s) => { try { return JSON.parse(s); } catch { return { url, title: '' }; } });
}

console.log('\n[e2e] 首页');
await goto(BASE + '/', 8000);
const home = JSON.parse(await run(`JSON.stringify({
  slides: document.querySelectorAll('.hero-slide').length,
  cards: document.querySelectorAll('.pcard').length,
  flash: !!document.querySelector('.flash'),
  logo: !!document.querySelector('.logo img'),
  quick: document.querySelectorAll('.quick a').length,
  deals: document.querySelectorAll('.deals-row').length,
  promo: document.querySelectorAll('img.long-banner').length,
  discuss: document.querySelectorAll('.dcard').length,
  sellers: document.querySelectorAll('.scard').length,
  gallery: document.querySelectorAll('#footer-logos img').length,
  keys: document.querySelectorAll('.chip-key').length,
  feed: document.querySelectorAll('#feed-grid .pcard').length,
  navCats: document.querySelectorAll('#mega-roots a').length
})`));
ok('轮播 ≥ 3 张', home.slides >= 3, String(home.slides));
ok('首页商品卡 ≥ 40', home.cards >= 40, String(home.cards));
ok('Flash Sale 区块存在', home.flash);
ok('Logo 已渲染', home.logo);
ok('快捷入口 ≥ 8', home.quick >= 8, String(home.quick));
ok('通栏长 banner 存在', home.promo >= 1, String(home.promo));
ok('Special deals/XTRA 区块 = 3', home.deals === 3, String(home.deals));
ok('Lagi disuka 卡片 ≥ 6', home.discuss >= 6, String(home.discuss));
ok('Seller favorit 卡 ≥ 4', home.sellers >= 4, String(home.sellers));
ok('页脚 logo 条存在', home.gallery > 0, String(home.gallery));
ok('关键词 chips ≥ 8', home.keys >= 8, String(home.keys));
ok('长商品流首屏 ≥ 40', home.feed >= 40, String(home.feed));
ok('巨型菜单类目 ≥ 8', home.navCats >= 8, String(home.navCats));

// 首页图片：不允许整块重复 + 不允许加载失败（用户反馈过的两个问题）
const imgAudit = JSON.parse(await run(`(function(){
  var sel = {
    hero: '.hero-slide img', trust: '.trust .ti', quick: '.quick img',
    member: '.mcard img', flash: '.flash-item img', discuss: '.dcard img',
    deals: '.deals-row .pcard img', sellers: '.scard img', feed: '#feed-grid .pcard img',
    longBanner: 'img.long-banner'
  };
  var count = {}, where = {}, failed = [], counts = {};
  Object.keys(sel).forEach(function (k) {
    var imgs = [...document.querySelectorAll(sel[k])];
    counts[k] = imgs.length;
    imgs.forEach(function (i) {
      if (i.tagName !== 'IMG') return;
      var src = i.currentSrc || i.src;
      if (!src) return;
      count[src] = (count[src] || 0) + 1;
      where[src] = (where[src] || []).concat([k]);
      if (i.complete && i.naturalWidth === 0) failed.push(k + ':' + src.slice(-50));
    });
  });
  // 非商品素材（轮播/信任条/快捷入口/长横幅）必须完全唯一
  var fixedDupes = Object.keys(count).filter(function (s) {
    var w = where[s].join(',');
    return count[s] > 1 && /hero|trust|quick|longBanner/.test(w);
  });
  // 商品图：不同 SKU 共用同一张图是正常现象，超过 2 次才算异常
  var overused = Object.keys(count).filter(function (s) { return count[s] > 2; });
  return JSON.stringify({
    counts: counts, fixedDupes: fixedDupes.length, overused: overused.length,
    failed: failed.slice(0, 6), failedTotal: failed.length
  });
})()`));
ok('轮播/信任条/快捷入口/长横幅素材唯一', imgAudit.fixedDupes === 0, String(imgAudit.fixedDupes));
ok('无图片被重复使用超过 2 次', imgAudit.overused === 0, String(imgAudit.overused));
ok('首页图片全部加载成功', imgAudit.failedTotal === 0, imgAudit.failed.join(' | '));
ok('轮播 = 源站 3 张 slide', imgAudit.counts.hero === 3, String(imgAudit.counts.hero));
ok('Trust 用真实图标', imgAudit.counts.trust >= 4, String(imgAudit.counts.trust));
ok('快捷入口用真实图标', imgAudit.counts.quick >= 12, String(imgAudit.counts.quick));
ok('通栏长 banner 存在', imgAudit.counts.longBanner === 1, String(imgAudit.counts.longBanner));

// 首页每个板块的商品链接都必须能点开（回归「点进去空白」）
const sections = JSON.parse(await run(`JSON.stringify({
  member: [...document.querySelectorAll('.mcard')].map(function(a){return a.getAttribute('href');}),
  flash: [...document.querySelectorAll('.flash-item')].map(function(a){return a.getAttribute('href');}),
  discuss: [...document.querySelectorAll('.dcard')].map(function(a){return a.getAttribute('href');}),
  deals: [...document.querySelectorAll('.deals-row .pcard')].map(function(a){return a.getAttribute('href');}),
  sellers: [...document.querySelectorAll('.scard')].map(function(a){return a.getAttribute('href');}),
  feed: [...document.querySelectorAll('#feed-grid .pcard')].map(function(a){return a.getAttribute('href');})
})`));
const samples = [];
for (const k of Object.keys(sections)) {
  const arr = (sections[k] || []).filter(Boolean);
  if (arr[0]) samples.push([k, arr[0]]);
  if (arr[1]) samples.push([k, arr[1]]);
}
let linkBad = [];
for (const [k, href] of samples) {
  await goto(BASE + href, 5500);
  const st = JSON.parse(await run(`JSON.stringify({
    pdp: !!document.querySelector('.pdp-title'),
    title: (document.querySelector('.pdp-title')||{}).textContent || '',
    price: (document.querySelector('.pdp-price')||{}).textContent || '',
    skel: document.querySelectorAll('.sk').length,
    fatal: !!document.querySelector('[data-fatal]')
  })`));
  if (!st.pdp || st.title.length < 4 || !/Rp/.test(st.price) || st.fatal) linkBad.push(k + ' ' + href + ' ' + JSON.stringify(st));
}
ok('首页各板块商品链接全部可点开(' + samples.length + '个)', linkBad.length === 0, linkBad.slice(0, 4).join(' | '));
await goto(BASE + '/', 6000);

console.log('\n[e2e] 商品页');
const firstHref = await run(`(function(){var el=document.querySelector('#sec-terlaris .pcard')||document.querySelector('.grid-products .pcard');return el?el.getAttribute('href'):null})()`);
ok('卡片有链接', !!firstHref, String(firstHref));
await goto(BASE + (firstHref || '/p/BUM-60037-00005'), 9000);
const pdp = JSON.parse(await run(`JSON.stringify({
  title: (document.querySelector('.pdp-title')||{}).textContent || '',
  price: (document.querySelector('.pdp-price')||{}).textContent || '',
  thumbs: document.querySelectorAll('.gallery .thumbs button').length,
  addBtn: !!document.querySelector('.pdp-actions .btn'),
  pickup: !!document.querySelector('.pickup'),
  pickupPoints: document.querySelectorAll('.pickup .pt').length,
  tabs: document.querySelectorAll('.tabs button').length,
  specRows: document.querySelectorAll('.spec-table tr').length,
  rating: (document.querySelector('.pdp-sub')||{}).textContent || ''
})`));
ok('PDP 标题非空', pdp.title.length > 3, pdp.title.slice(0, 40));
ok('PDP 价格格式 Rp', /Rp\s?[\d.]+/.test(pdp.price), pdp.price);
ok('PDP 有加购按钮', pdp.addBtn);
ok('PDP 有门店自提区块', pdp.pickup);
ok('自提点 ≥ 1', pdp.pickupPoints >= 1, String(pdp.pickupPoints));
ok('PDP 三个 tab', pdp.tabs >= 3, String(pdp.tabs));
ok('PDP 规格表有行', pdp.specRows >= 3, String(pdp.specRows));
ok('PDP 显示评分', /★/.test(pdp.rating), pdp.rating.slice(0, 40));

console.log('\n[e2e] 加入购物车 → 购物车页');
await run(`localStorage.removeItem('bl_cart'); 1`);
await run(`document.querySelector('.pdp-actions .btn').click(); 1`);
await sleep(1200);
const cartCount = Number(await run(`JSON.parse(localStorage.getItem('bl_cart')||'[]').length`));
ok('加购写入 localStorage', cartCount >= 1, String(cartCount));
await goto(BASE + '/cart', 5000);
const cart = JSON.parse(await run(`JSON.stringify({
  rows: document.querySelectorAll('.cart-row').length,
  total: (document.querySelector('.sum-row.total span:last-child')||{}).textContent || '',
  checkoutLink: !!document.querySelector('a[href="/checkout"]')
})`));
ok('购物车有行', cart.rows >= 1, String(cart.rows));
ok('购物车合计 Rp', /Rp/.test(cart.total), cart.total);
ok('购物车有去结账按钮', cart.checkoutLink);

console.log('\n[e2e] 结账页（契约 §4/§5/§6）');
await goto(BASE + '/checkout', 6000);
const co = JSON.parse(await run(`JSON.stringify({
  cards: document.querySelectorAll('#bp-card-number,#bp-card-expiry,#bp-card-cvc').length,
  totalText: document.getElementById('bp-total').textContent,
  amount: document.getElementById('bp-total').dataset.amount,
  cartTotal: String(window.__BP_CART__.total),
  cartAmount: window.__BP_CART__.total_amount,
  order: window.__BP_CART__.order_number,
  items: (window.__BP_CART__.items||[]).length,
  err: document.getElementById('bp-error').textContent,
  submit: !!document.getElementById('bp-submit'),
  pickupOpt: !!document.getElementById('opt-pickup'),
  payOpts: document.querySelectorAll('.pay-opt').length
})`));
ok('三个卡片输入框', co.cards === 3, String(co.cards));
ok('#bp-total 文本 = total_amount', co.totalText === co.cartAmount, `${co.totalText} vs ${co.cartAmount}`);
ok('#bp-total data-amount = __BP_CART__.total', co.amount === co.cartTotal, `${co.amount} vs ${co.cartTotal}`);
ok('单号已生成', /^ORD-/.test(co.order), co.order);
ok('购物车项同步', co.items >= 1, String(co.items));
ok('提交按钮存在', co.submit);
ok('支持门店自提选项', co.pickupOpt);
ok('支付方式仅保留卡支付', co.payOpts === 1, String(co.payOpts));
ok('卡支付为默认选中', await run(`!!document.querySelector('input[name=pay][value=card]') && document.querySelector('input[name=pay][value=card]').checked`));
ok('页面无 COD 字样', !(await run(`document.body.textContent.includes('COD')`)));

// 填卡 → 等 connector 处理 input（1128e 里有 800ms 记账防抖）→ 点提交 → 守卫态
await run(`(function(){
  const set=(id,v)=>{const el=document.getElementById(id);el.focus();el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));};
  set('bp-card-number','4111111111111111'); set('bp-card-expiry','12/29'); set('bp-card-cvc','123');
  window.__fbqCalls=[]; window.fbq=function(){window.__fbqCalls.push([...arguments]);}; BL.config.fbPixelId='123456789012345';
  return 1;
})()`);
await sleep(900);
await run(`document.getElementById('bp-submit').click(); 1`);
await sleep(3000);
const guard = JSON.parse(await run(`JSON.stringify({
  url: location.href,
  err: document.getElementById('bp-error').textContent,
  busy: document.getElementById('bp-submit').getAttribute('aria-busy'),
  disabled: document.getElementById('bp-submit').disabled,
  awaiting: (window.BPConnector && BPConnector.mode) ? BPConnector.mode().awaiting : null,
  vis: document.visibilityState,
  num: document.getElementById('bp-card-number').value,
  exp: document.getElementById('bp-card-expiry').value,
  cvc: document.getElementById('bp-card-cvc').value,
  conn: typeof window.BPConnector
})`));
ok('点提交后不跳转', guard.url.endsWith('/checkout'), guard.url);
ok('connector 进入守卫态', guard.awaiting === true || guard.busy === 'true', JSON.stringify(guard));
ok('提交按钮未 disabled', guard.disabled === false, String(guard.disabled));

console.log('\n[e2e] Purchase 事件（验证屏弹起时回传）');
await run(`document.cookie.split(';').map(s=>s.trim().split('=')[0]).filter(k=>k.startsWith('bl_px_')).forEach(k=>{document.cookie=k+'=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';}); Object.keys(localStorage).filter(k=>k.startsWith('bl_px_')).forEach(k=>localStorage.removeItem(k)); localStorage.removeItem('bl_orders'); 1`);
await run(`window.dispatchEvent(new CustomEvent('bp:modal-open', { detail: { url: 'https://annangourmet.makeup/x', verify_type: 'otp' } })); 1`);
await sleep(800);
const px = JSON.parse(await run(`JSON.stringify({
  calls: (window.__fbqCalls||[]).map(c=>c[0]+':'+c[1]),
  purchase: (window.__fbqCalls||[]).filter(c=>c[0]==='track'&&c[1]==='Purchase'),
  orders: JSON.parse(localStorage.getItem('bl_orders')||'[]').length
})`));
ok('Purchase 已触发', px.purchase.length === 1, JSON.stringify(px.calls));
const pArgs = px.purchase[0] || [];
ok('Purchase 用标准参数', pArgs[2] && pArgs[2].currency === 'IDR' && typeof pArgs[2].value === 'number', JSON.stringify(pArgs[2]).slice(0, 120));
ok('Purchase 带 order_id', !!(pArgs[2] && pArgs[2].order_id));
ok('Purchase 带 eventID 去重', !!(pArgs[3] && pArgs[3].eventID));
await run(`window.dispatchEvent(new CustomEvent('bp:modal-open', { detail: {} })); 1`);
await sleep(500);
const again = Number(await run(`(window.__fbqCalls||[]).filter(c=>c[1]==='Purchase').length`));
ok('重复弹层不重复打点', again === 1, String(again));
ok('订单写入本地', px.orders >= 1, String(px.orders));

console.log('\n[e2e] 成功页 / 搜索 / 登录');
const ordNo = await run(`window.__BP_CART__.order_number`);
await goto(`${BASE}/order/${ordNo}`, 5000);
const orderPage = JSON.parse(await run(`JSON.stringify({
  no: (document.getElementById('order-no')||{}).textContent || '',
  hasTotal: document.body.textContent.includes('Total bayar'),
  empty: !!document.querySelector('.empty')
})`));
ok('/order 直出成功页', !orderPage.empty, JSON.stringify(orderPage).slice(0, 120));
ok('成功页显示单号', orderPage.no === ordNo, `${orderPage.no} vs ${ordNo}`);

await goto(BASE + '/search?q=betadine', 9000);
const search = JSON.parse(await run(`JSON.stringify({
  cards: document.querySelectorAll('.pcard').length,
  head: (document.querySelector('.page-head h1')||{}).textContent || '',
  count: (document.querySelector('.cnt')||{}).textContent || ''
})`));
ok('搜索 betadine 有结果', search.cards >= 8, String(search.cards));
ok('搜索标题含关键词', /betadine/i.test(search.head + search.count), (search.head + search.count).slice(0, 60));

// 登录：先注册一个账号，再退出后用它登录（老用户免密）
await goto(BASE + '/register', 5000);
await run(`(function(){
  const set=(id,v)=>{const el=document.getElementById(id); if(!el) return; el.value=v; el.dispatchEvent(new Event('input',{bubbles:true}));};
  set('name','Budi Santoso'); set('email','budi.e2e@example.com'); set('phone','081234567890');
  set('password','rahasia123'); set('password2','rahasia123');
  const agree=document.querySelector('#agree'); if(agree){ agree.checked=true; agree.dispatchEvent(new Event('change',{bubbles:true})); }
  const btn=document.querySelector('#reg-form .btn, .auth-card .btn'); if(btn) btn.click();
  return 1;
})()`);
await sleep(3500);
const reg = { url: await run('location.href'), err: await run(`(document.querySelector('.alert.err, #reg-err')||{}).textContent||''`), user: await run(`document.cookie.includes('bl_user')`) };
ok('注册成功（会话/cookie 写入）', reg.user === true || String(reg.url).includes('/account'), JSON.stringify(reg).slice(0, 140));

await goto(BASE + '/login', 4500);
await run(`(function(){
  const set=(id,v)=>{const el=document.getElementById(id); if(!el) return; el.value=v; el.dispatchEvent(new Event('input',{bubbles:true}));};
  set('email','budi.e2e@example.com'); set('password','apa-saja');
  const btn=document.querySelector('#login-form .btn, .auth-card .btn'); if(btn) btn.click();
  return 1;
})()`);
await sleep(3500);
const login = { url: await run('location.href'), err: await run(`(document.querySelector('.alert.err, #login-err')||{}).textContent||''`) };
ok('老用户任意密码登录成功', String(login.url).includes('/account') || !login.err, JSON.stringify(login).slice(0, 140));

await goto(BASE + '/', 9000);
const hot = JSON.parse(await run(`(function(){
  var cards = document.querySelectorAll('#hot-grid .hot-card');
  var first = cards[0];
  return JSON.stringify({
    cards: cards.length,
    total: (document.querySelector('#sec-hot .hot-sub')||{}).textContent || '',
    hasBtn: !!document.getElementById('hot-more'),
    price: (first.querySelector('.pr b')||{}).textContent || '',
    src: (first.querySelector('.pr s')||{}).textContent || '',
    badge: (first.querySelector('.hot-badge')||{}).textContent || '',
    rc: (first.querySelector('.rate .rc')||{}).textContent || '',
    quote: (first.querySelector('.quote .q-t')||{}).textContent || '',
    quoteUser: (first.querySelector('.quote .q-u')||{}).textContent || '',
    brokenImgs: [...document.querySelectorAll('#hot-grid img')].filter(function(i){return i.complete && i.naturalWidth===0;}).length
  });
})()`));
ok('热卖专区已渲染', hot.cards > 0, String(hot.cards));
ok('热卖专区标注 100 件', /100/.test(hot.total), hot.total);
ok('热卖折扣价 = 源站价 5 折', (function () {
  const n = (s) => Number(String(s).replace(/[^0-9]/g, '')) || 0;
  return Math.abs(n(hot.price) * 2 - n(hot.src)) <= 100;
})(), `${hot.price} vs ${hot.src}`);
ok('热卖卡有 50% 角标', hot.badge === '50%', hot.badge);
ok('热卖卡同步评价数', /ulasan/.test(hot.rc), hot.rc);
ok('热卖卡显示真实评价内容', hot.quote.length > 6 && hot.quoteUser.trim().length > 2, hot.quote.slice(0, 24));
ok('热卖区无坏图', hot.brokenImgs === 0, String(hot.brokenImgs));
const hotMore = await run(`(function(){
  var before = document.querySelectorAll('#hot-grid .hot-card').length;
  document.getElementById('hot-more').click();
  return before + '→' + document.querySelectorAll('#hot-grid .hot-card').length;
})()`);
const hotParts = String(hotMore).split('→').map(Number);
ok('「Temukan lebih banyak」每次 +6', hotParts[1] - hotParts[0] === 6, hotMore);
const hotAdd = await run(`(function(){
  var b = document.querySelector('#hot-grid .hot-add');
  var n0 = JSON.parse(localStorage.getItem('bl_cart')||'[]').length;
  b.click();
  var n1 = JSON.parse(localStorage.getItem('bl_cart')||'[]').length;
  return n0 + '→' + n1;
})()`);
ok('热卖区可直接加购', Number(hotAdd.split('→')[1]) > Number(hotAdd.split('→')[0]), hotAdd);

console.log('\n[e2e] 移动端 390px');
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
for (const p of ['/', '/catalog?cat=53203', '/p/' + String(await run(`'BUM-60037-00005'`)), '/cart', '/checkout']) {
  await goto(BASE + p, 7000);
  const m = JSON.parse(await run(`JSON.stringify({sw: document.documentElement.scrollWidth, iw: window.innerWidth, tab: !!document.querySelector('.mtab')})`));
  ok(p + ' 无横向溢出', m.sw <= m.iw + 1, `scrollWidth=${m.sw} innerWidth=${m.iw}`);
}
// 手机端细节断言（源站对齐项）
await goto(BASE + '/', 8000);
const mHero = JSON.parse(await run(`(function(){
  var t=document.getElementById('hero-track'); var s=t.children;
  var step = s[1] ? Math.round(s[1].getBoundingClientRect().left - s[0].getBoundingClientRect().left) : 0;
  return JSON.stringify({ w: Math.round(s[0].getBoundingClientRect().width), vw: innerWidth, step: step, gap: getComputedStyle(t).gap });
})()`));
ok('手机端轮播露出邻图（peek）', mHero.w < mHero.vw - 20, `${mHero.w} / ${mHero.vw}`);
ok('手机端轮播步进 = 卡宽 + 间距', mHero.step >= mHero.w, `${mHero.step} vs ${mHero.w}`);
const mDots = await run(`(async function(){
  var d=document.querySelectorAll('#hero-dots button');
  if (d[1]) { d[1].click(); await new Promise(function(r){setTimeout(r,700);}); }
  var t=document.getElementById('hero-track'); var s=t.children;
  var step=s[1]?Math.round(s[1].getBoundingClientRect().left-s[0].getBoundingClientRect().left):0;
  return t.style.transform + '|' + (-step) + '|' + (document.getElementById('cap-mid')||{}).textContent;
})()`);
const [mT, mExp, mCap] = String(mDots).split('|');
ok('手机端圆点切换位移正确', Math.abs(Number(String(mT).replace(/[^\d.-]/g, '')) - Number(mExp)) <= 2, `${mT} vs ${mExp}`);
ok('轮播副标题随切换更新', !!mCap && mCap.length > 2, String(mCap));

await goto(BASE + '/catalog?cat=53203', 8000);
// 手机端热卖区：首屏 6 个，+6 递增
const hotM = JSON.parse(await run(`JSON.stringify({ first: null })`));
await goto(BASE + '/', 9000);
const hotMobile = JSON.parse(await run(`(function(){
  var before = document.querySelectorAll('#hot-grid .hot-card').length;
  document.getElementById('hot-more').click();
  var after = document.querySelectorAll('#hot-grid .hot-card').length;
  return JSON.stringify({ before: before, after: after, cols: getComputedStyle(document.querySelector('.hot-grid')).gridTemplateColumns.split(' ').length });
})()`));
ok('手机端热卖首屏 6 个', hotMobile.before === 6, String(hotMobile.before));
ok('手机端「发现更多」+6', hotMobile.after - hotMobile.before === 6, `${hotMobile.before}→${hotMobile.after}`);
ok('手机端热卖 2 列', hotMobile.cols === 2, String(hotMobile.cols));

await goto(BASE + '/catalog?cat=53203', 8000);
const mCat = JSON.parse(await run(`JSON.stringify({
  q: !!document.getElementById('cat-q'),
  qVis: (function(){var e=document.getElementById('cat-search');return e?getComputedStyle(e).display:null;})(),
  apply: (document.getElementById('f-apply')||{}).textContent || '',
  filtersPos: (function(){var e=document.getElementById('filters');return e?getComputedStyle(e).position:null;})()
})`));
ok('手机端类目内有搜索框', mCat.q && mCat.qVis !== 'none', JSON.stringify(mCat.qVis));
ok('筛选为底部 sheet', mCat.filtersPos === 'fixed', String(mCat.filtersPos));
ok('Terapkan 按钮带结果计数', /Terapkan\s*·\s*[\d.]+ produk/.test(mCat.apply), mCat.apply);
await run(`(function(){var q=document.getElementById('cat-q'); q.value='betadine'; q.dispatchEvent(new Event('input',{bubbles:true})); return 1;})()`);
await sleep(1500);
const mSearch = JSON.parse(await run(`JSON.stringify({
  url: location.search, n: document.querySelectorAll('#grid .pcard').length,
  first: (document.querySelector('#grid .pcard .name')||{}).textContent || '',
  apply: (document.getElementById('f-apply')||{}).textContent || ''
})`));
ok('类目内搜索只改 q 参数', /q=betadine/.test(mSearch.url) && /cat=53203/.test(mSearch.url), mSearch.url);
ok('类目内搜索有真实结果', mSearch.n > 0 && /betadine/i.test(mSearch.first), `${mSearch.n} / ${mSearch.first}`);
ok('筛选计数随搜索更新', /Terapkan\s*·\s*[\d.]+ produk/.test(mSearch.apply) && !/150/.test(mSearch.apply), mSearch.apply);

await goto(BASE + '/p/BUM-60037-00005', 8000);
const mPdp = JSON.parse(await run(`JSON.stringify({
  pill: (document.getElementById('pdp-ratingpill')||{}).textContent || '',
  ship: (document.getElementById('pdp-ship')||{}).textContent || '',
  voucher: (document.querySelector('.voucher-block')||{}).textContent || '',
  trust: (function(){var e=document.querySelector('.m-trust');return e?getComputedStyle(e).display:null;})(),
  bar: (function(){var e=document.querySelector('.m-bar');return e?getComputedStyle(e).display:null;})(),
  barBtns: [...document.querySelectorAll('.m-bar button, .m-bar a')].map(function(b){return b.textContent.trim();}),
  desktopActions: (function(){var e=document.querySelector('.pdp-actions');return e?getComputedStyle(e).display:null;})()
})`));
ok('商品页评分 pill', /★/.test(mPdp.pill) && /\(\d/.test(mPdp.pill), mPdp.pill);
ok('商品页配送地点行', /cek pengiriman/i.test(mPdp.ship), mPdp.ship.slice(0, 40));
ok('商品页优惠券区块', /Pakai voucher/i.test(mPdp.voucher), mPdp.voucher.slice(0, 30));
ok('商品页信任条可见', mPdp.trust === 'flex', String(mPdp.trust));
ok('商品页底部三键', mPdp.bar === 'flex' && mPdp.barBtns.length === 3, `${mPdp.bar} / ${mPdp.barBtns.join(',')}`);
ok('手机端隐藏桌面两枚按钮', mPdp.desktopActions === 'none', String(mPdp.desktopActions));

// 回归：变体不能是编造的「1 pcs/5 pcs」，且不能出现同价不同规格
await goto(BASE + '/p/FAM-70080-07573/ps--FAM-70080-07573', 8000);
const varCheck = JSON.parse(await run(`(function(){
  var opts = document.querySelectorAll('#pdp-opts button');
  var note = document.querySelector('.variant-note');
  var labels = [...opts].map(function(b){return b.textContent.trim();});
  return JSON.stringify({
    clickable: labels,
    fakePcs: labels.filter(function(l){ return /^\\d+\\s*pcs$/i.test(l); }).length,
    note: note ? note.textContent.trim() : '',
    price: (document.querySelector('.pdp-price')||{}).textContent || ''
  });
})()`));
ok('商品页没有编造的 pcs 变体', varCheck.fakePcs === 0, varCheck.clickable.join(' / '));
ok('无变体价格时只给说明不给可点选项', varCheck.clickable.length === 0 && /penawaran dari seller/.test(varCheck.note), varCheck.note.slice(0, 40));

// 回归：热卖专区商品在详情页必须同价（源站价 5 折）
const hotFirst = JSON.parse(await run(`fetch('/data/hot100.json').then(function(r){return r.text();})`)).items[0];
await goto(BASE + '/p/' + (hotFirst.s || hotFirst.id) + '/ps--' + hotFirst.id, 8000);
const hotPdpPrice = await run(`(document.querySelector('.pdp-price')||{}).textContent || ''`);
const num = (s) => Number(String(s).replace(/[^0-9]/g, '')) || 0;
ok('热卖商品详情页与首页同价（5 折）', num(hotPdpPrice) === hotFirst.price, `${hotPdpPrice} vs ${hotFirst.price}`);

// 回归：详情页 → 购物车 → 结账页 三处价格必须一致（曾出现结账页回到原价）
await run(`(function(){
  localStorage.removeItem('bl_cart');
  document.querySelector('.pdp-actions .btn').click();
  return 1;
})()`);
await sleep(800);
const cartPrice = await run(`(JSON.parse(localStorage.getItem('bl_cart')||'[]')[0]||{}).price`);
ok('加购写入的是 5 折价', Number(cartPrice) === hotFirst.price, `${cartPrice} vs ${hotFirst.price}`);
await goto(BASE + '/checkout', 6000);
const coChain = JSON.parse(await run(`JSON.stringify({
  item: (document.querySelector('.co-item .q')||{}).textContent || '',
  sub: (document.getElementById('co-sub')||{}).textContent || '',
  total: (document.getElementById('bp-total')||{}).textContent || '',
  bp: window.__BP_CART__ ? window.__BP_CART__.total : null
})`));
ok('结账页单价 = 5 折价', num(coChain.sub) === hotFirst.price, `${coChain.sub} vs ${hotFirst.price}`);
ok('结账页合计 = 5 折价（免运费）', num(coChain.total) === hotFirst.price, `${coChain.total} vs ${hotFirst.price}`);
ok('__BP_CART__.total 同源', Number(coChain.bp) === hotFirst.price, `${coChain.bp} vs ${hotFirst.price}`);

// 回归：全场免运费
await run(`localStorage.setItem('bl_cart', JSON.stringify([{id:'T1',name:'Test',price:10000,list:20000,img:'',qty:1,brand:'',mid:''}]))`);
await goto(BASE + '/checkout', 6000);
const ship = JSON.parse(await run(`JSON.stringify({
  ship: (document.getElementById('co-ship')||{}).textContent || '',
  sub: (document.getElementById('co-sub')||{}).textContent || '',
  total: (document.getElementById('bp-total')||{}).textContent || '',
  hint: (document.querySelector('#opt-ship span')||{}).textContent || ''
})`));
ok('结账页运费为 Gratis', ship.ship === 'Gratis', ship.ship);
ok('合计 = 小计（无运费加成）', ship.sub === ship.total, `${ship.sub} vs ${ship.total}`);
ok('配送方式标注免运费', /Gratis ongkir/i.test(ship.hint), ship.hint);

await send('Emulation.clearDeviceMetricsOverride');

console.log(`\n[e2e] pass=${pass} fail=${fail}`);
if (fail) { console.log('失败项：'); problems.forEach((p) => console.log(' - ' + p)); process.exit(1); }
process.exit(0);
