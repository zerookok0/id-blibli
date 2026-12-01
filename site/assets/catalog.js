/* ==========================================================================
   Blibli clone · 类目页 /catalog
   路由：/catalog?cat=<code>&sort=<sort>&page=<n>&brand=<b>&min=&max=&rating=4
   sort = terlaris | cheapest | expensive | rating | discount
   依赖 app.js 的 BL.*：BL.data.categories / BL.data.cat / BL.data.pd /
   BL.index.load / BL.cards / BL.fmt / BL.hash
   ========================================================================== */
(function () {
  'use strict';
  if (!window.BL) return;

  var $ = BL.$, esc = BL.fmt.esc, PER = 48;

  var SORTS = [
    { k: 'terlaris', label: 'Terlaris' },
    { k: 'cheapest', label: 'Termurah' },
    { k: 'expensive', label: 'Termahal' },
    { k: 'rating', label: 'Rating' },
    { k: 'discount', label: 'Diskon' }
  ];

  /* 真实静态 banner（static-src.com），按 code 轮换；全部加载失败时移除 banner 容器 */
  var BANNERS = [
    'https://www.static-src.com/siva/asset/03_2025/ramadan-c1-LB-kke.jpg',
    'https://www.static-src.com/siva/asset/09_2023/SITEMAP_01_BLM.jpg',
    'https://www.static-src.com/siva/asset/09_2023/SITEMAP_20_PEL.jpg',
    'https://www.static-src.com/siva/asset/09_2023/SITEMAP_09_HTA.jpg',
    'https://www.static-src.com/siva/asset/09_2023/SITEMAP_12_KKE.jpg',
    'https://www.static-src.com/siva/asset/09_2023/SITEMAP_02_FMU.jpg',
    'https://www.static-src.com/siva/asset/09_2023/SITEMAP_07_HOM.jpg',
    'https://www.static-src.com/siva/asset/09_2023/SITEMAP_13_KLA.jpg',
    'https://www.static-src.com/siva/asset/09_2023/SITEMAP_16_SPO.jpg',
    'https://www.static-src.com/siva/asset/09_2023/SITEMAP_15_OTO.jpg',
    'https://www.static-src.com/siva/asset/09_2023/SITEMAP_08_MBS.jpg',
    'https://www.static-src.com/siva/asset/09_2023/SITEMAP_14_LMP.jpg',
    'https://www.static-src.com/siva/asset/09_2023/SITEMAP_19_KAM.jpg',
    'https://www.static-src.com/siva/asset/09_2023/SITEMAP_17_TIVO.jpg'
  ];

  /* 一级类目固定 banner（取自原站类目树 backgroundImage） */
  var ROOT_BANNER = {
    'TI-1000001': 'https://www.static-src.com/siva/asset/09_2023/SITEMAP_17_TIVO.jpg',
    '54650': 'https://www.static-src.com/siva/asset/09_2023/SITEMAP_20_PEL.jpg',
    '53704': 'https://www.static-src.com/siva/asset/09_2023/SITEMAP_15_OTO.jpg',
    'OL-1000001': 'https://www.static-src.com/siva/asset/09_2023/SITEMAP_16_SPO.jpg',
    'MA-1000001': 'https://www.static-src.com/siva/asset/09_2023/SITEMAP_08_MBS.jpg',
    'LO-1000058': 'https://www.static-src.com/siva/asset/09_2023/SITEMAP_14_LMP.jpg',
    '53270': 'https://www.static-src.com/siva/asset/09_2023/SITEMAP_13_KLA.jpg',
    '53203': 'https://www.static-src.com/siva/asset/09_2023/SITEMAP_12_KKE.jpg',
    '53184': 'https://www.static-src.com/siva/asset/09_2023/SITEMAP_19_KAM.jpg',
    'HO-1000001': 'https://www.static-src.com/siva/asset/09_2023/SITEMAP_07_HOM.jpg',
    '54593': 'https://www.static-src.com/siva/asset/09_2023/SITEMAP_09_HTA.jpg',
    'FA-1000081': 'https://www.static-src.com/siva/asset/09_2023/SITEMAP_02_FMU.jpg',
    '53400': 'https://www.static-src.com/siva/asset/09_2023/SITEMAP_01_BLM.jpg'
  };

  var EMOJI_BY_CODE = {
    'TI-1000001': '🎫', '54650': '📺', '53704': '🚗', 'OL-1000001': '🏸',
    'MA-1000001': '🧸', 'LO-1000058': '💎', '53270': '💻', '53203': '💄',
    '53184': '📷', 'HO-1000001': '🏠', '54593': '📱', 'FA-1000081': '👗',
    '53400': '🛒'
  };

  var EMOJI_RULES = [
    ['elektronik', '📺'], ['komputer', '💻'], ['laptop', '💻'], ['gaming', '🎮'],
    ['handphone', '📱'], ['tablet', '📱'], ['kamera', '📷'], ['audio', '🎧'],
    ['headphone', '🎧'], ['fashion', '👗'], ['pakaian', '👕'], ['sepatu', '👟'],
    ['tas', '👜'], ['kesehatan', '💊'], ['vitamin', '💊'], ['kecantikan', '💄'],
    ['skincare', '🧴'], ['bayi', '🍼'], ['mainan', '🧸'], ['buku', '📚'],
    ['olahraga', '🏸'], ['otomotif', '🚗'], ['motor', '🏍️'], ['home', '🏠'],
    ['rumah', '🏠'], ['dapur', '🍳'], ['makanan', '🍫'], ['minuman', '🥤'],
    ['perhiasan', '💎'], ['emas', '🥇'], ['tiket', '🎫'], ['travel', '✈️'],
    ['mart', '🛒'], ['sembako', '🧺']
  ];

  var state = read();
  var seq = 0;
  var closeDrawer = function () {};

  /* ------------------------------------------------------------ 路由状态 */
  function numParam(p, k) {
    var raw = p.get(k);
    if (raw == null) return null;
    var digits = String(raw).replace(/[^\d]/g, '');
    if (!digits) return null;
    var n = Number(digits);
    return isFinite(n) && n > 0 ? n : null;
  }

  function decodeSafe(s) {
    try { return decodeURIComponent(s); } catch (e) { return s; }
  }

  function read() {
    var p = new URLSearchParams(location.search);
    var sort = p.get('sort') || 'terlaris';
    if (!SORTS.some(function (s) { return s.k === sort; })) sort = 'terlaris';
    var brand = (p.get('brand') || '').split(',')
      .map(function (s) { return decodeSafe(s).trim(); })
      .filter(Boolean);
    // 源站形态 /c1|/c2|/c3/<alias>/<code> → cat 从路径取
    var pathCat = '', pathLevel = 0, pathAlias = '';
    var m = String(location.pathname || '').match(/^\/c([123])\/([^/]+)\/([^/?#]+)/);
    if (m) { pathLevel = Number(m[1]); pathAlias = decodeSafe(m[2]); pathCat = decodeSafe(m[3]); }
    return {
      cat: pathCat || (p.get('cat') || '').trim(),
      catLevel: pathLevel,
      catAlias: pathAlias,
      sort: sort,
      page: Math.max(1, parseInt(p.get('page'), 10) || 1),
      brand: brand,
      min: numParam(p, 'min'),
      max: numParam(p, 'max'),
      rating4: p.get('rating') === '4',
      q: (p.get('q') || '').trim()
    };
  }

  /* 改 URL query（保留其它参数，例如 utm_*），再本地重渲染 */
  function commit(patch) {
    var p = new URLSearchParams(location.search);
    Object.keys(patch).forEach(function (k) {
      var v = patch[k];
      if (v == null || v === '') p.delete(k);
      else p.set(k, String(v));
    });
    var qs = p.toString();
    var url = location.pathname + (qs ? '?' + qs : '');
    if (url !== location.pathname + location.search) history.pushState({ catalog: 1 }, '', url);
    state = read();
    closeDrawer();
    render();
  }

  function commitBrands(names) {
    commit({ brand: names.length ? names.map(encodeURIComponent).join(',') : '', page: '' });
  }

  /* --------------------------------------------------------------- 工具 */
  function discOf(p) {
    if (p && p.disc != null && isFinite(Number(p.disc)) && Number(p.disc) > 0) return Number(p.disc);
    var list = Number(p && p.list) || 0, price = Number(p && p.price) || 0;
    return list > price && list > 0 ? Math.round((1 - price / list) * 100) : 0;
  }

  function humanize(code) {
    return String(code || '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim()
      .replace(/\b\w/g, function (c) { return c.toUpperCase(); }) || 'Kategori';
  }

  function emojiFor(node) {
    var code = node && node.code;
    if (code && EMOJI_BY_CODE[code]) return EMOJI_BY_CODE[code];
    var n = String((node && node.name) || '').toLowerCase();
    for (var i = 0; i < EMOJI_RULES.length; i++) {
      if (n.indexOf(EMOJI_RULES[i][0]) !== -1) return EMOJI_RULES[i][1];
    }
    return '🛍️';
  }

  function skeletonCards(n) {
    var out = '';
    for (var i = 0; i < n; i++) {
      out += '<div class="pcard"><div class="sk" style="aspect-ratio:1"></div>' +
        '<div class="sk" style="height:12px"></div>' +
        '<div class="sk" style="height:12px;width:72%"></div>' +
        '<div class="sk" style="height:16px;width:50%"></div></div>';
    }
    return out;
  }

  function skeletonTiles(n) {
    var out = '';
    for (var i = 0; i < n; i++) {
      out += '<div class="cat-tile"><div class="sk" style="width:40px;height:40px;border-radius:10px"></div>' +
        '<div class="sk" style="height:13px;width:70%"></div>' +
        '<div class="sk" style="height:11px;width:45%"></div></div>';
    }
    return out;
  }

  function emptyHtml(title, sub, reset) {
    return '<div class="empty" style="grid-column:1/-1">' +
      '<div class="ico">🔍</div>' +
      '<div style="font-size:15px;font-weight:700;color:var(--ink)">' + esc(title) + '</div>' +
      (sub ? '<div style="margin-top:6px">' + esc(sub) + '</div>' : '') +
      (reset ? '<div style="margin-top:14px"><button type="button" class="btn sm" data-reset>Reset filter</button></div>' : '') +
      '<div style="margin-top:12px"><a href="/catalog" style="color:var(--blue);font-weight:700">Lihat semua kategori</a></div>' +
      '</div>';
  }

  /* ---------------------------------------------------------- 数据处理 */
  function filterList(list) {
    var out = list.slice();
    if (state.q) {
      var terms = String(state.q).toLowerCase().split(/\s+/).filter(Boolean);
      out = out.filter(function (p) {
        var hay = (String(p.name || '') + ' ' + String(p.brand || '')).toLowerCase();
        return terms.every(function (t) { return hay.indexOf(t) !== -1; });
      });
    }
    if (state.brand.length) {
      out = out.filter(function (p) { return state.brand.indexOf(String(p.brand || '')) !== -1; });
    }
    if (state.min != null) out = out.filter(function (p) { return (Number(p.price) || 0) >= state.min; });
    if (state.max != null) out = out.filter(function (p) { return (Number(p.price) || 0) <= state.max; });
    if (state.rating4) out = out.filter(function (p) { return (Number(p.rating) || 0) >= 4; });
    return out;
  }

  function sortList(list) {
    var arr = list.slice();
    var sort = state.sort;
    if (sort === 'cheapest') {
      arr.sort(function (a, b) { return (Number(a.price) || 0) - (Number(b.price) || 0); });
    } else if (sort === 'expensive') {
      arr.sort(function (a, b) { return (Number(b.price) || 0) - (Number(a.price) || 0); });
    } else if (sort === 'rating') {
      arr.sort(function (a, b) {
        return (Number(b.rating) || 0) - (Number(a.rating) || 0) || (Number(b.rc) || 0) - (Number(a.rc) || 0);
      });
    } else if (sort === 'discount') {
      arr.sort(function (a, b) { return discOf(b) - discOf(a) || (Number(b.rc) || 0) - (Number(a.rc) || 0); });
    }
    /* terlaris：/data/cat/<code>.json 已按热销排序，保持原序即为 Terlaris */
    return arr;
  }

  function brandCounts(list) {
    var map = Object.create(null), order = [];
    list.forEach(function (p) {
      var b = String(p.brand || '').trim();
      if (!b) return;
      if (!map[b]) { map[b] = 0; order.push(b); }
      map[b] += 1;
    });
    order.sort(function (a, b) { return map[b] - map[a] || a.localeCompare(b); });
    var top = order.slice(0, 12);
    /* 已选中的品牌即使不在前 12 也要显示，方便取消勾选 */
    state.brand.forEach(function (b) { if (top.indexOf(b) === -1) top.push(b); });
    return top.slice(0, 18).map(function (b) { return { name: b, count: map[b] || 0 }; });
  }

  function pathTo(nodes, code) {
    for (var i = 0; i < (nodes || []).length; i++) {
      var n = nodes[i];
      if (n.code === code) return [n];
      if (n.children && n.children.length) {
        var sub = pathTo(n.children, code);
        if (sub) return [n].concat(sub);
      }
    }
    return null;
  }

  function flatFind(cats, code) {
    var flat = (cats && cats.flat) || [];
    for (var i = 0; i < flat.length; i++) if (flat[i].code === code) return flat[i];
    return null;
  }

  /* 当前类目在类目树 / flat 里的定位 */
  function locate(cats, code) {
    var path = cats ? pathTo(cats.roots || [], code) : null;
    if (path && path.length) {
      var node = path[path.length - 1];
      return { path: path, node: node, level: Number(node.level) || 1 };
    }
    var fn = flatFind(cats, code);
    if (fn) {
      var lv = Number(fn.level) || 1;
      // 用 flat.parent 链补出完整祖先路径（源站是 Home › c1 › c2 › 当前）
      var chain = [];
      var cur = fn, guard = 0;
      while (cur && guard++ < 6) {
        chain.unshift(cur);
        cur = cur.parent ? (flatFind(cats, cur.parent) || null) : null;
      }
      return { path: chain, node: fn, level: lv };
    }
    return { path: null, node: null, level: 1 };
  }

  /* 面包屑里的「根类目」：优先树里的一级祖先，其次商品自带 cats 里的一级类目 */
  function rootFor(loc, list, cats, code) {
    if (loc.level === 1 && loc.node) return loc.node;
    if (loc.path) {
      for (var i = 0; i < loc.path.length - 1; i++) {
        if (Number(loc.path[i].level) === 1) return loc.path[i];
      }
    }
    for (var k = 0; k < list.length; k++) {
      var cs = list[k].cats || [];
      for (var j = 0; j < cs.length; j++) {
        var f = flatFind(cats, cs[j]);
        if (f && Number(f.level) === 1) return f;
      }
    }
    return null;
  }

  /* 首页瓷片用的一级类目集合；数据里 roots 混入深层节点时退回 flat 的一级类目 */
  function rootList(cats) {
    var roots = (cats && cats.roots) || [];
    var flat = (cats && cats.flat) || [];
    var lvl1 = flat.filter(function (n) {
      return Number(n.level) === 1 && (Number(n.count) || 0) > 0;
    });
    if (roots.length > 40 && lvl1.length >= 3) {
      return lvl1.slice().sort(function (a, b) { return (Number(b.count) || 0) - (Number(a.count) || 0); });
    }
    return roots;
  }

  function pageWindow(cur, total) {
    var n = Math.min(7, total);
    var start = Math.max(1, Math.min(cur - Math.floor(n / 2), total - n + 1));
    var out = [];
    for (var i = 0; i < n; i++) out.push(start + i);
    return out;
  }

  /* ------------------------------------------------------- 商品来源解析
     /data/cat/<code>.json(.gz) 正常返回 products（完整卡片）。
     若某次构建只给了 ids / 或 products 为空，就按 ids→/data/pd 取卡片，
     再不行退回全量索引按类目 code 过滤，保证页面仍能出商品。 */
  function loadProducts(entry, code) {
    if (entry && Array.isArray(entry.products) && entry.products.length) {
      return Promise.resolve(entry.products.filter(Boolean));
    }
    var ids = (entry && Array.isArray(entry.ids)) ? entry.ids.slice(0, 240) : null;
    if (ids && ids.length) {
      return Promise.all(ids.map(function (id) {
        return BL.data.pd(id).catch(function () { return null; });
      })).then(function (arr) {
        var got = arr.filter(Boolean);
        return got.length ? got : fromIndex(code, ids);
      }).catch(function () { return fromIndex(code, ids); });
    }
    return fromIndex(code, null);
  }

  function fromIndex(code, ids) {
    if (!code) return Promise.resolve([]);
    return BL.index.load().then(function (rows) {
      if (ids && ids.length) {
        var byId = Object.create(null);
        for (var i = 0; i < rows.length; i++) byId[String(rows[i].id)] = rows[i];
        var picked = ids.map(function (id) { return byId[String(id)]; }).filter(Boolean);
        if (picked.length) return picked;
      }
      return rows.filter(function (r) {
        return (r.cats || []).indexOf(code) !== -1;
      }).sort(function (a, b) {
        return (Number(b.rc) || 0) - (Number(a.rc) || 0);
      }).slice(0, 240);
    }).catch(function () { return []; });
  }

  /* ------------------------------------------------------------ 渲染入口 */
  function render() {
    var my = ++seq;
    if (!state.cat) renderRoots(my);
    else renderCat(my);
  }

  function renderRoots(my) {
    $('#cat-view').hidden = true;
    $('#roots-view').hidden = false;
    $('#crumb').innerHTML = '';
    document.title = 'Semua Kategori | Blibli';
    $('#roots-cnt').textContent = 'Memuat…';
    $('#roots-grid').innerHTML = skeletonTiles(8);

    BL.data.categories().then(function (cats) {
      if (my !== seq) return;
      var roots = rootList(cats);
      var total = Number(cats && cats.totalProducts);
      if (!isFinite(total) || !total) {
        total = roots.reduce(function (n, r) { return n + (Number(r.count) || 0); }, 0);
      }
      $('#roots-cnt').textContent = roots.length
        ? BL.fmt.num(roots.length) + ' kategori · ' + BL.fmt.num(total) + ' produk'
        : '';
      $('#roots-grid').innerHTML = roots.length
        ? roots.map(rootTile).join('')
        : emptyHtml('Kategori belum tersedia', 'Data /data/categories.json belum dibuat. Jalankan build data lalu muat ulang.');
    }).catch(function () {
      if (my !== seq) return;
      $('#roots-cnt').textContent = '';
      $('#roots-grid').innerHTML = emptyHtml('Gagal memuat kategori', 'Data /data/categories.json belum dapat diakses.');
    });
  }

  function rootTile(r) {
    var kids = (r.children || []).slice(0, 4);
    return '<a class="cat-tile" href="' + BL.url.cat(r.code, r.alias, r.level || 1) + '">' +
      '<span class="ic" aria-hidden="true">' + emojiFor(r) + '</span>' +
      '<b>' + esc(r.name) + '</b>' +
      '<span class="n">' + BL.fmt.num(Number(r.count) || 0) + ' produk</span>' +
      (kids.length
        ? '<span class="kids">' + kids.map(function (k) { return '<span>' + esc(k.name) + '</span>'; }).join('') + '</span>'
        : '') +
      '</a>';
  }

  function renderCat(my) {
    var code = state.cat;
    $('#roots-view').hidden = true;
    $('#cat-view').hidden = false;
    $('#hero-slot').innerHTML = '';
    $('#cat-icons').innerHTML = '';
    $('#listing-head').innerHTML = '';
    $('#pager').innerHTML = '';
    $('#grid').innerHTML = skeletonCards(12);
    $('#filters').innerHTML =
      '<div class="filter-box"><h4>Filter</h4>' +
      '<div class="sk" style="height:12px;margin-bottom:8px"></div>' +
      '<div class="sk" style="height:12px;margin-bottom:8px;width:80%"></div>' +
      '<div class="sk" style="height:12px;width:60%"></div></div>';

    Promise.all([
      BL.data.cat(code).then(function (d) { return { ok: true, data: d }; },
        function (e) { return { ok: false, err: e }; }),
      BL.data.categories().then(function (c) { return c; }, function () { return null; })
    ]).then(function (res) {
      if (my !== seq) return;
      var hit = res[0], cats = res[1];
      var loc = locate(cats, code);
      var name = (hit.ok && hit.data && hit.data.name) || (loc.node && loc.node.name) || humanize(code);

      document.title = name + ' | Blibli';
      renderHero(code, name);

      if (!hit.ok) {
        renderCrumb(loc, name, code);
        renderIcons(loc, cats, code, loc.level === 1 ? loc.node : null);
        $('#filters').innerHTML = '<div class="filter-box"><h4>Filter</h4><div class="f-empty">Belum ada data.</div></div>';
        $('#listing-head').innerHTML = '<h1>' + esc(name) + '</h1><span class="cnt">0 produk</span>';
        $('#pager').innerHTML = '';
        $('#grid').innerHTML = emptyHtml('Data kategori belum tersedia',
          'Produk untuk kategori ini belum dapat dimuat. Jalankan build data lalu muat ulang halaman.');
        return;
      }

      loadProducts(hit.data, code).then(function (list) {
        if (my !== seq) return;
        var root = rootFor(loc, list, cats, code);
        renderCrumb(loc, name, code);
        renderIcons(loc, cats, code, root);
        paintFilters(list);
        paintResults(list, name);
      });
    });
  }

  /* 面包屑：Home › c1 › c2 › … › 当前（每级都链到真实的 /cN/<alias>/<code>） */
  function renderCrumb(loc, name, code) {
    var parts = ['<a href="/">Home</a>'];
    var chain = (loc && loc.path) ? loc.path.slice() : [];
    // 末级就是当前类目时不要重复渲染
    if (chain.length && chain[chain.length - 1].code === code) chain.pop();
    chain.forEach(function (n) {
      parts.push('<a href="' + BL.url.cat(n.code, n.alias, n.level || chain.indexOf(n) + 1) + '">' + esc(n.name) + '</a>');
    });
    if (loc && loc.node && loc.node.code === code && loc.level === 1 && !chain.length) {
      // 一级类目自身
    }
    parts.push('<span aria-current="page">' + esc(name || code) + '</span>');
    $('#crumb').innerHTML = parts.join('<span class="sep">›</span>');
  }

  function bannerCandidates(code) {
    var first = ROOT_BANNER[code] || BANNERS[Math.abs(BL.hash(code)) % BANNERS.length];
    var out = [first];
    for (var i = 0; i < BANNERS.length && out.length < 4; i++) {
      if (BANNERS[i] !== first) out.push(BANNERS[i]);
    }
    return out;
  }

  function renderHero(code, name) {
    var slot = $('#hero-slot');
    if (!slot) return;
    var srcs = bannerCandidates(code);
    slot.innerHTML = '<div class="cat-hero"><img src="' + esc(srcs[0]) + '" alt="' +
      esc('Promo ' + name + ' di Blibli') + '" loading="lazy"></div>';
    var img = slot.querySelector('img');
    if (!img) return;
    var i = 0;
    img.addEventListener('error', function () {
      i += 1;
      if (i < srcs.length) { img.src = srcs[i]; return; }
      slot.innerHTML = ''; /* 全部失败：移除 banner，避免留空白块 */
    });
  }

  function renderIcons(loc, cats, code, root) {
    var box = $('#cat-icons');
    if (!box) return;
    var sibs = [];

    if (root && root.code !== code && (root.children || []).length) {
      sibs = root.children.slice();
    }
    if (!sibs.length && loc.path && loc.path.length > 1) {
      sibs = (loc.path[loc.path.length - 2].children || []).slice();
    }
    if (!sibs.length) {
      var flat = (cats && cats.flat) || [];
      sibs = flat.filter(function (n) {
        return n.code !== code && Number(n.level) === Number(loc.level || 1) && (Number(n.count) || 0) > 0;
      }).sort(function (a, b) { return (Number(b.count) || 0) - (Number(a.count) || 0); });
    }
    sibs = sibs.filter(function (s) { return s && s.code !== code; }).slice(0, 12);
    if (!sibs.length) { box.innerHTML = ''; return; }
    box.innerHTML = sibs.map(function (s) {
      return '<a href="' + BL.url.cat(s.code, s.alias, s.level || 2) + '">' +
        '<span class="ic" aria-hidden="true">' + emojiFor(s) + '</span>' +
        '<span>' + esc(s.name) + '</span></a>';
    }).join('');
  }

  function paintFilters(list) {
    var brands = brandCounts(list);
    var html = '';

    if (brands.length) {
      html += '<div class="filter-box"><h4>Brand</h4><div class="opts">' +
        brands.map(function (b) {
          var on = state.brand.indexOf(b.name) !== -1;
          return '<label><input type="checkbox" data-brand="' + esc(b.name) + '"' + (on ? ' checked' : '') + '>' +
            '<span>' + esc(b.name) + '</span><span class="num">' + BL.fmt.num(b.count) + '</span></label>';
        }).join('') + '</div></div>';
    }

    html += '<div class="filter-box"><h4>Harga</h4>' +
      '<div class="price-range">' +
      '<input type="number" inputmode="numeric" min="0" step="1000" id="f-min" placeholder="Min" value="' + (state.min != null ? state.min : '') + '">' +
      '<span style="color:var(--muted-2);flex:none">–</span>' +
      '<input type="number" inputmode="numeric" min="0" step="1000" id="f-max" placeholder="Max" value="' + (state.max != null ? state.max : '') + '">' +
      '</div>' +
      '<button type="button" class="btn sm block" id="f-apply" style="margin-top:8px">Terapkan</button>' +
      '<div style="font-size:11px;color:var(--muted-2);margin-top:6px">Contoh: 100000 – 500000</div>' +
      '</div>';

    html += '<div class="filter-box"><h4>Rating</h4><div class="opts">' +
      '<label><input type="checkbox" id="f-r4"' + (state.rating4 ? ' checked' : '') + '><span>Rating 4 ke atas</span></label>' +
      '</div></div>';

    var active = state.brand.length + (state.min != null ? 1 : 0) + (state.max != null ? 1 : 0) + (state.rating4 ? 1 : 0);
    if (active) {
      html += '<div class="filter-box"><h4>Filter aktif (' + active + ')</h4>' +
        '<button type="button" class="btn ghost sm block" data-reset>Reset filter</button></div>';
    }

    $('#filters').innerHTML = html;
  }

  function paintResults(list, name) {
    var f = filterList(list);
    var sorted = sortList(f);
    var pages = Math.max(1, Math.ceil(sorted.length / PER));
    var page = Math.min(state.page, pages);
    var start = (page - 1) * PER;
    var items = sorted.slice(start, start + PER);

    $('#listing-head').innerHTML =
      '<h1>' + esc(name) + '</h1>' +
      '<span class="cnt">' + BL.fmt.num(sorted.length) + ' produk' +
      (sorted.length !== list.length ? ' (dari ' + BL.fmt.num(list.length) + ')' : '') + '</span>' +
      '<div class="sorts" role="group" aria-label="Urutkan produk">' +
      SORTS.map(function (s) {
        return '<button type="button" class="sort-btn' + (s.k === state.sort ? ' on' : '') + '" data-sort="' +
          s.k + '" aria-pressed="' + (s.k === state.sort ? 'true' : 'false') + '">' + s.label + '</button>';
      }).join('') + '</div>';

    if (!items.length) {
      $('#grid').innerHTML = emptyHtml('Tidak ada produk yang cocok',
        'Coba longgarkan filter brand, rentang harga, atau rating.', true);
    } else {
      BL.cards(items, '#grid');
    }

    // 手机端 sheet 的「Terapkan」按钮带结果数（源站同款）
    var applyBtn = document.getElementById('f-apply');
    if (applyBtn) applyBtn.textContent = 'Terapkan · ' + BL.fmt.num(sorted.length) + ' produk';

    paintPager(page, pages);
  }

  function paintPager(page, pages) {
    var box = $('#pager');
    if (pages <= 1) { box.innerHTML = ''; return; }
    var nums = pageWindow(page, pages);
    box.innerHTML =
      '<button type="button" data-page="' + (page - 1) + '"' + (page === 1 ? ' disabled' : '') + ' aria-label="Sebelumnya">‹</button>' +
      nums.map(function (n) {
        return '<button type="button" data-page="' + n + '"' +
          (n === page ? ' class="on" aria-current="page"' : '') + '>' + n + '</button>';
      }).join('') +
      '<button type="button" data-page="' + (page + 1) + '"' + (page === pages ? ' disabled' : '') + ' aria-label="Berikutnya">›</button>';
  }

  /* -------------------------------------------------------------- 交互 */
  function parseNumInput(v) {
    var s = String(v == null ? '' : v).replace(/[^\d]/g, '');
    if (!s) return null;
    var n = Number(s);
    return isFinite(n) && n > 0 ? n : null;
  }

  function applyPrice() {
    var a = parseNumInput($('#f-min') && $('#f-min').value);
    var b = parseNumInput($('#f-max') && $('#f-max').value);
    if (a != null && b != null && a > b) { var t = a; a = b; b = t; }
    commit({ min: a != null ? String(a) : '', max: b != null ? String(b) : '', page: '' });
  }

  function bind() {
    var filtersEl = $('#filters');
    var btn = $('#mfilter-btn');
    var back = $('#filters-backdrop');

    closeDrawer = function () {
      if (filtersEl) filtersEl.classList.remove('open');
      if (back) back.classList.remove('on');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    };

    if (btn) {
      btn.addEventListener('click', function () {
        var open = filtersEl.classList.toggle('open');
        if (back) back.classList.toggle('on', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }
    if (back) back.addEventListener('click', function () { closeDrawer(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeDrawer();
    });

    /* 类目内搜索（手机端顶部；源站类目页同样有「Cari di kategori ini」） */
    var qInput = $('#cat-q');
    if (qInput) {
      qInput.value = state.q || '';
      var qTimer = null;
      qInput.addEventListener('input', function () {
        clearTimeout(qTimer);
        qTimer = setTimeout(function () {
          var v = qInput.value.trim();
          if ((state.q || '') === v) return;
          commit({ q: v, page: '' });
        }, 260);
      });
      var qForm = $('#cat-search');
      if (qForm) qForm.addEventListener('submit', function (e) {
        e.preventDefault();
        commit({ q: qInput.value.trim(), page: '' });
      });
    }

    document.addEventListener('change', function (e) {
      var t = e.target;
      if (!t || !t.matches) return;
      if (t.matches('input[type=checkbox][data-brand]')) {
        var names = BL.$$('#filters input[data-brand]')
          .filter(function (x) { return x.checked; })
          .map(function (x) { return x.getAttribute('data-brand'); });
        commitBrands(names);
      } else if (t.id === 'f-r4') {
        commit({ rating: t.checked ? '4' : '', page: '' });
      }
    });

    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;

      var sortBtn = t.closest('[data-sort]');
      if (sortBtn) { commit({ sort: sortBtn.getAttribute('data-sort'), page: '' }); return; }

      var pageBtn = t.closest('[data-page]');
      if (pageBtn) {
        if (pageBtn.disabled) return;
        var n = parseInt(pageBtn.getAttribute('data-page'), 10) || 1;
        commit({ page: n > 1 ? String(n) : '' });
        try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (err) { window.scrollTo(0, 0); }
        return;
      }

      if (t.closest('[data-reset]')) {
        commit({ brand: '', min: '', max: '', rating: '', page: '' });
        return;
      }

      if (t.closest('#f-apply')) { applyPrice(); }
    });

    window.addEventListener('popstate', function () {
      state = read();
      render();
    });
  }

  /* ---------------------------------------------------------------- 启动 */
  BL.mount();
  bind();
  render();
})();
