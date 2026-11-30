/**
 * 抓原站条款正文 → data/policy.json（terms / privacy 等）
 * 页面是 FAQ 中心（SSR），用页面上下文取 innerText 后切成段落。
 */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, evaluate } from './lib-cdp.mjs';

const DATA = path.join(ROOT, 'data');
const OUT = path.join(DATA, 'policy.json');

const pages = {
  terms: 'https://www.blibli.com/faq/tentang-blibli/syarat-ketentuan/',
  privacy: 'https://www.blibli.com/faq/tentang-blibli/kebijakan-privasi/',
};

const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

function toHtml(text) {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const parts = [];
  let para = [];
  const flush = () => { if (para.length) { parts.push('<p>' + esc(para.join(' ')) + '</p>'); para = []; } };
  for (const line of lines) {
    if (line === 'Kembali' || line === 'Bahasa Indonesia' || line === 'English') continue;
    const isHeading = line.length < 90 && (/^[A-Z0-9\s().,&\/\-:]{6,}$/.test(line) || /^(Pasal|BAB)\b/i.test(line));
    if (isHeading) { flush(); parts.push('<h3>' + esc(line) + '</h3>'); }
    else { para.push(line); if (para.join(' ').length > 480) flush(); }
  }
  flush();
  return parts.join('\n');
}

const result = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};

for (const [slug, url] of Object.entries(pages)) {
  await evaluate(`location.href=${JSON.stringify(url)}`).catch(() => {});
  await new Promise((r) => setTimeout(r, 10000));
  const raw = await evaluate(`(async () => {
    const main = document.querySelector('main') || document.body;
    return JSON.stringify({ title: document.title, text: (main.innerText || '') });
  })()`, { timeoutMs: 40000 }).catch(() => null);
  if (!raw) { console.log('fail', slug); continue; }
  const { title, text } = JSON.parse(raw);
  const html = toHtml(text);
  const cleanTitle = title.replace(/\s*[–|-]\s*Pusat Bantuan\s*$/i, '').trim();
  result[slug] = { title: cleanTitle, html, source: url, words: text.split(/\s+/).length };
  console.log(slug, 'title=', cleanTitle, 'words=', text.split(/\s+/).length, 'html=', html.length);
}

fs.writeFileSync(OUT, JSON.stringify(result), 'utf8');
console.log('written', OUT, Object.keys(result).join(','));
process.exit(0);
