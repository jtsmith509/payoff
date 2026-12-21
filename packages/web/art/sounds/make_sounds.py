#!/usr/bin/env python3
"""PAYOFF • Port Quinlan, 1951 — offline audition prints, not game code.

Browser route: pre-render these files, decode once into AudioBuffers, then
use buffer sources (loop exact PCM frames) and gain nodes on one audio clock.

From this directory: python3 make_sounds.py
  Python 3.12, numpy 2.3.5, Node 24, lamejs (zhuker/lamejs, lame.min.js,
  git blob 8dc6b0726388ff75bec69ac55ac5a6cc49e61093). Set LAME_JS to the
  installed path, or install lamejs in node_modules. No downloads. The encoder
  is only needed for MP3. --wav-only needs just Python and NumPy.
  Default rebuilds A + its three mixes, using no recordings. For a B rebuild,
  pass --recordings DIR containing the original WAVs named by "input" in
  manifest.json. Inputs are checked against the recorded git blob IDs.
  --mix-wav DIR prints lossless 48/16 stereo sequences from the delivered
  masters of both sets into DIR instead of rerendering individual cues.
  --refresh-page replaces the embedded listening copies after an MP3 rebuild.
"""
import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import subprocess
import wave

import numpy as np

ROOT = Path(__file__).resolve().parent
SR = 48000
TAU = 2 * np.pi
HOUSES = ['light', 'strong', 'sellout']
# Duration, seed, maximum 3 s short-term LUFS. Short cues use their exact
# running time instead of measuring encoder delay or zero-padding as silence.
CUES = {
    'bell-open': (2, 1101, -16),
    'bell-fall': (2, 1102, -16),
    'bell-finish': (3, 1103, -16),
    'house-light': (7.5, 1201, -25.4),
    'house-strong': (7.5, 1202, -24),
    'house-sellout': (7.5, 1203, -22.6),
    'pop': (4, 1301, -17.5),
    'boos': (3, 1302, -19),
    'groan': (3, 1303, -20),
    'hush': (3, 1304, -29.6),
    'count': (3, 1401, -16),
    'bump': (1, 1402, -16),
    'chop': (.5, 1403, -16),
}
STRIKES = {'bell-open': [.028, .322, .591],
           'bell-fall': [.028],
           'bell-finish': [.028, .226, .399, .555, .714, .891, 1.071, 1.292]}
SLAPS = [.22, 1.02, 1.82]
BELL = 'HB_3'
DRUM = 'Conga_HitFM_v2_rr1_Sum'
BANK = {}
USED = set()


def tvec(seconds, sr=SR):
    return np.arange(round(seconds*sr)) / sr


def rms(x):
    return np.sqrt(np.mean(x*x) + 1e-26)


def unit(x):
    return x / rms(x)


def db(d):
    return 10**(d/20)


def smooth(t):
    t = np.clip(t, 0, 1)
    return t*t*(3-2*t)


def fade(x, up, down, sr=SR):
    y = x.copy()
    for seg, seconds in [(y, up), (y[::-1], down)]:
        n = min(len(y), round(seconds*sr))
        if n:
            v = smooth(np.linspace(0, 1, n))
            seg[:n] *= v if x.ndim == 1 else v[:, None]
    return y


def put(track, clip, when, gain=1., pan=0., sr=SR):
    start = round(when * sr)
    a, b = max(0, start), min(len(track), start+len(clip))
    if b <= a:
        return
    q = clip[a-start:b-start]
    if q.ndim == 1 and track.ndim == 2:
        q = q[:, None] * np.sqrt([1-pan, 1+pan])
    track[a:b] += q*gain


def size(n):
    return 1 << (n-1).bit_length()


def eq(x, points, sr=SR):
    """Smooth log-frequency EQ. Zero extension keeps attacks off the tail."""
    n = size(len(x)+512)
    freq = np.fft.rfftfreq(n, 1/sr)
    bands, gains = np.array(points).T
    g = db(np.interp(np.log(freq+1), np.log(bands+1), gains))
    g[0] = 0
    return np.fft.irfft(np.fft.rfft(x, n)*g, n)[:len(x)]


def shape(x, lo, center, hi, sr=SR):
    return unit(eq(x, [(lo*.4, -55), (lo, -9), (center, 0),
                       (hi, -8), (hi*1.35, -32), (hi*2, -65)], sr))


def room(x, rng, wet=.37, rt=1.35, distance=.016):
    """Brick side walls, gallery and roof. A tapped-delay FIR applied to
    the input only. For stereo the returns come from different seats."""
    n = round(rt * SR)
    frames = size(len(x) + n)
    middle = x.mean(axis=1) if x.ndim == 2 else x
    src = np.fft.rfft(middle, frames)
    out = []
    for side in range(1 if x.ndim == 1 else 2):
        h = np.zeros(n)
        for delay, amp in zip([0, .011, .026, .049, .082, .12],
                              [.51, -.37, .33, .28, -.19, .11]):
            h[round(SR*(distance+delay+rng.uniform(-.002, .003)))] = amp
        m = round(SR*(distance+.016))
        h[m:] += rng.normal(size=n-m)*np.exp(-6.91*np.arange(n-m)/n)*np.sqrt(10/n)
        h = eq(h, [(35, -35), (105, -3), (410, 0), (1700, -2),
                   (5000, -11), (9000, -31), (21000, -55)])
        tail = np.fft.irfft(src*np.fft.rfft(h, frames), frames)[:len(x)]
        out.append(unit(tail) * rms(middle) * wet)
    return x + (out[0] if x.ndim == 1 else np.column_stack(out))


def k_energy(x):
    """BS.1770, exact 48 kHz biquads evaluated in frequency space."""
    n = size(len(x)+16384)
    z = np.exp(-1j*TAU*np.arange(n//2+1)/n)
    k = ((1.53512485958697 - 2.69169618940638*z + 1.19839281085285*z*z)
         / (1 - 1.69065929318241*z + .73248077421585*z*z)
         * (1-z)**2 / (1 - 1.99004745483398*z + .99007225036621*z*z))
    e = np.zeros(len(x))
    for c in x.reshape(len(x), -1).T:
        e += np.fft.irfft(np.fft.rfft(c, n)*k, n)[:len(x)]**2
    return e


def level(x):
    power = np.cumsum(np.r_[0, k_energy(x)])
    w = min(3*SR, len(x))
    return -.691+10*np.log10(max((power[w:]-power[:-w]).max()/w, 1.e-20))


def master(x, target, ceiling=.721):
    # Control the crest of short mono cues with a centered 12 ms RMS
    # detector before applying a soft knee. Never gate long room tails.
    if x.ndim == 1:
        p = np.cumsum(np.pad(x*x, (289,288)))
        env = np.sqrt(np.maximum(0, (p[577:]-p[:-577])/577))
        x = x / (1+(env/(rms(x)*.83))**2)**.305
    scale = db(target-level(x))
    for _ in range(18):
        z = x*scale
        over = np.maximum(abs(z)/ceiling-.69, 0)
        y = np.sign(z)*ceiling*(np.minimum(abs(z)/ceiling, .69)
                                 + .31*np.tanh(over/.31))
        delta = target-level(y)
        if abs(delta) < .025:
            break
        scale *= db(delta*1.2)
    if abs(delta) > .08:
        raise ValueError('excessive crest factor')
    return y


def read_wav(path):
    with wave.open(str(path)) as f:
        data = f.readframes(f.getnframes())
        bits, sr, ch = f.getsampwidth()*8, f.getframerate(), f.getnchannels()
    if bits == 24:
        b = np.frombuffer(data, 'u1').reshape(-1, 3).astype('i4')
        a = (b[:, 0] + (b[:, 1]<<8) + (b[:, 2]<<16)) << 8 >> 8
    elif bits == 16:
        a = np.frombuffer(data, '<i2')
    else:
        raise ValueError(bits)
    return (a.reshape(-1, ch)/2**(bits-1)).squeeze(), sr


def load_bank(folder):
    for item in json.loads((ROOT/'manifest.json').read_text())['sounds']:
        for source in item.get('sources', []):
            path = folder / source['input']
            if path.stem in BANK:
                continue
            buf = path.read_bytes()
            digest = hashlib.sha1(b'blob %d\0' % len(buf)+buf).hexdigest()
            if digest != source['blob']:
                raise ValueError(f'Wrong source file: {path}')
            x, rate = read_wav(path)
            if x.ndim > 1:
                x = x.mean(axis=1)
            if rate != SR:
                x = np.interp(np.arange(0, len(x), rate/SR), np.arange(len(x)), x)
            BANK[path.stem] = x


def read_tape(name, offset, time):
    """Variable-speed playback of a mono recording at fractional positions."""
    USED.add(name)
    src = BANK[name]
    pos = (offset+time)*SR
    i = pos.astype(int)
    delta = pos-i
    j = np.clip(i, 0, len(src)-2)
    return np.where((i>=0) & (i<len(src)-1), src[j]*(1-delta)+src[j+1]*delta, 0)


def cut(name, rate=1, offset=0, length=3, hp=45):
    a = read_tape(name, offset, tvec(length)*rate)
    a = eq(a, [(hp*.35, -60), (hp, -4), (hp*1.5, 0), (8000, 0),
               (12800, -5), (18000, -30), (22000, -60)])
    return fade(a/(abs(a).max()+1.e-12), .0004, .018)


def bell(key, rng, recorded):
    y = np.zeros(round(SR*CUES[key][0]))
    for i, strike in enumerate(STRIKES[key]):
        t = tvec(2.4)
        force = [.94, .82, 1, .77, .86, .97, .84, 1.07][i]
        detune = rng.uniform(.998, 1.002)
        if recorded:
            for name, speed, amp in [(BELL, .568, .96), ('bell-ding', 1.09, .74),
                                     ('metal-clang', 1.18, .25)]:
                z = cut(name, speed*detune, length=2.4)
                if name == BELL:
                    z = z*np.exp(-t*1.9)
                put(y, z, strike, amp*force)
        else:
            # The rim vibrates in split pairs. Upper modes lose energy
            # first. The beating of the lower modes lives past the hammer.
            z = np.zeros_like(t)
            for hz, a, tau in [(369,.27,.255),(547,.33,.335),(836,.13,.135),
                               (1071,.54,.53),(1074.7,.32,.49),(1732,.25,.20),
                               (2214,.22,.167),(2230,.11,.14),(3142,.12,.083),
                               (4243,.14,.064),(5821,.085,.042),(7882,.05,.019)]:
                phase = TAU*hz*detune*(t+.000043*(1-np.exp(-t/.012)))
                z += a*rng.uniform(.83, 1.13)*np.exp(-t/tau)*np.sin(phase+rng.uniform(-.8,.8))
            contact = shape(rng.normal(size=4800), 460, 3600, 11500)
            z[:4800] += .20*contact*np.exp(-t[:4800]/.0048)
            put(y, z*smooth(t/.00075), strike, force)
    return room(y, rng, .32, 1.32)


def strike_a(key, rng, i):
    t = tvec(.9)
    y = np.zeros_like(t)
    def burst(at, width, gain, color):
        v = np.maximum(t-at, 0)
        y[:] += gain * shape(rng.normal(size=len(t)), *color)*smooth(v/.001)*np.exp(-v/width)
    def modes(at, decay, gain, freqs):
        v = np.maximum(t-at, 0)
        for j, f in enumerate(freqs):
            phase = f*rng.uniform(.985, 1.015)*(v+.0016*(1-np.exp(-v/.008)))
            y[:] += gain*np.sin(TAU*phase)*np.exp(-v/decay)*smooth(v/.0018)/(1+.33*j)
    if key == 'bump':
        burst(.001, .033, .38, (120, 640, 4950))
        burst(.015, .060, .43, (56, 186, 780))
        modes(.006, .072, .58, [81, 128, 205, 323])
        modes(.038, .046, .32, [92, 165, 277])
        for k in range(4):
            at = .12 + k*.064 + rng.uniform(-.011, .011)
            burst(at, .018, .102/(k+1), (440, 1860, 6800))
            modes(at, .046, .043/(k+1), [364, 775, 1280, 2370])
    elif key == 'count':
        burst(.0005, .020, .72, (350, 1740+i*120, 7400))
        burst(.008, .038, .51, (150, 405, 2000))
        modes(.003, .047, .44, [188, 312, 515, 815])
        burst(.039, .050, .105, (150, 650, 3500))
    else:
        burst(.0004, .011, .90, (750, 3400, 13200))
        burst(.004, .023, .69, (390, 1250, 6100))
        modes(.002, .027, .57, [302, 550, 820, 1477])
        burst(.012, .022, .26, (130, 490, 1350))
    return y


def strike_b(key, i):
    y = np.zeros(round(.90*SR))
    def add(name, at, speed, gain, length=.37, offset=0, hp=62):
        put(y, cut(name, speed, offset, length, hp), at, gain)
    if key == 'count':
        r = [1.02, .94, 1.07][i]
        add('clap', 0, .88*r, .89, .32, .019)
        add('book-place', .001, 1.21*r, .69, .19, .034)
        add(DRUM, .003, 1.46*r, .56, .12)
        add('slap1', .0005, 1.1*r, .51, .07, hp=180)
    elif key == 'chop':
        add('slap2', 0, 1.28, .84, .145, hp=180)
        add('clap', .001, 1.34, .99, .13, .023, hp=460)
        add('slap1', .004, 1.39, .57, .082, hp=240)
    else:
        add('slap1', .002, .82, .77, .11, hp=122)
        add('book-place', .002, .67, .7, .32, .036)
        add('punch-hit', .004, .92, 1.02, .42)
        add('footstep-wood-1', .029, .81, .72, .19)
        add(DRUM, .007, .93, .52, .20)
        for j, at in enumerate([.128, .196, .276]):
            add('jingle', at, .49+j*.03, .152/(1+j), .18)
    return y


def ring(key, rng, recorded):
    if key in STRIKES:
        return bell(key, rng, recorded)
    x = np.zeros(round(SR*CUES[key][0]))
    for i, at in enumerate(SLAPS if key == 'count' else [.022]):
        q = strike_b(key, i) if recorded else strike_a(key, rng, i)
        put(x, q, at, [.94, .88, 1.11][i])
    wet = {'bump': .49, 'chop': .46, 'count': .64}[key]
    return room(x, rng, wet, 1.25 if key != 'chop' else .91)


# The bleachers. Work at speech bandwidth for distant throats. The nearby
# hands, shoes, whistles, coats and room returns retain full bandwidth.
VOICE = 12000
VOWELS = [(460,1160,2420), (340,920,2050), (530,1640,2560),
          (660,1210,2540), (380,1870,2690), (570,930,2480)]


def voice(rng, secs, f0, f1, vowel, recorded, rough=.1):
    """One wordless gesture. In B the only excitation is a cut from tape.
    Change tape speed continuously rather than quantizing to musical notes."""
    t = tvec(secs, VOICE)
    v = t / secs
    knots = np.linspace(0, 1, 3+int(23*secs))
    bend = np.interp(v, knots, rng.normal(0, .031, len(knots)))
    pitch = (f0+(f1-f0)*smooth(v/.83))*(1+bend+rng.uniform(-.11,.12)*np.sin(np.pi*v))
    cumulative = np.cumsum(pitch)/VOICE
    if recorded:
        name, base = ('reed1', 116.55) if f0 < 175 else ('reed2', 233.1)
        a = read_tape(name, rng.uniform(.17, 1.08), cumulative/base)
    else:
        phase = TAU*cumulative+rng.uniform(0, TAU)
        # Quasi-periodic glottal pulse plus turbulent air.
        a = np.sin(phase)/(1.82-1.73*np.cos(phase))
        a += rng.normal(0, rough, len(t))
    f = np.fft.rfftfreq(len(t), 1/VOICE)
    formants = np.array(vowel)*rng.uniform(.86,1.15)*rng.uniform(.93,1.07,3)
    response = .036+ .145/(1+(f/460)**2)
    for fc, width, strength in zip(formants, [88,132,194], [1,.57,.27]):
        response += strength/(1+((f-fc)/width)**2)
    response *= smooth(f/105)*smooth((5800-f)/1700)
    a = np.fft.irfft(np.fft.rfft(a)*response, len(t))
    amp = np.interp(v, knots, rng.uniform(.66,1.18,len(knots)))
    return unit(a)*amp*smooth(v/rng.uniform(.06,.31))*smooth((1-v)/rng.uniform(.13,.44))


def air(rng, t, recorded):
    if not recorded:
        return rng.normal(size=len(t))
    # The recorded coat rasp is also the diffuse air in the B prints.
    y = np.zeros_like(t)
    for at in np.arange(-.37, t[-1], .065):
        q = cut('cloth-1', rng.uniform(.78,1.32), length=.43, hp=118)
        put(y, fade(q, .025, .081), at, rng.uniform(.42,1.0))
    return y


def whistles(track, rng, recorded, times):
    for at in times:
        secs = rng.uniform(.30, .68)
        t = tvec(secs)
        f = rng.uniform(1590,2320)
        curve = np.interp(t/secs, [0,.21,.51,.64,1],
                          [.79,1.01,1,.92,rng.uniform(.72,1.23)])
        phase = np.cumsum(curve+.009*np.sin(TAU*18*t))*f/SR
        if recorded:
            q = read_tape('flute', rng.uniform(.6, 2.4), phase/2093)
        else:
            q = np.sin(TAU*phase)+.073*np.sin(2*TAU*phase)+rng.normal(0,.091,len(t))
        q = fade(unit(q), .072,.118)
        put(track, q, at, rng.uniform(.12,.25), rng.uniform(-.94,.94))


def movement(track, rng, recorded, when, kind, gain, pan):
    if kind == 'shuffle':
        if recorded:
            q = cut('cloth-2', rng.uniform(.69,1.18), length=.36, hp=128)
        else:
            t = tvec(.36)
            q = shape(rng.normal(size=len(t)),185,1080,5250)
            q *= (.39+np.sin(31*t)**2)*np.sin(np.pi*t/.36)
        put(track, fade(unit(q), .015, .055), when, gain, pan)
    if kind == 'wood':
        if recorded:
            q = cut('footstep-wood-1', rng.uniform(.75,1.15), length=.125)
        else:
            t = tvec(.125)
            q = (shape(rng.normal(size=len(t)),87,345,2150)
                 + np.sin(TAU*167*t))*np.exp(-t/.019)
        put(track, fade(unit(q), .002, .028), when, gain, pan)
    if kind == 'cough':
        for delay, amp in [(0, 1), (.234, .57)]:
            t = tvec(.223)
            if recorded:
                a = cut('cloth-2', 1.6, .043, .223, hp=200)
                b = read_tape('reed1', .71+delay, t*1.4 + .04*(1-np.exp(-t/.05)))
            else:
                a = rng.normal(size=len(t))
                b = np.sin(TAU*(133*t+3.3*(1-np.exp(-t/.035))))
            q = shape(a, 395, 1260, 3610)+.51*unit(b)
            q = fade(q*np.exp(-t/.068), .014, .063)
            put(track, unit(q), when+delay, gain*amp, pan)


def hands(track, rng, recorded):
    # The first scatter of clapping trails the collective intake and roar.
    for _ in range(184):
        at = rng.uniform(.22, 3.63)
        if recorded:
            q = cut('clap', rng.uniform(.75,1.32), .019, .112, hp=300)
        else:
            t = tvec(.112)
            q = shape(rng.normal(size=len(t)), 510, rng.uniform(1140,2320), 5600)
            q *= np.exp(-t/rng.uniform(.007,.019))
        put(track, fade(unit(q),.001,.04), at, rng.uniform(.009,.073), rng.uniform(-1,1))


def upper(x):
    # Band-limited interpolation to 48 kHz, including the panning.
    n = len(x)*4
    return np.fft.irfft(np.fft.rfft(x, axis=0), n, axis=0)*4


def babble(rng, dur, density, recorded):
    voices = np.zeros((round(dur*VOICE), 2))
    # Groups enter and leave together, each at its own lateral position.
    # In the light house the pauses between them expose the back wall.
    for group in range([12, 54, 121][density]):
        pos = rng.uniform(-.99, .99)
        base = rng.uniform(92,159) * (1.38 if rng.random()<.20 else 1)
        weight = rng.lognormal(0,.49)
        at = rng.uniform(-2.4,1.0)
        while at < dur:
            f = base*rng.uniform(.91,1.16)
            for _ in range(rng.integers(2, 8)):
                secs = rng.uniform(.106,.348)
                end = base*rng.uniform(.82,1.18)
                q = voice(rng, secs, f, end, VOWELS[rng.integers(6)], recorded)
                put(voices, q, at, weight*rng.uniform(.42,1.04),pos,VOICE)
                at += secs*rng.uniform(.76,1.23)
                f = end
            at += rng.uniform(.32, [3.35,1.43,.8][density])
    return unit(upper(voices))


def reaction(rng, key, dur, recorded):
    out = np.zeros((round(dur*VOICE),2))
    for k in range({'pop':370,'boos':221,'groan':275}[key]):
        pan = rng.uniform(-1,1)
        near = rng.lognormal(0,.53)
        if key == 'pop':
            when = rng.uniform(-.06,.23) if k<295 else rng.uniform(.27,1.53)
            f = rng.uniform(143,312)*(1.41 if k%6==0 else 1.)
            for _ in range(rng.integers(1,4)):
                if when>dur-.21:
                    break
                secs = rng.uniform(.39,1.62)
                q = voice(rng, secs, f*rng.uniform(.7,1.2), f*rng.uniform(.99,1.65),
                          [(768,1370,2910),(557,1820,2670),(625,1120,2530)][k%3],
                          recorded,.24)
                put(out,q,when,near,pan,VOICE)
                when += secs+rng.uniform(.04,.36)
        elif key=='boos' or k%6==0:
            f = rng.uniform(112,217)
            when = rng.uniform(-.13,.43) if k%4 else rng.uniform(.3,1.3)
            q = voice(rng, rng.uniform(1.12,2.85), f*1.11, f*rng.uniform(.82,1.04),
                      (340,825,2150), recorded, .187)
            put(out,q,when,near,pan,VOICE)
        else:
            f = rng.uniform(162,285)
            q = voice(rng,rng.uniform(1.14,2.55),f*1.22,f*rng.uniform(.46,.69),
                      (625,1040,2360),recorded,.15)
            put(out,q,rng.uniform(-.09,.34),near,pan,VOICE)
    return unit(upper(out))


def loop_cut(x, seconds):
    # Start 400 ms into a rolling house. At the join the incoming stream
    # is already running at its original phase and slope in both channels.
    n, m, pre = round(seconds*SR), round(.64*SR), round(.42*SR)
    y = x[pre+m:pre+m+n].copy()
    u = smooth(np.linspace(0,1,m))[:,None]*np.pi/2
    y[-m:] = y[-m:]*np.cos(u)+x[pre:pre+m]*np.sin(u)
    # Move the edit to a joint quiet crossing, safe even after MP3 coding.
    c = np.abs(y[:SR//4]).sum(axis=1)
    at = np.argmin(c[1:]+c[:-1])+1
    return np.roll(y,-at,axis=0)


def crowd(key, rng, recorded):
    loop = key.startswith('house-')
    bed = loop or key=='hush'
    secs = CUES[key][0]
    t = tvec(secs+(1.12 if loop else 0))
    dur = len(t)/SR
    density = HOUSES.index(key[6:]) if loop else 1
    if bed:
        dry = babble(rng,dur,density,recorded)
        color = [(70,282,1340),(76,380,1810),(72,462,2530)][density]
    else:
        dry = reaction(rng,key,dur,recorded)
        color = {'pop':(124,811,3710),'boos':(93,364,1580),'groan':(86,494,1790)}[key]
    floor = np.column_stack([shape(air(rng,t,recorded), *color) for _ in range(2)])
    dry += floor*([.24,.37,.49][density] if bed else .38)
    if loop:
        pulses = [[.06,.4,1.02,3.5,3.8,4.35,6.2,6.7,8.62],
                  [0,1.15,2.8,4.3,5.4,7.33,8.62],
                  [0,1.5,2.7,3.2,4.2,5.1,5.7,6.7,7.6,8.62]][density]
        wavelets = [[.62,.82,.57,.74,1.02,.79,.44,.79,.62],
                    [.99,1.04,.93,1.05,.96,1.08,.99],
                    [1,.94,1.16,.99,.96,1.12,1.2,1,1.19,1]][density]
        dry *= np.interp(t,pulses,wavelets)[:,None]
        for _ in range([6,13,23][density]):
            movement(dry,rng,recorded,rng.uniform(.43,dur-.21),
                     rng.choice(['wood','shuffle']),rng.uniform(.081,.25),rng.uniform(-1,1))
        if density == 0:
            movement(dry,rng,recorded,2.17,'cough',.54,-.61)
            movement(dry,rng,recorded,6.48,'shuffle',.45,.72)
        if density == 2:
            whistles(dry,rng,recorded,[1.74,4.7,6.45,6.68])
    elif key=='hush':
        dry *= (1-.981*smooth((t-.32)/.62))[:,None]
        movement(dry,rng,recorded,1.55,'shuffle',.097,.46)
        movement(dry,rng,recorded,2.18,'wood',.044,-.66)
    elif key=='pop':
        # Broad, fast front; distinct hands and whistles behind the front.
        hands(dry,rng,recorded)
        whistles(dry,rng,recorded,[.5,1.25,1.37,2.59])
        dry *= np.interp(t,[0,.085,.23,.48,1.1,1.82,2.55,3.55,4],
                         [.04,.68,1.36,1.16,.98,.92,.77,.38,.15])[:,None]
    elif key=='boos':
        whistles(dry,rng,recorded,[.44,1.62,1.86])
        dry *= np.interp(t,[0,.32,.88,1.5,2.1,2.74,3],[0,1.11,.94,1,1.14,.72,.22])[:,None]
    else:
        dry *= np.interp(t,[0,.26,.52,.89,1.52,2.2,3],[.2,1.12,1.3,1,.69,.43,.15])[:,None]
    y = room(dry,rng,[.98,.52,.32][density],[2.16,1.55,1.14][density],.031)
    for ch in range(2):
        y[:,ch] = eq(y[:,ch],[(36,-41),(94,-6),(225,0),(470,-1.4),
                               (1340,1.8),(3300,.5),(5900,-6),(11000,-19),(19000,-44)])
    return loop_cut(y,secs) if loop else y


def sequence(house, cues):
    """One 24 s edit. All offsets refer to contact, not leading silence."""
    h = HOUSES.index(house)
    rng = np.random.default_rng(1501+h)
    t = tvec(24)
    murmur = cues['house-'+house]
    track = np.tile(murmur,(4,1))[:len(t)]
    # Low audience under the work, hold its breath, let the house return.
    dip = np.interp(t, [0,3.96,4.15,6.1,7.28,7.65,8.5,9.87,10.11,11.9,
                        12.72,13.17,15.15,16.8,18.7,19.86,22.6,24],
                    [1,1,.69,.99,.82,1.11,.97,.83,1.17,.99,1,0,0,.22,.86,1.21,1,.98])
    track *= dip[:,None]
    def front(key, contact, onset, gain):
        put(track, cues[key], contact-onset, gain/np.sqrt(2))
    front('bell-open',4,.028,.92)
    front('chop',7.38,.022,.85)
    front('chop',9.97,.022,1.)
    front('bump',12.49,.022,1.)
    put(track,cues['hush'],12.67,[.81,1,1.2][h])
    count_at = 13.47
    front('count',count_at,SLAPS[0],.91)
    third = count_at+SLAPS[2]-SLAPS[0]
    pop = cues['pop']
    if h == 0:
        # Narrow the responding section and let the bare brick ring back.
        mid = pop.mean(axis=1)[:,None]
        pop = room(.34*pop+.66*mid, rng, .58, 2.05, .044)
        pop *= np.interp(t[:len(pop)],[0,1.1,2.1,4],[.66,.59,.36,.15])[:,None]
    if h == 2:
        wide = pop*1.12
        for delay, gain in [(.061,.58),(.163,.38),(.285,.29)]:
            put(wide,pop[:,::-1],delay,gain)
        pop = wide
    put(track,pop,third)
    front('bell-finish',third,.028,[.85,.79,.74][h])
    return master(fade(track,.072,.63), [-16.7,-16.35,-16][h],.696)


def pcm(x):
    return np.rint(x*32768).astype('<i2')


def save_wav(path, samples):
    path.parent.mkdir(parents=True,exist_ok=True)
    with wave.open(str(path),'wb') as f:
        f.setparams((1 if samples.ndim == 1 else 2,2,SR,0,'NONE',''))
        f.writeframes(samples.tobytes())


# lamejs does not write the LAME gapless header itself. Make its timing
# explicit. Loop input is extended by a frame from the opposite end on
# each side, so the filterbank sees the continuing room across both cuts.
ENCODE = r"""
const fs = require('node:fs');
const path = require('node:path');
const file = process.env.LAME_JS || path.join(path.dirname(require.resolve('lamejs/package.json')), 'lame.min.js');
const code = fs.readFileSync(file);
if(require('node:crypto').createHash('sha256').update(code).digest('hex') !==
   '15d285e2587b3bdbfd18a68de6ce07cc074f7480a82c3815da2dc1c348ec6df4')
    throw new Error('Please use the pinned lame.min.js (see script header)');
const lame = new Function(code.toString() + '\nreturn lamejs;')();
const ch = +process.argv[1];
const encoder = new lame.Mp3Encoder(ch, 48000, ch===1 ? 96 : 128);
const bytes = fs.readFileSync(0);
const data = new Int16Array(bytes.buffer,bytes.byteOffset,bytes.length/2);
for(let start=0; start<data.length; start+=ch*1152) {
    const n = Math.min(1152,(data.length-start)/ch);
    const l = new Int16Array(n), r = new Int16Array(n);
    for(let i=0; i<n; ++i) {
        l[i]=data[start+i*ch];
        if(ch===2) r[i]=data[start+i*ch+1];
    }
    process.stdout.write(Buffer.from(encoder.encodeBuffer(l,r)));
}
process.stdout.write(Buffer.from(encoder.flush()));
"""


def save_mp3(path, samples, loop=False):
    path.parent.mkdir(parents=True,exist_ok=True)
    ch = 1 if samples.ndim == 1 else 2
    extra = 1152 if loop else 0
    src = np.concatenate([samples[-extra:], samples, samples[:extra]]) if loop else samples
    data = subprocess.run(['node','-e',ENCODE,str(ch)], input=src.tobytes(),
                          stdout=subprocess.PIPE, check=True).stdout
    frame = 288 if ch == 1 else 384
    assert len(data)%frame == 0
    count = len(data)//frame
    delay = 576+extra
    padding = count*1152-len(samples)-delay
    assert 529 <= padding < 4096
    info = bytearray(frame)
    info[:4] = data[:4]
    pos = 21 if ch == 1 else 36
    info[pos:pos+4] = b'Info'
    info[pos+4:pos+8] = (3).to_bytes(4,'big')
    info[pos+8:pos+12] = count.to_bytes(4,'big')
    info[pos+12:pos+16] = (len(data)+frame).to_bytes(4,'big')
    p = pos+16
    info[p:p+9] = b'LAME3.98r'
    info[p+9] = 1
    info[p+20] = 96 if ch==1 else 128
    info[p+21:p+24] = (delay*4096+padding).to_bytes(3,'big')
    info[p+28:p+32] = (len(data)+frame).to_bytes(4,'big')
    path.write_bytes(info+data)


def render(version, wav_only):
    out = ROOT/version
    recorded = version=='b'
    cues = {}
    for key,(duration,seed,target) in CUES.items():
        rng = np.random.default_rng(seed+(3000 if recorded else 0))
        USED.clear()
        fn = ring if key in STRIKES or key in ('count','bump','chop') else crowd
        y = fn(key,rng,recorded)
        loop = key.startswith('house-')
        if not loop:
            y = fade(y,.027 if key=='hush' else .006,.042 if key in ('count','bump','chop') else .12)
        # Treat the bright impacts separately to keep the decoded MP3
        # below the true-peak limit as well as its lossless master.
        if key in ('chop','count','bump'):
            corner = {'chop': 5300 if recorded else 5900,
                      'count': 4200 if recorded else 5100, 'bump': 8200}[key]
            z = master(y, target, .57 if key=='chop' else .632)
            z = eq(z, [(16,-15),(43,0),(corner,0),(corner*1.38,-8),
                       (corner*1.8,-44),(corner*2,-74)])
            z *= db(target-level(z))
            samples = pcm(z)
        else:
            samples = pcm(master(y,target))
        assert len(samples)==round(duration*SR)
        if recorded:
            rows = json.loads((ROOT/'manifest.json').read_text())['sounds']
            row = next(r for r in rows if r['version']=='B' and r['id']==key)
            assert USED == {Path(s['input']).stem for s in row['sources']}, key
        else:
            assert not USED
        save_wav(out/(key+'.wav'), samples)
        cues[key] = samples/32768.
        if not wav_only:
            save_mp3(out/(key+'.mp3'), samples, loop)
        print(version,key,round(level(cues[key]),2),flush=True)
    return cues


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--wav-only',action='store_true')
    parser.add_argument('--mix-wav',type=Path, metavar='DIR')
    parser.add_argument('--recordings',type=Path, metavar='DIR')
    parser.add_argument('--refresh-page',action='store_true')
    args = parser.parse_args()
    for v in ('ab' if args.mix_wav or args.recordings else 'a'):
        if args.mix_wav:
            cues = {key:read_wav(ROOT/v/(key+'.wav'))[0] for key in CUES}
        else:
            if v=='b':
                load_bank(args.recordings)
            cues = render(v,args.wav_only)
        for h in HOUSES:
            name = 'sequence-'+h+'-'+v
            mix = pcm(sequence(h,cues))
            if args.wav_only or args.mix_wav:
                save_wav((args.mix_wav or ROOT/'seq')/(name+'.wav'), mix)
            else:
                save_mp3(ROOT/'seq'/(name+'.mp3'), mix)
            print(name, round(level(mix/32768.),2),flush=True)
    if args.refresh_page:
        page = ROOT/'listen.html'
        text = page.read_text()
        start, end = '/* clips:start */', '/* clips:end */'
        clips = {p.relative_to(ROOT).as_posix():base64.b64encode(p.read_bytes()).decode()
                 for p in sorted(ROOT.glob('*/*.mp3'))}
        page.write_text(text.split(start)[0]+start+json.dumps(clips,separators=(',',':'))
                        +end+text.split(end)[1])


if __name__=='__main__':
    main()
