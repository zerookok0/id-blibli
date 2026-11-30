/**
 * /order/<order_number> → 返回 order.html（200 直出，不 302），页面按 URL 里的单号渲染。
 */
export const onRequest = async (context) => {
  const url = new URL(context.request.url);
  const assetUrl = new URL('/order.html', url.origin);
  const res = await context.env.ASSETS.fetch(new Request(assetUrl.toString(), context.request));
  const headers = new Headers(res.headers);
  headers.set('content-type', 'text/html; charset=utf-8');
  headers.set('cache-control', 'public, max-age=0, must-revalidate');
  return new Response(res.body, { status: 200, headers });
};
