"""One level roar from the loud parts of three recordings: each part is evened out, joined with equal-power fades, wrapped, and laid over itself half a turn on."""
import numpy as np, librosa, soundfile as sf
SR=44100
def part(f,a,b):
    y,_=librosa.load(f,sr=SR,mono=False); y=np.atleast_2d(y); y=np.vstack([y,y]) if y.shape[0]==1 else y
    y=y[:,int(a*SR):int(b*SR)]
    n=int(.5*SR); k=np.hanning(n); k/=k.sum()
    e=np.sqrt(np.convolve(np.pad((y**2).mean(0),n//2,mode='reflect'),k,'same')[n//2:n//2+y.shape[1]]+1e-9)
    return y*np.clip(.16/e,.35,2.6)
parts=[part('crowd-two-peaks.mp3',10.9,14.9),part('crowd-swell.mp3',16.1,19.9),part('crowd-cheer.mp3',1.0,4.2),part('crowd-two-peaks.mp3',.25,2.2)]
F=int(.7*SR); up=np.sin(np.linspace(0,np.pi/2,F)); dn=up[::-1]
total=sum(p.shape[1]-F for p in parts); out=np.zeros((2,total)); at=0
for p in parts:
    p=p.copy(); p[:,:F]*=up; p[:,-F:]*=dn
    idx=(at+np.arange(p.shape[1]))%total; np.add.at(out,(slice(None),idx),p); at+=p.shape[1]-F
out=out+.8*np.roll(out[::-1],total//2,axis=1)
out*=.75/np.abs(out).max(); out=np.tanh(out*1.5)/np.tanh(1.5)*.85
sf.write('crowd-roar.wav',out.T,SR); r=[20*np.log10(np.sqrt((out[:,i:i+SR//2]**2).mean())) for i in range(0,total-SR//2,SR//2)]
print('seconds',round(total/SR,2),'per half second',[round(float(x),1) for x in r],'edge',round(float(abs(out[:,0]-out[:,-1]).max()),4))
