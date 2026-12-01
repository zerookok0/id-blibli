/**
 * /order/<order_number> → 返回 order.html（200 直出，URL 不变），页面按 URL 里的单号渲染。
 */
async function serveAsset(context, assetPath) {
  const url = new URL(context.request.url);
  const assetUrl = new URL(assetPath, url.origin).toString();
  let res = null;
  try {
    if (context.env && context.env.ASSETS && context.env.ASSETS.fetch) {
      res = await context.env.ASSETS.fetch(new Request(assetUrl, { method: 'GET', headers: context.request.headers }));
    }
  } catch (e) { res = null; }
  if (!res || !res.ok) {
    try { res = await fetch(assetUrl); } catch (e) { res = null; }
  }
  if (!res || !res.ok) {
    return new Response('Tidak dapat memuat halaman pesanan.', {
      status: 200,
      headers: { 'content-type': 'text/html; charset=utf-8' },
    });
  }
  const headers = new Headers(res.headers);
  headers.set('content-type', 'text/html; charset=utf-8');
  headers.set('cache-control', 'public, max-age=0, must-revalidate');
  return new Response(res.body, { status: 200, headers });
}

export const onRequest = (context) => serveAsset(context, '/order/index.html');
