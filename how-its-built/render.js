// usage: node render.js <outdir> <fps> [t1,t2,...]  (stills if times given, else full video frames)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const out = process.argv[2], fps = +process.argv[3] || 30, times = process.argv[4];
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => console.error('PAGEERR', e.message));
  await p.goto('file://' + path.resolve(__dirname, 'anim.html'));
  const end = await p.evaluate(() => window.T.end);
  const list = times ? times.split(',').map(Number) : [...Array(Math.round(end * fps)).keys()].map(i => i / fps);
  for (let i = 0; i < list.length; i++) {
    const data = await p.evaluate(t => { render(t); return document.getElementById('c').toDataURL('image/jpeg', 0.93); }, list[i]);
    fs.writeFileSync(path.join(out, (times ? 's_' + list[i] : String(i).padStart(5, '0')) + '.jpg'), Buffer.from(data.split(',')[1], 'base64'));
  }
  await b.close();
  console.log('frames', list.length);
})();
