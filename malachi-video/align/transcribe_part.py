import sys, json, wave
import numpy as np
from faster_whisper import WhisperModel
t0,t1,prompt,out=float(sys.argv[1]),float(sys.argv[2]),sys.argv[3],sys.argv[4]
m = WhisperModel("large-v3", device="cpu", compute_type="int8", cpu_threads=4)
w=wave.open("song16k.wav"); a=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(np.float32)/32768.0
a=a[int(t0*16000):int(t1*16000)]
segs,_=m.transcribe(a,language="en",word_timestamps=True,vad_filter=False,initial_prompt=prompt or None,beam_size=5,condition_on_previous_text=False)
res=[]
for s in segs:
    res.append({"start":s.start+t0,"end":s.end+t0,"text":s.text,"words":[{"w":x.word,"s":x.start+t0,"e":x.end+t0,"p":x.probability} for x in (s.words or [])]})
    print(f"[{s.start+t0:7.2f}-{s.end+t0:7.2f}] {s.text}")
    for x in s.words: print(f"     {x.start+t0:7.2f}-{x.end+t0:7.2f} {x.word} ({x.probability:.2f})")
json.dump(res,open(out,"w"),indent=1)
