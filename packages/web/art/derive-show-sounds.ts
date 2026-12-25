/**
 * pnpm exec tsx packages/web/art/derive-show-sounds.ts
 * The show's announcer, band and crowd (backlog 170): cut from the originals in design/show-sounds, brought to one
 * loudness for each kind, and written to art/sounds/show. The build ships what's there and needs no encoder.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const from = join(here, '../../../design/show-sounds'), out = join(here, 'sounds/show');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const ffmpeg = (args: string[]) => execFileSync(FFMPEG, ['-nostdin', '-v', 'error', ...args], { maxBuffer: 256 * 1024 * 1024 });

type Kind = 'say' | 'band' | 'crowd' | 'loop';
interface Cut { id: string; src: string; kind: Kind; parts: [number, number][]; fadeIn?: number; fadeOut?: number }
const say = (id: string, take: 1 | 2 | 3, ...parts: [number, number][]): Cut => ({ id, src: `announcer-${take}.mp3`, kind: 'say', parts });

/** Where each call sits in its take, in seconds. Two calls were read with a long breath in the middle: it's cut to a short one. */
const CUTS: Cut[] = [
  say('say-ladies', 1, [0.24, 2.80]),
  say('say-one-fall', 1, [7.22, 8.52], [9.02, 11.32]),
  say('say-falls', 1, [13.97, 17.45]),
  say('say-main', 1, [18.95, 22.12]),
  say('say-winner', 1, [22.96, 24.80]),
  say('say-dq', 1, [25.80, 28.62]),
  say('say-draw', 1, [29.36, 33.50]),
  say('say-new', 2, [0.03, 2.56]),
  say('say-still', 2, [4.04, 6.72]),
  say('say-llt', 2, [7.39, 10.40]),
  say('say-cage', 2, [11.15, 13.88]),
  say('say-nodq', 2, [14.44, 17.02]),
  say('say-classic', 2, [17.71, 20.43]),
  say('say-title', 3, [0.10, 2.78], [3.38, 4.64]),
  say('say-port-quinlan', 3, [7.09, 9.25]),
  say('say-millbrook', 3, [10.78, 13.04]),
  say('say-fairview', 3, [14.79, 16.87]),
  say('say-cedar-falls', 3, [18.52, 20.83]),
  say('say-lone-pine', 3, [22.51, 24.76]),
  // The band's first four bars, and a little more to fade under the first call.
  { id: 'band', src: 'before-the-bell.mp3', kind: 'band', parts: [[0, 9.4]], fadeOut: 1.9 },
  // The last climb to the long chord, which dies away on its own.
  { id: 'classic', src: 'december-classic.mp3', kind: 'band', parts: [[48.0, 60.4]], fadeIn: 1.2, fadeOut: 0.4 },
  { id: 'champion', src: 'new-champion.mp3', kind: 'band', parts: [[0, 37.2]], fadeOut: 0.3 },
  { id: 'cheer', src: 'crowd-cheer.mp3', kind: 'crowd', parts: [[0.33, 9.6]], fadeOut: 0.8 },
  { id: 'boo', src: 'crowd-boo.mp3', kind: 'crowd', parts: [[0, 9.6]], fadeOut: 0.8 },
  { id: 'gasp', src: 'crowd-gasp.mp3', kind: 'crowd', parts: [[0.12, 2.6]], fadeOut: 0.5 },
  { id: 'hall', src: 'crowd-waiting.mp3', kind: 'loop', parts: [] },
  { id: 'roar', src: 'crowd-roar.mp3', kind: 'loop', parts: [] },
];
/** Each kind's loudness, its channels and its rate. The crowd matches the show's older crowd; the voice stands a little over it. */
const KINDS: Record<Kind, { lufs: number; ac: number; rate: string }> = {
  say: { lufs: -15, ac: 1, rate: '64k' }, band: { lufs: -16, ac: 2, rate: '96k' },
  crowd: { lufs: -17, ac: 1, rate: '96k' }, loop: { lufs: -22, ac: 1, rate: '80k' },
};
const BREATH = 0.26;

function loudness(file: string): number {
  const r = spawnSync(FFMPEG, ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8' });
  const all = [...r.stderr.matchAll(/I:\s+(-?[\d.]+) LUFS/g)];
  if (!all.length) throw Error('No loudness for ' + file);
  return Number(all.at(-1)![1]);
}

mkdirSync(out, { recursive: true });
const temp = mkdtempSync(join(out, '.encode-'));
try {
  const index = CUTS.map(({ id, src, kind, parts, fadeIn = 0.012, fadeOut = 0.09 }) => {
    const raw = join(temp, 'raw.wav'), mp3 = join(temp, id + '.mp3'), { lufs, ac, rate } = KINDS[kind], path = join(from, src);
    if (kind === 'loop') {
      // Even the level out over three laps and keep the middle one, so the two ends still meet.
      const seconds = ffmpeg(['-i', path, '-ar', '8000', '-ac', '1', '-f', 's16le', '-']).length / 16000;
      ffmpeg(['-y', '-stream_loop', '2', '-i', path, '-af', `aresample=44100,acompressor=threshold=-34dB:ratio=3:attack=400:release=1800,atrim=${seconds}:${2 * seconds},asetpts=PTS-STARTPTS`, '-ac', String(ac), raw]);
    } else {
      const n = parts.length, total = parts.reduce((s, [a, b]) => s + b - a, 0) + BREATH * (n - 1);
      const cuts = parts.map(([a, b], i) => `[0:a]atrim=${a}:${b},asetpts=PTS-STARTPTS,aresample=44100,aformat=channel_layouts=${ac === 1 ? 'mono' : 'stereo'}${i < n - 1 ? `,afade=t=out:st=${(b - a - 0.05).toFixed(3)}:d=0.05,apad=pad_dur=${BREATH}` : ''}[p${i}]`);
      ffmpeg(['-y', '-i', path, '-filter_complex', `${cuts.join(';')};${parts.map((_, i) => `[p${i}]`).join('')}concat=n=${n}:v=0:a=1,afade=t=in:d=${fadeIn},afade=t=out:st=${(total - fadeOut).toFixed(3)}:d=${fadeOut}[o]`, '-map', '[o]', raw]);
    }
    ffmpeg(['-y', '-i', raw, '-map_metadata', '-1', '-af', `volume=${(lufs - loudness(raw)).toFixed(2)}dB,alimiter=limit=0.8:level=false:attack=2:release=60`, '-ar', '44100', '-ac', String(ac), '-codec:a', 'libmp3lame', '-b:a', rate, mp3]);
    const seconds = Math.round(ffmpeg(['-i', mp3, '-ar', '8000', '-ac', '1', '-f', 's16le', '-']).length / 160) / 100;
    renameSync(mp3, join(out, id + '.mp3'));
    return { id, from: src, seconds, bytes: statSync(join(out, id + '.mp3')).size };
  });
  writeFileSync(join(out, 'index.json'), JSON.stringify(index, null, 1) + '\n');
  console.log(`Show sounds · ${index.length} files, ${index.reduce((n, x) => n + x.bytes, 0)} bytes`);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
