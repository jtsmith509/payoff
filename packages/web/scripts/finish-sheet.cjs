/**
 * The owner's review sheet for the painted finishes (painted-finishes plan, Task 6; not shipped). Serves dist/site,
 * opens the page with `?sheet`, and composites every painting for five pairings through the game's own planner and
 * compositor (`window.__finishSheet`). Writes, per pairing, contact sheets at 200 and 480 px wide (moment beside
 * result, one row a painting) and a reference image beside the matching cell of the approved sheet.
 * Run after `npx tsx build.ts`:   node scripts/finish-sheet.cjs [outDir]
 */
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const OUT = process.argv[2] || '/tmp/claude-0/-home-user-payoff/0c8c0043-164d-57f3-a845-c0af69538437/scratchpad/finish-sheet';
const SITE = path.join(__dirname, '..', 'dist', 'site');
const SHEETS = path.join(__dirname, '..', 'art', 'finishes', 'sheets');
const IDS = ['belt-1', 'belt-2', 'tap-1', 'tap-2', 'knee-1', 'knee-2', 'slam-1', 'slam-2', 'stoppage-1', 'stoppage-2', 'decisive-1', 'decisive-2', 'called_off-1', 'called_off-2'];
// Trunks as the game's lookOf gives them for these three (checked against it), and a fixed navy and red for the women.
const MAN = { radford: { head: 'flash-radford', build: 'light', trunks: '#6b4c35' }, slade: { head: 'abe-slade', build: 'giant', trunks: '#1f3a6b' }, easton: { head: 'ed-easton', build: 'heavy', trunks: '#6b4c35' } };
const WOMAN = { strong: { head: 'w-strong-u30-01', build: 'strong' }, lean: { head: 'w-lean-u30-01', build: 'lean' } };
const fighter = (id, f, trunks) => ({ id, build: f.build, head: f.head, trunks: trunks ?? f.trunks });
// col: the pairing's column on the approved sheet (3 across for the men, 2 for the women).
const PAIRINGS = [
  { name: 'radford-over-slade', a: fighter('radford', MAN.radford), b: fighter('slade', MAN.slade), sheet: 'men.jpg', col: 0, cols: 3 },
  { name: 'slade-over-easton', a: fighter('slade', MAN.slade), b: fighter('easton', MAN.easton), sheet: 'men.jpg', col: 1, cols: 3 },
  { name: 'easton-over-radford', a: fighter('easton', MAN.easton), b: fighter('radford', MAN.radford), sheet: 'men.jpg', col: 2, cols: 3 },
  { name: 'strong-over-lean', a: fighter('w-strong', WOMAN.strong, '#142338'), b: fighter('w-lean', WOMAN.lean, '#9a4a32'), sheet: 'women.jpg', col: 0, cols: 2 },
  { name: 'lean-over-strong', a: fighter('w-lean', WOMAN.lean, '#142338'), b: fighter('w-strong', WOMAN.strong, '#9a4a32'), sheet: 'women.jpg', col: 1, cols: 2 },
];

function serve() {
  const headers = {};
  let cur = null;
  const blocks = {};
  for (const line of fs.readFileSync(path.join(SITE, '_headers'), 'utf8').split('\n')) {
    if (/^\S/.test(line)) { cur = line.trim(); blocks[cur] = {}; continue; }
    const m = line.match(/^\s+([^:]+):\s*(.+)$/);
    if (m && cur) blocks[cur][m[1]] = m[2];
  }
  Object.assign(headers, blocks['/*'] ?? {});
  const fin = blocks['/finishes/*'] ?? {};
  const server = http.createServer((req, res) => {
    if (req.url === '/' || req.url.startsWith('/payoff')) { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', ...headers }); res.end(fs.readFileSync(path.join(SITE, 'index.html'))); return; }
    if (req.url.startsWith('/finishes/')) {
      const name = decodeURIComponent(req.url.slice('/finishes/'.length).split('?')[0]);
      const file = path.join(SITE, 'finishes', name);
      if (!name || name.includes('/') || name.includes('..') || !fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'content-type': 'image/webp', ...fin }); res.end(fs.readFileSync(file)); return;
    }
    res.writeHead(404); res.end();
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

/** Palette PNG: the painted art keeps its look and a 14-row sheet stays near a few MB. */
const squash = (buf, file) => sharp(buf).png({ palette: true, colours: 128, quality: 85, effort: 7, dither: 0.6 }).toFile(file);

const sheetHtml = (rows, w) => `<!doctype html><meta charset="utf-8"><style>
body{margin:0;padding:12px;background:#0e1626;color:#e8e2d6;font:12px/1.2 system-ui,sans-serif}
.row{display:flex;gap:8px;margin-bottom:10px}.cell{width:${w}px}.cell img{display:block;width:${w}px;height:${Math.round(w * 0.6)}px}
.cell span{display:block;margin-top:2px;white-space:nowrap}</style>
${rows.map((r) => `<div class="row">${r.cells.map((c) => `<div class="cell"><img src="${c.url}"><span>${c.label}</span></div>`).join('')}</div>`).join('')}`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve();
  const url = `http://127.0.0.1:${server.address().port}/payoff.html?sheet`;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1000, height: 800 }, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => console.log('pageerror', e.message));
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => !!window.__finishSheet);
  const render = (input, which) => page.evaluate(([i, w]) => window.__finishSheet.render(i, w), [input, which]);
  const written = [];
  const sheetPage = await browser.newPage({ viewport: { width: 1000, height: 800 }, deviceScaleFactor: 2 });
  for (const p of PAIRINGS) {
    const variants = IDS.map((id) => ({ id, label: id, house: 'strong', cage: false }));
    if (p === PAIRINGS[0]) variants.splice(1, 0, { id: 'belt-1', label: 'belt-1 thin base (house light)', house: 'light', cage: false }, { id: 'belt-1', label: 'belt-1 cage', house: 'strong', cage: true });
    const rows = [];
    for (const v of variants) {
      const kind = v.id.replace(/-\d$/, '');
      const input = { kind, a: p.a, b: p.b, house: v.house, cage: v.cage };
      const moment = await render(input, 'moment'), result = await render(input, 'result');
      if (!moment.ok || !result.ok) { console.log(`${p.name} ${v.label}: ${moment.reason ?? result.reason}`); continue; }
      rows.push({ cells: [{ url: moment.url, label: `${v.label} moment` }, { url: result.url, label: `${v.label} result` }], result: result.url, first: v.id });
    }
    for (const w of [200, 480]) {
      await sheetPage.setViewportSize({ width: 2 * w + 44, height: 600 });
      await sheetPage.setContent(sheetHtml(rows, w));
      await sheetPage.waitForFunction(() => [...document.images].every((i) => i.complete));
      const file = path.join(OUT, `${p.name}-${w}.png`);
      await squash(await sheetPage.screenshot({ fullPage: true }), file);
      written.push(file);
    }
    // The game's belt-1 moment and result at 480 wide beside the approved sheet's cell (a column of the sheet; its row 0 is belt-1: the large picture is the moment, the small one the result).
    const ref = fs.readFileSync(path.join(SHEETS, p.sheet)).toString('base64');
    const first = rows[0].cells[0].url, second = rows[0].cells[1].url;
    await sheetPage.setViewportSize({ width: 2400, height: 600 });
    await sheetPage.setContent(`<!doctype html><meta charset="utf-8"><body style="margin:0;background:#0e1626"><div id="r" style="display:flex;gap:8px;align-items:flex-start;padding:8px">
<img id="a" src="${first}" style="height:288px"><img id="a2" src="${second}" style="height:288px"><canvas id="c"></canvas></div>`);
    await sheetPage.evaluate(async ([ref, col, cols]) => {
      const img = new Image(); img.src = 'data:image/jpeg;base64,' + ref; await img.decode();
      const cw = img.width / cols, ch = img.height / 14;
      const c = document.getElementById('c'); c.width = cw; c.height = ch; c.style.height = '288px';
      c.getContext('2d').drawImage(img, col * cw, 0, cw, ch, 0, 0, cw, ch);
      await document.getElementById('a').decode(); await document.getElementById('a2').decode();
    }, [ref, p.col, p.cols]);
    const file = path.join(OUT, `${p.name}-ref.png`);
    await squash(await (await sheetPage.$('#r')).screenshot(), file);
    written.push(file);
  }
  await browser.close();
  server.close();
  for (const f of written) console.log('wrote', f);
})().catch((e) => { console.error(e); process.exit(1); });
