// Run after pnpm build:web. Only the finished page is needed, even outside the checkout.
import { Buffer } from 'node:buffer';
import { log } from 'node:console';
import { existsSync, readFileSync } from 'node:fs';
import { URL } from 'node:url';

const file = new URL('../dist/payoff.html', import.meta.url);
if (!existsSync(file)) throw new Error('Missing dist/payoff.html. Run pnpm build:web first.');
const page = readFileSync(file, 'utf8');
const total = Buffer.byteLength(page);
const limit = 6 * 1024 * 1024;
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
  if (!url.startsWith('data:')) return 0;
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
  if (id === 'portrait-data') {
    for (const group of ['named', 'pool', 'staff']) {
      for (const person of data[group]) {
        for (const view of ['head', 'bust']) {
          bytes -= asset('Portrait', `${group}/${person.key}/${view}`, person[view]);
        }
      }
    }
  }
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
// stable values, independent of mangled names. Avoid false attribution after a reorder.
function javascript(body) {
  const regions = [
    ['Opening, coaching, scenes, art and biographies', 0],
    ['Constants and validation', '={AGE_ACCEL:'],
    ['Engine', '=["talent","match","longevity"'],
    ['Portraits, media, UI helpers and libraries', '=Object.freeze({version:1,named:[],pool:[],staff:[]})'],
    ['Main screen logic and closing wrapper', 'new URLSearchParams(location.search).has("mixed")'],
  ];
  const starts = [0];
  for (const [, marker] of regions.slice(1)) {
    const at = body.indexOf(marker);
    const start = body.lastIndexOf('var ', at);
    if (start <= starts.at(-1) || at - start > 96 || body.lastIndexOf(marker) !== at) {
      add('JavaScript', 'Whole bundle (region markers changed)', Buffer.byteLength(body));
      return;
    }
    starts.push(start);
  }
  starts.push(body.length);
  regions.forEach(([name], i) => add('JavaScript', name, Buffer.byteLength(body.slice(starts[i], starts[i + 1]))));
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
  else if (attrs.includes('text/plain')) add('Text', id, Buffer.byteLength(body));
  else javascript(body);
  return block.slice(0, block.indexOf('>') + 1) + `</${tag}>`;
});
add('HTML', 'Shell, tags and separators', Buffer.byteLength(shell));

const urls = page.match(/data:[\w.+-]+\/[\w.+-]+;base64,/g) ?? [];
if (urls.length !== rows.filter(r => r.raw !== null).length || rows.some(r => r.bytes < 0)
    || rows.reduce((n, r) => n + r.bytes, 0) !== total) {
  throw new Error('Unaccounted asset or byte count mismatch. Check the page layout.');
}

const fmt = n => n.toLocaleString('en-US');
log(`payoff.html · ${fmt(total)} UTF-8 bytes · ${fmt(limit - total)} bytes left of ${fmt(limit)}`);
log(`build.ts · ${fmt(page.length)} UTF-16 code units · ${fmt(limit - page.length)} units left\n`);
log('| Kind | Item | Format | Pixels | File bytes | Page bytes | Share |');
log('|---|---|---|---:|---:|---:|---:|');
for (const r of rows.sort((a, b) => b.bytes - a.bytes)) {
  const share = (100 * r.bytes / total).toFixed(3);
  log(`| ${r.kind} | ${r.name} | ${r.format} | ${r.pixels} | ${r.raw === null ? '—' : fmt(r.raw)} | ${fmt(r.bytes)} | ${share}% |`);
}
