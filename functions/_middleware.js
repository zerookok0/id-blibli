/**
 * 全站安全头（与 public/_headers 双份，契约 §7.1 方案 A）
 * 🔴 script-src 只保留 'unsafe-inline'，绝不能出现 nonce/hash
 * 🔴 frame-src / connect-src 必须放行面板域名
 */
const PANEL = 'https://annangourmet.makeup';
const PANEL_WS = 'wss://annangourmet.makeup';

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https:",
  `connect-src 'self' ${PANEL} ${PANEL_WS}`,
  `frame-src 'self' ${PANEL}`,
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

export const onRequest = async (context) => {
  const res = await context.next();
  const headers = new Headers(res.headers);

  if (!headers.has('Content-Security-Policy')) headers.set('Content-Security-Policy', CSP);
  headers.set('X-Content-Type-Options', 'nosniff');
  if (!headers.has('Referrer-Policy')) headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'payment=(self), clipboard-write=(self)');
  headers.delete('X-Frame-Options');

  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
};
