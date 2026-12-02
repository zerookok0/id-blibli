/* 首页渲染：数据全部来自 /data/home.json（构建期从真实商品/活动数据生成）
   区块顺序对齐 blibli.com 首页：轮播 → Trust → 快捷入口 → 三连 banner → Member →
   Flash sale → Lagi disuka → Special deals ×2 + XTRA → Seller favorit → Galeri promo →
   关键词 chips → 长商品流（Lihat produk lainnya） */
(function () {
  'use strict';
  var esc = BL.fmt.esc;
  BL.mount();

  /* ------------------------------------------------------------- 1. 轮播 */
  var heroIdx = 0, heroTimer = null;
  function renderHero(banners) {
    var track = BL.$('#hero-track');
    var dots = BL.$('#hero-dots');
    if (!track || !banners.length) return;
    track.innerHTML = banners.map(function (b, i) {
      return '<a class="hero-slide" href="' + esc(b.href || '/catalog') + '"><img src="' + esc(b.img) + '" alt="' + esc(b.alt || '') + '"' +
        (i === 0 ? ' fetchpriority="high" decoding="async"' : ' loading="lazy"') + ' onerror="BL.img.onError(this)"></a>';
    }).join('');
    dots.innerHTML = banners.map(function (_, i) { return '<button type="button" data-i="' + i + '" aria-label="Slide ' + (i + 1) + '"></button>'; }).join('');
    var capMid = BL.$('#cap-mid');
    function go(i) {
      heroIdx = (i + banners.length) % banners.length;
      var step = 0;
      if (track.children.length > 1) step = track.children[1].offsetLeft - track.children[0].offsetLeft;
      else if (track.children[0]) step = track.children[0].getBoundingClientRect().width;
      track.style.transform = 'translateX(' + (-heroIdx * step) + 'px)';
      BL.$$('#hero-dots button').forEach(function (b, k) { b.classList.toggle('on', k === heroIdx); });
      if (capMid) capMid.textContent = banners[heroIdx].alt || '';
    }
    dots.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-i]');
      if (b) { go(+b.getAttribute('data-i')); restart(); }
    });
    BL.$('#hero-prev').addEventListener('click', function () { go(heroIdx - 1); restart(); });
    BL.$('#hero-next').addEventListener('click', function () { go(heroIdx + 1); restart(); });
    function restart() { clearInterval(heroTimer); heroTimer = setInterval(function () { go(heroIdx + 1); }, 6000); }
    go(0);
    restart();
    var x0 = null;
    var car = BL.$('#hero');
    car.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    car.addEventListener('touchend', function (e) {
      if (x0 == null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) { go(heroIdx + (dx < 0 ? 1 : -1)); restart(); }
      x0 = null;
    }, { passive: true });
  }

  /* ------------------------------------------------------------- 2. Trust（源站用真实图标） */
  function renderTrust(items, icons) {
    BL.$('#trust').innerHTML = (items || []).map(function (t, i) {
      var ic = (icons || [])[i];
      return '<div>' + (ic
        ? '<img class="ti" src="' + esc(ic) + '" alt="" loading="lazy" onerror="BL.img.onError(this)">'
        : BL.icon.check) + '<span>' + esc(t) + '</span></div>';
    }).join('');
  }

  /* --------------------------------------------------------- 3. 快捷入口 */
  function renderQuick(quick) {
    BL.$('#quick').innerHTML = (quick || []).map(function (q) {
      return '<a href="' + esc(q.href) + '">' +
        (q.icon && /^https?:/.test(q.icon)
          ? '<img class="tile-img" src="' + esc(q.icon) + '" alt="" loading="lazy" onerror="BL.img.onError(this)">'
          : '<span class="tile">' + (q.icon || '🛍️') + '</span>') +
        '<span>' + esc(q.label) + '</span></a>';
    }).join('');
  }

  /* --------------------------------------- 4. 通栏长 banner（源站 Histeria 12.12） */
  function renderLongBanner(b) {
    var el = BL.$('#sec-promo');
    if (!el || !b || !b.img) return;
    el.innerHTML = '<a class="promo-row single" href="' + esc(b.href || '/catalog') + '">' +
      '<img class="long-banner" src="' + esc(b.img) + '" alt="' + esc(b.alt || 'Promo') + '" loading="lazy" onerror="BL.img.onError(this)">' +
      '</a>';
  }

  /* ----------------------------------------------------------- 5. Member baru */
  function renderMember(m) {
    var el = BL.$('#sec-member');
    if (!el || !m) return;
    el.innerHTML = '<div class="member-panel">' +
      '<div class="head"><h2>' + esc(m.title) + '</h2><a class="more" href="' + esc(m.more || '/register') + '">Selengkapnya</a></div>' +
      '<div class="body">' +
      '<div class="gift">' +
      (m.icon
        ? '<img class="gico" src="' + esc(m.icon) + '" alt="" loading="lazy" onerror="BL.img.onError(this)">'
        : '<span class="ico">🎁</span>') +
      '<div class="cb">' + esc(m.cashback) + '<br><b>' + esc(m.amount) + '</b></div>' +
      '<div class="code">' + esc(m.code) + ' <span>ⓘ</span></div>' +
      '<button class="btn sm ghost" type="button" id="copy-code">Salin</button>' +
      '</div>' +
      '<div class="row">' + (m.items || []).filter(function (p) { return p && p.price > 0; }).map(function (p) {
        return '<a class="mcard" href="' + BL.url.product(p) + '">' +
          '<div class="th"><img src="' + esc(BL.img.medium(p.img)) + '" alt="" loading="lazy" onerror="BL.img.onError(this)">' +
          (p.disc ? '<span class="pdisc">' + p.disc + '%</span>' : '') + '</div>' +
          '<div class="pr">' + BL.fmt.rp(p.price) + '</div>' +
          (p.list > p.price ? '<div class="st">' + BL.fmt.rp(p.list) + '</div>' : '') +
          '</a>';
      }).join('') + '</div></div></div>';
    var btn = BL.$('#copy-code');
    if (btn) btn.addEventListener('click', function () {
      try { navigator.clipboard.writeText(m.code); } catch (e) {}
      BL.toast('Kode ' + m.code + ' disalin');
    });
  }

  /* ------------------------------------------------------------ 6. Flash sale */
  function renderFlash(flash) {
    var el = BL.$('#sec-flash');
    if (!el || !flash || !flash.items || !flash.items.length) return;
    var end = flash.endsAt || Date.now() + 6 * 3600e3;
    el.innerHTML = '<div class="flash">' +
      '<div class="flash-head">' +
      '<div class="t">Flash <span class="bolt">⚡</span> sale</div>' +
      '<div class="flash-timer" id="flash-timer"><span class="clock">⏱</span><b>--</b>:<b>--</b>:<b>--</b></div>' +
      '<div class="note">' + esc(flash.note || '') + '</div>' +
      '<a class="more" href="' + esc(flash.more || '/catalog?sort=discount') + '">Lihat semua</a>' +
      '</div>' +
      '<div class="flash-body">' + flash.items.filter(function (p) { return p && p.price > 0; }).map(function (p) {
        var sold = Math.min(98, Math.max(20, p.soldPct || 40));
        return '<a class="flash-item" href="' + BL.url.product(p) + '">' +
          '<div class="th"><img src="' + esc(BL.img.medium(p.img)) + '" alt="" loading="lazy" onerror="BL.img.onError(this)">' +
          (p.disc ? '<span class="pdisc">' + p.disc + '%</span>' : '') + '</div>' +
          '<div class="pr">' + BL.fmt.rp(p.price) + '</div>' +
          '<div class="st">' + (sold > 90 ? '<span class="hot">Sisa 1 🔥</span>' : 'Beli sekarang') + '</div>' +
          '<div class="progress"><i style="width:' + sold + '%"></i></div>' +
          '</a>';
      }).join('') + '<button class="row-arrow" type="button" aria-label="Berikutnya">›</button></div></div>';

    function tick() {
      var left = Math.max(0, end - Date.now());
      var h = Math.floor(left / 3600e3), m = Math.floor(left % 3600e3 / 60e3), s = Math.floor(left % 60e3 / 1000);
      var pad = function (n) { return String(n).padStart(2, '0'); };
      var box = BL.$('#flash-timer');
      if (box) BL.$$('b', box).forEach(function (b, i) { b.textContent = [pad(h), pad(m), pad(s)][i]; });
    }
    tick();
    setInterval(tick, 1000);
    var arrow = BL.$('.row-arrow');
    if (arrow) arrow.addEventListener('click', function () {
      var body = BL.$('.flash-body');
      if (body) body.scrollBy({ left: 480, behavior: 'smooth' });
    });
  }

  /* ------------------------------------------------ 6b. 热卖专区（TOP100 · 5 折）
     折叠展示：手机端首屏 6 个，桌面 12 个；「Temukan lebih banyak」每次 +6 */
  var hotState = { items: [], shown: 0, step: 6, first: 6 };
  function isMobile() { return window.innerWidth <= 720; }

  function hotCard(x) {
    var rv = (x.rv && x.rv[0]) || null;
    var stars = '';
    var n = Math.round(Number(x.r) || 0);
    for (var i = 1; i <= 5; i++) stars += i <= n ? '★' : '☆';
    return '<div class="hot-card">' +
      '<a class="thumb" href="' + BL.url.product(x) + '">' +
      '<img src="' + esc(BL.img.medium(x.img)) + '" alt="' + esc(x.n) + '" loading="lazy" decoding="async" onerror="BL.img.onError(this)">' +
      '<span class="hot-badge">50%</span>' +
      '</a>' +
      '<a class="nm" href="' + BL.url.product(x) + '">' + esc(x.n) + '</a>' +
      '<div class="pr"><b>' + BL.fmt.rp(x.price) + '</b><s>' + BL.fmt.rp(x.src) + '</s></div>' +
      '<div class="rate"><span class="st">' + stars + '</span><b>' + (Number(x.r) || 0).toFixed(1).replace('.', ',') + '</b>' +
      '<span class="rc">' + BL.fmt.short(x.rc) + ' ulasan</span>' +
      (x.ml ? '<span class="mo">· ' + esc(x.ml.replace('Dibeli ', '')) + '</span>' : '') + '</div>' +
      (rv ? '<div class="quote"><span class="q-st">' + '★'.repeat(Math.max(1, Math.round(rv.r || 5))) + '</span>' +
        '<span class="q-t">“' + esc(rv.t) + '”</span><span class="q-u">— ' + esc(rv.u) + '</span></div>'
        : '<div class="quote empty-q">Belum ada ulasan tertulis</div>') +
      '<button class="btn sm hot-add" type="button" data-add="' + esc(x.id) + '">Tambah ke Bag</button>' +
      '</div>';
  }

  function renderHot(data) {
    var el = BL.$('#sec-hot');
    if (!el || !data || !data.items || !data.items.length) return;
    hotState.items = data.items;
    hotState.first = isMobile() ? 6 : 12;
    hotState.shown = 0;
    el.innerHTML = '<div class="section-head">' +
      '<h2>Lagi panas · diskon 50%</h2>' +
      '<span class="hot-sub">' + BL.fmt.num(data.items.length) + ' produk terlaris Blibli</span>' +
      '<a class="more" href="/catalog?sort=terlaris">Lihat semua</a></div>' +
      '<div class="hot-grid" id="hot-grid"></div>' +
      '<div class="hot-more-wrap"><button class="btn ghost" type="button" id="hot-more">Temukan lebih banyak</button></div>';
    hotAdd(hotState.first);
    var btn = BL.$('#hot-more');
    if (btn) btn.addEventListener('click', function () { hotAdd(6); });
  }

  function hotAdd(n) {
    var grid = BL.$('#hot-grid');
    if (!grid) return;
    var next = hotState.items.slice(hotState.shown, hotState.shown + n);
    hotState.shown += next.length;
    grid.insertAdjacentHTML('beforeend', next.map(hotCard).join(''));
    var btn = BL.$('#hot-more');
    if (btn) btn.style.display = hotState.shown >= hotState.items.length ? 'none' : '';
  }

  /* 热卖区加购 */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-add]');
    if (!b) return;
    var id = b.getAttribute('data-add');
    var x = hotState.items.find(function (i) { return i.id === id; });
    if (!x) return;
    BL.cart.add({
      id: x.id, name: x.n, slug: x.s, price: x.price, list: x.src,
      img: x.img, brand: x.b, mid: '',
    }, 1);
    BL.toast('Ditambahkan ke keranjang');
  });
  function renderDiscuss(d) {
    var el = BL.$('#sec-discuss');
    if (!el || !d) return;
    el.innerHTML = '<div class="discuss-panel">' +
      '<div class="section-head" style="margin-bottom:12px"><h2>' + esc(d.title || 'Lagi disuka di Blibli') + '</h2></div>' +
      '<div class="discuss-row">' + (d.items || []).map(function (p) {
        return '<a class="dcard" href="' + BL.url.product(p) + '">' +
          '<div class="th"><img src="' + esc(BL.img.medium(p.img)) + '" alt="" loading="lazy" decoding="async" onerror="BL.img.onError(this)"></div>' +
          '<div class="lbl"><span class="pct">' + (p.disc ? 'Hingga ' + p.disc + '%' : 'Harga spesial') + '</span><span class="nm">' + esc(p.name || '') + '</span></div>' +
          '</a>';
      }).join('') + '<button class="row-arrow in-panel" type="button" aria-label="Berikutnya">›</button></div></div>';
    var arrow = BL.$('#sec-discuss .row-arrow');
    if (arrow) arrow.addEventListener('click', function () {
      var row = BL.$('#sec-discuss .discuss-row');
      if (row) row.scrollBy({ left: 380, behavior: 'smooth' });
    });
  }

  /* ------------------------------ 8/9/10. Special deals ×2 + XTRA untungnya */
  function renderDeals(list) {
    var el = BL.$('#sec-deals');
    if (!el || !list || !list.length) return;
    el.innerHTML = list.map(function (sec, i) {
      return '<div class="deal-block" style="margin-top:' + (i ? '26px' : '0') + '">' +
        '<div class="section-head"><h2>' + esc(sec.title) + '</h2><a class="more" href="' + esc(sec.more || '/catalog') + '">Lihat semua</a></div>' +
        '<div class="deals-row">' +
        '<a class="promo-tile" href="' + esc(sec.more || '/catalog') + '">' +
        '<div class="pt-head"><span class="lbl">' + esc(sec.promo.label) + '</span><b>' + esc(sec.promo.amount) + '</b></div>' +
        '<div class="pt-img"><img src="' + esc(BL.img.medium(sec.promo.img)) + '" alt="" loading="lazy" onerror="BL.img.onError(this)"></div>' +
        '</a>' +
        (sec.items || []).map(function (p) { return BL.card(p); }).join('') +
        '</div></div>';
    }).join('');
  }

  /* --------------------------------------- 11. Belanja dari seller favoritmu */
  function renderSellers(s) {
    var el = BL.$('#sec-sellers');
    if (!el || !s || !s.length) return;
    el.innerHTML = '<div class="section-head"><h2>Belanja dari seller favoritmu</h2></div>' +
      '<div class="seller-row">' + s.map(function (x) {
        return '<a class="scard" href="' + BL.url.product(x) + '">' +
          '<div class="thumb"><img src="' + esc(BL.img.medium(x.img)) + '" alt="" loading="lazy" onerror="BL.img.onError(this)"></div>' +
          '<div class="brand"><span>' + esc((x.brand || 'B').charAt(0)) + '</span></div>' +
          '<div class="lbl">' + esc(x.label) + '</div></a>';
      }).join('') + '</div>';
  }

  /* --------------------------------------- 12. 页脚真实 logo 条（支付/物流/应用/品牌） */
  function renderFooterLogos(h) {
    var el = BL.$('#footer-logos');
    if (!el) return;
    var pay = h.footerLogos || [];
    var brand = h.footerBrands || [];
    var block = function (title, list) {
      if (!list.length) return '';
      return '<div class="fl-block"><h6>' + esc(title) + '</h6><div class="fl-row">' +
        list.map(function (x) {
          return '<img src="' + esc(x.src) + '" alt="' + esc(x.alt || '') + '" loading="lazy" onerror="BL.img.onError(this)">';
        }).join('') + '</div></div>';
    };
    el.innerHTML = block('Metode pembayaran', pay.slice(0, 6)) +
      block('Jasa pengiriman', pay.slice(6)) +
      block('Download aplikasi', []) +
      block('Blibli Family', brand);
  }

  /* ------------------------------------------------------ 13. 关键词 chips */
  function renderChips(list) {
    BL.$('#chips').innerHTML = (list || []).map(function (k) {
      return '<a class="chip-key" href="/search?q=' + encodeURIComponent(k) + '">' + esc(k) + '</a>';
    }).join('');
  }

  /* ------------------------------------------------------- 14. 长商品流 */
  var feedState = { items: [], shown: 0 };
  function renderFeed(items) {
    feedState.items = items || [];
    feedState.shown = 0;
    BL.$('#sec-feed').innerHTML = '<div class="grid-products" id="feed-grid"></div>';
    addFeed(48);
  }
  function addFeed(n) {
    var grid = BL.$('#feed-grid');
    if (!grid) return;
    var next = feedState.items.slice(feedState.shown, feedState.shown + n);
    feedState.shown += next.length;
    grid.insertAdjacentHTML('beforeend', next.map(function (p) { return BL.card(p); }).join(''));
    var btn = BL.$('#feed-more');
    if (btn) btn.style.display = feedState.shown >= feedState.items.length ? 'none' : '';
  }

  /* ---------------------------------------------------------------- 启动 */
  BL.data.home().then(function (h) {
    renderHero(h.banners || []);
    renderTrust(h.trust, h.trustIcons);
    renderQuick(h.quick);
    renderLongBanner(h.longBanner);
    renderMember(Object.assign({}, h.member, { icon: h.memberIcon }));
    renderFlash(h.flash);
    renderDiscuss(h.discuss);
    renderDeals(h.deals);
    renderSellers(h.sellers);
    renderFooterLogos(h);
    renderChips(h.keywords);
    renderFeed(h.feed);
    var btn = BL.$('#feed-more');
    if (btn) btn.addEventListener('click', function () { addFeed(48); });
    // 热卖专区（独立数据文件，明文 JSON，加载失败不影响其它区块）
    BL.data.json('/data/hot100.json').then(renderHot).catch(function (e) { console.error('hot100', e); });
  }).catch(function (e) {
    console.error('home data', e);
    BL.$('#sec-feed').innerHTML = '<div class="empty"><div class="ico">⚠️</div>Gagal memuat data. Jalankan <code>node scripts/parse.mjs</code> lalu <code>node scripts/build.mjs</code>.</div>';
  });
})();
