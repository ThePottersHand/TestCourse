"""Align the known lyric sheet to Whisper word timestamps and emit data.js for the renderer."""
import json, re, sys
from difflib import SequenceMatcher

OUT = sys.argv[1] if len(sys.argv) > 1 else "data.js"
lyr = json.load(open("lyrics.json"))
audio = json.load(open("audio.json"))

def norm(w):
    w = w.lower().replace("’", "'").replace("savior", "saviour")
    w = re.sub(r"[^a-z0-9]", "", w)
    if w.startswith("mal") and len(w) >= 5:
        w = "malachi"
    return w

# ---- whisper words (intro pass for the first 38.6 s, full pass after) ----
ww = []
def add_from(path, keep):
    for seg in json.load(open(path)):
        for i, w in enumerate(seg["words"]):
            if not keep(w["s"]):
                continue
            s, e = w["s"], w["e"]
            n = norm(w["w"])
            # Whisper stretches the first word of a segment back over the preceding gap.
            if i == 0 and e - s > 0.6 and n not in ("by", "malachi", "again", "hey"):
                s = e - 0.45
            for part in w["w"].strip().split("-"):
                if norm(part):
                    ww.append({"n": norm(part), "s": s, "e": e, "raw": w["w"].strip()})
add_from("tx_intro.json", lambda s: s < 38.6)
add_from("tx_large.json", lambda s: s >= 38.6)

# ---- lyric tokens ----
lines = []
toks = []  # alignment tokens: (line_idx, word_idx, norm)
for sec in lyr["sections"]:
    for lid, text in sec["lines"]:
        words = []
        echo = False
        for raw in text.split(" "):
            if not re.search(r"[A-Za-z0-9]", raw):
                words[-1]["t"] += " " + raw
                continue
            if raw.startswith("("):
                echo = True
            words.append({"t": raw, "k": "echo" if echo else "lead"})
            if raw.endswith(")") or raw.endswith(")!") or raw.endswith(")?"):
                echo = False
        li = len(lines)
        lines.append({"id": lid, "sec": sec["id"], "words": words})
        for wi, w in enumerate(words):
            for part in re.split(r"[-—]", w["t"]):
                if norm(part):
                    toks.append((li, wi, norm(part)))

# ---- Needleman-Wunsch ----
A, B = toks, ww
n, m = len(A), len(B)
GAP = -1.0
def sim(a, b):
    if a == b:
        return 2.0
    r = SequenceMatcher(None, a, b).ratio()
    return 1.0 if r >= 0.75 else -0.6
NEG = -1e9
D = [[NEG] * (m + 1) for _ in range(n + 1)]
P = [[None] * (m + 1) for _ in range(n + 1)]
D[0][0] = 0
for i in range(n + 1):
    for j in range(m + 1):
        if i == 0 and j == 0:
            continue
        best, bp = NEG, None
        # order matters on ties: skipping a later whisper word first means the earliest
        # occurrence wins, so backing-vocal echoes ("what was right!") are treated as extras
        if j > 0:
            v = D[i][j-1] + GAP * 0.6  # extra whisper words (ad-libs) are cheap
            if v > best: best, bp = v, "l"
        if i > 0 and j > 0:
            v = D[i-1][j-1] + sim(A[i-1][2], B[j-1]["n"])
            if v > best: best, bp = v, "d"
        if i > 0:
            v = D[i-1][j] + GAP
            if v > best: best, bp = v, "u"
        D[i][j], P[i][j] = best, bp
i, j = n, m
pairs = {}
while i > 0 or j > 0:
    bp = P[i][j]
    if bp == "d":
        pairs[i-1] = (j-1, sim(A[i-1][2], B[j-1]["n"]))
        i, j = i-1, j-1
    elif bp == "u":
        i -= 1
    else:
        j -= 1

# token timings -> word timings
for ti, (li, wi, nm) in enumerate(A):
    w = lines[li]["words"][wi]
    if ti in pairs:
        bj, sc = pairs[ti]
        bw = B[bj]
        w.setdefault("parts", []).append((bw["s"], bw["e"], sc, bw["raw"]))
for L in lines:
    for w in L["words"]:
        parts = w.pop("parts", None)
        if parts:
            w["s"], w["e"] = parts[0][0], parts[-1][1]
            w["m"] = "match" if min(p[2] for p in parts) >= 2 else "sub"
            w["heard"] = " ".join(p[3] for p in parts)

def by_id(lid):
    return next(L for L in lines if L["id"] == lid)

# ---- manual fixes for words whisper merged / missed ----
# "high" is clipped by the kids' shout; tuck it onto the end of "on".
for lid in ("C1_2", "C2_2"):
    L = by_id(lid)
    on, high = L["words"][-2], L["words"][-1]
    if "s" in on:
        mid = on["s"] + 0.12
        high.update(s=mid, e=on["e"] + 0.3, m="fix")
        on["e"] = mid

# Chorus 2 is the same performance as chorus 1, 51.52 s later (checked on many anchors).
OFF2 = 51.52
for k in range(1, 9):
    a, b = by_id(f"C1_{k}"), by_id(f"C2_{k}")
    for wa, wb in zip(a["words"], b["words"]):
        if "s" in wa:
            wb.update(s=round(wa["s"] + OFF2, 3), e=round(wa["e"] + OFF2, 3), m="tmpl")

# ---- interpolate anything still missing (within line, between neighbours) ----
flat = [w for L in lines for w in L["words"]]
for idx, w in enumerate(flat):
    if "s" in w:
        continue
    # run of missing words
    j = idx
    while j < len(flat) and "s" not in flat[j]:
        j += 1
    prev = flat[idx-1] if idx > 0 else None
    nxt = flat[j] if j < len(flat) else None
    t0 = prev["e"] if prev else (nxt["s"] - 0.6 * (j - idx))
    t1 = nxt["s"] if nxt else t0 + 0.5 * (j - idx)
    if t1 - t0 < 0.25 * (j - idx):
        t1 = t0 + 0.3 * (j - idx)
    step = (t1 - t0) / (j - idx)
    for q in range(idx, j):
        flat[q].update(s=t0 + step * (q - idx), e=t0 + step * (q - idx + 1), m="interp")

for L in lines:
    for w in L["words"]:
        if len(L["words"]) == 1:
            w["e"] = min(w["e"], w["s"] + 0.7)
        w["s"], w["e"] = round(w["s"], 3), round(max(w["e"], w["s"] + 0.12), 3)
    L["start"], L["end"] = L["words"][0]["s"], L["words"][-1]["e"]

# ---- report ----
for L in lines:
    print(f'{L["id"]:5} {L["start"]:7.2f}-{L["end"]:7.2f}  ' + " ".join(
        f'{w["t"]}@{w["s"]:.2f}' + ("" if w["m"] == "match" else f'[{w["m"]}]') for w in L["words"]))

secs = []
for sec in lyr["sections"]:
    ls = [L for L in lines if L["sec"] == sec["id"]]
    secs.append({"id": sec["id"], "label": sec["label"], "pal": sec["pal"], "start": ls[0]["start"], "end": ls[-1]["end"]})

data = {"lines": [{"id": L["id"], "sec": L["sec"], "start": L["start"], "end": L["end"],
                   "words": [{"t": w["t"], "k": w["k"], "s": w["s"], "e": w["e"]} for w in L["words"]]} for L in lines],
        "sections": secs, "duration": 189.56}
with open(OUT, "w") as f:
    f.write("window.TIMING=" + json.dumps(data) + ";\n")
    f.write("window.AUDIO=" + json.dumps({"kick": audio["kick"], "rms": audio["rms"], "bpm": audio["bpm"]}) + ";\n")
print("wrote", OUT)
