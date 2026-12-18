"""Version 239. Run python3 -B make_ringside.py beside the checked-in B masters.
Uses NumPy, SciPy and FFmpeg with libmp3lame. No network or source bank needed.
"""
import json
import subprocess

import numpy as np
from scipy.signal import resample_poly

from make_sounds import (ROOT, SR, TAU, VOICE, fade, level, master, pcm, put,
                         reaction, read_wav, room, save_wav, shape, smooth,
                         tvec, unit, upper, voice)

OUT = ROOT / 'b'
rows = []


def tape(name, speed=100):
    x, rate = read_wav(OUT / (name + '.wav'))
    assert rate == SR
    return resample_poly(x, 100, speed) if speed != 100 else x


def write(name, signal, target, recipe):
    x = master(signal, target, .61 if signal.ndim == 1 else .68)
    path = OUT / name
    save_wav(path.with_suffix('.wav'), pcm(x))
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', path.with_suffix('.wav'),
                    '-map_metadata', '-1', '-codec:a', 'libmp3lame', '-b:a',
                    '96k' if x.ndim == 1 else '128k', path.with_suffix('.mp3')], check=True)
    print(name, round(level(x), 1), flush=True)
    rows.append(dict(id=name, version='B', file=f'b/{name}.mp3', master=f'b/{name}.wav',
                     seconds=len(x)/SR, loop=False, channels=x.ndim,
                     made='make_ringside.py. ' + recipe))


def front_rows(kind, take):
    rng = np.random.default_rng(23900 + ['pop', 'boos', 'groan'].index(kind)*10 + take)
    seconds = 2.45 if take == 2 else 1.94
    t = tvec(seconds)
    # A new bank of overlapping, pitched vowels, one group leaning into
    # the response and one group answering it from the far seats.
    bodies = reaction(rng, kind, seconds, False)
    old = unit(tape(kind, 93 if take == 2 else 108)[:len(t)])
    if take == 3:
        old = old[:, ::-1]
    lift = np.interp(t, [0, .16, .46, .78, 1.1, seconds],
                     [.07, 1, .64, .96, .69, .14] if take == 2 else [.11, 1, .97, .55, .36, .08])
    dry = .68*old + bodies*lift[:, None]
    if kind == 'pop':
        # Individual hands slightly behind the shout.
        for _ in range(145):
            s = tvec(.057)
            clap = shape(rng.normal(size=len(s)), 790, 1550, 6100)*np.exp(-s/.011)
            put(dry, clap, rng.uniform(.17, seconds-.2), rng.uniform(.06, .25), rng.uniform(-1, 1))
    return fade(room(dry, rng, .32), .026, .47)


def protest(take):
    rng = np.random.default_rng(23930 + take)
    t = tvec(2.33)
    shouts = np.zeros((len(t)//4, 2))
    for _ in range(114):
        pitch = rng.uniform(129, 301)
        place = rng.uniform(-1, 1)
        onset = rng.uniform(-.06, .41)
        for _ in range(rng.integers(2, 5)):
            q = voice(rng, rng.uniform(.21, .54), pitch*1.45, pitch*.89,
                      (730, 1630, 2870), False, .24)
            put(shouts, q, onset, rng.uniform(.3, 1.4), place, VOICE)
            onset += rng.uniform(.37, .64)
    # Stone floor, scattered objections over the lower sustained noise.
    x = unit(upper(shouts)) + .61*unit(tape('boos', 91 + take*7)[:len(t)])
    for _ in range(16):
        put(x, tape('bump', int(rng.integers(135, 177))), rng.uniform(.3, 1.54), 1, rng.uniform(-1, 1))
    return fade(room(x, rng), .026, .64)


def effort(take):
    rng = np.random.default_rng(23940 + take)
    length = .48 if take == 1 else .6
    t = tvec(length)
    air = shape(rng.normal(size=len(t)), 240, 1160, 4900)
    low = 138 if take == 1 else 166
    u = voice(rng, length, low*1.29, low*.69, (568, 1260, 2460), False, .38)
    # Air before the strain and after it, no syllables.
    body = upper(u)*smooth(t/.059)*smooth((length*.73-t)/.12)
    x = body + air*(.16+.41*np.exp(-t/.048)+.14*np.sin(17*t))
    return fade(room(x, rng, .28, .52), .015, .2)


def ropes(take):
    rng = np.random.default_rng(23950 + take)
    t = tvec(.84)
    x = np.zeros_like(t)
    # Three tensioned cables move at different times. A brief scrape
    # against the wrapping and a loose coupling at the corner post.
    for i, low in enumerate([74, 96, 131]):
        v = np.maximum(0, t-.034*i)
        f = low*(.89 if take == 1 else 1.08)
        phase = TAU*f*(v+.009*(1-np.exp(-v/.046)))
        for n in (1, 2.03, 3.17, 5.28):
            x += np.sin(n*phase)*smooth(v/.004)*np.exp(-v*n**.33/.18)/n
    for j in range(9):
        v = np.maximum(0, t-rng.uniform(.008, .27))
        x += .21*np.sin(TAU*rng.uniform(710, 3200)*v)*np.exp(-v/.022)
    x += shape(rng.normal(size=len(t)), 311, 860, 4550)*np.exp(-t/.076)*.81
    put(x, unit(tape('bump', 128)), .005, .083)
    return fade(room(x, rng, .29, .59), .005, .14)


def render():
    for i in (2, 3):
        for kind, target in [('pop', -18), ('boos', -19), ('groan', -20)]:
            write(f'{kind}-{i}', front_rows(kind, i), target,
                  f'B {kind} with new wordless voices and room returns.')
        for kind, speed in [('bump', 84 if i == 2 else 114), ('chop', 116 if i == 2 else 89)]:
            rng = np.random.default_rng(23960 + i)
            x = tape(kind, speed)
            # The lighter slap rings in the room. The heavier one shakes the boards.
            put(x, tape('bump', 107), .031 if i == 2 else .018, .32 if kind == 'chop' else .54)
            write(f'{kind}-{i}', fade(room(x, rng, .25, .65), .002, .08), -16.8,
                  f'B {kind} at {speed}% with a second canvas impact from B bump.')
    for i in (1, 2):
        tail = '' if i == 1 else '-2'
        write('protest' + tail, protest(i), -18.7, 'B boos and bump under short wordless shouts.')
        write('effort' + tail, effort(i), -23, 'Synthesized breath and strain.')
        write('rope' + tail, ropes(i), -22, 'Synthesized cables, friction and post with B bump.')
    x = tape('house-strong')[SR:3*SR] + .41*tape('groan', 95)[:2*SR]
    write('murmur', fade(x, .084, .47), -23.5, 'B house-strong, seats stirring over B groan.')
    # Leave the long counts untouched. Put three actual slaps inside
    # the short insert, each with its own attack and canvas return.
    source = tape('count')
    x = tvec(1.2)*0
    for j in range(3):
        offset = round((.18 + j*.8)*SR)
        put(x, fade(source[offset:offset+int(.45*SR)], .008, .14), .058+j*.405)
    write('count-fast', fade(x, .006, .084), -17, 'B count, three contacts at 98, 503 and 908 ms.')
    path = ROOT / 'manifest.json'
    manifest = json.loads(path.read_text())
    keys = {r['id'] for r in rows}
    manifest['sounds'] = [r for r in manifest['sounds'] if r['id'] not in keys] + rows
    manifest['notes']['ringside'] = ('The Version 239 B additions use original synthesis and the cleared B masters '
                                    'listed in each recipe. The B source credits above apply to the original masters.')
    path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + '\n')


if __name__ == '__main__':
    render()
