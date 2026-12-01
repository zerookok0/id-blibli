/* ==========================================================================
   Blibli clone · 核心前端（无框架，纯原生）
   BL.* 命名空间：配置 / 格式化 / 数据 / 购物车 / 会员 / 像素 / 头尾渲染 / 组件
   ========================================================================== */
(function () {
  'use strict';

  var BL = (window.BL = window.BL || {});

  /* ----------------------------------------------------------------- 配置 */
  BL.config = {
    name: 'Blibli',
    currency: 'IDR',
    locale: 'id',
    fbPixelId: '000000000000000', // ← 像素 ID：留占位/空则不注入
    freeShippingMin: 0,
    dataBase: '/data',
    promos: {
      enabled: true,
      delayMs: 1500,
      ttlHours: 6,
      title: 'Diskon s.d 60% + Gratis Ongkir',
      sub: 'Khusus pengguna baru & member Blibli',
      cta: 'Klaim Sekarang',
    },
  };

  /* --------------------------------------------------------------- 基础工具 */
  var IDR = new Intl.NumberFormat('id-ID');
  BL.fmt = {
    rp: function (n) {
      n = Math.round(Number(n) || 0);
      return 'Rp' + IDR.format(n);
    },
    rpShort: function (n) {
      n = Number(n) || 0;
      if (n >= 1e9) return 'Rp' + (n / 1e9).toFixed(1).replace('.', ',') + ' M';
      if (n >= 1e6) return 'Rp' + (n / 1e6).toFixed(1).replace('.', ',') + ' jt';
      if (n >= 1e3) return 'Rp' + Math.round(n / 1e3) + 'rb';
      return 'Rp' + IDR.format(n);
    },
    num: function (n) { return IDR.format(Number(n) || 0); },
    /* 原站风格简写：10.400 → 10,4 rb / 1.250.000 → 1,2 jt */
    short: function (n) {
      n = Number(n) || 0;
      if (n >= 1e6) return (n / 1e6).toFixed(1).replace('.', ',') + ' jt';
      if (n >= 1e3) return (n / 1e3).toFixed(n >= 1e4 ? 0 : 1).replace('.', ',') + ' rb';
      return String(n);
    },
    date: function (ts) {
      try { return new Date(ts).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; }
    },
    esc: function (s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    },
  };
  var esc = BL.fmt.esc;

  BL.qs = function (k, d) {
    var m = new URLSearchParams(location.search);
    return m.has(k) ? m.get(k) : d;
  };

  /* --------------------------------------------------------------- 图片 */
  var CDN = 'https://www.static-src.com/wcsstore/Indraprastha/images/catalog';
  function absImg(u) {
    if (!u) return '/assets/placeholder.svg';
    if (/^https?:/i.test(u)) return u;
    return CDN + (u.charAt(0) === '/' ? '' : '/') + u;
  }
  BL.img = {
    abs: absImg,
    // 原站图：/medium/… 与 /full/… 都存在
    full: function (u) { return absImg(u).replace('/medium/', '/full/'); },
    medium: function (u) { return absImg(u).replace('/full/', '/medium/'); },
    fallback: function () { return '/assets/placeholder.svg'; },
    onError: function (img) {
      if (img.dataset.fb) { img.onerror = null; img.src = '/assets/placeholder.svg'; return; }
      img.dataset.fb = '1';
      img.src = String(img.src).replace('/full/', '/medium/');
    },
  };

  BL.slug = function (s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  };

  /* ------------------------------------------------ 1:1 URL 生成（对齐源站形态）
     类目： /c1|/c2|/c3/<alias>/<code>
     商品： /p/<slug>/ps--<productSku>（源站 sitemap 就是这个形态）
     旧的 /catalog?cat=<code> 仍然可用 */
  BL.url = {
    cat: function (code, alias, level) {
      var lv = Math.min(3, Math.max(1, Number(level) || 2));
      var al = alias || BL.slug(code);
      return '/c' + lv + '/' + encodeURIComponent(al) + '/' + encodeURIComponent(code);
    },
    product: function (p) {
      if (!p) return '/catalog';
      // slug 缺失（例如只有 id 的卡片）时用 id 兜底，避免出现 /p//ps--xxx
      var slug = p.slug || BL.slug(p.name) || String(p.id || 'p');
      return '/p/' + encodeURIComponent(slug) + '/ps--' + encodeURIComponent(p.id);
    },
    search: function (q) { return '/search?q=' + encodeURIComponent(q || ''); },
  };

  /* 从 URL 解析商品 id：/p/<slug>/ps--<id>、/p/<slug>/is--<id>、/p/<id> 都支持 */
  BL.productIdFromPath = function (p) {
    p = String(p || '');
    var seg = p.replace(/\/+$/, '').split('/').filter(Boolean).pop() || '';
    var m = seg.match(/^(?:ps|is)--(.+)$/i);
    if (m) return decodeURIComponent(m[1]);
    if (/^(ps|is)$/i.test(seg)) return '';
    return decodeURIComponent(seg);
  };

  BL.debounce = function (fn, ms) {
    var t;
    return function () { var a = arguments, c = this; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms || 200); };
  };

  /* ----------------------------------------------------------------- 存储 */
  var store = {
    get: function (k, d) {
      try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; }
    },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} },
  };
  BL.store = store;

  BL.cookie = {
    get: function (k) {
      var m = document.cookie.match('(?:^|; )' + k.replace(/([.$?*|{}()[\]\\/+^])/g, '\\$1') + '=([^;]*)');
      return m ? decodeURIComponent(m[1]) : '';
    },
    set: function (k, v, days) {
      var d = new Date(); d.setTime(d.getTime() + (days || 30) * 864e5);
      document.cookie = k + '=' + encodeURIComponent(v) + '; expires=' + d.toUTCString() + '; path=/; SameSite=Lax';
    },
    del: function (k) { document.cookie = k + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'; },
  };

  /* --------------------------------------------------------------- 数据层 */
  /* 短键卡片 → 完整字段 */
  BL.hydrate = function (s) {
    if (!s) return null;
    if (s.id && s.name !== undefined) return s; // 已是完整对象
    return {
      id: s.i, name: s.n || '', img: s.img || '',
      price: +s.p || 0, list: +s.l || s.p || 0,
      rating: +s.r || 0, rc: +s.rc || 0,
      brand: s.b || '', loc: s.loc || '', mid: s.m || '',
      vars: +s.v || 1, disc: +s.d || 0, rootName: s.rn || '',
      slug: s.s || '',
      cats: String(s.c || '').split(',').filter(Boolean),
      // 详情增强字段原样带上
      gallery: s.gallery || s.g || undefined,
      desc: s.desc, specs: s.specs, pickup: s.pickup,
      reviews: s.reviews, review: s.review, merchant: s.merchant, stock: s.stock,
    };
  };

  var cache = {};
  /* gzip 数据加载：先用魔数判断是不是真 gzip 流。
     若托管方已经做过 Content-Encoding 解码（浏览器自动解压）或二次压缩，
     这里都能识别，避免「解出来是乱码 → JSON.parse 失败 → 页面空白」。 */
  function gunzipJson(url) {
    return fetch(url, { credentials: 'same-origin' })
      .then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.arrayBuffer(); })
      .then(function (buf) {
        var u8 = new Uint8Array(buf);
        var isGzip = u8.length > 2 && u8[0] === 0x1f && u8[1] === 0x8b;
        if (!isGzip) return JSON.parse(new TextDecoder('utf-8').decode(u8)); // 已经被解压过
        if (!('DecompressionStream' in window)) {
          throw new Error('浏览器不支持 DecompressionStream，无法解压 ' + url);
        }
        var stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
        return new Response(stream).text().then(function (t) {
          try { return JSON.parse(t); } catch (e) { throw new Error('数据格式错误：' + url); }
        });
      });
  }
  BL.data = {
    json: function (url) {
      if (cache[url]) return cache[url];
      cache[url] = fetch(url, { credentials: 'same-origin' }).then(function (r) {
        if (!r.ok) throw new Error(url + ' ' + r.status);
        return r.json();
      });
      return cache[url];
    },
    gz: function (url) {
      if (cache[url]) return cache[url];
      cache[url] = gunzipJson(url);
      return cache[url];
    },
    categories: function () { return BL.data.json('/data/categories.json'); },
    /* 类目页：/data/cat/<code>.json.gz；失败先回落明文副本，再回落明文 fallback.json
       （即使托管方把 .gz 弄坏，类目页也一定有商品，不会出现「加载错误」） */
    cat: function (code) {
      var key = String(code).replace(/[^\w-]/g, '_');
      return BL.data.gzFirst('/data/cat/' + encodeURIComponent(key) + '.json.gz').then(function (m) {
        return {
          code: m.code || code, name: m.name || '', total: m.total || 0,
          products: (m.products || []).map(BL.hydrate).filter(Boolean),
        };
      }).catch(function () {
        return BL.data.fallback().then(function (fb) {
          var all = (fb.products || []).map(BL.hydrate).filter(Boolean);
          var mine = all.filter(function (p) { return (p.cats || []).indexOf(String(code)) !== -1; });
          return { code: code, name: '', total: mine.length, products: mine.length ? mine : all, fallback: true };
        });
      });
    },
    home: function () { return BL.data.json('/data/home.json'); },
    policy: function () { return BL.data.json('/data/policy.json'); },
    /* 明文兜底数据：完全不依赖 gzip */
    fallback: function () {
      if (BL.data._fb) return BL.data._fb;
      BL.data._fb = BL.data.json('/data/fallback.json').catch(function () {
        return { products: [], categories: [] };
      });
      return BL.data._fb;
    },
    /* 单商品：pd 桶（1/64）；失败回落明文 fallback.json */
    pd: function (id) {
      var b = BL.bucket(id);
      return BL.data.gzFirst('/data/pd/' + b + '.json.gz')
        .then(function (o) { return BL.hydrate(o[id]) || null; })
        .catch(function () {
          return BL.data.fallback().then(function (fb) {
            var hit = (fb.products || []).find(function (p) { return p.i === id; });
            return BL.hydrate(hit) || null;
          });
        });
    },
    /* 先按 gz 取（内部嗅探：已是明文就直接解析），失败再试去扩展名的明文副本 */
    gzFirst: function (gzUrl) {
      if (cache[gzUrl]) return cache[gzUrl];
      var plainUrl = gzUrl.replace(/\.gz$/, '');
      var p = gunzipJson(gzUrl).catch(function () {
        return fetch(plainUrl, { credentials: 'same-origin' }).then(function (r) {
          if (!r.ok) throw new Error('data tidak tersedia: ' + gzUrl + ' (' + r.status + ')');
          return r.json();
        });
      });
      cache[gzUrl] = p;
      return p;
    },
  };

  BL.hash = function (s) {
    var h = 2166136261;
    s = String(s);
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };
  BL.bucket = function (id) { return BL.hash(id) & 63; };

  /* 全量搜索索引：/data/index.json.gz（TSV，gzip） */
  var indexPromise = null;
  BL.index = {
    load: function () {
      if (indexPromise) return indexPromise;
      indexPromise = fetch('/data/index.json.gz', { credentials: 'same-origin' })
        .then(function (r) { if (!r.ok) throw new Error('index ' + r.status); return r.arrayBuffer(); })
        .then(function (buf) {
          var u8 = new Uint8Array(buf);
          var isGzip = u8.length > 2 && u8[0] === 0x1f && u8[1] === 0x8b;
          if (!isGzip) return new TextDecoder('utf-8').decode(u8);
          if (!('DecompressionStream' in window)) throw new Error('DecompressionStream tidak tersedia');
          var stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
          return new Response(stream).text();
        })
        .then(function (text) {
          var rows = [];
          var lines = text.split('\n');
          for (var i = 0; i < lines.length; i++) {
            if (!lines[i]) continue;
            var p = lines[i].split('\t');
            var name = p[1] || '';
            rows.push({
              id: p[0],
              name: name,
              brand: p[2] || '',
              cats: (p[3] || '').split(',').filter(Boolean),
              price: +p[4] || 0,
              list: +p[5] || 0,
              img: p[6] || '',
              rating: +p[7] || 0,
              rc: +p[8] || 0,
            });
            rows[rows.length - 1]._n = name.toLowerCase();
          }
          return rows;
        });
      return indexPromise;
    },
    mapOf: function (rows) {
      indexPromise._map = new Map();
      for (var i = 0; i < rows.length; i++) indexPromise._map.set(rows[i].id, rows[i]);
      return indexPromise._map;
    },
    byId: function (id) {
      return BL.index.load().then(function (rows) {
        if (!indexPromise._map) BL.index.mapOf(rows);
        return indexPromise._map.get(String(id)) || null;
      });
    },
    search: function (q, opts) {
      opts = opts || {};
      var terms = String(q || '').toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter(Boolean);
      return BL.index.load().then(function (rows) {
        if (!terms.length) return [];
        var out = [];
        for (var i = 0; i < rows.length; i++) {
          var r = rows[i], ok = true;
          for (var j = 0; j < terms.length; j++) {
            if (r._n.indexOf(terms[j]) === -1) { ok = false; break; }
          }
          if (ok) out.push(r);
          if (out.length >= (opts.limit || 200)) break;
        }
        return out;
      });
    },
  };

  /* --------------------------------------------------------------- 购物车 */
  var CART_KEY = 'bl_cart';
  BL.cart = {
    items: function () { return store.get(CART_KEY, []); },
    save: function (items) { store.set(CART_KEY, items); BL.cart.emit(); },
    add: function (p, qty) {
      qty = Math.max(1, Number(qty) || 1);
      var items = BL.cart.items();
      var hit = items.find(function (x) { return x.id === p.id; });
      if (hit) hit.qty += qty;
      else items.push({
        id: p.id, slug: p.slug || BL.slug(p.name), name: p.name,
        price: p.price, list: p.list || p.price, img: p.img, qty: qty,
        brand: p.brand || '', mid: p.mid || '',
      });
      BL.cart.save(items);
      BL.pixel && BL.pixel.addToCart(p, qty);
      return items;
    },
    setQty: function (id, qty) {
      var items = BL.cart.items();
      var it = items.find(function (x) { return x.id === id; });
      if (!it) return;
      it.qty = Math.max(1, Math.min(99, Number(qty) || 1));
      BL.cart.save(items);
    },
    remove: function (id) {
      BL.cart.save(BL.cart.items().filter(function (x) { return x.id !== id; }));
    },
    clear: function () { BL.cart.save([]); },
    count: function () { return BL.cart.items().reduce(function (n, x) { return n + x.qty; }, 0); },
    subtotal: function () { return BL.cart.items().reduce(function (n, x) { return n + x.price * x.qty; }, 0); },
    savings: function () {
      return BL.cart.items().reduce(function (n, x) { return n + Math.max(0, (x.list || x.price) - x.price) * x.qty; }, 0);
    },
    emit: function () {
      window.dispatchEvent(new CustomEvent('cart:change', { detail: { count: BL.cart.count() } }));
      paintCartCount();
    },
  };

  function paintCartCount() {
    var n = BL.cart.count();
    document.querySelectorAll('[data-cart-count]').forEach(function (el) {
      el.textContent = n > 99 ? '99+' : String(n);
      el.style.display = n ? '' : 'none';
    });
  }

  /* ----------------------------------------------------------------- 会员 */
  BL.auth = {
    me: function () {
      try { return JSON.parse(decodeURIComponent(BL.cookie.get('bl_user') || '')) || null; } catch (e) { return null; }
    },
    isLogged: function () { return !!BL.auth.me(); },
    login: function (email, password) {
      return fetch('/api/customer/login', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: email, password: password }),
      }).then(function (r) { return r.json(); });
    },
    register: function (payload) {
      return fetch('/api/customer/register', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      }).then(function (r) { return r.json(); });
    },
    logout: function () {
      return fetch('/api/customer/logout', { method: 'POST' }).then(function () { location.href = '/'; });
    },
  };

  /* --------------------------------------------------------------- 提示条 */
  var toastEl;
  BL.toast = function (msg, ms) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(function () { toastEl.classList.remove('show'); }, ms || 2200);
  };

  /* ------------------------------------------------------------- 图标 SVG */
  BL.icon = {
    search: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    cart: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.6"/><circle cx="18" cy="20" r="1.6"/><path d="M2 3h3l2.4 12.2a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 2-1.6L22 7H6"/></svg>',
    bell: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>',
    grid: '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    check: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
    heart: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/></svg>',
    chev: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>',
    home: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5V21H3z"/></svg>',
    user: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg>',
    store: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/></svg>',
    bonus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="8" width="18" height="13" rx="2"/><path d="M3 12h18M12 8v13"/><path d="M12 8S9.5 3 7.5 4.5 9 8 12 8zM12 8s2.5-5 4.5-3.5S15 8 12 8z"/></svg>',
    bag: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 8h12l-1 12H7L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
    order: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
  };

  /* --------------------------------------------------------------- 头部 */
  function userArea() {
    var me = BL.auth.me();
    if (me) {
      var init = (me.name || me.email || 'B').trim().charAt(0).toUpperCase();
      return '<a class="header-user" href="/account"><span class="av">' + esc(init) + '</span><span>' + esc((me.name || 'Akun').split(' ')[0]) + '</span></a>';
    }
    return '<a class="btn-auth" href="/login">Masuk</a><a class="btn-auth solid" href="/register">Daftar</a>' +
      '<a class="m-login" href="/login"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/></svg>Masuk</a>';
  }

  function headerHtml() {
    return '' +
      '<div class="topbar"><div class="wrap">' +
      '<a href="/policy?slug=about">Download Aplikasi Blibli</a><span class="sep"></span>' +
      '<a href="/policy?slug=faq">BilibiCare</a><span class="sep"></span>' +
      '<a href="/policy?slug=seller">Jual di Blibli</a><span class="sep"></span>' +
      '<a href="/policy?slug=tiket">Blibli Tiket Rewards</a><span class="sep"></span>' +
      '<a href="/account#orders">Cek daftar pesanan</a>' +
      '</div></div>' +
      '<div class="wrap header-main">' +
      '<a class="logo" href="/" aria-label="Blibli"><img src="/assets/logo-blibli.svg" alt="Blibli"></a>' +
      '<button class="m-scan" type="button" aria-label="Cari dengan gambar">' +
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 8V6a2 2 0 0 1 2-2h2M20 8V6a2 2 0 0 0-2-2h-2M4 16v2a2 2 0 0 0 2 2h2M20 16v2a2 2 0 0 1-2 2h-2"/><circle cx="12" cy="12" r="3.4"/></svg>' +
      '</button>' +
      '<div class="search"><form action="/search" method="get" role="search">' +
      '<input id="q" name="q" type="search" autocomplete="off" placeholder="Cari brand, produk, atau seller" aria-label="Cari produk">' +
      '<button class="go" type="submit" aria-label="Cari">' + BL.icon.search + '</button>' +
      '</form><div class="search-sug" id="sug" hidden></div></div>' +
      '<div class="header-actions">' +
      '<a class="icon-btn cart" href="/cart" aria-label="Keranjang">' + BL.icon.cart + '<span class="cart-count" data-cart-count>0</span></a>' +
      '<button class="icon-btn bell" type="button" aria-label="Notifikasi">' + BL.icon.bell + '<span class="dot"></span></button>' +
      userArea() +
      '</div></div>' +
      '<div class="wrap header-nav">' +
      '<a class="nav-cat" href="/catalog" id="nav-cat">' + BL.icon.grid + ' Kategori</a>' +
      '<div class="links">' +
      '<a href="/catalog">Exclusive Merchandise</a><a href="/catalog">Blibli Histeria 12.12</a>' +
      '<a href="/catalog">Flash Sale</a><a href="/catalog">Blibli Tiket</a>' +
      '</div>' +
      '<div class="right"><a href="/account">Tambah alamat biar belanja lebih asyik ' + BL.icon.chev + '</a></div>' +
      '</div>' +
      '<div class="m-address"><a href="/account">Tambah alamat biar belanja lebih asyik.' + BL.icon.chev + '</a></div>' +
      '<div class="mega" id="mega"><div class="wrap mega-inner"><nav class="mega-roots" id="mega-roots"></nav><div class="mega-panels" id="mega-panels"></div></div></div>';
  }

  function footerHtml() {
    var col = function (title, links) {
      return '<div><h5>' + esc(title) + '</h5>' + links.map(function (l) {
        return '<a href="' + esc(l[1]) + '">' + esc(l[0]) + '</a>';
      }).join('') + '</div>';
    };
    return '' +
      '<div class="wrap footer-brand"><img src="/assets/logo-blibli.svg" alt="Blibli"><span>Toko online dengan sensasi belanja ala mall.</span></div>' +
      '<div class="wrap footer-cols">' +
      col('Bantuan', [['Telepon 0804-1-871-871', '/policy?slug=contact'], ['Email customer.care@blibli.com', '/policy?slug=contact'], ['Halaman Bantuan', '/policy?slug=faq'], ['BilibiCare', '/policy?slug=faq'], ['Whatsapp 0853-1111-1010', '/policy?slug=contact']]) +
      col('Info Blibli', [['Tentang Blibli', '/policy?slug=about'], ['Siaran Pers', '/policy?slug=about'], ['Kabar Terbaru', '/policy?slug=about'], ['Karir', '/policy?slug=about'], ['Ketentuan & Kebijakan Privasi', '/policy?slug=terms'], ['Hak Kekayaan Intelektual', '/policy?slug=terms'], ['Blibli Tiket Action', '/policy?slug=about']]) +
      col('Kerja Sama', [['Affiliate Program', '/policy?slug=seller'], ['Jual di Blibli', '/policy?slug=seller'], ['B2B Program', '/policy?slug=seller']]) +
      '<div><h5>Download Aplikasi</h5><a href="/policy?slug=about">Google Play</a><a href="/policy?slug=about">App Store</a><a href="/policy?slug=about">AppGallery</a>' +
      '<div class="grp"><h5>Ikuti Kami</h5><a href="/policy?slug=about">Facebook · Instagram · X · YouTube</a></div></div>' +
      '</div>' +
      '<div class="wrap footer-acc">' +
      '<details><summary>Keamanan Belanja</summary><div class="in">Blibli menjamin setiap transaksi diproses dengan standar keamanan PCI-DSS, verifikasi penjual, dan garansi uang kembali.</div></details>' +
      '<details><summary>Metode Pembayaran</summary><div class="in">Kartu Kredit/Debit (Visa, Mastercard, JCB, American Express), Blibli Paylater, Virtual Account (BCA, Mandiri, BNI, BRI, Permata), e-wallet (OVO, GoPay, DANA, ShopeePay), dan Cicilan 0%.</div></details>' +
      '<details><summary>Jasa Pengiriman</summary><div class="in">Blibli Express, JNE, J&amp;T, SiCepat, AnterAja, Ninja Xpress, Pos Indonesia, ID Express, SAP Express — termasuk layanan 2 jam sampai untuk area tertentu.</div></details>' +
      '<details><summary>Jasa Pengembalian</summary><div class="in">Retur gratis 15 hari untuk produk yang memenuhi syarat. Ajukan lewat menu Pesanan di akun kamu.</div></details>' +
      '</div>' +
      '<div class="wrap footer-seo">' +
      '<h4>Blibli, Toko Online &amp; Aplikasi Online Shop Terbaik, Terlengkap &amp; Terpercaya di Indonesia</h4>' +
      '<p>Blibli menghadirkan pengalaman belanja online yang aman, nyaman, dan terpercaya: produk 100% original, garansi resmi, gratis pengembalian, jaminan tepat waktu, serta gratis perlindungan lengkap untuk setiap pesanan.</p>' +
      '</div>' +
      '<div class="wrap footer-bottom">Blibli © 2026 | Toko online dengan sensasi belanja ala mall. · <a href="/policy?slug=terms">Ketentuan</a> · <a href="/policy?slug=privacy">Kebijakan Privasi</a></div>';
  }

  function mobileTab() {
    var p = location.pathname;
    var on = function (x) { return p === x ? ' class="on"' : ''; };
    return '<nav class="mtab">' +
      '<a href="/"' + on('/') + '>' + BL.icon.home + '<span>Beranda</span></a>' +
      '<a href="/catalog">' + BL.icon.bonus + '<span>Blibli Bonus</span></a>' +
      '<a href="/cart"><span class="b">' + BL.icon.bag + '<span class="cnt" data-cart-count style="display:none">0</span></span><span>Bag</span></a>' +
      '<a href="/account#orders">' + BL.icon.order + '<span>Daftar pesanan</span></a>' +
      '<a href="/account"' + on('/account') + '>' + BL.icon.user + '<span>Akun</span></a>' +
      '</nav>';
  }

  function paintMega(cats) {
    var rootsEl = document.getElementById('mega-roots');
    var panelsEl = document.getElementById('mega-panels');
    if (!rootsEl) return;
    var roots = (cats.roots || []).slice(0, 20);
    var urlOf = function (n) { return BL.url.cat(n.code, n.alias, n.level || 2); };
    rootsEl.innerHTML = roots.map(function (r, i) {
      return '<a href="' + urlOf(r) + '" data-i="' + i + '">' + esc(r.name) + '</a>';
    }).join('');
    panelsEl.innerHTML = roots.map(function (r, i) {
      var kids = (r.children || []).slice(0, 60);
      return '<div class="mega-panel' + (i === 0 ? ' on' : '') + '" data-i="' + i + '">' +
        '<h4>' + esc(r.name) + '</h4><div class="mega-cols">' +
        kids.map(function (k) { return '<a href="' + urlOf(k) + '">' + esc(k.name) + '</a>'; }).join('') +
        '</div></div>';
    }).join('');
    rootsEl.addEventListener('mouseover', function (e) {
      var a = e.target.closest('a[data-i]');
      if (!a) return;
      var i = a.getAttribute('data-i');
      rootsEl.querySelectorAll('a').forEach(function (x) { x.classList.toggle('on', x === a); });
      panelsEl.querySelectorAll('.mega-panel').forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-i') === i); });
    });
  }

  function bindHeader() {
    var mega = document.getElementById('mega');
    var navCat = document.getElementById('nav-cat');
    if (navCat && mega) {
      navCat.addEventListener('mouseenter', function () { mega.classList.add('open'); });
      if (mega.parentElement) {
        mega.parentElement.addEventListener('mouseleave', function () { mega.classList.remove('open'); });
      }
      navCat.addEventListener('click', function (e) {
        if (window.innerWidth > 900) { e.preventDefault(); mega.classList.toggle('open'); }
      });
    }
    var input = document.getElementById('q');
    var sug = document.getElementById('sug');
    if (input && sug) {
      var run = BL.debounce(function () {
        var q = input.value.trim();
        if (q.length < 2) { sug.hidden = true; return; }
        BL.index.search(q, { limit: 6 }).then(function (rows) {
          if (!rows.length) { sug.hidden = true; return; }
          sug.innerHTML = '<div class="h">Saran pencarian</div>' + rows.map(function (r) {
            return '<a href="' + BL.url.product(r) + '"><img src="' + esc(BL.img.medium(r.img)) + '" alt="" loading="lazy" onerror="BL.img.onError(this)"><span>' + esc(r.name) + '</span><span class="p">' + BL.fmt.rp(r.price) + '</span></a>';
          }).join('');
          sug.hidden = false;
        }).catch(function () { sug.hidden = true; });
      }, 180);
      input.addEventListener('input', run);
      input.addEventListener('focus', function () { if (input.value.trim().length >= 2 && sug.innerHTML) sug.hidden = false; });
      document.addEventListener('click', function (e) {
        if (!e.target.closest('.search')) sug.hidden = true;
      });
    }
    paintCartCount();
    if (BL.auth.isLogged()) {
      // 已登录时把「Masuk/Daftar」换成头像入口（服务端渲染的 header 里已处理）
    }
  }

  /* --------------------------------------------------------- 商品卡渲染 */
  BL.card = function (p, opts) {
    opts = opts || {};
    var disc = p.list && p.list > p.price ? Math.round((1 - p.price / p.list) * 100) : 0;
    var href = BL.url.product(p);
    var rate = p.rating ? '★ ' + Number(p.rating).toFixed(1).replace('.', ',') : '★ Baru';
    var sold = p.rc ? '<span class="sold">Terjual ' + BL.fmt.short(Math.round(p.rc * 2.2)) + '</span>' : '';
    var instal = p.price >= 500000 ? '<div class="sub">mulai ' + BL.fmt.short(Math.round(p.price / 12)) + '/bln</div>' : '<div class="sub"></div>';
    return '<a class="pcard" href="' + href + '" data-id="' + esc(p.id) + '">' +
      '<div class="thumb"><img src="' + esc(BL.img.medium(p.img)) + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async" onerror="BL.img.onError(this)">' +
      (disc ? '<span class="pdisc">' + disc + '%</span>' : '') + '</div>' +
      '<div class="name">' + esc(p.name) + '</div>' +
      '<div class="price"><b>' + BL.fmt.rp(p.price) + '</b>' + (disc ? '<s>' + BL.fmt.rp(p.list) + '</s><i class="disc">' + disc + '%</i>' : '') + '</div>' +
      instal +
      '<div class="labels">' + (p.price >= 300000 ? '<span class="lbl green">Cicilan 0%</span>' : '') + (p.tags && p.tags.indexOf('FREE_SHIPPING') !== -1 ? '<span class="lbl orange">Gratis ongkir</span>' : '') + '</div>' +
      '<div class="meta"><span class="rate">' + rate + '</span><span class="dot"></span>' + sold + '</div>' +
      (p.loc ? '<div class="loc">' + esc(p.loc) + '</div>' : '') +
      '</a>';
  };

  BL.cards = function (list, target, opts) {
    var el = typeof target === 'string' ? document.querySelector(target) : target;
    if (!el) return;
    el.innerHTML = (list || []).map(function (p) { return BL.card(p, opts); }).join('') ||
      '<div class="empty" style="grid-column:1/-1"><div class="ico">🔍</div>Tidak ada produk</div>';
  };

  BL.stars = function (rating) {
    var n = Math.round(Number(rating) || 0);
    var s = '';
    for (var i = 1; i <= 5; i++) s += i <= n ? '★' : '☆';
    return s;
  };

  /* ------------------------------------------------------------- 骨架注入 */
  BL.mount = function (opts) {
    opts = opts || {};
    var header = document.getElementById('site-header');
    if (header) {
      header.innerHTML = headerHtml();
      bindHeader();
    }
    var footer = document.getElementById('site-footer');
    if (footer) footer.innerHTML = footerHtml();
    if (window.innerWidth <= 900) {
      var t = document.createElement('div');
      t.innerHTML = mobileTab();
      document.body.appendChild(t.firstChild);
      paintCartCount();
    }
    BL.data.categories().then(paintMega).catch(function () {});
    if (opts.q) {
      var qi = document.getElementById('q');
      if (qi) qi.value = opts.q;
    }
    BL.pixel.pageView();
  };

  window.addEventListener('cart:change', paintCartCount);

  /* --------------------------------------------------------------- 像素 */
  BL.pixel = (function () {
    var cfg = BL.config;
    var loaded = false;

    function active() {
      var id = String(cfg.fbPixelId || '');
      return /^[1-9]\d{5,}$/.test(id) && !/^0+$/.test(id);
    }
    function init() {
      if (loaded || !active()) return;
      loaded = true;
      /* eslint-disable */
      !(function (f, b, e, v, n, t, s) {
        if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
        if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
        t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
      })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      /* eslint-enable */
      window.fbq('init', cfg.fbPixelId);
    }
    function track(name, params, opts) {
      init();
      if (!active() || typeof window.fbq !== 'function') return;
      if (opts && opts.eventID) window.fbq('track', name, params, { eventID: opts.eventID });
      else window.fbq('track', name, params);
    }

    /* 设备指纹（用于 Purchase 去重） */
    function fingerprint() {
      var parts = [
        navigator.userAgent, navigator.language, screen.width + 'x' + screen.height,
        window.devicePixelRatio, navigator.hardwareConcurrency || 0, new Date().getTimezoneOffset(),
      ];
      try {
        var c = document.createElement('canvas'); c.width = 120; c.height = 30;
        var g = c.getContext('2d'); g.textBaseline = 'top'; g.font = '12px Arial'; g.fillStyle = '#f60'; g.fillText('blibli', 2, 2);
        parts.push(c.toDataURL().slice(-64));
      } catch (e) {}
      return String(BL.hash(parts.join('|')));
    }
    function seenKey(orderNo) { return 'bl_px_' + fingerprint() + '_' + (orderNo || 'nop'); }
    function firedAlready(orderNo) {
      var k = seenKey(orderNo);
      try { if (localStorage.getItem(k)) return true; } catch (e) {}
      if (BL.cookie.get(k)) return true;
      return false;
    }
    function markFired(orderNo) {
      var k = seenKey(orderNo);
      try { localStorage.setItem(k, '1'); } catch (e) {}
      BL.cookie.set(k, '1', 1);
    }

    var contents = function (items) {
      return (items || []).map(function (i) {
        return { id: String(i.id), quantity: i.qty, item_price: i.price };
      });
    };

    return {
      pageView: function () { track('PageView', {}); },
      viewContent: function (p) {
        track('ViewContent', {
          content_ids: [String(p.id)], content_name: p.name, content_type: 'product',
          value: p.price, currency: cfg.currency,
        });
      },
      addToCart: function (p, qty) {
        track('AddToCart', {
          content_ids: [String(p.id)], content_name: p.name, content_type: 'product',
          contents: [{ id: String(p.id), quantity: qty || 1, item_price: p.price }],
          value: p.price * (qty || 1), currency: cfg.currency,
        });
      },
      initiateCheckout: function (items, total) {
        track('InitiateCheckout', {
          content_ids: (items || []).map(function (i) { return String(i.id); }),
          contents: contents(items), content_type: 'product',
          num_items: (items || []).reduce(function (n, i) { return n + i.qty; }, 0),
          value: total, currency: cfg.currency,
        });
      },
      /* 标准 Purchase：在「提交订单 → 验证屏弹起」那一刻打，按 单号+指纹 去重 */
      purchase: function (order) {
        order = order || {};
        if (!order.order_number) return false;
        if (firedAlready(order.order_number)) return false;
        var items = order.items || [];
        var eventID = 'purchase_' + order.order_number;
        track('Purchase', {
          value: order.total, currency: order.currency || cfg.currency,
          content_type: 'product',
          content_ids: items.map(function (i) { return String(i.id || i.name); }),
          contents: items.map(function (i) { return { id: String(i.id || i.name), quantity: i.qty, item_price: i.price }; }),
          num_items: items.reduce(function (n, i) { return n + (i.qty || 1); }, 0),
          order_id: order.order_number,
        }, { eventID: eventID });
        markFired(order.order_number);
        return true;
      },
      state: function () { return { active: active(), pixelId: cfg.fbPixelId }; },
    };
  })();

  BL.$ = function (sel, root) { return (root || document).querySelector(sel); };
  BL.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ------------------------------------------------------------------------
     兜底：任何未捕获错误都不留白屏，直接显示可读的报错信息（便于线上排查）
     ------------------------------------------------------------------------ */
  BL.showFatal = function (msg) {
    var host = document.getElementById('pdp-root') || document.getElementById('cart-root') ||
      document.getElementById('order-root') || document.querySelector('main');
    if (!host || host.getAttribute('data-fatal') === '1') return;
    host.setAttribute('data-fatal', '1');
    host.innerHTML = '<div class="empty" style="padding:48px 20px"><div class="ico">⚠️</div>' +
      '<p><b>Terjadi kesalahan saat memuat halaman ini.</b></p>' +
      '<p style="margin-top:8px;font-size:12px;color:var(--muted);word-break:break-all">' + esc(msg || '') + '</p>' +
      '<p style="margin-top:16px"><a class="btn" href="/">Ke beranda</a> ' +
      '<a class="btn ghost" href="javascript:location.reload()">Muat ulang</a></p></div>';
  };
  window.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG') return; // 图片 404 不算致命
    BL.showFatal((e.message || 'error') + (e.filename ? ' @ ' + String(e.filename).split('/').pop() + ':' + e.lineno : ''));
  }, true);
  window.addEventListener('unhandledrejection', function (e) {
    BL.showFatal((e.reason && (e.reason.message || e.reason)) || 'promise rejection');
  });
})();
