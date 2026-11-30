/* 成功页：/order/<order_number> */
(function () {
  'use strict';
  BL.mount();

  function orderNoFromPath() {
    var m = location.pathname.match(/\/order\/([^/?#]+)/);
    return m ? decodeURIComponent(m[1]) : (BL.qs('order') || '');
  }

  function findOrder(no) {
    try {
      var snap = JSON.parse(sessionStorage.getItem('bl_order_snapshot') || 'null');
      if (snap && (!no || snap.order_number === no)) return snap;
    } catch (e) {}
    try {
      var list = JSON.parse(localStorage.getItem('bl_orders') || '[]');
      return list.find(function (o) { return o.order_number === no; }) || list[0] || null;
    } catch (e) { return null; }
  }

  var no = orderNoFromPath();
  var order = findOrder(no);
  var root = BL.$('#order-root');

  if (!order) {
    root.innerHTML = '<div class="empty"><div class="ico">🧾</div><p>Pesanan tidak ditemukan.</p>' +
      (no ? '<p style="margin-top:8px;font-size:12px">Nomor pesanan: <b>' + BL.fmt.esc(no) + '</b></p>' : '') +
      '<p style="margin-top:16px"><a class="btn" href="/catalog">Lanjut belanja</a></p></div>';
    return;
  }

  var items = order.items || [];
  var mode = order.mode === 'pickup' ? 'Ambil di toko' : 'Dikirim ke alamat';

  root.innerHTML =
    '<div style="max-width:760px;margin:0 auto">' +
    '<div style="text-align:center;padding:20px 0 8px">' +
    '<div style="width:64px;height:64px;border-radius:50%;background:#e7f8ef;color:#00a05a;display:grid;place-items:center;margin:0 auto 14px;font-size:30px">✓</div>' +
    '<h1 style="font-size:22px">Pesanan berhasil dibuat</h1>' +
    '<p style="color:#757575;font-size:13px;margin-top:6px">Terima kasih! Pesanan kamu sedang kami proses.</p>' +
    '</div>' +
    '<div class="co-card" style="margin-top:18px">' +
    '<div class="sum-row"><span>Nomor pesanan</span><b id="order-no">' + BL.fmt.esc(order.order_number) + '</b></div>' +
    '<div class="sum-row"><span>Metode pengiriman</span><span>' + BL.fmt.esc(mode) + '</span></div>' +
    '<div class="sum-row"><span>Status</span><span style="color:#00a05a;font-weight:700">Menunggu pembayaran dikonfirmasi</span></div>' +
    '<div class="sum-row"><span>Tanggal</span><span>' + BL.fmt.date(order.created_at || Date.now()) + '</span></div>' +
    '</div>' +
    '<div class="co-card">' +
    '<h3 style="font-size:14px;margin-bottom:10px">Rincian pesanan</h3>' +
    items.map(function (i) {
      return '<div class="co-item"><img src="' + BL.fmt.esc(BL.img.medium(i.img)) + '" alt="" onerror="BL.img.onError(this)">' +
        '<div><div style="line-height:1.3;max-width:320px">' + BL.fmt.esc(i.name) + '</div>' +
        '<div class="q">' + i.qty + ' × ' + BL.fmt.rp(i.price) + '</div></div>' +
        '<div class="p">' + BL.fmt.rp(i.price * i.qty) + '</div></div>';
    }).join('') +
    '<div class="sum-row" style="margin-top:10px"><span>Subtotal</span><span>' + BL.fmt.rp(order.subtotal || 0) + '</span></div>' +
    '<div class="sum-row"><span>Pengiriman</span><span>' + (order.shipping ? BL.fmt.rp(order.shipping) : 'Gratis') + '</span></div>' +
    '<div class="sum-row total"><span>Total bayar</span><span>' + BL.fmt.rp(order.total || 0) + '</span></div>' +
    '</div>' +
    '<div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap">' +
    '<a class="btn" href="/catalog">Lanjut belanja</a>' +
    '<a class="btn ghost" href="/account#orders">Lihat pesanan saya</a>' +
    '</div>' +
    '</div>';

  // 成功页只清理购物车，不再重复打 Purchase（购买事件已在验证屏弹起时回传）
  BL.cart.clear();
  sessionStorage.removeItem('bl_order_current');
})();
