import sys, json, time, wave
import numpy as np
from faster_whisper import WhisperModel
model_name = sys.argv[1]
out = sys.argv[2]
t=time.time()
m = WhisperModel(model_name, device="cpu", compute_type="int8", cpu_threads=4)
prompt = "Malachi, God's messenger! Lyrics: At the end of the Old Testament, there's a little book with a message sent."
w=wave.open("song16k.wav"); audio=np.frombuffer(w.readframes(w.getnframes()),dtype=np.int16).astype(np.float32)/32768.0
segs, info = m.transcribe(audio, language="en", word_timestamps=True, vad_filter=False,
                          initial_prompt=prompt, beam_size=5, condition_on_previous_text=False)
res=[]
for s in segs:
    res.append({"start":s.start,"end":s.end,"text":s.text,"words":[{"w":w.word,"s":w.start,"e":w.end,"p":w.probability} for w in (s.words or [])]})
    print(f"[{s.start:7.2f}-{s.end:7.2f}] {s.text}", flush=True)
json.dump(res, open(out,"w"), indent=1)
print("done in", time.time()-t)
