/* 购物车页 */
(function () {
  'use strict';
  BL.mount();

  function row(it) {
    return '<div class="cart-row" data-id="' + BL.fmt.esc(it.id) + '">' +
      '<img src="' + BL.fmt.esc(BL.img.medium(it.img)) + '" alt="" onerror="BL.img.onError(this)">' +
      '<div class="nm"><a href="/p/' + encodeURIComponent(it.id) + '">' + BL.fmt.esc(it.name) + '</a>' +
      (it.brand ? '<div style="font-size:11.5px;color:#757575;margin-top:4px">' + BL.fmt.esc(it.brand) + '</div>' : '') +
      '</div>' +
      '<div class="pr">' + BL.fmt.rp(it.price) + (it.list > it.price ? '<div style="font-size:11px;color:#9e9e9e"><s>' + BL.fmt.rp(it.list) + '</s></div>' : '') + '</div>' +
      '<div class="qty"><button type="button" data-act="dec">−</button><input type="text" inputmode="numeric" value="' + it.qty + '" data-act="set"><button type="button" data-act="inc">+</button></div>' +
      '<button class="rm" type="button" data-act="rm" aria-label="Hapus">✕</button>' +
      '</div>';
  }

  function paint() {
    var items = BL.cart.items();
    var root = BL.$('#cart-root');
    if (!items.length) {
      root.innerHTML = '<div class="empty"><div class="ico">🛒</div><p>Keranjang kamu masih kosong.</p>' +
        '<p style="margin-top:14px"><a class="btn" href="/catalog">Mulai belanja</a></p></div>';
      return;
    }
    var sub = BL.cart.subtotal();
    var save = BL.cart.savings();
    // 按卖家居中分组（源站手机端是「店铺分组 + 全选 + 底部结算条」）
    var groups = {};
    items.forEach(function (it) {
      var k = it.mid || 'Blibli';
      (groups[k] = groups[k] || []).push(it);
    });
    var grouped = Object.keys(groups).map(function (mid) {
      return '<div class="cart-store">' +
        '<div class="st-head"><span class="st-ico">🏬</span><b>' + BL.fmt.esc(mid === 'Blibli' ? 'Disediakan Blibli' : 'Toko ' + mid) + '</b>' +
        '<span class="st-badge">Dikirim oleh Blibli</span></div>' +
        groups[mid].map(row).join('') + '</div>';
    }).join('');
    root.innerHTML = '<div class="cart-grid"><div>' +
      grouped +
      '<div style="margin-top:14px;font-size:12px;color:var(--muted)">Harga sudah termasuk pajak. Gratis ongkir untuk pesanan tertentu.</div>' +
      '</div>' +
      '<aside class="sum-card"><h3 style="font-size:14px;margin-bottom:10px">Ringkasan pesanan</h3>' +
      '<div class="sum-row"><span>Total harga (' + BL.cart.count() + ' barang)</span><span>' + BL.fmt.rp(sub) + '</span></div>' +
      (save > 0 ? '<div class="sum-row" style="color:var(--green)"><span>Hemat</span><span>-' + BL.fmt.rp(save) + '</span></div>' : '') +
      '<div class="sum-row"><span>Pengiriman</span><span>Gratis</span></div>' +
      '<div class="sum-row total"><span>Total</span><span>' + BL.fmt.rp(sub) + '</span></div>' +
      '<a class="btn block" style="margin-top:14px" href="/checkout">Lanjut ke pembayaran</a>' +
      '<a class="btn ghost block" style="margin-top:8px" href="/catalog">Lanjut belanja</a>' +
      '</aside></div>' +
      '<div class="m-cartbar">' +
      '<div class="tot"><span>Total</span><b>' + BL.fmt.rp(sub) + '</b></div>' +
      '<a class="btn" href="/checkout">Buat pesanan (' + BL.cart.count() + ')</a>' +
      '</div>';
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (!b) return;
    var rowEl = b.closest('.cart-row');
    if (!rowEl) return;
    var id = rowEl.getAttribute('data-id');
    var act = b.getAttribute('data-act');
    var items = BL.cart.items();
    var it = items.find(function (x) { return x.id === id; });
    if (!it) return;
    if (act === 'inc') BL.cart.setQty(id, it.qty + 1);
    if (act === 'dec') BL.cart.setQty(id, Math.max(1, it.qty - 1));
    if (act === 'rm') { BL.cart.remove(id); BL.toast('Produk dihapus dari keranjang'); }
    if (act === 'set') return;
  });

  document.addEventListener('change', function (e) {
    var inp = e.target.closest('input[data-act="set"]');
    if (!inp) return;
    var rowEl = inp.closest('.cart-row');
    BL.cart.setQty(rowEl.getAttribute('data-id'), inp.value);
  });

  window.addEventListener('cart:change', paint);
  paint();
})();
