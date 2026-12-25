/**
 * pnpm exec tsx packages/web/art/derive-air-voices.ts
 * The radio and Channel 6 (backlog 233): cut from the three takes in design/show-sounds, given a small speaker's sound
 * and the set's own noise, brought to one loudness, and written to art/sounds/air. The build ships what's there and
 * needs no encoder.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const from = join(here, '../../../design/show-sounds'), out = join(here, 'sounds/air');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const ffmpeg = (args: string[]) => execFileSync(FFMPEG, ['-nostdin', '-v', 'error', ...args], { maxBuffer: 64 * 1024 * 1024 });

/** Where each line sits in its take, in seconds. Each take also reads its own heading aloud, which stays out. */
const CUTS: readonly [string, string, number, number][] = [
  ['radio-saturday', 'radio-1.mp3', 15.50, 23.60], ['radio-tickets', 'radio-1.mp3', 23.79, 29.85],
  ['radio-road', 'radio-1.mp3', 30.27, 36.80], ['radio-classic', 'radio-1.mp3', 37.43, 44.70],
  ['radio-house', 'radio-2.mp3', 9.45, 15.90], ['radio-ten', 'radio-2.mp3', 16.24, 21.90],
  ['radio-craft', 'radio-2.mp3', 22.57, 27.85], ['radio-lobby', 'radio-2.mp3', 28.36, 37.10],
  ['radio-fair', 'radio-2.mp3', 37.63, 41.70], ['radio-late', 'radio-2.mp3', 42.18, 45.00],
  ['tv-ident', 'channel-6.mp3', 8.93, 11.50], ['tv-standby', 'channel-6.mp3', 11.52, 13.65],
  ['tv-evening', 'channel-6.mp3', 14.21, 20.30], ['tv-thirty', 'channel-6.mp3', 20.84, 24.22],
  ['tv-sponsor', 'channel-6.mp3', 24.33, 26.45], ['tv-picture', 'channel-6.mp3', 26.83, 30.40],
  ['tv-switchboard', 'channel-6.mp3', 31.00, 35.40], ['tv-night', 'channel-6.mp3', 35.66, 39.60],
];
/** A table radio: narrow, a little boxy, warm hiss before and after him. A television of 1952: wider, with the hum of the set. */
const SETS = {
  radio: {
    lead: 0.45, tail: 0.35,
    voice: 'highpass=f=260:p=2,highpass=f=260:p=2,lowpass=f=3500:p=2,lowpass=f=4200:p=2,equalizer=f=1500:t=q:w=0.9:g=4,acompressor=threshold=-24dB:ratio=5:attack=4:release=140:makeup=2,asoftclip=type=tanh:threshold=0.7',
    noise: (d: number) => `anoisesrc=c=pink:r=44100:a=0.02:d=${d}:seed=7,highpass=f=400,lowpass=f=4200[n]`,
  },
  tv: {
    lead: 0.12, tail: 0.2,
    voice: 'highpass=f=170:p=2,lowpass=f=5200:p=2,lowpass=f=6200:p=2,equalizer=f=2200:t=q:w=1:g=3,acompressor=threshold=-22dB:ratio=3:attack=6:release=160:makeup=2',
    noise: (d: number) => `anoisesrc=c=pink:r=44100:a=0.006:d=${d}:seed=7,highpass=f=300,lowpass=f=6000[h];sine=f=120:r=44100:d=${d},volume=0.02[u];[h][u]amix=inputs=2:normalize=0[n]`,
  },
};
const LUFS = -17;

function loudness(file: string): number {
  const all = [...spawnSync(FFMPEG, ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8' }).stderr.matchAll(/I:\s+(-?[\d.]+) LUFS/g)];
  if (!all.length) throw Error('No loudness for ' + file);
  return Number(all.at(-1)![1]);
}

mkdirSync(out, { recursive: true });
const temp = mkdtempSync(join(out, '.encode-'));
try {
  const index = CUTS.map(([id, src, a, b]) => {
    const { lead, tail, voice, noise } = SETS[id.startsWith('tv-') ? 'tv' : 'radio'];
    const long = b - a, all = Number((long + lead + tail).toFixed(3)), raw = join(temp, 'raw.wav'), mp3 = join(temp, id + '.mp3');
    const said = `[0:a]atrim=${a}:${b},asetpts=PTS-STARTPTS,aresample=44100,aformat=channel_layouts=mono,afade=t=in:d=0.02,afade=t=out:st=${(long - 0.08).toFixed(3)}:d=0.08,${voice},adelay=${Math.round(lead * 1000)},asetpts=N/SR/TB,apad=pad_dur=${tail}[v]`;
    ffmpeg(['-y', '-i', join(from, src), '-filter_complex', `${noise(all)};${said};[v][n]amix=inputs=2:normalize=0:duration=longest,atrim=0:${all},afade=t=in:d=0.05,afade=t=out:st=${(all - 0.15).toFixed(3)}:d=0.15[o]`, '-map', '[o]', raw]);
    ffmpeg(['-y', '-i', raw, '-map_metadata', '-1', '-af', `volume=${(LUFS - loudness(raw)).toFixed(2)}dB,alimiter=limit=0.8:level=false:attack=2:release=60`, '-ar', '44100', '-ac', '1', '-codec:a', 'libmp3lame', '-b:a', '56k', mp3]);
    const seconds = Math.round(ffmpeg(['-i', mp3, '-ar', '8000', '-ac', '1', '-f', 's16le', '-']).length / 160) / 100;
    renameSync(mp3, join(out, id + '.mp3'));
    return { id, from: src, seconds, bytes: statSync(join(out, id + '.mp3')).size };
  });
  writeFileSync(join(out, 'index.json'), JSON.stringify(index, null, 1) + '\n');
  console.log(`The air · ${index.length} files, ${index.reduce((n, x) => n + x.bytes, 0)} bytes`);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
