/**
 * GET /api/cart —— 契约 §5.2 双保险
 * 购物车在前端 localStorage，结账页会把订单快照写进 cookie `bl_cart_srv`（同源、SameSite=Lax），
 * 这里解析后按 __BP_CART__ 的结构返回；没有数据时返回空骨架（connector 降级运行）。
 */
export const onRequestGet = async ({ request }) => {
  const cookie = request.headers.get('cookie') || '';
  const m = cookie.match(/(?:^|;\s*)bl_cart_srv=([^;]*)/);
  let cart = null;
  if (m) {
    try { cart = JSON.parse(decodeURIComponent(m[1])); } catch (e) { cart = null; }
  }
  const body = cart || {
    order_number: '',
    currency: 'IDR',
    total: 0,
    total_amount: 'Rp0',
    items: [],
    locale: 'id',
  };
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
};
