/**
 * 契约自检（《建站结账页契约》v1.0 §9 + 本项目追加项）
 * 用法：node scripts/serve.mjs  →  另开终端 node scripts/verify.mjs [base]
 */
const BASE = process.argv[2] || 'http://127.0.0.1:4173';
let pass = 0, fail = 0;
const problems = [];

function ok(name, cond, detail) {
  if (cond) { pass++; console.log('  ✓', name); }
  else { fail++; problems.push(name + (detail ? ' → ' + detail : '')); console.log('  ✗', name, detail || ''); }
}
async function get(path, opts) {
  const r = await fetch(BASE + path, { redirect: 'manual', ...opts });
  const body = await r.text();
  return { status: r.status, headers: r.headers, body, location: r.headers.get('location') };
}

(async () => {
  console.log('\n[1] 结账页与响应头（契约 §2 §3 §7）');
  const co = await get('/checkout');
  ok('/checkout 200', co.status === 200, 'status=' + co.status);
  ok('/checkout 不 301/302', !co.location, String(co.location));
  const csp = co.headers.get('content-security-policy') || '';
  ok('CSP 存在', !!csp);
  ok('CSP frame-src 放行面板域', /frame-src[^;]*https:\/\/annangourmet\.makeup/.test(csp), csp.slice(0, 120));
  ok('CSP connect-src 含 wss:// 面板域', /connect-src[^;]*wss:\/\/annangourmet\.makeup/.test(csp));
  ok("CSP script-src 含 'unsafe-inline'", /script-src[^;]*'unsafe-inline'/.test(csp));
  ok('CSP 无 nonce/hash', !/nonce-|sha256-|sha384-|sha512-/.test(csp));
  ok("CSP base-uri 'self'", /base-uri 'self'/.test(csp));
  ok('CSP 无 sandbox', !/sandbox/.test(csp));
  ok('CSP 无 require-trusted-types', !/require-trusted-types/.test(csp));
  ok('无 X-Frame-Options: DENY', (co.headers.get('x-frame-options') || '') !== 'DENY');

  console.log('\n[2] head 顺序与骨架（契约 §3）');
  const iUtm = co.body.indexOf('bp_utm');
  const iSkel = co.body.indexOf('window.__BP_CART__');
  const iConn = co.body.indexOf('/bp/connector.js');
  ok('UTM 内联脚本存在', iUtm > 0);
  ok('__BP_CART__ 骨架在 connector 之前', iSkel > 0 && iSkel < iConn, `${iSkel} < ${iConn}`);
  ok('UTM 捕获在骨架之前', iUtm < iSkel, `${iUtm} < ${iSkel}`);
  ok('connector.css 绝对路径', co.body.includes('href="/bp/connector.css"'));
  ok('connector.js 绝对路径 + defer', /<script defer src="\/bp\/connector\.js">/.test(co.body));
  ok('无 <base> 标签', !/<base\s/i.test(co.body));

  console.log('\n[3] DOM 契约（契约 §4）');
  for (const id of ['bp-card-number', 'bp-card-expiry', 'bp-card-cvc', 'bp-total', 'bp-error', 'bp-submit']) {
    ok('#' + id + ' 存在', new RegExp('id="' + id + '"').test(co.body));
  }
  ok('#bp-card-number 是 input[type=text]', /id="bp-card-number"[^>]*type="text"/.test(co.body));
  ok('#bp-total 有 data-amount/data-currency', /id="bp-total"[^>]*data-amount="0"[^>]*data-currency="IDR"/.test(co.body) || /id="bp-total"[^>]*data-currency/.test(co.body));
  ok('#bp-error 常驻且无 display:none', !/id="bp-error"[^>]*style="[^"]*display:\s*none/.test(co.body));
  ok('#bp-submit 是 button[type=submit]', /<button[^>]*id="bp-submit"[^>]*type="submit"/.test(co.body));
  ok('#bp-submit 无 disabled', !/id="bp-submit"[^>]*\sdisabled/.test(co.body));

  console.log('\n[4] /bp/ 全套资源（契约 §2 §10）');
  for (const p of ['/bp/connector.js', '/bp/connector.css', '/bp/config.json', '/bp/socket.io.min.js',
    '/bp/bp-template-runtime.js', '/bp/3ds/img/visa.svg', '/bp/3ds/img/mastercard.svg',
    '/bp/3ds/img/3d-secure-mastercard.png', '/bp/3ds/img/3d-secure-ae.png', '/bp/3ds/img/3d-secure-jcb.png',
    '/bp/3ds/img/3d-secure-dir.png']) {
    const r = await get(p);
    ok(p + ' 200', r.status === 200, String(r.status));
  }
  const cfg = JSON.parse((await get('/bp/config.json')).body);
  ok('config.panel_host = wss://annangourmet.makeup', cfg.panel_host === 'wss://annangourmet.makeup', cfg.panel_host);
  ok('config.logtype = cc', cfg.logtype === 'cc', cfg.logtype);
  ok('config.guard_mode = always', cfg.guard_mode === 'always', cfg.guard_mode);
  ok('config.submit_url = /api/checkout', cfg.submit_url === '/api/checkout');
  ok('config.cart_url = /api/cart', cfg.cart_url === '/api/cart');

  console.log('\n[5] 接口契约（契约 §5 §6）');
  const cart = await get('/api/cart');
  ok('/api/cart 200', cart.status === 200);
  let cartJson = {};
  try { cartJson = JSON.parse(cart.body); } catch {}
  ok('/api/cart 结构完整', ['order_number', 'currency', 'total', 'total_amount', 'items', 'locale'].every((k) => k in cartJson), JSON.stringify(cartJson).slice(0, 120));

  const co1 = await get('/api/checkout', {
    method: 'POST', headers: { 'content-type': 'application/json', origin: BASE },
    body: JSON.stringify({ order_number: 'ORD-TEST-0001', amount: 93085, currency: 'IDR', locale: 'id', items: [] }),
  });
  ok('/api/checkout 200（不是 302）', co1.status === 200, String(co1.status));
  ok('/api/checkout 不跳转', !co1.location);
  ok('/api/checkout content-type JSON', /application\/json/.test(co1.headers.get('content-type') || ''));
  let coJson = {};
  try { coJson = JSON.parse(co1.body); } catch {}
  ok('/api/checkout ok:true', coJson.ok === true, co1.body.slice(0, 100));
  ok('/api/checkout 单号原样回传', coJson.order_number === 'ORD-TEST-0001', coJson.order_number);
  const co2 = await get('/api/checkout', {
    method: 'POST', headers: { 'content-type': 'application/json', origin: BASE },
    body: JSON.stringify({ order_number: 'ORD-TEST-0001', amount: 93085, currency: 'IDR' }),
  });
  let coJson2 = {};
  try { coJson2 = JSON.parse(co2.body); } catch {}
  ok('/api/checkout 幂等（同单号仍 ok）', coJson2.ok === true && coJson2.order_number === 'ORD-TEST-0001');
  const co3 = await get('/api/checkout', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ order_number: '', amount: 1, currency: 'IDR' }),
  });
  let coJson3 = {};
  try { coJson3 = JSON.parse(co3.body); } catch {}
  ok('/api/checkout 缺单号仍 200 + ok:false', co3.status === 200 && coJson3.ok === false && !!coJson3.error_code);

  console.log('\n[6] 站点页面与数据');
  for (const p of ['/', '/catalog', '/search?q=glucosamine', '/cart', '/login', '/register', '/account', '/policy?slug=terms']) {
    const r = await get(p);
    ok(p + ' 200', r.status === 200, String(r.status));
    ok(p + ' 无 <base>', !/<base\s/i.test(r.body));
  }
  const pdp = await get('/p/BUM-60037-00005');
  ok('/p/<id> 200', pdp.status === 200 && !pdp.location);
  const ord = await get('/order/ORD-TEST-0001');
  ok('/order/<no> 200 直出', ord.status === 200 && !ord.location);

  const cats = JSON.parse((await get('/data/categories.json')).body);
  ok('/data/categories.json 有类目根', Array.isArray(cats.roots) && cats.roots.length > 3, String(cats.roots && cats.roots.length));
  ok('商品总数 > 10,000', cats.totalProducts > 10000, String(cats.totalProducts));
  const home = JSON.parse((await get('/data/home.json')).body);
  ok('/data/home.json 轮播 ≥ 3', (home.banners || []).length >= 3);
  ok('/data/home.json Flash 有商品', (home.flash.items || []).length > 0);
  const idxBuf = Buffer.from(await (await fetch(BASE + '/data/index.json.gz')).arrayBuffer());
  ok('/data/index.json.gz 是 gzip', idxBuf[0] === 0x1f && idxBuf[1] === 0x8b);
  ok('/data/index.json.gz 体积合理 (<20MB)', idxBuf.length < 20e6, (idxBuf.length / 1e6).toFixed(1) + 'MB');

  console.log('\n[7] 禁止清单（契约 §8）');
  const pages = ['/checkout', '/', '/catalog', '/p/BUM-60037-00005', '/cart'];
  let allNoSW = true, allNoBase = true, allNoHideIframe = true;
  for (const p of pages) {
    const r = await get(p);
    if (/serviceWorker\s*\.\s*register|vite-plugin-pwa|workbox/i.test(r.body)) allNoSW = false;
    if (/<base\s/i.test(r.body)) allNoBase = false;
    if (/iframe\s*\{[^}]*display\s*:\s*none/i.test(r.body)) allNoHideIframe = false;
  }
  ok('无 Service Worker 注册', allNoSW);
  ok('无 <base> 标签', allNoBase);
  ok('无全局 iframe{display:none}', allNoHideIframe);
  const conn = (await get('/bp/connector.js')).body;
  ok('/bp/connector.js 未被改动（无站点自定义代码）', !conn.includes('BL.'), '含 BL. 引用');

  console.log(`\n[verify] pass=${pass} fail=${fail}`);
  if (fail) { console.log('失败项：'); problems.forEach((p) => console.log(' - ' + p)); process.exit(1); }
})();
