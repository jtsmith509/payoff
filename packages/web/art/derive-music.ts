/**
 * pnpm exec tsx packages/web/art/derive-music.ts [source directory] [one tune's name]
 * Keep a nonempty <name>.license.txt beside each <name>.wav or <name>.mp3.
 * Only the playing copies go to the site. The build needs no encoder.
 * With a name, only that tune is encoded again and the others keep their files.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const folder = join(dirname(fileURLToPath(import.meta.url)), 'music');
const input = process.argv[2] ? resolve(process.argv[2]) : folder;
const out = join(folder, 'derived');
const only = process.argv[3];
/** A stretch left out of a recording, in seconds. The band stops for four bars of nothing before the last chord: it now comes one bar after (I542). */
const SKIP: Record<string, readonly [number, number]> = { 'office-13': [123.9, 130.38] };
/** Longer than this inside a tune and a player thinks the music has stopped. */
const LONGEST_REST = 4;
const names = new Set<string>();
const tracks = readdirSync(input).filter(f => /\.(wav|mp3)$/i.test(f)).sort().map(f => {
  const name = basename(f, extname(f));
  if (names.has(name)) throw Error('Two sources for ' + name);
  names.add(name);
  const license = join(input, name + '.license.txt');
  if (!existsSync(license) || !readFileSync(license, 'utf8').trim()) throw Error('Missing license note ' + license);
  return { name, path: join(input, f) };
}).filter(t => !only || t.name === only);
if (!tracks.length) throw Error('No WAV or MP3 files in ' + input);
mkdirSync(folder, { recursive: true });
const temp = mkdtempSync(join(folder, '.encode-'));
const ffmpeg = (args: string[]) => execFileSync(process.env.FFMPEG || 'ffmpeg', ['-nostdin', '-v', 'error', ...args], { maxBuffer: 128 * 1024 * 1024 });
try {
  const made = tracks.map(({ name, path }) => {
    // Trim each edge independently. Never cut a quiet passage inside the recording.
    const trim = 'silenceremove=start_periods=1:start_duration=0.02:start_threshold=-65dB,areverse';
    const mp3 = join(temp, 'track.mp3');
    const skip = SKIP[name] ? `aselect='not(between(t,${SKIP[name].join(',')}))',asetpts=N/SR/TB,` : '';
    ffmpeg(['-i', path, '-vn', '-map_metadata', '-1', '-af', skip + trim + ',' + trim + ',loudnorm=I=-18:TP=-2:LRA=11',
      '-ar', '44100', '-ac', '2', '-codec:a', 'libmp3lame', '-b:a', '96k', mp3]);
    const bytes = statSync(mp3).size;
    const pcm = ffmpeg(['-i', mp3, '-ar', '8000', '-ac', '1', '-f', 's16le', '-']), seconds = pcm.length / 16000;
    if (seconds < 0.1 || bytes > 2500000) throw Error('Check length or size of ' + name);
    let rest = 0, longest = 0;
    for (let i = 0; i + 1 < pcm.length; i += 2) { rest = Math.abs(pcm.readInt16LE(i)) < 180 ? rest + 1 : 0; longest = Math.max(longest, rest); }
    if (longest / 8000 > LONGEST_REST) throw Error(`${name} goes silent for ${(longest / 8000).toFixed(1)} seconds. Leave that stretch out with SKIP.`);
    const file = createHash('sha256').update(readFileSync(mp3)).digest('hex').slice(0, 16) + '.mp3';
    if (existsSync(join(temp, file))) throw Error('Duplicate recording for ' + name);
    renameSync(mp3, join(temp, file));
    return { name, file, seconds, bytes };
  });
  const before = only ? JSON.parse(readFileSync(join(out, 'index.json'), 'utf8')) as typeof made : [];
  const index = only ? before.map(t => made.find(x => x.name === t.name) ?? t) : made;
  writeFileSync(join(temp, 'index.json'), JSON.stringify(index, null, 2) + '\n');
  mkdirSync(out, { recursive: true });
  for (const t of before) if (made.some(x => x.name === t.name && x.file !== t.file)) rmSync(join(out, t.file), { force: true });
  for (const track of made) renameSync(join(temp, track.file), join(out, track.file));
  renameSync(join(temp, 'index.json'), join(out, 'index.json'));
  console.log('Office music · ' + index.length + ' tracks in ' + out);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
