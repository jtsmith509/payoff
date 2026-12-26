// Run after pnpm build:web. Use --budget 6291456 to compare a pre-260 page.
import { Buffer } from 'node:buffer';
import { log } from 'node:console';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { URL } from 'node:url';
import { parseArgs } from 'node:util';
import { inflateRawSync } from 'node:zlib';

const file = new URL('../dist/payoff.html', import.meta.url);
const hosted = new URL('site/index.html', file);
if (!existsSync(file)) throw new Error('Missing dist/payoff.html. Run pnpm build:web first.');
const page = readFileSync(file, 'utf8');
const total = Buffer.byteLength(page);
// Match art/pack.ts's PAGE_BUDGET without requiring the source tree.
const { values } = parseArgs({ options: { budget: { type: 'string' } } });
const limit = Number(values.budget ?? 3_145_728);
if (!Number.isSafeInteger(limit) || limit <= 0) throw new Error('--budget needs a positive byte count');
const rows = [];

function add(kind, name, bytes, format = '—', pixels = '—', raw = null) {
  rows.push({ kind, name, bytes, format, pixels, raw });
}

// Size of the WebP canvas, including transparency around a painted layer.
function dimensions(data) {
  if (data.toString('ascii', 0, 4) !== 'RIFF' || data.toString('ascii', 8, 12) !== 'WEBP') {
    throw new Error('Expected WebP image');
  }
  switch (data.toString('ascii', 12, 16)) {
    case 'VP8 ':
      return [data.readUInt16LE(26) & 0x3fff, data.readUInt16LE(28) & 0x3fff];
    case 'VP8L': {
      const bits = data.readUInt32LE(21);
      return [1 + (bits & 0x3fff), 1 + ((bits >>> 14) & 0x3fff)];
    }
    case 'VP8X':
      return [1 + data.readUIntLE(24, 3), 1 + data.readUIntLE(27, 3)];
    default:
      throw new Error('Unknown WebP header');
  }
}

// Charge the entire URL to the asset. Quotes, JSON keys and CSS declarations stay in the container.
function asset(kind, name, url) {
  // A separately hosted file costs only its path in the index.
  if (!url.startsWith('data:')) {
    return 0;
  }
  const [, mime, payload] = /^data:([^;]+);base64,([\w+/=]+)$/.exec(url) ?? [];
  if (!payload) throw new Error(`Expected an embedded asset for ${name}`);
  const data = Buffer.from(payload, 'base64');
  const isImage = mime.startsWith('image/');
  const format = isImage ? 'WebP' : mime.split('/')[1].toUpperCase();
  add(kind, name, url.length, format, isImage ? dimensions(data).join('×') : '—', data.length);
  return url.length;
}

function json(id, body) {
  const data = JSON.parse(body);
  let bytes = Buffer.byteLength(body);
  if (id === 'scene-data') {
    for (const scene of data.scenes) {
      bytes -= asset('Scene', `${scene.id}/base`, scene.base);
      for (const [key, url] of Object.entries(scene.variants)) {
        bytes -= asset('Scene', `${scene.id}/variants/${key}`, url);
      }
      for (const [key, layer] of Object.entries(scene.layers)) {
        bytes -= asset('Scene', `${scene.id}/layers/${key}`, layer.href);
      }
    }
  }
  add('JSON', id, bytes);
}

function css(body) {
  let bytes = Buffer.byteLength(body);
  for (const [face] of body.matchAll(/@font-face\{[^}]*\}/g)) {
    const family = /font-family:'([^']+)'/.exec(face)[1];
    const weight = /font-weight:(\d+)/.exec(face)[1];
    const url = /url\((data:font\/[^)]+)\)/.exec(face)[1];
    bytes -= asset('Font', `${family} ${weight}`, url);
  }
  add('CSS', 'Styles including font declarations', bytes);
}

// build.ts emits one minified IIFE without a map. Locate the declarations by their
// stable values. Scenes and art moved from before the engine to after it in A1.
// The game's own code is squeezed into one block (I538), so its regions are listed apart, in bytes before the squeeze.
const code = [];
function javascript(body, add) {
  const markers = [
    ['Constants and validation', '={AGE_ACCEL:'],
    ['Engine', '=["talent","match","longevity"'],
    ['Scenes, art and cast biographies', 'getElementById("scene-data")', 'function '],
    ['Portraits, media, UI helpers and libraries', '=Object.freeze({version:1,named:[],pool:[],staff:[]})'],
    ['Main screen logic and closing wrapper', 'new URLSearchParams(location.search).has("mixed")'],
  ];
  const regions = [{ name: 'Opening and coaching', start: 0 }];
  for (const [name, marker, declaration = 'var '] of markers) {
    const at = body.indexOf(marker);
    const start = body.lastIndexOf(declaration, at);
    if (start < 0 || at - start > 96 || body.lastIndexOf(marker) !== at || regions.some(r => r.start === start)) {
      add('JavaScript', 'Whole bundle (region markers changed)', Buffer.byteLength(body));
      return;
    }
    regions.push({ name, start });
  }
  regions.sort((a, b) => a.start - b.start);
  regions.forEach(({ name, start }, i) => {
    add('JavaScript', name, Buffer.byteLength(body.slice(start, regions[i + 1]?.start)));
  });
}

// Remove any audio URLs before counting their containing scripts, HTML or CSS.
let clips = 0;
const silent = page.replace(/data:audio\/[\w.+-]+;base64,[\w+/=]+/g, url => {
  asset('Sound', `Clip ${++clips}`, url);
  return '';
});
if (!clips) add('Sound', 'No embedded audio', 0);

// The build escapes closing script tags in the payloads. Keep all tags and
// inter-block whitespace in the shell, even the newline after the last script.
const shell = silent.replace(/<(style|script)([^>]*)>([\s\S]*?)<\/\1>/g, (block, tag, attrs, body) => {
  const id = /id="([^"]+)"/.exec(attrs)?.[1];
  if (tag === 'style') css(body);
  else if (attrs.includes('application/json')) json(id, body);
  else if (attrs.includes('text/plain')) {
    add('Text', id, Buffer.byteLength(body));
    if (id === 'game-data') javascript(inflateRawSync(Buffer.from(body, 'base64')).toString('utf8'), (kind, name, bytes) => code.push({ name, bytes }));
  } else if (body.length > 100_000) javascript(body, add); // A page from before 404.
  else add('JavaScript', 'A few lines that open the squeezed blocks', Buffer.byteLength(body));
  return block.slice(0, block.indexOf('>') + 1) + `</${tag}>`;
});
add('HTML', 'Shell, tags and separators', Buffer.byteLength(shell));

const urls = page.match(/data:[\w.+-]+\/[\w.+-]+;base64,/g) ?? [];
if (urls.length !== rows.filter(r => r.raw !== null).length || rows.some(r => r.bytes < 0)
    || rows.reduce((n, r) => n + r.bytes, 0) !== total) {
  throw new Error('Unaccounted asset or byte count mismatch. Check the page layout.');
}

const fmt = n => n.toLocaleString('en-US');
function budget(name, bytes) {
  const delta = limit - bytes;
  log(`${name} · ${fmt(bytes)} UTF-8 bytes · ${fmt(Math.abs(delta))} bytes ${delta < 0 ? 'over' : 'left of'} ${fmt(limit)}`);
}
budget('payoff.html', total);
if (existsSync(hosted)) budget('site/index.html', statSync(hosted).size);
log('\nBreakdown of payoff.html\n');
log('| Kind | Item | Format | Pixels | File bytes | Page bytes | Share |');
log('|---|---|---|---:|---:|---:|---:|');
for (const r of rows.sort((a, b) => b.bytes - a.bytes)) {
  const share = (100 * r.bytes / total).toFixed(3);
  log(`| ${r.kind} | ${r.name} | ${r.format} | ${r.pixels} | ${r.raw === null ? '—' : fmt(r.raw)} | ${fmt(r.bytes)} | ${share}% |`);
}
if (code.length) {
  const whole = code.reduce((n, r) => n + r.bytes, 0);
  log(`\nThe game's code before it is squeezed · ${fmt(whole)} bytes\n`);
  log('| Part | Bytes | Share |');
  log('|---|---:|---:|');
  for (const r of code.sort((a, b) => b.bytes - a.bytes)) log(`| ${r.name} | ${fmt(r.bytes)} | ${(100 * r.bytes / whole).toFixed(1)}% |`);
}
