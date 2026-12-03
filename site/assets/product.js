/* ==========================================================================
   Blibli clone · 商品详情页（PDP）— /p/<id>（也兼容 ?id=）
   数据：BL.index.byId(id)（卡片，必有）+ BL.data.pd(id)（详情增强，可能为 null）
   详情字段一律逐项兜底，任何缺失/请求失败都有 UI，不白屏。
   ========================================================================== */
(function () {
  'use strict';

  var esc = BL.fmt.esc;
  var PH = '/assets/placeholder.svg';

  var elRoot = document.getElementById('pdp-root');
  var elCrumb = document.getElementById('pdp-crumb');
  var elSticky = document.getElementById('sticky-buy');

  var state = { card: null, detail: null, m: null, qty: 1 };

  /* ------------------------------------------------------------ 0. 路由取 id */
  /* 支持源站的三种形态：
     /p/<slug>/ps--<productSku>
     /p/<slug>/is--<itemSku>
     /p/<id>  或  /p/<slug>/<id>  */
  function resolveId() {
    var q = '';
    try { q = String(BL.qs('id', '') || '').trim(); } catch (e) {}
    if (q) return q;
    var path = '';
    try { path = decodeURIComponent(location.pathname || ''); } catch (e) { path = location.pathname || ''; }
    var segs = path.split('/').filter(Boolean);
    if (!segs.length) return '';
    var last = segs[segs.length - 1];
    var m = last.match(/^(?:ps|is)--(.+)$/i);   // 源站形态
    if (m) return m[1];
    if (segs.length >= 2 && (segs[segs.length - 2] === 'p' || segs[segs.length - 2] === 'product')) return last;
    if (segs[0] === 'p' && segs[1]) return segs[1]; // /p/<id>/...
    return last;
  }

  var ID = resolveId();

  /* ------------------------------------------------------------- 1. 小工具 */
  function arr(v) { return Array.isArray(v) ? v : []; }
  function txt(v, dflt) {
    var s = v == null ? '' : String(v).trim();
    return s || (dflt == null ? '' : dflt);
  }
  function num(v, dflt) {
    var n = Number(v);
    return isFinite(n) && n > 0 ? n : (dflt || 0);
  }
  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
  function stars(r) { return BL.stars(r); }

  /* 固定雅加达门店兜底（detail.pickup 缺失时用） */
  var FALLBACK_PICKUP = [
    { name: 'Blibli Store Jakarta Barat', addr: 'Jl. Letjen S. Parman No. 28, Grogol, Jakarta Barat', distance: '2,4 km', stock: 'Stok tersedia' },
    { name: 'Blibli Store Jakarta Pusat', addr: 'Jl. M.H. Thamrin No. 9, Menteng, Jakarta Pusat', distance: '5,1 km', stock: 'Stok tersedia' },
    { name: 'Blibli Store Jakarta Selatan', addr: 'Jl. TB Simatupang No. 22, Cilandak, Jakarta Selatan', distance: '8,7 km', stock: 'Stok tersedia' },
  ];

  /* 类目 code → 名称（取不到就用 code 本身） */
  var catMapPromise = BL.data.categories().then(function (c) {
    var map = new Map();
    // 值升级为 {name, alias, level}，供面包屑生成 /cN/<alias>/<code>
    function put(code, name, alias, level) {
      if (!code) return;
      var key = String(code);
      var prev = map.get(key);
      map.set(key, {
        name: txt(name, (prev && prev.name) || key),
        alias: alias || (prev && prev.alias) || '',
        level: Number(level) || (prev && prev.level) || 0,
      });
    }
    arr(c && c.flat).forEach(function (x) { if (x) put(x.code, x.name, x.alias, x.level); });
    arr(c && c.cats).forEach(function (x) { if (x) put(x.code, x.name, x.alias, x.level); });
    (function walk(list, lv) {
      arr(list).forEach(function (n) { if (!n) return; put(n.code, n.name, n.alias, n.level || lv); walk(n.children, (lv || 1) + 1); });
    })(c && c.roots, 1);
    return map;
  }).catch(function () { return new Map(); });

  /* ------------------------------------------------------------- 2. 归一化 */
  function normGallery(detail, card) {
    var g = arr(detail && detail.gallery).filter(function (u) { return typeof u === 'string' && u.trim(); });
    if (!g.length && card && card.img) g = [card.img];
    if (!g.length) g = [PH];
    return g.slice(0, 8);
  }

  function normSpecs(detail) {
    return arr(detail && detail.specs).filter(function (s) { return s && (s.k != null || s.v != null); })
      .map(function (s) { return { k: txt(s.k, 'Spesifikasi'), v: txt(s.v, '—') }; })
      .filter(function (s) { return s.v !== '—' || s.k !== 'Spesifikasi'; });
  }

  function normPickup(detail) {
    var out = arr(detail && detail.pickup).filter(Boolean).map(function (p) {
      return {
        name: txt(p.name || p.store || p.merchant, 'Blibli Store'),
        addr: txt(p.addr || p.address || p.location, 'Jakarta'),
        distance: txt(p.distance || p.dist, ''),
        stock: txt(p.stock, 'Stok tersedia'),
      };
    }).slice(0, 4);
    /* detail.pickup 缺失（或空）时用固定雅加达门店兜底 */
    return out.length ? out : FALLBACK_PICKUP.slice();
  }

  function normReviews(detail) {
    return arr(detail && detail.reviews).filter(Boolean).map(function (r) {
      var imgs = arr(r.imgs || r.images).filter(function (u) { return typeof u === 'string' && u; });
      // 构建数据用短键 {u,r,d,t,imgs,h}；这里同时兼容长键
      return {
        user: txt(r.user || r.name || r.u, 'Pembeli Blibli'),
        rating: clamp(Math.round(Number(r.rating || r.r) || 0), 0, 5),
        date: r.date || r.createdAt || r.d || '',
        text: txt(r.text || r.comment || r.t, ''),
        imgs: imgs.slice(0, 4),
        helpful: Math.max(0, Math.round(Number(r.helpful || r.h) || 0)),
      };
    }).filter(function (r) { return r.text || r.imgs.length; }).slice(0, 20);
  }

  /* 评分分布：由 card.rating / rc 估算（仅聚合，不编造评论内容） */
  /* 评分分布：优先用原站真实分布（detail.review.counts），没有才按评分估算 */
  function distOf(rating, rc, real) {
    if (real && (real['5'] || real['4'] || real['3'] || real['2'] || real['1'])) {
      var total = 0;
      var list = [];
      for (var s = 5; s >= 1; s--) {
        var c = Number(real[String(s)] || 0);
        total += c;
        list.push({ star: s, count: c, pct: 0 });
      }
      total = total || rc || 1;
      return list.map(function (x) { x.pct = Math.round((x.count / total) * 100); return x; });
    }
    var w;
    if (rating >= 4.7) w = [0.82, 0.11, 0.04, 0.02, 0.01];
    else if (rating >= 4.3) w = [0.70, 0.19, 0.06, 0.03, 0.02];
    else if (rating >= 3.8) w = [0.55, 0.25, 0.10, 0.06, 0.04];
    else if (rating > 0) w = [0.40, 0.28, 0.16, 0.09, 0.07];
    else w = [0.20, 0.20, 0.20, 0.20, 0.20];
    var counts = w.map(function (x) { return Math.round(rc * x); });
    var sum = counts.reduce(function (a, b) { return a + b; }, 0);
    counts[0] = Math.max(0, counts[0] + (rc - sum));
    return counts.map(function (c, i) {
      return { star: 5 - i, count: c, pct: rc ? Math.round((c / rc) * 100) : 0 };
    });
  }

  function descParas(detail, m) {
    var raw = txt(detail && detail.desc, '');
    var parts = raw ? raw.split(/\r?\n+/).map(function (s) { return s.trim(); }).filter(Boolean) : [];
    if (!parts.length) {
      parts = [
        m.name + ' dari ' + (m.brand || 'seller resmi') + ' hadir sebagai pilihan tepat untuk kebutuhan harianmu. Produk 100% original, garansi resmi, dan sudah melewati kurasi Blibli sebelum dikirim ke tanganmu.',
        'Setiap pesanan dikemas aman dan dikirim oleh Blibli Express atau mitra logistik terpercaya, dengan opsi pengiriman reguler sampai 2 jam sampai untuk area tertentu. Pembayaran fleksibel: transfer bank, virtual account, e-wallet, kartu kredit, hingga cicilan 0%.',
        'Masih ragu? Nikmati gratis pengembalian 15 hari dan jaminan uang kembali bila produk tidak sesuai. Belanja aman, pasti ori, hanya di Blibli.',
      ];
    }
    return parts.slice(0, 8);
  }

  function highlightsOf(m) {
    var out = [];
    m.specs.slice(0, 2).forEach(function (s) { out.push(s.k + ': ' + s.v); });
    if (m.brand) out.push('Brand resmi ' + m.brand + ', 100% original');
    out.push('Produk 100% original, garansi resmi');
    out.push('Gratis pengembalian 15 hari');
    out.push('Dikirim dari ' + (m.loc || 'Jakarta') + ' oleh seller terverifikasi');
    return out.slice(0, 4);
  }

  function buildModel(card, detail, catMap) {
    var d = detail || {};
    var price = num(card.price, 0);
    var list = num(card.list, 0);
    if (list <= price) list = 0;
    var disc = list > 0 && price > 0 ? Math.round((1 - price / list) * 100) : 0;
    var rating = clamp(Number(card.rating) || 0, 0, 5);
    var rc = Math.max(0, Math.round(Number(card.rc) || 0));
    var cats = arr(card.cats).map(String).filter(Boolean);
    var catCode = cats[0] || '';
    var merchant = d.merchant || {};
    var mName = txt(merchant.name, card.mid ? 'Toko ' + card.mid : (card.brand ? 'Toko ' + card.brand : 'Toko Blibli Official'));
    var loc = txt(merchant.location || card.loc, 'Jakarta');
    var stockRaw = d.stock;
    var stockTxt = (typeof stockRaw === 'number' && stockRaw > 0)
      ? 'Stok tersedia: ' + BL.fmt.num(stockRaw)
      : (typeof stockRaw === 'string' && stockRaw.trim() ? stockRaw.trim() : 'Stok tersedia');

    /* 变体：只用源站真实数据（detail.options 里的 item SKU + 各自价格）
       itemCount 是「卖家报价条数」，不是规格数，绝不能拿来编造 1pcs/5pcs */
    var opts = arr(d && d.options).filter(function (o) { return o && o.value; });
    var variants = opts.map(function (o) {
      return {
        id: o.id,
        label: String(o.value),
        available: o.available !== false,
        selected: !!o.selected,
        price: Number(o.price) || 0,
      };
    });
    var offerCount = Number(d && d.itemCount) || Number(card.vars) || 0;

    var m = {
      id: card.id,
      name: txt(card.name, 'Produk Blibli'),
      brand: txt(card.brand, ''),
      cats: cats,
      catCode: catCode,
      catAlias: (catCode && catMap && catMap.get(catCode) && catMap.get(catCode).alias) || '',
      catLevel: (catCode && catMap && catMap.get(catCode) && catMap.get(catCode).level) || 2,
      catName: (function () {
        var info = catCode ? catMap && catMap.get(catCode) : null;
        var n = info ? txt(info.name, catCode) : '';
        // 类目名缺失或仍是一串 code（如 SE-1000312）时，回落到商品所属一级类目名
        if (!n || /^[A-Z0-9]{2,4}-\d+$/.test(n)) n = txt(card.rootName, '') || n;
        if (!n || /^[A-Z0-9]{2,4}-\d+$/.test(n)) n = 'Kategori';
        return n;
      })(),
      price: price,
      list: list,
      disc: disc,
      rating: rating,
      rc: rc,
      sold: rc ? Math.max(rc, Math.round(rc * 2.2)) : 0,
      loc: loc,
      gallery: normGallery(d, card),
      specs: normSpecs(d),
      pickup: normPickup(d),
      reviews: normReviews(d),
      dist: distOf(rating, rc, d && d.review && d.review.counts),
      merchantName: mName,
      merchantCode: txt(merchant.code || card.mid, ''),
      merchantRating: num(merchant.rating, rating),
      merchantInitial: (mName.replace(/^Toko\s+/i, '').charAt(0) || 'B').toUpperCase(),
      stockTxt: stockTxt,
      variants: variants,
      hasVariantPrices: variants.some(function (v) { return v.price > 0; }),
      offerCount: offerCount,
    };
    m.highlights = highlightsOf(m);
    m.descParas = descParas(d, m);
    return m;
  }

  /* -------------------------------------------------------------- 3. 片段 */
  var SVG = {
    wa: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 20zm4.5-5.7c-.2-.1-1.4-.7-1.6-.8s-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a6.5 6.5 0 0 1-3.2-2.8c-.1-.2 0-.4.1-.5l.5-.6c.1-.2.1-.3 0-.5l-.7-1.7c-.2-.4-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.4-.3.3-.9 1-.9 2.3s1 2.7 1.1 2.9c.1.2 1.9 3 4.7 4.1 2.3.9 2.8.7 3.3.7.5-.1 1.5-.6 1.7-1.2s.2-1.1.2-1.2c0-.1-.2-.2-.5-.3z"/></svg>',
    fb: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M14 9h3V6h-3c-2.2 0-4 1.8-4 4v2H8v3h2v7h3v-7h3l1-3h-4v-2c0-.6.4-1 1-1z"/></svg>',
    link: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"/></svg>',
    back: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>',
    chat: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H8l-5 3 1.5-4.5A8 8 0 1 1 21 12z"/></svg>',
    truck: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/></svg>',
  };

  function crumbHtml(m) {
    var h = '<a href="/">Home</a>';
    if (m.catCode) {
      h += '<span class="sep">›</span><a href="' + BL.url.cat(m.catCode, m.catAlias, m.catLevel) + '">' + esc(m.catName || m.catCode) + '</a>';
    }
    var nm = m.name.length > 64 ? m.name.slice(0, 64) + '…' : m.name;
    h += '<span class="sep">›</span><span>' + esc(nm) + '</span>';
    return h;
  }

  function galleryHtml(m) {
    var main = m.gallery[0];
    var thumbs = m.gallery.map(function (u, i) {
      return '<button type="button" class="' + (i === 0 ? 'on' : '') + '" data-i="' + i + '" aria-label="Gambar ' + (i + 1) + '">' +
        '<img src="' + esc(BL.img.medium(u)) + '" alt="' + esc(m.name) + ' gambar ' + (i + 1) + '" loading="lazy" onerror="BL.img.onError(this)"></button>';
    }).join('');
    var url = location.href;
    return '<div class="gallery">' +
      '<a class="m-back" href="javascript:history.back()" aria-label="Kembali">' + SVG.back + '</a>' +
      '<div class="main"><img id="pdp-main-img" src="' + esc(BL.img.full(main) || PH) + '" alt="' + esc(m.name) + '">' +
      '<span class="m-count" id="pdp-count">1/' + m.gallery.length + '</span></div>' +
      (m.gallery.length > 1 ? '<div class="thumbs" id="pdp-thumbs">' + thumbs + '</div>' : '') +
      '<div class="share"><span>Bagikan</span>' +
      '<a href="https://wa.me/?text=' + encodeURIComponent(m.name + ' ' + url) + '" target="_blank" rel="noopener nofollow" aria-label="Bagikan ke WhatsApp">' + SVG.wa + '</a>' +
      '<a href="https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url) + '" target="_blank" rel="noopener nofollow" aria-label="Bagikan ke Facebook">' + SVG.fb + '</a>' +
      '<a href="#" id="pdp-copy" data-url="' + esc(url) + '" aria-label="Salin tautan">' + SVG.link + '</a>' +
      '</div>' +
      '</div>';
  }

  function midHtml(m) {
    var h = '<div class="pdp-mid">';
    h += '<h1 class="pdp-title">' + esc(m.name) + '</h1>';
    h += mobileTrustHtml(m);
    h += '<div class="pdp-ratingpill" role="button" tabindex="0" id="pdp-ratingpill">' +
      '<span class="rp-star">★</span><b>' + m.rating.toFixed(1).replace('.', ',') + '</b>' +
      '<span class="rp-count">(' + BL.fmt.short(m.rc) + ')</span></div>';
    h += '<button type="button" class="pdp-ship" id="pdp-ship">' + SVG.truck +
      '<span>Pilih lokasi untuk cek pengiriman yang tersedia</span><i>›</i></button>';

    h += '<div class="pdp-price"><span class="cur">Rp</span>' + BL.fmt.num(m.price) + '</div>';
    h += '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:6px">' +
      (m.list ? '<s style="color:var(--muted-2);font-size:13px">' + BL.fmt.rp(m.list) + '</s>' : '') +
      (m.disc ? '<span class="badge" style="background:var(--red);color:#fff;font-weight:800;font-size:11px;padding:2px 7px">-' + m.disc + '%</span>' : '') +
      (m.disc ? '<span style="font-size:11.5px;color:var(--green);font-weight:700">Hemat ' + BL.fmt.rp(m.list - m.price) + '</span>' : '') +
      '</div>';

    var sub = ['<span style="color:#f5a623;letter-spacing:1px">' + stars(m.rating) + '</span>'];
    sub.push('<b style="color:var(--ink);font-size:12.5px">' + m.rating.toFixed(1) + '</b>');
    sub.push('<span>' + BL.fmt.num(m.rc) + ' ulasan</span>');
    if (m.sold) sub.push('<span class="sep">·</span><span>Terjual ' + BL.fmt.num(m.sold) + '</span>');
    h += '<div class="pdp-sub">' + sub.join('') + '</div>';

    var chips = [];
    chips.push('<span class="chip blue">' + BL.icon.check + ' Rating seller ' + (m.merchantRating ? m.merchantRating.toFixed(1) : '5.0') + '</span>');
    chips.push('<a class="chip hot" href="/catalog?sort=terlaris">' + BL.icon.check + ' Cek yang terlaris</a>');
    chips.push('<span class="chip">' + BL.icon.check + ' Pasti Original</span>');
    chips.push('<span class="chip">' + BL.icon.check + ' Gratis ongkir</span>');
    h += '<div class="chip-row">' + chips.join('') + '</div>';

    h += '<div class="highlight"><h5>Highlight singkat</h5><ul>' +
      m.highlights.map(function (t) { return '<li>' + BL.icon.check + '<span>' + esc(t) + '</span></li>'; }).join('') +
      '</ul></div>';

    /* 变体：仅当源站给出真实选项（且带各自价格）时才渲染可切换的 chip */
    if (m.variants.length > 1 && m.hasVariantPrices) {
      h += '<div class="opt-block"><h5>Variasi</h5><div class="opt-list" id="pdp-opts">' +
        m.variants.map(function (v, i) {
          return '<button type="button" class="opt' + (v.selected || (!m.variants.some(function (x) { return x.selected; }) && i === 0) ? ' on' : '') +
            '"' + (v.available ? '' : ' disabled') + ' data-i="' + i + '" data-price="' + (v.price || '') + '">' +
            esc(v.label) + (v.available ? '' : ' · habis') + '</button>';
        }).join('') + '</div></div>';
    } else if (m.variants.length > 1) {
      // 有多个变体但拿不到各变体价格：只做说明，不给可点的假选项
      h += '<div class="opt-block"><h5>Variasi</h5>' +
        '<div class="variant-note">' + m.variants.length + ' variasi tersedia (' +
        esc(m.variants.map(function (v) { return v.label; }).slice(0, 4).join(', ')) +
        (m.variants.length > 4 ? ', …' : '') + ') · harga tiap variasi berbeda, cek di halaman seller</div></div>';
    } else if (m.offerCount > 1) {
      // itemCount = 卖家报价条数，不是规格数
      h += '<div class="opt-block"><h5>Penawaran</h5>' +
        '<div class="variant-note">' + esc(String(m.offerCount)) + ' penawaran dari seller berbeda · harga bisa berbeda per seller</div></div>';
    }

    /* 源站：优惠券区块（手机端在变体下方） */
    h += '<div class="opt-block voucher-block">' +
      '<div class="vb-head"><h5>Pakai voucher biar hemat</h5><a href="/policy?slug=payment">Lihat semua</a></div>' +
      '<div class="vb-card"><span class="vb-ico">🎟️</span><div><b>Cashback 3% (dapat 500.000 poin)</b>' +
      '<small>Min. transaksi Rp1.000.000 · <span>Info</span></small></div></div>' +
      '</div>';

    h += '<div class="opt-block"><h5>Jumlah</h5>' +
      '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">' +
      '<div class="qty" id="pdp-qty-box">' +
      '<button type="button" data-step="-1" aria-label="Kurangi jumlah">−</button>' +
      '<input id="pdp-qty" type="text" inputmode="numeric" value="1" aria-label="Jumlah pembelian">' +
      '<button type="button" data-step="1" aria-label="Tambah jumlah">+</button>' +
      '</div>' +
      '<span style="font-size:11.5px;color:var(--muted)">' + esc(m.stockTxt) + '</span>' +
      '</div></div>';

    h += '<div class="pdp-actions" id="pdp-actions">' +
      '<button type="button" class="btn" id="btn-add">' + BL.icon.cart + ' Tambah ke Keranjang</button>' +
      '<button type="button" class="btn ghost" id="btn-buy">Beli Sekarang</button>' +
      '</div>';

    h += '</div>';
    return h;
  }

  function sideHtml(m) {
    var h = '<div class="side">';
    h += '<div class="seller-card">' +
      '<div class="top">' +
      '<div class="av">' + esc(m.merchantInitial) + '</div>' +
      '<div><div class="nm">' + esc(m.merchantName) + '</div>' +
      '<div class="sh">' + (m.merchantCode ? esc(m.merchantCode) + ' · ' : '') + 'Official Store</div></div>' +
      '</div>' +
      '<div class="stats">' +
      '<div><b>' + (m.merchantRating ? m.merchantRating.toFixed(1) : '—') + '</b>Rating</div>' +
      '<div><b>' + esc(m.loc || 'Jakarta') + '</b>Lokasi</div>' +
      '<div><b>' + BL.fmt.num(m.rc) + '</b>Ulasan</div>' +
      '</div>' +
      '<a class="btn ghost sm block" style="margin-top:12px" href="/merchant/' + encodeURIComponent(m.merchantCode || 'blibli') + '">Kunjungi toko</a>' +
      '</div>';

    h += '<div class="pickup"><h5>' + BL.icon.store + ' Ambil di toko</h5>' +
      m.pickup.map(function (p) {
        return '<div class="pt"><div><div class="nm">' + esc(p.name) + '</div>' +
          '<div class="addr">' + esc(p.addr) + (p.distance ? ' · ' + esc(p.distance) : '') + '</div></div>' +
          '<span class="ok">' + esc(p.stock) + '</span></div>';
      }).join('') +
      '</div>';
    h += '</div>';
    return h;
  }

  function detailPaneHtml(m) {
    var rows = m.specs.length ? m.specs : [
      { k: 'Brand', v: m.brand || '—' },
      { k: 'Kategori', v: m.catName || m.catCode || '—' },
      { k: 'Stok', v: m.stockTxt },
      { k: 'Lokasi', v: m.loc || 'Jakarta' },
      { k: 'Penjual', v: m.merchantName },
    ];
    var h = '<h3 style="font-size:15px;margin:0 0 10px">Spesifikasi</h3>' +
      '<table class="spec-table"><tbody>' +
      rows.map(function (r) { return '<tr><td>' + esc(r.k) + '</td><td>' + esc(r.v) + '</td></tr>'; }).join('') +
      '</tbody></table>';
    h += '<h3 style="font-size:15px;margin:22px 0 10px">Deskripsi produk</h3>' +
      '<div style="font-size:13.5px;line-height:1.8;color:var(--ink-2)">' +
      m.descParas.map(function (p) { return '<p style="margin:0 0 10px">' + esc(p) + '</p>'; }).join('') +
      '</div>';
    return h;
  }

  function reviewHtml(r) {
    return '<div class="review">' +
      '<div class="who">' +
      '<span style="width:26px;height:26px;border-radius:50%;background:var(--blue-soft);color:var(--blue);display:grid;place-items:center;font-size:11.5px;font-weight:700">' + esc((r.user.charAt(0) || 'B').toUpperCase()) + '</span>' +
      '<span>' + esc(r.user) + '</span>' +
      (r.date ? '<span class="when">' + esc(BL.fmt.date(r.date)) + '</span>' : '') +
      '</div>' +
      '<div style="color:#f5a623;font-size:12px;margin-top:6px">' + stars(r.rating) + '</div>' +
      (r.text ? '<div class="txt">' + esc(r.text) + '</div>' : '') +
      (r.imgs.length ? '<div class="imgs">' + r.imgs.map(function (u) {
        return '<img src="' + esc(BL.img.medium(u)) + '" alt="Foto ulasan" loading="lazy" onerror="BL.img.onError(this)">';
      }).join('') + '</div>' : '') +
      '<div class="meta"><span>' + (r.helpful ? '👍 ' + BL.fmt.num(r.helpful) + ' orang merasa membantu' : 'Ulasan terverifikasi') + '</span></div>' +
      '</div>';
  }

  function ulasanPaneHtml(m) {
    var h = '<div class="rating-sum">' +
      '<div>' +
      '<div class="big">' + m.rating.toFixed(1) + '<span style="font-size:14px;color:var(--muted);font-weight:400">/5</span></div>' +
      '<div class="stars" style="margin-top:6px">' + stars(m.rating) + '</div>' +
      '<div style="font-size:11.5px;color:var(--muted);margin-top:6px">' + BL.fmt.num(m.rc) + ' ulasan</div>' +
      '</div>' +
      '<div class="bars">' +
      m.dist.map(function (d) {
        return '<div class="row"><span>' + d.star + ' ★</span><span class="bar"><i style="width:' + d.pct + '%"></i></span><span>' + BL.fmt.num(d.count) + '</span></div>';
      }).join('') +
      '</div></div>';

    if (!m.reviews.length) {
      h += '<div class="empty"><div class="ico">💬</div>Belum ada ulasan untuk produk ini</div>';
    } else {
      h += m.reviews.map(reviewHtml).join('');
    }
    return h;
  }

  function tabsHtml(m) {
    return '<div class="tabs" id="pdp-tabs" role="tablist">' +
      '<button type="button" class="on" data-tab="detail" role="tab">Detail</button>' +
      '<button type="button" data-tab="ulasan" role="tab">Ulasan</button>' +
      '<button type="button" data-tab="rekomendasi" role="tab">Rekomendasi</button>' +
      '</div>' +
      '<section class="tab-pane" data-pane="detail" role="tabpanel">' + detailPaneHtml(m) + '</section>' +
      '<section class="tab-pane" data-pane="ulasan" role="tabpanel" hidden>' + ulasanPaneHtml(m) + '</section>' +
      '<section class="tab-pane" data-pane="rekomendasi" role="tabpanel" hidden>' +
      '<div class="grid-products g5" id="pdp-reco"><div class="empty" style="grid-column:1/-1"><div class="ico">🛍️</div>Memuat rekomendasi…</div></div>' +
      '</section>';
  }

  /* -------------------------------------------------------------- 4. 绑定 */
  function bindGallery(m) {
    var img = document.getElementById('pdp-main-img');
    var thumbs = document.getElementById('pdp-thumbs');
    if (img) img.addEventListener('error', function () { BL.img.onError(img); });
    if (thumbs) {
      thumbs.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-i]');
        if (!b) return;
        var i = Number(b.getAttribute('data-i')) || 0;
        BL.$$('button[data-i]', thumbs).forEach(function (x) { x.classList.toggle('on', x === b); });
        if (img) {
          try { delete img.dataset.fb; } catch (err) { img.dataset.fb = ''; }
          img.src = BL.img.full(m.gallery[i]) || PH;
        }
        var cnt = document.getElementById('pdp-count');
        if (cnt) cnt.textContent = (i + 1) + '/' + m.gallery.length;
      });
    }
    var copy = document.getElementById('pdp-copy');
    if (copy) {
      copy.addEventListener('click', function (e) {
        e.preventDefault();
        var url = copy.getAttribute('data-url') || location.href;
        function done() { BL.toast('Tautan produk disalin'); }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(done).catch(done);
        } else {
          var ta = document.createElement('textarea');
          ta.value = url; document.body.appendChild(ta); ta.select();
          try { document.execCommand('copy'); } catch (err) {}
          ta.remove(); done();
        }
      });
    }
  }

  function bindOpts() {
    var box = document.getElementById('pdp-opts');
    if (!box) return;
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-i]');
      if (!b || b.disabled) return;
      BL.$$('button[data-i]', box).forEach(function (x) { x.classList.toggle('on', x === b); });
      // 真实变体价格：切换后同步 PDP 价格与吸底总价
      var p = Number(b.getAttribute('data-price')) || 0;
      if (p > 0 && state.m) {
        state.m.price = p;
        var el = document.querySelector('.pdp-price');
        if (el) el.innerHTML = '<span class="cur">Rp</span>' + BL.fmt.num(p);
        paintStickyTotal();
        BL.toast('Variasi: ' + (b.textContent || '').trim() + ' · ' + BL.fmt.rp(p));
      }
    });
  }

  function paintStickyTotal() {
    var el = document.getElementById('sb-total');
    if (!el || !state.m) return;
    el.textContent = BL.fmt.rp(state.m.price * state.qty);
  }

  function setQty(n) {
    state.qty = clamp(Math.round(Number(n) || 1), 1, 99);
    var input = document.getElementById('pdp-qty');
    if (input) input.value = String(state.qty);
    paintStickyTotal();
  }

  function bindQty() {
    var box = document.getElementById('pdp-qty-box');
    var input = document.getElementById('pdp-qty');
    if (!box || !input) return;
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-step]');
      if (!b) return;
      setQty((Number(input.value) || 1) + Number(b.getAttribute('data-step')));
    });
    input.addEventListener('change', function () { setQty(input.value); });
    input.addEventListener('blur', function () { setQty(input.value); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); setQty(input.value); }
    });
  }

  function bindActions() {
    var add = document.getElementById('btn-add');
    var buy = document.getElementById('btn-buy');
    var sbAdd = document.getElementById('sb-add');

    function addToCart() {
      if (!state.card) return false;
      // 始终用「当前展示价」入车（含热卖 5 折、变体切价），保证详情页/购物车/结账页三处同价
      var live = Object.assign({}, state.card, {
        price: (state.m && state.m.price) || state.card.price,
        list: state.card.list || state.card.price,
      });
      BL.cart.add(live, state.qty);
      BL.toast('Ditambahkan ke keranjang');
      return true;
    }

    if (add) add.addEventListener('click', addToCart);
    if (sbAdd) sbAdd.addEventListener('click', addToCart);
    if (buy) buy.addEventListener('click', function () {
      if (!addToCart()) return;
      setTimeout(function () { location.href = '/checkout'; }, 200);
    });
  }

  function bindTabs() {
    var tabs = document.getElementById('pdp-tabs');
    if (!tabs) return;
    tabs.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-tab]');
      if (!b) return;
      var k = b.getAttribute('data-tab');
      BL.$$('button[data-tab]', tabs).forEach(function (x) { x.classList.toggle('on', x === b); });
      BL.$$('#pdp-root .tab-pane').forEach(function (p) { p.hidden = p.getAttribute('data-pane') !== k; });
    });
  }

  function renderRekomendasi(m) {
    var el = document.getElementById('pdp-reco');
    if (!el) return;
    function sweep(rows) {
      return arr(rows).filter(function (p) { return p && String(p.id) !== String(m.id); }).slice(0, 6);
    }
    /* 优先用同类目分片（几 KB），避免为了推荐去拉 10MB 全量索引 */
    var code = (m.cats && m.cats[0]) || m.catCode || '';
    var byCat = code
      ? BL.data.cat(code).then(function (c) { return sweep(c.products); }).catch(function () { return []; })
      : Promise.resolve([]);
    byCat.then(function (list) {
      if (list && list.length >= 4) return list;
      var q = m.brand || m.catName || (m.name.split(/\s+/)[0] || '');
      if (!q) return list;
      return BL.index.search(q, { limit: 10 }).then(sweep).then(function (more) {
        return (list || []).concat(more).filter(function (p, i, a) {
          return a.findIndex(function (x) { return x.id === p.id; }) === i;
        }).slice(0, 6);
      }).catch(function () { return list || []; });
    }).then(function (list) {
      if (!list || !list.length) {
        el.innerHTML = '<div class="empty" style="grid-column:1/-1"><div class="ico">🛍️</div>Belum ada rekomendasi untuk produk ini</div>';
        return;
      }
      BL.cards(list, el);
    }).catch(function () {
      el.innerHTML = '<div class="empty" style="grid-column:1/-1"><div class="ico">🛍️</div>Rekomendasi tidak tersedia saat ini</div>';
    });
  }

  function setupSticky(m) {
    if (!elSticky) return;
    var anchor = document.getElementById('pdp-actions');
    function show(on) {
      elSticky.hidden = !on;
      elSticky.style.display = on ? 'block' : 'none';
    }
    show(false);
    var img = document.getElementById('sb-img');
    if (img) {
      img.src = BL.img.medium(m.gallery[0]) || PH;
      img.onerror = function () { BL.img.onError(img); };
    }
    var nm = document.getElementById('sb-name');
    if (nm) nm.textContent = m.name;
    paintStickyTotal();
    if (!anchor) return;
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          var en = entries[i];
          show(!en.isIntersecting && en.boundingClientRect.top < 0);
        }
      }, { threshold: 0 });
      io.observe(anchor);
    } else {
      window.addEventListener('scroll', function () {
        var r = anchor.getBoundingClientRect();
        show(r.bottom < 0);
      }, { passive: true });
    }
  }

  /* -------------------------------------------------------------- 5. 渲染 */
  function render(m) {
    state.m = m;
    document.title = m.name + ' | Blibli';
    if (elCrumb) elCrumb.innerHTML = crumbHtml(m);
    if (!elRoot) return;
    elRoot.setAttribute('aria-busy', 'false');
    elRoot.innerHTML = '<div class="pdp">' + galleryHtml(m) + midHtml(m) + sideHtml(m) + '</div>' +
      tabsHtml(m) + mobileBarHtml(m);

    bindGallery(m);
    bindOpts();
    bindQty();
    bindActions();
    bindTabs();
    bindMobileBar();
    setupSticky(m);
    renderRekomendasi(m);
  }

    /* 手机端：源站在图集下方的「Disediakan Blibli · Pasti ori · Gratis retur」灰条 */
  function mobileTrustHtml(m) {
    return '<div class="m-trust">' +
      '<span>' + SVG.truck + 'Disediakan Blibli</span><i>·</i>' +
      '<span>🛡️ Pasti ori</span><i>·</i><span>↩️ Gratis retur 15 hari</span>' +
      '</div>';
  }
  /* 手机端：固定底部三键（聊天 / Beli sekarang / Tambah ke Bag），源站高 72 */
  function mobileBarHtml() {
    return '<div class="m-bar">' +
      '<a class="m-chat" href="/policy?slug=contact" aria-label="Chat penjual">' + SVG.chat + '</a>' +
      '<button class="m-buy" type="button" data-m-act="buy">Beli sekarang</button>' +
      '<button class="m-cart" type="button" data-m-act="add">Tambah ke Bag</button>' +
      '</div>';
  }

  function bindMobileBar() {
    BL.$$('.m-bar [data-m-act]').forEach(function (b) {
      b.addEventListener('click', function () {
        var act = b.getAttribute('data-m-act');
        var desktop = act === 'add'
          ? document.querySelector('.pdp-actions .btn:not(.ghost)')
          : document.querySelector('.pdp-actions .btn.ghost');
        if (desktop) desktop.click();
        else BL.toast(act === 'add' ? 'Ditambahkan ke keranjang' : 'Lanjut ke pembayaran');
      });
    });
  }

  function renderEmpty(title, sub) {
    if (elCrumb) elCrumb.innerHTML = '<a href="/">Home</a><span class="sep">›</span><span>' + esc(title) + '</span>';
    if (elSticky) { elSticky.hidden = true; elSticky.style.display = 'none'; }
    if (!elRoot) return;
    elRoot.setAttribute('aria-busy', 'false');
    elRoot.innerHTML = '<div class="empty">' +
      '<div class="ico">🔍</div>' +
      '<div style="font-size:15px;font-weight:700;color:var(--ink);margin-bottom:6px">' + esc(title) + '</div>' +
      (sub ? '<div style="font-size:12.5px">' + esc(sub) + '</div>' : '') +
      '<div style="margin-top:18px"><a class="btn" href="/catalog">Jelajahi produk lain</a></div>' +
      '</div>';
  }

  /* ---------------------------------------------------------------- 6. 启动 */
  function boot() {
    BL.mount();

    if (!ID || /\.html?$/i.test(ID)) {
      renderEmpty('Produk tidak ditemukan', 'URL tidak memuat ID produk yang valid.');
      return;
    }

    // 看门狗：数据一直没到就不要留着骨架（否则用户看到的就是一片空白）
    var watchdog = setTimeout(function () {
      if (state.m) return;
      renderEmpty('Gagal memuat produk', 'Data produk tidak merespons. Periksa koneksi lalu muat ulang halaman ini.');
    }, 15000);

    Promise.all([
      // 先读 pd 桶（约 1/64 全量，明文 JSON），拿不到再回落全量索引
      BL.data.pd(ID).catch(function () { return null; }),
      catMapPromise,
      // 热卖专区：这 100 件在首页是 5 折价，商品页必须同价（否则卡片与详情页价格不一致）
      BL.data.json('/data/hot100.json').catch(function () { return null; }),
    ]).then(function (r0) {
      var detail = r0[0] || null;
      var catMap = r0[1] || new Map();
      var hot = r0[2];
      // 5 折价在构建时就写死了，这里离线算出，避免把促销价当日常价
      var HOT = {};
      if (hot && hot.items) hot.items.forEach(function (x) { HOT[x.id] = x; });
      window.__HOT_ITEM__ = HOT;
      if (detail && detail.id) return { card: detail, detail: detail, catMap: catMap };
      return BL.index.byId(ID).then(function (c) { return { card: c, detail: detail, catMap: catMap }; })
        .catch(function (e) { return { err: e }; });
    }).then(function (pack) {
      clearTimeout(watchdog);
      var detail = pack.detail || null;
      var catMap = pack.catMap || new Map();

      if (pack.err) {
        renderEmpty('Gagal memuat data produk', 'Koneksi ke katalog bermasalah. Coba muat ulang halaman ini.');
        return;
      }
      if (!pack.card) {
        renderEmpty('Produk tidak ditemukan', 'Produk yang kamu cari mungkin sudah tidak tersedia.');
        return;
      }

      state.detail = detail;
      // 热卖专区的 100 件：价格与首页一致（源站价 5 折，划线价 = 源站价）
      var hotItem = (window.__HOT_ITEM__ || {})[pack.card.id];
      if (hotItem) {
        pack.card = Object.assign({}, pack.card, {
          price: hotItem.price, list: hotItem.src,
          img: pack.card.img || hotItem.img, slug: pack.card.slug || hotItem.s,
        });
      }
      // 🔴 必须在折价覆盖之后再赋给 state.card，否则加购会把「源站原价」写进购物车，
      //    导致详情页是 5 折、结账页却回到原价
      state.card = pack.card;
      var m = buildModel(pack.card, detail, catMap);
      if (hotItem) m.hotDeal = true;
      render(m);
      try { BL.pixel.viewContent(pack.card); } catch (e) {}
    }).catch(function (e) {
      clearTimeout(watchdog);
      renderEmpty('Gagal memuat data produk', String((e && e.message) || e || ''));
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
