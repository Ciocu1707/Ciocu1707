import { chromium } from 'playwright';
import { createServer } from 'http'; import { readFileSync } from 'fs'; import { extname, join } from 'path';
const root = process.argv[2];
const types = { '.html': 'text/html', '.ttf': 'font/ttf' };
const srv = createServer((q, r) => { try { const p = join(root, decodeURIComponent(q.url.split('?')[0])); r.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); r.end(readFileSync(p)); } catch { r.writeHead(404); r.end(); } }).listen(8765);
const b = await chromium.launch();
for (const [f, w, h, out] of [['logo.html', 800, 800, 'logo-800.png'], ['banner.html', 2560, 1440, 'banner-2560x1440.png']]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto(`http://127.0.0.1:8765/${f}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600);
  await p.screenshot({ path: join(root, out), clip: { x: 0, y: 0, width: w, height: h } });
}
await b.close(); srv.close(); console.log('ok');
