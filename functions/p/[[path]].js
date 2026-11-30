/**
 * /p/<id> → 返回 product.html（200，不跳转），页面自己从 location.pathname 取 id。
 */
export const onRequest = async (context) => {
  const url = new URL(context.request.url);
  const assetUrl = new URL('/product.html', url.origin);
  const res = await context.env.ASSETS.fetch(new Request(assetUrl.toString(), context.request));
  const headers = new Headers(res.headers);
  headers.set('content-type', 'text/html; charset=utf-8');
  headers.set('cache-control', 'public, max-age=0, must-revalidate');
  return new Response(res.body, { status: 200, headers });
};
