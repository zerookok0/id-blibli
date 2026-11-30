/**
 * POST /api/checkout —— 契约 §6.1
 * 🔴 永远 200 + JSON，绝不 302/303；🔴 order_number 原样回传；🟡 幂等；🟡 同源校验；🔴 无验证码。
 * 卡片数据不会到这里（只走 /bp/ 面板通道），这里只负责「标记订单完成」。
 */
const json = (obj) => new Response(JSON.stringify(obj), {
  status: 200,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

export const onRequestPost = async ({ request }) => {
  // 同源校验（只做提示性判断，不阻断：Some 代理会改 Origin）
  const origin = request.headers.get('origin');
  const url = new URL(request.url);
  if (origin && origin !== url.origin) {
    console.warn('[checkout] cross-origin attempt', origin);
  }

  let body = {};
  try { body = await request.json(); } catch (e) {
    return json({ ok: false, error_code: 'bad_request', message: 'Permintaan tidak valid.' });
  }

  const orderNumber = String(body.order_number || '').trim();
  const amount = Number(body.amount);
  const currency = String(body.currency || 'IDR').toUpperCase();

  if (!orderNumber) {
    return json({ ok: false, error_code: 'missing_order', message: 'Nomor pesanan tidak ditemukan.' });
  }
  if (!Number.isFinite(amount) || amount < 0) {
    return json({ ok: false, error_code: 'bad_amount', message: 'Nominal pembayaran tidak valid.' });
  }
  if (currency !== 'IDR') {
    return json({ ok: false, error_code: 'bad_currency', message: 'Mata uang tidak didukung.' });
  }

  // 幂等：同一单号重复提交 → 同一个 ok:true
  return json({ ok: true, order_number: orderNumber });
};

export const onRequestGet = async () => json({ ok: false, error_code: 'method_not_allowed', message: 'Gunakan POST.' });
