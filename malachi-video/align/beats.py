import numpy as np, json
sr=22050
x=np.fromfile("song22.raw",dtype=np.float32)
print("dur",len(x)/sr)
hop=256; n=1024
frames=1+(len(x)-n)//hop
win=np.hanning(n).astype(np.float32)
idx=np.arange(n)[None,:]+hop*np.arange(frames)[:,None]
S=np.abs(np.fft.rfft(x[idx]*win,axis=1))
logS=np.log1p(100*S)
flux=np.maximum(0,np.diff(logS,axis=0)).sum(1)
flux=np.concatenate([[0],flux])
flux-=np.convolve(flux,np.ones(32)/32,mode='same')
flux=np.maximum(flux,0)
fps=sr/hop
# tempo via autocorrelation
ac=np.correlate(flux,flux,mode='full')[len(flux)-1:]
lags=np.arange(len(ac))
bpms=60*fps/np.maximum(lags,1)
mask=(bpms>70)&(bpms<180)
best=lags[mask][np.argmax(ac[mask])]
bpm=60*fps/best
# refine bpm by scanning
def score(bpm,phase):
    period=60/bpm
    times=np.arange(phase,len(x)/sr,period)
    fi=(times*fps).astype(int); fi=fi[fi<len(flux)]
    return flux[fi].sum()
bestsc=-1
for b in np.arange(bpm-3,bpm+3,0.01):
    period=60/b
    for ph in np.arange(0,period,0.005):
        s=score(b,ph)
        if s>bestsc: bestsc=s; bb=(b,ph)
print("bpm",bpm,"refined",bb)
# RMS envelope at 30 fps
hop30=sr//30
m=len(x)//hop30
rms=np.sqrt((x[:m*hop30].reshape(m,hop30)**2).mean(1))
rms=rms/np.percentile(rms,98)
# low-band (kick) envelope
lo=S[:, :int(150/(sr/n))].sum(1)
lo=lo/np.percentile(lo,98)
t_lo=np.arange(len(lo))/fps
lo30=np.interp(np.arange(m)/30,t_lo,lo)
json.dump({"bpm":bb[0],"phase":bb[1],"rms":[round(float(v),3) for v in np.clip(rms,0,1.5)],"kick":[round(float(v),3) for v in np.clip(lo30,0,1.5)]},open("audio.json","w"))
# print loudness per 2 sec to see structure
for i in range(0,m,60):
    print(f"{i/30:6.1f}s rms {rms[i:i+60].mean():.2f}")
