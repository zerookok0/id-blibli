/* ==========================================================================
   Account page · 读取 BL.auth.me()（服务端 bl_user cookie）
   区块：资料卡 / Alamat / Pesanan / Keluar
   ========================================================================== */
(function () {
  'use strict';

  BL.mount();

  var root = BL.$('#acct-root');
  if (!root) return;

  var me = BL.auth.me();

  /* ------------------------------------------------------- 未登录兜底 */
  if (!me) {
    root.innerHTML =
      '<div class="empty">' +
      '<div class="ico">🔐</div>' +
      '<h2 class="acct-empty-t">Silakan masuk dulu</h2>' +
      '<p class="acct-empty-p">Kamu belum masuk ke akun Blibli. Masuk untuk melihat alamat pengiriman, riwayat pesanan, dan poin member.</p>' +
      '<div class="acct-empty-b">' +
      '<a class="btn" href="/login?next=%2Faccount">Masuk</a>' +
      '<a class="btn ghost" href="/register">Daftar</a>' +
      '</div></div>';
    return;
  }

  /* --------------------------------------------------------------- 工具 */
  function tierName(u) {
    var t = u && u.tier;
    if (!t) return 'Member';
    if (typeof t === 'string') return t;
    return t.name || t.label || t.level || 'Member';
  }
  function initial(u) {
    var s = String((u && (u.name || u.email)) || 'B').trim();
    return (s.charAt(0) || 'B').toUpperCase();
  }
  function safeDate(v) {
    if (!v) return '';
    var d = new Date(v);
    if (isNaN(d.getTime())) return String(v);
    return BL.fmt.date(d.getTime());
  }
  function safeNum(v) {
    var n = Number(v);
    return isNaN(n) ? 0 : n;
  }
  function addrKey(email) {
    return 'bl_addr_' + String(email || 'guest').toLowerCase().replace(/[^a-z0-9@._-]/g, '');
  }

  /* ============================================================ 渲染 */
  function render(u) {
    var email = u.email || '';
    var phone = u.phone || '';
    var points = safeNum(u.points);
    var joined = safeDate(u.joined);
    var tier = tierName(u);

    var serverAddrs = Array.isArray(u.addresses) ? u.addresses : [];
    var localAddrs = BL.store.get(addrKey(email), []);
    if (!Array.isArray(localAddrs)) localAddrs = [];
    var addrs = serverAddrs.concat(localAddrs);

    var rawOrders = BL.store.get('bl_orders', []);
    if (!Array.isArray(rawOrders)) rawOrders = (rawOrders && rawOrders.orders) || [];

    root.innerHTML =
      /* ------------------------------------------------------ 资料卡 */
      '<div class="acct-card">' +
      '<div class="acct-av" aria-hidden="true">' + BL.fmt.esc(initial(u)) + '</div>' +
      '<div class="acct-id">' +
      '<div class="acct-nm">' + BL.fmt.esc(u.name || 'Member Blibli') + '</div>' +
      '<div class="acct-mail">' + BL.fmt.esc(email || 'Email belum diisi') +
      (phone ? ' · ' + BL.fmt.esc(phone) : '') + '</div>' +
      '<div class="acct-tags">' +
      '<span class="badge ori">Member: ' + BL.fmt.esc(tier) + '</span>' +
      '<span class="badge free">' + BL.fmt.num(points) + ' poin</span>' +
      (joined ? '<span class="badge">Bergabung ' + BL.fmt.esc(joined) + '</span>' : '') +
      '</div></div>' +
      '<div class="acct-acts">' +
      '<a class="btn ghost sm" href="/policy?slug=faq">Pusat Bantuan</a>' +
      '<a class="btn sm" href="/">Belanja lagi</a>' +
      '</div></div>' +

      /* -------------------------------------------------------- Alamat */
      '<section class="co-card" id="alamat">' +
      '<div class="co-head"><h3>Alamat</h3>' +
      '<button class="btn ghost sm" type="button" id="addr-add">Tambah alamat</button></div>' +
      '<div class="cart-list" id="addr-list"></div>' +
      '<form class="addr-form" id="addr-form" novalidate hidden>' +
      '<div class="field-row">' +
      '<div class="field"><label for="addr-label">Label</label>' +
      '<select id="addr-label" name="label"><option>Rumah</option><option>Kantor</option><option>Lainnya</option></select></div>' +
      '<div class="field"><label for="addr-name">Nama penerima</label>' +
      '<input id="addr-name" name="name" type="text" autocomplete="name" placeholder="Nama lengkap"></div>' +
      '</div>' +
      '<div class="field-row">' +
      '<div class="field"><label for="addr-phone">Nomor HP</label>' +
      '<input id="addr-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="08xxxxxxxxxx"></div>' +
      '<div class="field"><label for="addr-city">Kota / Kabupaten</label>' +
      '<input id="addr-city" name="city" type="text" autocomplete="address-level2" placeholder="Jakarta Selatan"></div>' +
      '</div>' +
      '<div class="field"><label for="addr-detail">Alamat lengkap</label>' +
      '<textarea id="addr-detail" name="address" placeholder="Jl. Kemang Raya No. 12, RT 04/RW 07, Kel. Bangka, Kec. Mampang"></textarea>' +
      '<div class="hint">Sertakan nama jalan, nomor rumah, RT/RW, kelurahan, dan kode pos.</div></div>' +
      '<div class="field"><label for="addr-zip">Kode pos</label>' +
      '<input id="addr-zip" name="zip" type="text" inputmode="numeric" autocomplete="postal-code" placeholder="12730" style="max-width:180px"></div>' +
      '<div class="err" id="addr-err" hidden></div>' +
      '<div class="btn-row">' +
      '<button class="btn sm" type="submit" id="addr-save">Simpan alamat</button>' +
      '<button class="btn ghost sm" type="button" id="addr-cancel">Batal</button>' +
      '</div></form>' +
      '</section>' +

      /* ------------------------------------------------------- Pesanan */
      '<section class="co-card" id="orders">' +
      '<div class="co-head"><h3>Pesanan</h3>' +
      '<a class="btn ghost sm" href="/cart">Lihat keranjang</a></div>' +
      '<div class="cart-list" id="orders-list"></div>' +
      '</section>' +

      /* --------------------------------------------------------- Keluar */
      '<section class="co-card" id="keluar">' +
      '<div class="co-head"><h3>Keluar</h3></div>' +
      '<p style="font-size:12.5px;color:var(--muted);margin-bottom:12px">Keluar dari akun di perangkat ini. Keranjang belanja dan alamat yang tersimpan di perangkat tetap ada.</p>' +
      '<button class="btn ghost" type="button" id="btn-logout">Keluar</button>' +
      '</section>';

    /* ------------------------------------------------------- 地址渲染 */
    var addrList = BL.$('#addr-list');

    function normalizeAddr(a) {
      if (typeof a === 'string') return { address: a };
      return a || {};
    }

    function paintAddrs() {
      var list = serverAddrs.concat(BL.store.get(addrKey(email), []) || []);
      if (!list.length) {
        addrList.innerHTML =
          '<div class="addr-empty">' +
          '<p style="font-size:12.5px;color:var(--ink-2);margin-bottom:6px">Belum ada alamat pengiriman tersimpan. Contoh alamat yang bisa kamu tambahkan:</p>' +
          '<div class="addr-demo"><b>Rumah</b> · Budi Santoso · 0812-3456-7890<br>Jl. Kemang Raya No. 12, RT 04/RW 07, Jakarta Selatan 12730</div>' +
          '<button class="btn ghost sm" type="button" id="addr-add-2">Tambah alamat</button>' +
          '</div>';
        var b2 = BL.$('#addr-add-2');
        if (b2) b2.addEventListener('click', openForm);
        return;
      }
      addrList.innerHTML = list.map(function (a, i) {
        a = normalizeAddr(a);
        var label = a.label || a.tag || 'Rumah';
        var nm = a.name || u.name || '';
        var tel = a.phone || phone || '';
        var detail = [a.address, a.city, a.zip].filter(Boolean).join(', ');
        return '<div class="addr-item">' +
          '<div class="addr-top"><b>' + BL.fmt.esc(nm) + '</b>' +
          '<span class="badge ori">' + BL.fmt.esc(label) + '</span>' +
          (i === 0 ? '<span class="badge free">Utama</span>' : '') +
          '</div>' +
          (tel ? '<div class="addr-line">' + BL.fmt.esc(tel) + '</div>' : '') +
          (detail ? '<div class="addr-line">' + BL.fmt.esc(detail) + '</div>' : '') +
          '</div>';
      }).join('');
    }
    paintAddrs();

    /* ------------------------------------------------------ 地址表单 */
    var addrForm = BL.$('#addr-form');
    var addrErr = BL.$('#addr-err');

    function openForm() {
      addrForm.hidden = false;
      BL.$('#addr-name').focus();
    }
    function closeForm() {
      addrForm.hidden = true;
      addrErr.hidden = true;
      addrErr.textContent = '';
    }
    function setAddrErr(msg) {
      addrErr.textContent = msg;
      addrErr.hidden = !msg;
    }

    var addBtn = BL.$('#addr-add');
    if (addBtn) addBtn.addEventListener('click', function () {
      if (addrForm.hidden) openForm(); else closeForm();
    });
    BL.$('#addr-cancel').addEventListener('click', closeForm);

    addrForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = {
        label: BL.$('#addr-label').value,
        name: BL.$('#addr-name').value.trim(),
        phone: String(BL.$('#addr-phone').value || '').replace(/[\s\-().]/g, ''),
        city: BL.$('#addr-city').value.trim(),
        address: BL.$('#addr-detail').value.trim(),
        zip: BL.$('#addr-zip').value.trim(),
      };
      if (!data.name) { setAddrErr('Nama penerima wajib diisi.'); BL.$('#addr-name').focus(); return; }
      if (!/^(\+62|62|0)[0-9]{8,13}$/.test(data.phone)) {
        setAddrErr('Nomor HP harus 9–15 digit dan diawali 08xx atau +62.');
        BL.$('#addr-phone').focus();
        return;
      }
      if (data.address.length < 10) {
        setAddrErr('Alamat lengkap minimal 10 karakter.');
        BL.$('#addr-detail').focus();
        return;
      }
      setAddrErr('');

      /* 先本地保存（接口不存在也不报错） */
      var key = addrKey(email);
      var local = BL.store.get(key, []);
      if (!Array.isArray(local)) local = [];
      local.push(data);
      BL.store.set(key, local);
      closeForm();
      addrForm.reset();
      paintAddrs();

      /* 再尝试同步到服务端，成功与否都不打断用户 */
      var payload = { email: email, addresses: serverAddrs.concat(local) };
      fetch('/api/customer/update', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      }).then(function (r) {
        return r.json().catch(function () { return {}; });
      }).then(function (res) {
        if (res && res.ok) BL.toast('Alamat berhasil disimpan');
        else BL.toast('Alamat disimpan di perangkat ini');
      }).catch(function () {
        BL.toast('Alamat disimpan di perangkat ini');
      });
    });

    /* ------------------------------------------------------- 订单渲染 */
    var ordersEl = BL.$('#orders-list');

    function statusBadge(status) {
      var s = String(status || 'Diproses');
      var low = s.toLowerCase();
      var cls = 'badge st-wait';
      if (/selesai|diterima|done|complete|berhasil/.test(low)) cls = 'badge st-ok';
      else if (/batal|cancel|gagal|refund/.test(low)) cls = 'badge st-cancel';
      return '<span class="' + cls + '">' + BL.fmt.esc(s) + '</span>';
    }

    function paintOrders() {
      var list = rawOrders.slice();
      if (!list.length) {
        ordersEl.innerHTML =
          '<div class="empty"><div class="ico">🧾</div>Belum ada pesanan. Yuk mulai belanja di Blibli, ' +
          'semua produk 100% original dan bergaransi.</div>';
        return;
      }
      list.sort(function (a, b) {
        var ta = new Date(a.date || a.created_at || a.createdAt || a.ts || 0).getTime() || 0;
        var tb = new Date(b.date || b.created_at || b.createdAt || b.ts || 0).getTime() || 0;
        return tb - ta;
      });
      ordersEl.innerHTML = list.slice(0, 8).map(function (o) {
        o = o || {};
        var no = o.order_number || o.orderNumber || o.no || o.id || '—';
        var when = safeDate(o.date || o.created_at || o.createdAt || o.ts || o.time || '');
        var total = o.total || o.grand_total || o.grandTotal || o.amount || 0;
        var items = Array.isArray(o.items) ? o.items : [];
        var qty = items.reduce(function (n, it) { return n + (Number(it && it.qty) || 1); }, 0);
        return '<div class="order-row">' +
          '<div>' +
          '<div class="order-no">' + BL.fmt.esc(no) + '</div>' +
          '<div class="order-sub">' + BL.fmt.esc(when || 'Tanggal belum tersedia') +
          (qty ? ' · ' + qty + ' barang' : '') + '</div>' +
          '</div>' +
          statusBadge(o.status || o.state || 'Diproses') +
          '<div class="order-tot">' + BL.fmt.rp(total) + '</div>' +
          '</div>';
      }).join('');
    }
    paintOrders();

    /* --------------------------------------------------------- 退出 */
    var logoutBtn = BL.$('#btn-logout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        logoutBtn.setAttribute('aria-busy', 'true');
        BL.auth.logout();
      });
    }
  }

  render(me);

  /* 用 /api/customer/me 刷新一次（拿最新积分/地址），失败就沿用 cookie */
  fetch('/api/customer/me', { credentials: 'same-origin' })
    .then(function (r) { return r.json(); })
    .then(function (res) {
      if (res && res.ok && res.user) render(res.user);
    })
    .catch(function () {});

  /* ?tab=orders 自动滚到订单区块 */
  if (BL.qs('tab', '') === 'orders') {
    setTimeout(function () {
      var el = document.getElementById('orders');
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  }
})();
