"""PAYOFF. Rebuild with python3 make_cues.py path/to/payoff/packages/web/art/sounds/b/count.wav
Python 3.12 + NumPy. No network. Reuse the pre-rendered WAVs with AudioBufferSourceNode.
The count edits use the existing B master. The three foley studies are synthetic.
"""
import sys, wave, json, hashlib
from pathlib import Path
import numpy as np
D=Path(__file__).resolve().parent
sr=48000
def n(s): return int(round(s*sr))
def time(s): return np.arange(n(s))/sr
def env(t,tau,rise=.00035):return (1-np.exp(-t/rise))*np.exp(-t/tau)
def add(a,b,s,g=1):
    j=n(s)
    a[j:j+len(b)]+=b[:len(a)-j]*g
def band(t,fc,width):
    f=np.fft.rfftfreq(len(t),1/sr)
    z=np.fft.irfft(np.fft.rfft(rng.standard_normal(len(t)))*np.exp(-.5*((f-fc)/width)**2),n=len(t))
    return z/z.std()
def resonances(t,tones):
    return sum(g*np.sin(np.pi*2*t*f)*env(t,tau) for f,g,tau in tones)
def bounce(x):
    y=x.copy()
    for d,l in ((.0093,.16),(.0127,-.11),(.022,.08),(.0371,.061),(.0403,-.035),(.061,.02)):
        add(y,x,d,l)
    return y
manifest=[]
def out(id,a,source,peak=None,contacts=None):
    if peak is not None:
        a=bounce(a)
        a=a/max(abs(a))*10**(peak/20)
        a[-n(.013):]*=np.linspace(1,0,n(.013))
    pcm=np.rint(a*32768).clip(-32768,32767).astype('<i2')
    dest=D/(id+'.wav')
    with wave.open(str(dest),'wb') as w:
        w.setparams((1,2,sr,0,'NONE','not compressed'))
        w.writeframes(pcm.tobytes())
    manifest.append(dict(id=id,file=dest.name,source=source,seconds=len(a)/sr,contacts=contacts,peak_dbfs=round(20*np.log10(np.max(abs(a))),3),sha256=hashlib.sha256(dest.read_bytes()).hexdigest()))
with wave.open(sys.argv[1]) as f:
    assert (f.getframerate(),f.getnchannels(),f.getsampwidth(),f.getnframes())==(48000,1,2,144000)
    a=np.frombuffer(f.readframes(f.getnframes()),'<i2').astype(float)/32768
# Both dropouts happen in the tail well before the *next* palm strike.
for k,end in [(1,.975),(2,1.775)]:
    b=a[:n(end)].copy()
    b[-n(.108):]*=.5+.5*np.cos(np.linspace(0,np.pi,n(.108)))
    out('count-'+str(k),b,'PAYOFF B/count.wav, kept prefix with 108 ms raised cosine fade. See ../provenance/payoff-existing-sounds.json.',contacts=[.22,1.02][:k])
# Pencil on porous stock, a descending tick and the long scoring stroke.
rng=np.random.default_rng(5201)
x=time(.61)*0
for off,sec,f0,amp in [(.018,.094,4700,.67),(.133,.286,3500,1.)]:
    t=time(sec); pos=t/sec
    grain=np.interp(pos,np.linspace(0,1,int(sec*150)),rng.uniform(.2,1.2,int(sec*150)))
    z=.28*band(t,f0,1180)+.075*band(t,8800,1500)+.135*band(t,1390,510)
    z*=grain*np.sin(np.pi*pos)**.56*(1.1-.32*pos)
    z+=.12*band(t,1650,800)*env(t,.008)
    add(x,z,off,amp)
out('pencil-tick',x,'Original synthesis, seed 5201. Score slip check mark.',-10)
# Short, uneven ratcheted metal wheel, heavy detent and brass casing.
rng=np.random.default_rng(5202);x=time(1.08)*0
for i,off in enumerate([.034,.112,.170,.213,.25,.291,.342,.415]):
    t=time(.16)
    z=.6*band(t,2900,2150)*env(t,.0035)+.44*band(t,820,490)*env(t,.013)+.19*resonances(t,[(620,.36,.023),(1685,.16,.018),(229,.51,.029),(3120,.14,.012)])
    add(x,z,off,rng.uniform(.22,.43))
t=time(.52)
add(x,(.048*band(t,370,220)+.017*band(t,2750,1270))*np.sin(np.pi*t/.52)**.6,.013)
for off,amp in ((.004,.65),(.54,1.),(.572,.45),(.692,.18)):
    t=time(.37)
    z=.48*band(t,1290,1160)*env(t,.015)+.5*band(t,440,220)*env(t,.028)+.66*band(t,4200,2470)*env(t,.003)+.34*resonances(t,[(122,.77,.052),(211,.34,.037),(721,.21,.064),(1357,.093,.061),(2661,.052,.081)])
    add(x,z,off,amp)
out('turnstile',x,'Original synthesis, seed 5202. One admission.',-5)
# A short interruption, not a loop or the transmission of a coded message.
rng=np.random.default_rng(5203);x=time(2.1)*0
for idx in (0,1,2,3,4,6,7,8,9):
    t=time(.13); off=.03+.1*idx
    z=.69*band(t,3400,2350)*env(t,.005)+.53*band(t,810,535)*env(t,.011)+.18*resonances(t,[(258,.8,.023),(566,.45,.018),(1843,.21,.013),(1180,.31,.011)])
    add(x,z,off,rng.uniform(.66,1.))
    add(x,z,.026+off+rng.uniform(-.004,.004),.34)
    add(x,.3*band(t,4970,2600)*env(t,.006),.066+off,rng.uniform(.35,.87))
t=time(1.03)
add(x,resonances(t,[(1820,.16,.225),(1827,.08,.18),(3766,.055,.12),(5340,.04,.053)]),1.037)
add(x,.59*band(t,3510,1840)*env(t,.004),1.035)
t=time(.42)
add(x,(band(t,3530,1980)*.058+band(t,450,310)*.058)*np.sin(t*np.pi/.42)**.7,1.32)
for j in range(13):
    t=time(.11)
    add(x,(band(t,1670,1200)*.39+np.sin(2*np.pi*360*t)*.09)*env(t,.007),1.36+j*.019+j*j*.00079)
t=time(.28);add(x,(.49*band(t,2250,1790)+.41*band(t,470,305)+np.sin(2*np.pi*232*t)*.08)*env(t,.023),1.781)
out('wire-desk',x,'Original synthesis, seed 5203. Machine keys, bell, paper feed.',-6.5)
(D/'cues.json').write_text(json.dumps(dict(rate=sr,bits=16,channels=1,loop=False,files=manifest),indent=2)+'\n')
