/**
 * npm run qr -- https://your-live-site
 * Opens the live review page first and stops if it does not answer, so a dead address never gets printed.
 * Writes qr/review-qr.svg, qr/review-qr.png and qr/counter-card.html (open it and print, A6).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import QR from 'qrcode';

const input = process.argv[2];
if (!input) { console.error('Usage: npm run qr -- https://your-live-site'); process.exit(1); }
const url = new URL('/review', input).href;
if (!url.startsWith('https://')) { console.error('The address must start with https://'); process.exit(1); }

const page = await fetch(url).catch((e) => ({ ok: false, status: e.message }));
if (!page.ok || !(await page.text()).includes('Doon Mobile Point')) {
  console.error(`${url} is not serving the review page (${page.status}). No QR code made.`);
  process.exit(1);
}

const opt = { errorCorrectionLevel: 'Q', margin: 4, color: { dark: '#0b1c33', light: '#ffffff' } };
mkdirSync('qr', { recursive: true });
const svg = await QR.toString(url, { ...opt, type: 'svg' });
writeFileSync('qr/review-qr.svg', svg);
await QR.toFile('qr/review-qr.png', url, { ...opt, width: 1600 });
writeFileSync('qr/counter-card.html', `<!doctype html><meta charset="utf-8"><title>Counter card</title>
<style>@page{size:105mm 148mm;margin:0}*{box-sizing:border-box;margin:0;print-color-adjust:exact;-webkit-print-color-adjust:exact}
body{width:105mm;height:148mm;padding:10mm;background:#1268d2;color:#fff;font:600 5mm/1.35 system-ui,sans-serif;display:flex;flex-direction:column;justify-content:space-between}
h1{font-size:11mm;line-height:1;letter-spacing:-.02em}.q{background:#fff;border-radius:6mm;padding:3mm;align-self:center;width:72mm}.q svg{display:block;width:100%}</style>
<h1>Doon Mobile Point</h1><div class="q">${svg}</div><p>How did it go? Scan and tell us.<br>कैसा रहा? स्कैन करके बताइए।</p>`);
console.log(`Made qr/ for ${url}`);
