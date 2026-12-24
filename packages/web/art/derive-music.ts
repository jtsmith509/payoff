/**
 * pnpm exec tsx packages/web/art/derive-music.ts [source directory]
 * Keep a nonempty <name>.license.txt beside each <name>.wav or <name>.mp3.
 * Only the playing copies go to the site. The build needs no encoder.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const folder = join(dirname(fileURLToPath(import.meta.url)), 'music');
const input = process.argv[2] ? resolve(process.argv[2]) : folder;
const out = join(folder, 'derived');
const names = new Set<string>();
const tracks = readdirSync(input).filter(f => /\.(wav|mp3)$/i.test(f)).sort().map(f => {
  const name = basename(f, extname(f));
  if (names.has(name)) throw Error('Two sources for ' + name);
  names.add(name);
  const license = join(input, name + '.license.txt');
  if (!existsSync(license) || !readFileSync(license, 'utf8').trim()) throw Error('Missing license note ' + license);
  return { name, path: join(input, f) };
});
if (!tracks.length) throw Error('No WAV or MP3 files in ' + input);
mkdirSync(folder, { recursive: true });
const temp = mkdtempSync(join(folder, '.encode-'));
const ffmpeg = (args: string[]) => execFileSync(process.env.FFMPEG || 'ffmpeg', ['-nostdin', '-v', 'error', ...args], { maxBuffer: 128 * 1024 * 1024 });
try {
  const index = tracks.map(({ name, path }) => {
    // Trim each edge independently. Never cut a quiet passage inside the recording.
    const trim = 'silenceremove=start_periods=1:start_duration=0.02:start_threshold=-65dB,areverse';
    const mp3 = join(temp, 'track.mp3');
    ffmpeg(['-i', path, '-vn', '-map_metadata', '-1', '-af', trim + ',' + trim + ',loudnorm=I=-18:TP=-2:LRA=11',
      '-ar', '44100', '-ac', '2', '-codec:a', 'libmp3lame', '-b:a', '96k', mp3]);
    const bytes = statSync(mp3).size;
    const seconds = ffmpeg(['-i', mp3, '-ar', '8000', '-ac', '1', '-f', 's16le', '-']).length / 16000;
    if (seconds < 0.1 || bytes > 2500000) throw Error('Check length or size of ' + name);
    const file = createHash('sha256').update(readFileSync(mp3)).digest('hex').slice(0, 16) + '.mp3';
    if (existsSync(join(temp, file))) throw Error('Duplicate recording for ' + name);
    renameSync(mp3, join(temp, file));
    return { name, file, seconds, bytes };
  });
  writeFileSync(join(temp, 'index.json'), JSON.stringify(index, null, 2) + '\n');
  mkdirSync(out, { recursive: true });
  for (const track of index) renameSync(join(temp, track.file), join(out, track.file));
  renameSync(join(temp, 'index.json'), join(out, 'index.json'));
  console.log('Office music · ' + index.length + ' tracks in ' + out);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
