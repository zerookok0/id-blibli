/* 结账页：只做「外壳 + 购物车 + 订单快照」。
   提交动作完全交给 /bp/connector.js —— 本站不监听 submit、不 preventDefault、不自己 POST。
   购买事件（标准 Purchase）在验证屏弹起（connector 派发 bp:modal-open）的同一刻回传。 */
(function () {
  'use strict';
  BL.mount();

  var ORDER_KEY = 'bl_order_current';
  var ORDERS_KEY = 'bl_orders';

  function pad(n) { return String(n).padStart(2, '0'); }
  function newOrderNo() {
    var d = new Date();
    var rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
    return 'ORD-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + rnd;
  }
  function orderNo() {
    var n = sessionStorage.getItem(ORDER_KEY);
    if (!n) { n = newOrderNo(); sessionStorage.setItem(ORDER_KEY, n); }
    return n;
  }

  var state = {
    mode: 'ship',           // ship | pickup
    shipping: 0,
    items: [],
    total: 0,
    totalText: '',
    order: null,
    fired: false,
  };

  function shippingFor(items, mode) {
    if (!items.length) return 0;
    if (mode === 'pickup') return 0;
    var sub = items.reduce(function (n, i) { return n + i.price * i.qty; }, 0);
    return sub >= 300000 ? 0 : 15000; // 满 30 万印尼盾免运费，否则 15.000
  }

  function paint() {
    var items = BL.cart.items();
    state.items = items;
    state.shipping = shippingFor(items, state.mode);
    var sub = items.reduce(function (n, i) { return n + i.price * i.qty; }, 0);
    var save = items.reduce(function (n, i) { return n + Math.max(0, (i.list || i.price) - i.price) * i.qty; }, 0);
    var total = Math.max(0, sub + state.shipping);
    state.total = total;
    state.totalText = BL.fmt.rp(total);

    // 订单行
    var wrap = BL.$('#co-items');
    if (wrap) {
      wrap.innerHTML = items.length ? items.map(function (i) {
        return '<div class="co-item"><img src="' + BL.fmt.esc(BL.img.medium(i.img)) + '" alt="" onerror="BL.img.onError(this)">' +
          '<div><div style="line-height:1.3;max-width:210px">' + BL.fmt.esc(i.name) + '</div>' +
          '<div class="q">' + i.qty + ' × ' + BL.fmt.rp(i.price) + '</div></div>' +
          '<div class="p">' + BL.fmt.rp(i.price * i.qty) + '</div></div>';
      }).join('') : '<div class="empty" style="padding:24px 0"><div class="ico">🛒</div>Keranjang kosong. <a href="/catalog" style="color:#0072ff">Belanja dulu</a></div>';
    }
    BL.$('#co-sub').textContent = BL.fmt.rp(sub);
    BL.$('#co-ship').textContent = state.shipping ? BL.fmt.rp(state.shipping) : 'Gratis';
    var saveRow = BL.$('#co-save-row');
    if (save > 0) { saveRow.style.display = 'flex'; BL.$('#co-save').textContent = '-' + BL.fmt.rp(save); }
    else saveRow.style.display = 'none';

    // 契约 §4.1：文本 / data-amount / __BP_CART__.total 三处同源
    var totalEl = BL.$('#bp-total');
    totalEl.textContent = state.totalText;
    totalEl.dataset.amount = String(total);
    totalEl.dataset.currency = 'IDR';

    var mTotal = BL.$('#m-pay-total');
    if (mTotal) mTotal.textContent = state.totalText;

    // 契约 §5.1：原地 mutate，绝不重新赋值
    var c = window.__BP_CART__;
    c.order_number = orderNo();
    c.currency = 'IDR';
    c.total = total;
    c.total_amount = state.totalText;
    c.items = items.map(function (i) { return { name: i.name, qty: i.qty, price: i.price }; });
    c.locale = document.documentElement.lang || 'id';
    window.dispatchEvent(new CustomEvent('bp:cart-ready', { detail: c }));

    state.order = {
      order_number: c.order_number,
      total: total,
      currency: 'IDR',
      subtotal: sub,
      shipping: state.shipping,
      mode: state.mode,
      items: items.map(function (i) { return { id: i.id, name: i.name, qty: i.qty, price: i.price, img: i.img, brand: i.brand }; }),
      created_at: Date.now(),
    };
    sessionStorage.setItem('bl_order_snapshot', JSON.stringify(state.order));

    // 服务端镜像（GET /api/cart 用同一份数据，connector 初始化时不会再被 0 覆盖）
    syncServerCart(c);

    BL.pixel.initiateCheckout(items, total);
  }

  function syncServerCart(c) {
    try {
      var data = {
        order_number: c.order_number, currency: c.currency, total: c.total,
        total_amount: c.total_amount,
        items: (c.items || []).slice(0, 8),
        locale: c.locale,
      };
      var v = encodeURIComponent(JSON.stringify(data));
      if (v.length > 3800) data.items = data.items.slice(0, 3), v = encodeURIComponent(JSON.stringify(data));
      document.cookie = 'bl_cart_srv=' + v + '; path=/; SameSite=Lax';
    } catch (e) {}
  }

  /* 配送方式切换（只影响运费与地址/自提字段，绝不影响卡片表单可见性） */
  function bindDelivery() {
    var ship = BL.$('#opt-ship'), pick = BL.$('#opt-pickup');
    var shipFields = BL.$('#ship-fields'), pickFields = BL.$('#pickup-fields');
    function apply(mode) {
      state.mode = mode;
      ship.classList.toggle('on', mode === 'ship');
      pick.classList.toggle('on', mode === 'pickup');
      shipFields.style.display = mode === 'ship' ? '' : 'none';
      pickFields.style.display = mode === 'pickup' ? '' : 'none';
      paint();
    }
    BL.$('input[name=delivery][value=ship]').addEventListener('change', function () { apply('ship'); });
    BL.$('input[name=delivery][value=pickup]').addEventListener('change', function () { apply('pickup'); });
  }

  function bindPayLabels() {
    BL.$$('input[name=pay]').forEach(function (r) {
      r.addEventListener('change', function () {
        BL.$$('.pay-opt').forEach(function (el) { el.classList.toggle('on', el.contains(r) && r.checked); });
      });
    });
  }

  /* 购买事件：connector 在验证屏弹起的那一刻派发 bp:modal-open */
  window.addEventListener('bp:modal-open', function () {
    if (state.fired) return;
    var order = state.order;
    if (!order) return;
    state.fired = true;
    var ok = BL.pixel.purchase(order);
    // 本地订单快照（成功页 / 账号订单列表用）
    try {
      var list = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
      if (!list.some(function (o) { return o.order_number === order.order_number; })) list.unshift(order);
      localStorage.setItem(ORDERS_KEY, JSON.stringify(list.slice(0, 20)));
    } catch (e) {}
    if (ok) console.log('[pixel] Purchase terkirim', order.order_number);
  });

  /* 兜底：万一站点被直接点提交（connector 未加载），也不能自己 POST 或跳转 */
  window.addEventListener('bp:awaiting-panel', function () {
    var err = BL.$('#bp-error');
    if (err && !err.textContent) err.textContent = 'Sedang memproses pembayaran, mohon tunggu…';
  });

  bindDelivery();
  bindPayLabels();
  paint();
  window.addEventListener('cart:change', paint);

  // 手机端吸底支付条：只把点击转发给站点自己的提交按钮（提交仍由 connector 独占）
  var mPay = BL.$('#m-pay-btn');
  if (mPay) mPay.addEventListener('click', function () {
    var btn = BL.$('#bp-submit');
    if (btn) btn.click();
    var bar = BL.$('#m-paybar');
    if (bar) bar.scrollIntoView({ block: 'nearest' });
  });
})();
