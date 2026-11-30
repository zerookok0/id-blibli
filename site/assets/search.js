/* ==========================================================================
   Blibli clone · 搜索页 /search
   路由：/search?q=<kata>&sort=<sort>&brand=<b>&page=<n>
   sort = relevan | cheapest | expensive | rating | discount
   依赖：app.js 的 BL.index.search / BL.index.load、BL.cards、BL.fmt …
   ========================================================================== */
(function () {
  'use strict';
  if (!window.BL) return;

  var $ = BL.$, esc = BL.fmt.esc, PER = 48;

  var SORTS = [
    { k: 'relevan', label: 'Relevan' },
    { k: 'cheapest', label: 'Termurah' },
    { k: 'expensive', label: 'Termahal' },
    { k: 'rating', label: 'Rating' },
    { k: 'discount', label: 'Diskon' }
  ];

  var POPULAR = ['glucosamine', 'sepatu nike', 'betadine', 'vitamin c',
    'skincare', 'susu bayi', 'headphone', 'tas ransel'];

  var POP_ICON = {
    'glucosamine': '💊', 'sepatu nike': '👟', 'betadine': '🩹', 'vitamin c': '🍊',
    'skincare': '🧴', 'susu bayi': '🍼', 'headphone': '🎧', 'tas ransel': '🎒'
  };

  function popIcon(k) { return POP_ICON[k] || '🔎'; }

  var state = read();
  var seq = 0;
  var CACHE = Object.create(null);

  /* ------------------------------------------------------------ 路由状态 */
  function decodeSafe(s) {
    try { return decodeURIComponent(s); } catch (e) { return s; }
  }

  function read() {
    var p = new URLSearchParams(location.search);
    var sort = p.get('sort') || 'relevan';
    if (!SORTS.some(function (s) { return s.k === sort; })) sort = 'relevan';
    var brand = (p.get('brand') || '').split(',')
      .map(function (s) { return decodeSafe(s).trim(); })
      .filter(Boolean);
    return {
      q: (p.get('q') || '').trim(),
      sort: sort,
      page: Math.max(1, parseInt(p.get('page'), 10) || 1),
      brand: brand
    };
  }

  /* 改 URL query，保留其它参数（utm_* 等），再本地重渲染 */
  function commit(patch) {
    var p = new URLSearchParams(location.search);
    Object.keys(patch).forEach(function (k) {
      var v = patch[k];
      if (v == null || v === '') p.delete(k);
      else p.set(k, String(v));
    });
    var qs = p.toString();
    var url = location.pathname + (qs ? '?' + qs : '');
    if (url !== location.pathname + location.search) history.pushState({ search: 1 }, '', url);
    state = read();
    render();
  }

  /* --------------------------------------------------------------- 工具 */
  function discOf(p) {
    if (p && p.disc != null && isFinite(Number(p.disc))) return Number(p.disc);
    var list = Number(p && p.list) || 0, price = Number(p && p.price) || 0;
    return list > price && list > 0 ? Math.round((1 - price / list) * 100) : 0;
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

  function emptyHtml(title, sub, extra) {
    return '<div class="empty" style="grid-column:1/-1">' +
      '<div class="ico">🔍</div>' +
      '<div style="font-size:15px;font-weight:700;color:var(--ink)">' + esc(title) + '</div>' +
      (sub ? '<div style="margin-top:6px">' + esc(sub) + '</div>' : '') +
      (extra || '') +
      '</div>';
  }

  function popularLinks() {
    return '<div class="cat-icons" style="justify-content:center">' + POPULAR.map(function (k) {
      return '<a href="/search?q=' + encodeURIComponent(k) + '">' +
        '<span class="ic" aria-hidden="true">' + popIcon(k) + '</span><span>' + esc(k) + '</span></a>';
    }).join('') + '</div>';
  }

  /* --------------------------------------------------------------- 搜索 */
  function terms(q) {
    return String(q || '').toLowerCase().replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/).filter(Boolean);
  }

  function relaxed(q) {
    var ts = terms(q);
    if (!ts.length) return Promise.resolve([]);
    return BL.index.load().then(function (all) {
      var scored = [];
      for (var i = 0; i < all.length; i++) {
        var r = all[i];
        var hay = String(r.name || '') + ' ' + String(r.brand || '') + ' ' +
          ((r.cats && r.cats.join) ? r.cats.join(' ') : '');
        hay = hay.toLowerCase();
        var score = 0;
        for (var j = 0; j < ts.length; j++) if (hay.indexOf(ts[j]) !== -1) score += 1;
        if (score) scored.push({ r: r, s: score });
      }
      scored.sort(function (a, b) {
        return b.s - a.s || (Number(b.r.rc) || 0) - (Number(a.r.rc) || 0);
      });
      return scored.slice(0, 200).map(function (x) { return x.r; });
    });
  }

  function doSearch(q) {
    var key = q.toLowerCase();
    if (CACHE[key]) return CACHE[key];
    CACHE[key] = BL.index.search(q, { limit: 200 }).then(function (rows) {
      if (rows && rows.length) return rows;
      /* 多词组合全命中不足时，退化为「任一词命中 name/brand/cats」并按命中数排序 */
      return relaxed(q);
    }).catch(function (e) {
      delete CACHE[key];
      throw e;
    });
    return CACHE[key];
  }

  /* ------------------------------------------------------------ 渲染入口 */
  function render() {
    var my = ++seq;
    var q = state.q;
    var input = $('#sq');
    if (input && input.value !== q) input.value = q;

    if (!q) { renderNoQuery(); return; }

    document.title = 'Hasil pencarian "' + q + '" | Blibli';
    $('#res-h1').innerHTML = 'Hasil pencarian "' + esc(q) + '"';
    $('#res-cnt').textContent = 'Memuat…';
    $('#popular').innerHTML = '';
    $('#brand-filter').innerHTML = '';
    $('#listing-head').innerHTML = '';
    $('#pager').innerHTML = '';
    $('#grid').innerHTML = skeletonCards(12);

    doSearch(q).then(function (rows) {
      if (my !== seq) return;
      $('#res-cnt').textContent = BL.fmt.num(rows.length) + ' produk ditemukan';
      paintBrands(rows);
      paintList(rows);
    }).catch(function () {
      if (my !== seq) return;
      $('#res-cnt').textContent = '';
      $('#brand-filter').innerHTML = '';
      $('#listing-head').innerHTML = '';
      $('#pager').innerHTML = '';
      $('#grid').innerHTML = emptyHtml('Pencarian belum tersedia',
        'Indeks pencarian (/data/index.json.gz) belum dapat dimuat. Jalankan build data lalu muat ulang.',
        '<div style="margin-top:14px"><a href="/catalog" style="color:var(--blue);font-weight:700">Jelajahi kategori</a></div>');
    });
  }

  function renderNoQuery() {
    document.title = 'Cari Produk | Blibli';
    $('#res-h1').textContent = 'Cari produk di Blibli';
    $('#res-cnt').textContent = 'Ketik kata kunci, atau mulai dari pencarian populer ini';
    $('#brand-filter').innerHTML = '';
    $('#listing-head').innerHTML = '';
    $('#pager').innerHTML = '';
    $('#grid').innerHTML = '';
    $('#popular').innerHTML = POPULAR.map(function (k) {
      return '<a href="/search?q=' + encodeURIComponent(k) + '">' +
        '<span class="ic" aria-hidden="true">' + popIcon(k) + '</span><span>' + esc(k) + '</span></a>';
    }).join('');
  }

  function paintBrands(rows) {
    var map = Object.create(null), order = [];
    rows.forEach(function (r) {
      var b = String(r.brand || '').trim();
      if (!b) return;
      if (!map[b]) { map[b] = 0; order.push(b); }
      map[b] += 1;
    });
    var box = $('#brand-filter');
    if (order.length < 2) { box.innerHTML = ''; return; }
    order.sort(function (a, b) { return map[b] - map[a] || a.localeCompare(b); });
    var top = order.slice(0, 12);
    state.brand.forEach(function (b) { if (top.indexOf(b) === -1) top.push(b); });
    box.innerHTML = '<div class="search-filters"><h4>Filter brand</h4><div class="opts">' +
      top.map(function (b) {
        var on = state.brand.indexOf(b) !== -1;
        return '<label><input type="checkbox" data-brand="' + esc(b) + '"' + (on ? ' checked' : '') + '>' +
          '<span>' + esc(b) + '</span><span class="num">(' + BL.fmt.num(map[b] || 0) + ')</span></label>';
      }).join('') +
      (state.brand.length ? '<button type="button" class="btn ghost sm reset" data-reset>Reset brand</button>' : '') +
      '</div></div>';
  }

  function paintList(rows) {
    var list = rows.slice();
    if (state.brand.length) {
      list = list.filter(function (p) { return state.brand.indexOf(String(p.brand || '')) !== -1; });
    }
    var sort = state.sort;
    if (sort === 'cheapest') list.sort(function (a, b) { return (Number(a.price) || 0) - (Number(b.price) || 0); });
    else if (sort === 'expensive') list.sort(function (a, b) { return (Number(b.price) || 0) - (Number(a.price) || 0); });
    else if (sort === 'rating') list.sort(function (a, b) {
      return (Number(b.rating) || 0) - (Number(a.rating) || 0) || (Number(b.rc) || 0) - (Number(a.rc) || 0);
    });
    else if (sort === 'discount') list.sort(function (a, b) {
      return discOf(b) - discOf(a) || (Number(b.rc) || 0) - (Number(a.rc) || 0);
    });
    /* relevan：保持 BL.index.search 的原序（已按评论数/命中数排序） */

    var pages = Math.max(1, Math.ceil(list.length / PER));
    var page = Math.min(state.page, pages);
    var start = (page - 1) * PER;
    var items = list.slice(start, start + PER);

    $('#listing-head').innerHTML =
      '<span class="cnt">' + (state.brand.length
        ? BL.fmt.num(list.length) + ' ditampilkan'
        : 'Urutkan hasil pencarian') + '</span>' +
      '<div class="sorts" role="group" aria-label="Urutkan hasil">' +
      SORTS.map(function (s) {
        return '<button type="button" class="sort-btn' + (s.k === sort ? ' on' : '') + '" data-sort="' +
          s.k + '" aria-pressed="' + (s.k === sort ? 'true' : 'false') + '">' + s.label + '</button>';
      }).join('') + '</div>';

    if (!items.length) {
      $('#grid').innerHTML = emptyHtml(
        'Produk tidak ditemukan',
        'Tidak ada hasil untuk "' + state.q + '" dengan filter ini. Coba kata kunci lain:',
        popularLinks() + (state.brand.length
          ? '<div style="margin-top:14px"><button type="button" class="btn sm" data-reset>Reset brand</button></div>'
          : '')
      );
    } else {
      BL.cards(items, '#grid');
    }

    paintPager(page, pages);
  }

  function pageWindow(cur, total) {
    var n = Math.min(7, total);
    var start = Math.max(1, Math.min(cur - Math.floor(n / 2), total - n + 1));
    var out = [];
    for (var i = 0; i < n; i++) out.push(start + i);
    return out;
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
  function bind() {
    var form = $('#srch-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = $('#sq');
        var v = input ? input.value.trim() : '';
        var p = new URLSearchParams(location.search);
        if (v) p.set('q', v); else p.delete('q');
        p.delete('page');
        var qs = p.toString();
        var url = location.pathname + (qs ? '?' + qs : '');
        if (url !== location.pathname + location.search) history.pushState({ search: 1 }, '', url);
        state = read();
        render();
        try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (err) { window.scrollTo(0, 0); }
      });
    }

    document.addEventListener('change', function (e) {
      var t = e.target;
      if (!t || !t.matches) return;
      if (t.matches('input[type=checkbox][data-brand]')) {
        var names = BL.$$('#brand-filter input[data-brand]')
          .filter(function (x) { return x.checked; })
          .map(function (x) { return x.getAttribute('data-brand'); });
        commit({
          brand: names.length ? names.map(encodeURIComponent).join(',') : '',
          page: ''
        });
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

      if (t.closest('[data-reset]')) { commit({ brand: '', page: '' }); return; }
    });

    window.addEventListener('popstate', function () {
      state = read();
      render();
    });
  }

  /* ---------------------------------------------------------------- 启动 */
  BL.mount({ q: state.q });
  bind();
  render();
})();
