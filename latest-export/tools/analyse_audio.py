"""Audio analysis for the video: beats, downbeats, kick/snare events and 60 fps feature envelopes.

Run with a Python that has librosa:  python tools/analyse_audio.py
Writes tools/analysis/{beats.npy, downbeats.npy, feat_u8.npy, kick_events.npy, snare_events.npy}.
There is no stem separation here: percussion comes from a harmonic/percussive split of the mix, and the
vocal envelope is the harmonic mid band gated by the word timings (see build_track_data.py).
"""
import os, json
import numpy as np, librosa, scipy.signal as ss

HERE = os.path.dirname(os.path.abspath(__file__))
A = os.path.join(HERE, 'analysis')
SONG = os.path.join(HERE, '..', 'audio', 'australias-latest-export.mp3')
FPS, SR = 60, 44100

y, _ = librosa.load(SONG, sr=SR, mono=True)
dur = len(y) / SR
N = int(np.ceil(dur * FPS)); hop = SR // FPS
H, P = librosa.effects.hpss(y, margin=(1.0, 2.0))
nfft = 4096
def stft(x): return np.abs(librosa.stft(x, n_fft=nfft, hop_length=hop, center=True))[:, :N]
Sp, Sh, Sm = stft(P), stft(H), stft(y)
freqs = librosa.fft_frequencies(sr=SR, n_fft=nfft)
def band(S, lo, hi): return S[(freqs >= lo) & (freqs < hi)]
def flux(S, lo, hi):
    b = np.log1p(50 * band(S, lo, hi))
    return np.maximum(0, np.diff(b, axis=1, prepend=b[:, :1])).mean(0)
def norm(x, p=99.5): return np.clip(x / (np.percentile(x, p) + 1e-9), 0, 1)
kf, sf, hf = norm(flux(Sp, 35, 140)), norm(flux(Sp, 1200, 5000)), norm(flux(Sp, 7000, 16000))
def events(f, thr, mind):
    pk, _ = ss.find_peaks(f, height=thr, distance=mind); return pk, f[pk]
kp, kv = events(kf, 0.35, int(0.18 * FPS)); sp_, sv = events(sf, 0.35, int(0.18 * FPS))
def env(f, tau):
    out = np.zeros_like(f); a = np.exp(-1 / (tau * FPS)); v = 0
    for i, x in enumerate(f): v = max(x, v * a); out[i] = v
    return out
kick, snare, hat = env(kf, 0.12), env(sf, 0.10), env(hf, 0.05)
bassE = norm(ss.savgol_filter(np.sqrt((band(Sh, 30, 180) ** 2).mean(0)), 9, 2).clip(0))
voxE = norm(np.sqrt((band(Sh, 300, 3400) ** 2).mean(0)), 99)
mr = norm(librosa.feature.rms(y=y, frame_length=2048, hop_length=hop)[0][:N], 99.5)
edges = np.geomspace(40, 16000, 17); bands = []
for i in range(16):
    b = band(Sm, edges[i], edges[i + 1]); bands.append(20 * np.log10(np.sqrt((b ** 2).mean(0)) + 1e-6))
bands = np.array(bands); bands = np.clip((bands - (bands.max(1, keepdims=True) - 50)) / 50, 0, 1)
def pad(x):
    x = np.asarray(x)
    return np.concatenate([x, np.zeros(N - len(x))])[:N] if len(x) < N else x[:N]
feat = np.stack([pad(kick), pad(snare), pad(hat), pad(bassE), pad(voxE), pad(mr)] + [pad(b) for b in bands], 1)
np.save(os.path.join(A, 'feat_u8.npy'), np.clip(np.round(feat * 255), 0, 255).astype(np.uint8))
np.save(os.path.join(A, 'kick_events.npy'), np.stack([kp / FPS, kv], 1))
np.save(os.path.join(A, 'snare_events.npy'), np.stack([sp_ / FPS, sv], 1))

# beats: librosa tracker on the percussive part, then downbeat phase = the beat-in-4 with most low-end onset
oenv = librosa.onset.onset_strength(y=P, sr=SR, hop_length=512)
tempo, bf = librosa.beat.beat_track(onset_envelope=oenv, sr=SR, hop_length=512, start_bpm=136, tightness=200)
beats = librosa.frames_to_time(bf, sr=SR, hop_length=512)
kick_at = np.array([kick[min(N - 1, int(round(b * FPS)))] for b in beats])
score = [kick_at[p::4].mean() for p in range(4)]
ph = int(np.argmax(score))
np.save(os.path.join(A, 'beats.npy'), beats)
np.save(os.path.join(A, 'downbeats.npy'), beats[ph::4])
print('duration', round(dur, 3), 'tempo', tempo, 'beats', len(beats), 'downbeat phase', ph, np.round(score, 3))
print('kicks', len(kp), 'snares', len(sp_))
ib = np.diff(beats); print('beat interval min/median/max', ib.min().round(3), np.median(ib).round(3), ib.max().round(3))
for s in range(0, int(dur), 2):
    m = slice(s * FPS, (s + 2) * FPS)
    print(f'{s:3d} rms {mr[m].mean():.2f} kick {kick[m].mean():.2f} vox {voxE[m].mean():.2f}', end=' | ' if s % 8 != 6 else '\n')
print()
print('downbeats', np.round(beats[ph::4][:12], 2))
