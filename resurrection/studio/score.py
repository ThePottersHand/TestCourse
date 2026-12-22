"""Score and sound design. 90 bpm, one bar = 64 frames, so every cut lands on the grid.

  python score.py            writes build/score.wav
Orchestra: FluidSynth + FluidR3 GM soundfont. Effects: synthesised here with numpy.
"""
import math
import os
import subprocess
import sys
import wave
from multiprocessing import Pool
import mido
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

HERE = os.path.dirname(os.path.abspath(__file__))
B = os.path.join(HERE, '..', 'build', 'audio')
SF2 = os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2')
SR = 48000
BAR = 64 / 24
DUR = 35 * BAR
N = int(DUR * SR)
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def p(n):
    k = NOTE[n[0]] + (1 if '#' in n else -1 if 'b' in n[1:] else 0)
    return k + 12 * (int(n[-1]) + 1)


class Stem:
    def __init__(self):
        self.ev, self.pr = [], {}

    def prog(self, ch, prog, bank=0, pan=64, vol=100):
        self.pr[ch] = (prog, bank, pan, vol)

    def n(self, ch, bar, beats, notes, vel=80):
        for q in (notes.split() if isinstance(notes, str) else notes):
            q = p(q) if isinstance(q, str) else q
            t = bar * 4
            self.ev += [(t, 1, 'on', ch, q, max(1, min(127, int(vel)))), (t + beats * .985, 0, 'off', ch, q, 0)]

    def swell(self, ch, bar, bars, a, b, cc=11):
        for i in range(25):
            u = i / 24
            self.ev.append(((bar + bars * u) * 4, 0, 'cc', ch, cc, int(a + (b - a) * u * u * (3 - 2 * u))))

    def line(self, ch, bar, seq, vel=90):
        """'A3:1 D4:1 E4:1' - pitch:beats, '-' rests"""
        t = bar
        for it in seq.split():
            a, d = it.split(':')
            d = float(d)
            if a != '-':
                self.n(ch, t, d, a.replace('+', ' '), vel)
            t += d / 4

    def save(self, path):
        mf = mido.MidiFile(ticks_per_beat=480)
        tr = mido.MidiTrack()
        mf.tracks.append(tr)
        tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(90)))
        for ch, (pg, bk, pan, vol) in self.pr.items():
            tr.append(mido.Message('control_change', channel=ch, control=0, value=bk))
            tr.append(mido.Message('program_change', channel=ch, program=pg))
            for cc, v in ((7, vol), (10, pan), (11, 100), (91, 0), (93, 0)):
                tr.append(mido.Message('control_change', channel=ch, control=cc, value=v))
        last = 0
        for t, _, k, ch, a, b in sorted(self.ev, key=lambda e: (e[0], e[1])):
            tk = int(round(t * 480))
            d = max(0, tk - last)
            last = tk
            if k == 'cc':
                tr.append(mido.Message('control_change', channel=ch, control=a, value=max(0, min(127, b)), time=d))
            else:
                tr.append(mido.Message('note_' + k, channel=ch, note=a, velocity=b, time=d))
        mf.save(path)


# chords by half bar for the major sections
CH = dict(D=('D2', 'D3 A3 F#4', 'D4 F#4 A4 D5'), Bm=('B1', 'B2 F#3 D4', 'D4 F#4 B4 D5'), G=('G1', 'G2 D3 B3', 'D4 G4 B4 D5'), A=('A1', 'A2 E3 C#4', 'C#4 E4 A4 E5'),
          Em=('E2', 'E3 B3 G4', 'E4 G4 B4 E5'), DF=('F#1', 'F#2 D3 A3', 'D4 F#4 A4 D5'), Bb=('Bb1', 'Bb2 F3 D4', 'D4 F4 Bb4 D5'), C=('C2', 'C3 G3 E4', 'E4 G4 C5 E5'),
          Dm=('D2', 'D3 A3 F4', 'D4 F4 A4 D5'), Gm=('G1', 'G2 D3 Bb3', 'D4 G4 Bb4 D5'), As=('A1', 'A2 E3 D4', 'D4 E4 A4 E5'))


def compose():
    S = {k: Stem() for k in ('strings', 'choir', 'brass', 'perc', 'keys', 'low')}
    s, c, b, d, k, lo = (S[q] for q in ('strings', 'choir', 'brass', 'perc', 'keys', 'low'))
    s.prog(0, 48, 0, 44), s.prog(1, 49, 0, 84), s.prog(2, 44, 0, 64), s.prog(3, 42, 0, 78), s.prog(4, 40, 0, 40), s.prog(5, 48, 0, 64, 110)
    c.prog(0, 52, 0, 54), c.prog(1, 53, 0, 74), c.prog(2, 52, 0, 64, 110)
    b.prog(0, 60, 0, 46), b.prog(1, 57, 0, 82), b.prog(2, 56, 0, 60), b.prog(3, 58, 0, 70), b.prog(4, 61, 0, 64)
    d.prog(0, 116, 0, 54), d.prog(1, 47, 0, 74), d.prog(2, 116, 8, 64), d.prog(3, 119, 0, 64), d.prog(9, 0, 0, 64)
    k.prog(0, 0, 0, 60, 105), k.prog(1, 46, 0, 80), k.prog(2, 9, 0, 40, 80), k.prog(3, 14, 0, 64), k.prog(4, 94, 0, 64), k.prog(5, 92, 0, 64), k.prog(6, 11, 0, 50, 80)
    lo.prog(0, 43, 0, 64, 115), lo.prog(1, 19, 0, 64), lo.prog(2, 89, 0, 64), lo.prog(3, 42, 0, 60)

    # --- I. Golgotha: lament
    lo.n(0, 0, 12, 'D2', 70); lo.n(2, 0, 12, 'D2 A2', 62)
    for i, ch in enumerate(('Dm', 'Bb', 'Gm')):
        c.n(1, i, 4, CH[ch][1], 58 + 5 * i)
        s.n(1, i, 4, CH[ch][1], 52 + 6 * i)
    c.n(1, 2.5, 2, 'A2 E3 C#4', 72); s.n(1, 2.5, 2, 'A2 E3 C#4', 66)
    s.line(3, .5, 'A3:1 D4:1 E4:1 F4:2 E4:1 D4:2 Bb3:1 A3:1.5 G3:.5 A3:3', 84)
    d.n(2, 0, 2, 'D2', 90); d.n(1, 1, 2, 'D2', 70); d.n(1, 2, 2, 'G2', 76); d.n(1, 2.5, 2, 'A2', 84)
    # --- the stone
    s.n(2, 3, 5.8, 'D3 F3 A3 Bb3', 46); s.swell(2, 3, 1.4, 40, 118)
    c.line(1, 3, 'D4+A3:2 C4+A3:1 Bb3+G3:1 A3+F3:1.8', 58)
    k.line(0, 3, 'D2:2 C2:2 Bb1:1.8', 66)
    d.n(2, 4.46, 3, 'C2', 127); d.n(0, 4.46, 3, 'C2', 120); d.n(1, 4.46, 3, 'D2', 118); k.n(0, 4.46, 4, 'D1 D2', 110)
    # --- the descent
    lo.n(0, 5, 10, 'D1 D2', 60); k.n(5, 5, 9.5, 'D4 A4', 44); k.n(4, 5, 5, 'D3 A3 E4 F4', 60); k.n(4, 6.25, 5, 'Bb2 F3 D4 A4', 60)
    for i in range(20):
        k.n(1, 5.125 + i * .125, 2.4, [p(x) for x in ('A5', 'F5', 'E5', 'D5', 'A4', 'F4', 'E4', 'D4', 'A5', 'E5', 'D5', 'Bb4', 'A5', 'F5', 'D5', 'Bb4', 'A4', 'F4', 'D4', 'Bb3')][i:i + 1], 56)
    c.n(0, 5.5, 5, 'D4 A4 E5', 50); c.n(0, 6.75, 3, 'D4 F4 D5', 50)
    s.line(4, 5.75, 'A4:2 G4:.5 F4:.5 E4:1 F4:1.5 E4:.5 D4:1', 56)
    # --- Death enthroned
    lo.n(1, 7.5, 10, 'D1 D2 Ab2', 62); lo.n(0, 7.5, 10, 'D2', 80); s.n(2, 7.5, 6.3, 'D3 Eb3 Ab3', 50); s.swell(2, 7.5, 1.55, 40, 122)
    for i in range(6):
        d.n(0, 7.5 + i * .25, 1, 'C2', 60 + 8 * i); d.n(0, 7.5 + i * .25 + .045, .5, 'C2', 44 + 7 * i)
    b.n(1, 8.5, 2.2, 'D2 A2', 72); b.n(3, 8.5, 2.2, 'D1', 80)
    for ins in ((b, 1, 'D2 Ab2 D3', 122), (b, 3, 'D1 D2', 122), (b, 0, 'D3 Eb3 Ab3', 116), (s, 5, 'D2 D3 Eb4 Ab4', 118), (c, 0, 'D4 Eb4 Ab4', 104), (d, 2, 'C2', 127), (d, 1, 'D2', 122)):
        ins[0].n(ins[1], 9.07, 3.4, ins[2], ins[3])
    lo.n(1, 10, 6, 'D1 D2 Eb2 A2', 74); s.n(2, 10, 5.8, 'A3 Bb3 Eb4', 60); s.swell(2, 10, 1.5, 60, 127); c.n(1, 10, 5.8, 'D3 Eb3 A3', 72)
    b.line(1, 10, 'D2+D3:2 Eb2+Eb3:1.5 -:.5 Db2+Db3:1.9', 92)
    for i in range(6):
        d.n(0, 10 + i * .25, 1, 'C2', 88)
    # --- the eyes open
    lo.n(2, 11.5, 4, 'D2 A2', 46); k.n(5, 11.5, 3.8, 'A4', 40)
    c.n(0, 11.75, 3, 'D5', 42)
    k.n(3, 12.46, 5, 'D4', 92); k.n(6, 12.46, 3, 'D6 A6', 80); k.n(1, 12.46, .8, 'D4 F4 Bb4 D5 F5 Bb5', 78)
    for ch, t, L in (('Bb', 12.46, 2.1), ('C', 13, 1.5), ('D', 13.36, 2.5)):
        s.n(0, t, L, CH[ch][2], 78 + 12 * (t - 12.4)); s.n(1, t, L, CH[ch][1], 74); lo.n(0, t, L, CH[ch][0], 82); c.n(0, t, L, CH[ch][2], 70 + 14 * (t - 12.4)); b.n(0, t, L, CH[ch][1], 58 + 20 * (t - 12.4))
    for i in range(10):
        d.n(0, 13.375 + i * .0625, .5, 'C2', 52 + 7 * i)
    # --- the reaping stroke
    for i in range(16):
        d.n(0, 14 + i / 16, .5, 'C2', [120, 60, 84, 60, 112, 60, 92, 74][i % 8]); d.n(2, 14 + i / 16, .5, 'C2', 104 if i % 4 == 0 else 0)
        s.n(5, 14 + i / 16, .22, ['D3 D4', 'D3 D4', 'Eb3 Eb4', 'D3 D4', 'F3 F4', 'D3 D4', 'Ab3 Ab4', 'G3 G4'][i % 8], 104)
    b.line(4, 14, 'D3+D2:1 Eb3+Eb2:1 F3+F2:1 Ab3+Ab2:.95', 112); c.line(0, 14, 'D4+A4:2 Eb4+Bb4:1 F4+Ab4+D5:.95', 104)
    d.n(9, 14, 1, [49], 100)
    for ins in ((d, 2, 'C2', 127), (d, 0, 'C2', 127), (d, 1, 'D2', 127), (b, 3, 'D1', 120), (b, 1, 'D2 A2', 118), (k, 0, 'D1 D2', 120)):
        ins[0].n(ins[1], 15.14, 2.4, ins[2], ins[3])
    # --- stayed: almost nothing
    k.n(5, 15.5, 6, 'A5 D6', 50); c.n(0, 15.75, 5, 'A5', 38); c.swell(0, 15.75, 1.2, 50, 110)
    lo.n(2, 15.6, 5.4, 'D2 A2', 44)
    s.n(2, 16.1, 3.5, 'A4 D5 F#5', 50); s.swell(2, 16.1, .88, 20, 127); d.n(3, 16.45, 2.2, 'C4', 90)
    # --- shattered
    for ins in ((d, 2, 'C2', 127), (d, 0, 'C2', 127), (d, 1, 'Bb1', 120)):
        ins[0].n(ins[1], 17, 2, ins[2], ins[3])
    d.n(9, 17, 2, [49, 57], 112)
    for h, ch in enumerate(('Bb', 'C')):
        t = 17 + h * .5
        for i in range(8):
            s.n(5, t + i / 16, .22, CH[ch][2].split()[[0, 1, 2, 3, 2, 1, 2, 3][i]], 92 + i)
            d.n(0, t + i / 16, .4, 'C2', 60 + 5 * i + 10 * h)
        b.n(0, t, 1.95, CH[ch][1], 98); c.n(0, t, 1.95, CH[ch][2], 94); lo.n(0, t, 1.95, CH[ch][0], 100); b.n(3, t, 1.9, CH[ch][0], 100); s.n(1, t, 1.95, CH[ch][1], 92)
    # --- glory: the theme in D major
    prog = ['D', 'Bm', 'G', 'DF', 'G', 'A', 'Bm', 'A', 'G', 'As']      # half bars, 18 .. 23
    for h, ch in enumerate(prog):
        t = 18 + h * .5
        v = 104 + (h % 2) * 2
        b.n(0, t, 1.97, CH[ch][1], v); b.n(1, t, 1.97, CH[ch][1].split()[:2], v); b.n(3, t, 1.97, CH[ch][0], 108)
        c.n(0, t, 1.97, CH[ch][2], 108); c.n(1, t, 1.97, CH[ch][1], 98); s.n(1, t, 1.97, CH[ch][1], 98); lo.n(0, t, 1.97, CH[ch][0], 110)
        for i in range(8):
            s.n(5, t + i / 16, .24, CH[ch][2].split()[[0, 2, 1, 2, 3, 2, 1, 2][i]], 86)
        d.n(2, t, 1.5, 'C2', 118 if h % 2 == 0 else 96); d.n(1, t, 1.5, CH[ch][0].replace('1', '2'), 106)
        for i, v2 in enumerate((104, 0, 58, 76, 92, 58, 70, 84)):
            if v2:
                d.n(0, t + i / 16, .5, 'C2', v2)
    theme = 'A4:1 D5:1 E5:1 F#5:1 A5:2 G5:.5 F#5:.5 E5:.5 D5:.5 B5:1.5 A5:.5 G5:1 E5:1'
    b.line(2, 18, theme, 112); s.line(0, 18, theme, 108); b.line(4, 18, theme.replace('5', '4').replace('A4:1 D4', 'A3:1 D4', 1), 92)
    t2 = 'F#5:1.5 G5:.5 A5:1 C#6:1 D6:3 E6:1'
    s.line(0, 21, t2, 114); b.line(2, 21, t2.replace('6', '5').replace('F#5', 'F#4').replace('G5:.5', 'G4:.5').replace('A5:1', 'A4:1'), 112); c.line(2, 21, t2.replace('6', '5').replace('F#5', 'F#4').replace('G5:.5', 'G4:.5').replace('A5:1', 'A4:1'), 104)
    for t in (18, 20, 21, 22):
        d.n(9, t, 2, [49 if t % 2 == 0 else 57], 116)
    for i in range(24):
        d.n(1, 22.25 + i / 32, .3, 'A2', 50 + 3 * i); d.n(0, 22.25 + i / 32, .3, 'C2', 46 + 3 * i)
    # --- the captives: hush, then wonder
    for h, (ch, L) in enumerate((('D', 2), ('G', 2), ('DF', 2), ('A', 1.9))):
        t = 23 + h * .5
        c.n(0, t, L, CH[ch][2], 74); c.n(1, t, L, CH[ch][1], 64); s.n(1, t, L, CH[ch][1], 68); lo.n(0, t, L, CH[ch][0], 74)
        a = CH[ch][1].split() + CH[ch][2].split()
        for i in range(8):
            k.n(1, t + i / 16, 2, a[[0, 1, 2, 3, 4, 5, 6, 5][i]], 74)
    s.line(4, 23, 'A4:1 D5:1 E5:1 F#5:1 A5:1.5 F#5:.5 E5:1.9', 88); s.line(0, 23, 'A4:1 D5:1 E5:1 F#5:1 A5:1.5 F#5:.5 E5:1.9', 66)
    k.n(2, 23.5, 1, 'D6', 66); k.n(2, 24, 1, 'F#6', 66); k.n(2, 24.5, 1, 'A6', 66)
    # --- the third day
    k.n(4, 25, 3.7, 'D3 A3 E4', 52); k.line(0, 25, 'D4:1 A4:1 E5:1 F#5:.9', 58); s.n(2, 25.4, 2.3, 'A4 D5 A5', 40); s.swell(2, 25.4, .6, 20, 127); d.n(3, 25.42, 2.3, 'C4', 96)
    for i in range(12):
        d.n(1, 25.625 + i / 32, .3, 'A2', 34 + 7 * i)
    for ins in ((d, 2, 'C2', 127), (d, 0, 'C2', 127), (d, 1, 'D2', 125), (b, 3, 'D1 D2', 118), (k, 3, 'D4', 110)):
        ins[0].n(ins[1], 26, 3, ins[2], ins[3])
    d.n(9, 26, 3, [49, 57], 122)
    for h, ch in enumerate(('G', 'A')):
        t = 26 + h * .5
        b.n(0, t, 1.97, CH[ch][1], 108); b.n(1, t, 1.97, CH[ch][1], 98); c.n(0, t, 1.97, CH[ch][2], 112); s.n(0, t, 1.97, CH[ch][2], 108); s.n(1, t, 1.97, CH[ch][1], 98); lo.n(0, t, 1.97, CH[ch][0], 108)
        for i in range(8):
            s.n(5, t + i / 16, .24, CH[ch][2].split()[[0, 1, 2, 3, 2, 3, 2, 3][i]], 90 + i)
    b.line(2, 26, 'D5:1 E5:1 E5:.5 F#5:.5 G5:.95', 108)
    # --- risen: the theme, broad
    for h, ch in enumerate(('D', 'Bm', 'G', 'DF', 'Em', 'A')):
        t = 27 + h * .5
        b.n(0, t, 1.97, CH[ch][1], 98); c.n(0, t, 1.97, CH[ch][2], 102); c.n(1, t, 1.97, CH[ch][1], 92); s.n(1, t, 1.97, CH[ch][1], 98); lo.n(0, t, 1.97, CH[ch][0], 106); b.n(3, t, 1.97, CH[ch][0], 92)
        a = CH[ch][1].split() + CH[ch][2].split()
        for i in range(8):
            k.n(1, t + i / 16, 2, a[[0, 1, 2, 3, 4, 5, 6, 5][i]], 84)
        d.n(1, t, 1.5, CH[ch][0].replace('1', '2'), 96); d.n(2, t, 1.5, 'C2', 90 if h % 2 else 112)
    th = 'A4:1 D5:1 E5:1 F#5:1 A5:2 G5:.5 F#5:.5 E5:.5 D5:.5 G5:1.5 F#5:.5 E5:1 C#5:1'
    s.line(0, 27, th, 116); b.line(2, 27, th, 100); s.line(4, 27, th, 90); c.line(2, 27, th, 84)
    d.n(9, 27, 3, [49], 118); d.n(9, 29, 3, [57], 100)
    # --- alive: close and quiet
    for t, ch, L in ((30, 'G', 2), (30.5, 'DF', 2), (31, 'Em', 1), (31.25, 'A', .95)):
        s.n(1, t, L, CH[ch][1], 66); c.n(1, t, L, CH[ch][1], 52); lo.n(0, t, L, CH[ch][0], 66); k.n(0, t, L, CH[ch][1], 58)
    k.line(0, 30, 'B4:1 D5:.5 G5:.5 F#5:1.5 E5:.5 G5:.5 F#5:.5 E5:.9', 80); s.line(4, 30, 'B4:1 D5:1 F#5:1.5 E5:.5 G5:1 E5:.9', 72)
    d.n(3, 31, 2, 'C4', 84)
    # --- the title
    for t, ch, L in ((31.5, 'D', 4), (32.5, 'G', 2), (33, 'As', 1), (33.25, 'A', 1), (33.5, 'D', 5)):
        b.n(0, t, L * .99, CH[ch][1], 98); b.n(3, t, L * .99, CH[ch][0], 96); c.n(0, t, L * .99, CH[ch][2], 108); c.n(1, t, L * .99, CH[ch][1], 94); s.n(0, t, L * .99, CH[ch][2], 104); s.n(1, t, L * .99, CH[ch][1], 98); lo.n(0, t, L * .99, CH[ch][0], 104)
        d.n(1, t, 2, CH[ch][0].replace('1', '2'), 106); d.n(2, t, 2, 'C2', 116)
    b.line(2, 31.5, 'A4:1 D5:1 E5:1 F#5:1 G5:1 B5:1 A5:1 E5:1 F#5:5', 102)
    for t, q in ((31.76, 'D5'), (32.5, 'G4'), (33.5, 'D5'), (33.75, 'A4'), (34, 'D4')):
        k.n(3, t, 4, q, 88)
    for i in range(16):
        k.n(1, 33.5 + i / 32, 3, ['D3', 'A3', 'D4', 'F#4', 'A4', 'D5', 'F#5', 'A5', 'D6', 'F#6', 'A6', 'D7', 'A6', 'F#6', 'D6', 'A5'][i], 84 - i)
    d.n(9, 31.5, 3, [49, 57], 120); d.n(9, 33.5, 4, [49], 112)
    return S


# ----------------------------------------------------------------- synthesis
rng = np.random.default_rng(7)


def T(sec):
    return np.arange(int(sec * SR)) / SR


def filt(x, kind, f, order=2):
    return sosfilt(butter(order, np.array(f) / (SR / 2), kind, output='sos'), x)


def noise(sec):
    return rng.normal(0, 1, int(sec * SR))


def env(n, pts):
    """[(sec, level), ...]"""
    t = np.arange(n) / SR
    return np.interp(t, [a for a, _ in pts], [b for _, b in pts])


def sweep(x, f0, f1, q=.7, seg=1024):
    """moving band-pass by overlapping blocks"""
    n = len(x)
    out = np.zeros(n + seg)
    w = np.hanning(seg)
    for i in range(0, n - seg, seg // 2):
        f = f0 * (f1 / f0) ** (i / n)
        out[i:i + seg] += filt(x[max(0, i - 256):i + seg], 'band', (f * (1 - q * .5), min(f * (1 + q), SR * .45)))[-seg:] * w
    return out[:n]


def boom(sec=3.5, f0=92, f1=30, click=.5):
    t = T(sec)
    f = f1 + (f0 - f1) * np.exp(-t * 9)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.7)
    x += filt(noise(sec), 'low', 170) * np.exp(-t * 3.2) * 1.6
    x += filt(noise(sec), 'band', (900, 5000)) * np.exp(-t * 42) * click
    return np.tanh(x * 1.7)


def thunder(sec=5):
    t = T(sec)
    x = filt(noise(sec), 'low', 130, 3) * 5
    m = np.interp(t, np.linspace(0, sec, 26), np.r_[1.0, .5 + rng.random(25) * .9])
    cr = filt(noise(sec), 'band', (700, 6500)) * np.exp(-t * 15) * (rng.random(len(t)) > .3)
    return np.tanh((x * m * np.exp(-t * .75) + cr * 1.2) * 1.2)


def whoosh(sec, f0, f1, peak=.7):
    x = sweep(noise(sec), f0, f1, 1.0)
    return x * env(len(x), [(0, 0), (sec * peak, 1), (sec, 0)]) ** 1.6 * 2.2


def glass(sec=2.6, n=150, dens=.35):
    x = np.zeros(int(sec * SR))
    for i in range(n):
        s = rng.exponential(dens) if i > 25 else rng.random() * .03
        if s > sec - .3:
            continue
        L = .10 + rng.random() * .55
        t = T(L)
        f = rng.uniform(1900, 10500)
        g = (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 1.51 * t)) * np.exp(-t * (9 + 20 * rng.random())) * rng.random() ** 2
        a = int(s * SR)
        m = min(len(g), len(x) - a)
        x[a:a + m] += g[:m] * math.exp(-s * .9)
    t = T(sec)
    return x * .5 + filt(noise(sec), 'high', 3500) * np.exp(-t * 11) * .7


def clink(f=2100, L=.5):
    t = T(L)
    return sum(np.sin(2 * np.pi * f * r * t) * np.exp(-t * (13 + 7 * i)) / (i + 1) for i, r in enumerate((1, 1.47, 2.09, 2.76, 3.9)))


def growl(sec, syl, base=44, seed=0):
    """Death has no words, only this under the subtitle"""
    t = T(sec)
    f = base * (1 + .05 * np.sin(2 * np.pi * 5.1 * t) + .03 * np.sin(2 * np.pi * 13.7 * t))
    ph = np.cumsum(f) / SR
    x = 2 * (ph % 1) - 1 + .7 * (2 * ((ph * .502) % 1) - 1) + .35 * noise(sec)
    y = sum(filt(x, 'band', (a * .82, a * 1.2)) * g for a, g in ((190, 1.2), (520, .9), (980, .45), (2300, .2)))
    a = np.zeros(len(t))
    for s, d in syl:
        a = np.maximum(a, np.exp(-((t - s - d / 2) / (d * .42)) ** 4))
    a = filt(a, 'low', 26)
    return np.tanh(y * a * 2.6)


def bird(seed):
    r = np.random.default_rng(seed)
    x = np.zeros(int(1.5 * SR))
    s = 0.0
    f = r.uniform(2700, 4600)
    for _ in range(r.integers(3, 8)):
        L = r.uniform(.05, .13)
        t = T(L)
        g = np.sin(2 * np.pi * (f * t + r.uniform(-7000, 9000) * t * t + 24 * np.sin(2 * np.pi * 34 * t) / 34)) * np.sin(np.pi * t / L) ** 1.5
        a = int(s * SR)
        x[a:a + len(g)] += g
        s += L + r.uniform(.03, .12)
    return x


def effects():
    dry, wet = np.zeros((2, N + SR * 8)), np.zeros((2, N + SR * 8))

    def put(t, x, g=1.0, pan=0.0, send=.35):
        a = int(t * SR)
        l, r = math.cos((pan + 1) * math.pi / 4), math.sin((pan + 1) * math.pi / 4)
        n = min(len(x), dry.shape[1] - a)
        for i, q in ((0, l), (1, r)):
            dry[i, a:a + n] += x[:n] * g * q * 1.2
            wet[i, a:a + n] += x[:n] * g * q * send

    def st(t, sec, f, g, send=.2):       # decorrelated stereo bed
        for pn in (-.9, .9):
            put(t, f(sec), g, pn, send)

    # Golgotha: wind, rain, thunder
    def windy(sec, lo=180, hi=720):
        x = filt(noise(sec), 'band', (lo, hi)) * 2
        m = np.interp(T(sec), np.linspace(0, sec, max(3, int(sec * 1.3))), .35 + rng.random(max(3, int(sec * 1.3))) * .65)
        return x * m
    st(0, 8.3, lambda s: windy(s) * env(int(s * SR), [(0, 0), (1.5, 1), (7.4, 1), (8.3, 0)]), .20)
    st(0, 8.2, lambda s: filt(noise(s), 'high', 2600) * env(int(s * SR), [(0, 0), (1.5, 1), (7.6, .9), (8.2, 0)]), .035)
    put(3.32, thunder(), .85, -.3, .5); put(3.75, thunder(4), .5, .5, .5); put(6.6, thunder(4), .42, .2, .6)
    # the stone
    g = filt(noise(3.1), 'low', 210, 3) * 4 + filt(noise(3.1), 'band', (260, 1300)) * .8
    gr = np.abs(filt(noise(3.1), 'low', 22)) * 15
    put(8.88, np.tanh(g * np.clip(gr, .1, 1.7)) * env(len(g), [(0, 0), (.4, .5), (2.2, .9), (2.98, 1.2), (3.1, 0)]), .50, .25, .5)
    put(11.90, boom(5, 78, 26, .9), 1.05, .1, .9)
    # descent: pressure and whispers
    st(12.9, 7.4, lambda s: filt(noise(s), 'low', 110, 3) * 4 * env(int(s * SR), [(0, 0), (1.5, 1), (6.4, 1), (7.4, 0)]), .14)
    for i in range(16):
        L = .5 + rng.random() * .8
        put(15.6 + i * .26, filt(noise(L), 'band', (1400 + 900 * rng.random(), 4300)) * np.sin(np.pi * T(L) / L) ** 2 * np.abs(np.sin(2 * np.pi * (4 + 5 * rng.random()) * T(L))), .055, rng.uniform(-1, 1), .9)
    # Death wakes, speaks
    put(20.35, thunder(4), .4, -.6, .7); put(22.6, thunder(3), .3, .6, .7)
    put(24.2, boom(4.5, 70, 24, .4), 1.0, 0, .8); put(24.2, whoosh(.5, 300, 90, .15), .5, 0, .6)
    put(24.65, growl(2.1, [(.08, .22), (.36, .22), (.62, .34), (1.02, .22), (1.32, .55)], 42), .42, 0, .7)
    put(26.98, growl(2.9, [(.08, .30), (.46, .30), (.90, .42), (1.40, .85)], 38), .52, 0, .7)
    put(30.1, growl(.62, [(.05, .56)], 58), .60, 0, .8)
    # the quiet before
    for i in range(4):
        for o, v in ((0, 1), (.21, .65)):
            put(30.95 + i * .68 + o, boom(.5, 74, 40, 0) * np.exp(-T(.5) * 9), .55 * v, 0, .15)
    t = T(4)
    sh = sum(np.sin(2 * np.pi * f * t * (1 + .0007 * math.sin(i))) * np.exp(-t * (.9 + .2 * i)) / (1 + .4 * i) for i, f in enumerate((587.3, 880, 1174.7, 1760, 2349.3, 3520, 4698)))
    put(33.2, sh * np.minimum(1, t * 14), .15, -.2, .9); put(33.25, whoosh(1.3, 200, 5200, .8), .22, .2, .7)
    put(35.6, boom(1.5, 120, 46, .9), .6, 0, .4); put(35.55, whoosh(.32, 900, 5200, .7), .4, 0, .3)
    # the stroke
    put(37.35, whoosh(1.25, 90, 700, .85), .6, -.4, .4); put(38.62, clink(2950, 1.3), .16, -.1, .9); put(38.65, growl(1.4, [(.02, 1.3)], 64), .62, 0, .6); put(38.7, whoosh(1.35, 120, 2200, .9), .7, .2, .4)
    put(39.98, whoosh(.42, 5200, 500, .8), 1.2, .3, .3)
    put(40.375, boom(4, 120, 28, 1.6), 1.25, 0, .8); put(40.375, clink(1240, 2.2) * .8 + clink(1873, 2.2) * .6, .30, .1, .9)
    # stayed: a ringing in the ears, sparks, then the fracture
    t = T(4)
    put(41.3, (np.sin(2 * np.pi * 2793 * t) + .6 * np.sin(2 * np.pi * 2805 * t) + .3 * np.sin(2 * np.pi * 4186 * t)) * env(len(t), [(0, .9), (1.2, .3), (4, 0)]), .022, .1, .8)
    put(41.4, np.sin(2 * np.pi * 55 * t) * (1 + .5 * np.sin(2 * np.pi * 9 / (2 * np.pi) * t)) * env(len(t), [(0, 0), (.6, .7), (3.6, 1), (4, 0)]), .22, 0, .2)
    put(41.4, filt(noise(3.9), 'high', 5200) * (rng.random(int(3.9 * SR)) > .9985) * 9, .30, .3, .5)
    tt = 42.85
    while tt < 45.25:
        u = (tt - 42.85) / 2.4
        L = .16
        put(tt, (filt(noise(L), 'band', (1500 + 3000 * rng.random(), 9500)) * np.exp(-T(L) * 60) * 2.4 + clink(rng.uniform(2600, 5200), L) * .3), .22 + .42 * u, rng.uniform(-.2, .8), .5)
        tt += lerp_(.36, .035, u) * (.7 + .6 * rng.random())
    put(44.35, whoosh(.98, 300, 6500, .97), .62, 0, .4)
    # shattered
    put(45.34, boom(3.5, 130, 30, 1.4), 1.2, 0, .7); put(45.34, glass(), .85, -.3, .6); put(45.36, glass(2.4, 130), .85, .5, .6); put(45.34, whoosh(1.1, 7000, 300, .04), .7, 0, .5)
    put(46.42, whoosh(.3, 700, 4200, .6), .5, 0, .3); put(46.55, growl(1.35, [(.02, 1.25)], 71), .34, 0, .9)
    # glory
    put(47.55, whoosh(.5, 200, 7000, .97), .7, 0, .4); put(48.0, boom(5, 105, 27, 1.0), 1.1, 0, .9)
    st(48, 8, lambda s: filt(noise(s), 'low', 150, 3) * 4 * env(int(s * SR), [(0, 1), (2.6, .5), (7.5, .35), (8, 0)]), .13)
    put(50.62, whoosh(.3, 500, 3500, .6), .34, 0, .3)
    # Death undone
    put(56.0, boom(4, 90, 26, .8), 1.0, 0, .8)
    st(56, 5.5, lambda s: sweep(noise(s), 240, 3600, 1.2) * env(int(s * SR), [(0, .2), (3.5, .75), (5.2, 1.1), (5.5, 0)]), .22, .5)
    put(56.2, growl(4.2, [(.05, 3.9)], 80) * env(int(4.2 * SR), [(0, 1), (2.2, .75), (4.2, 0)]), .50, 0, .9)
    for i in range(12):
        put(56.3 + i * .22 + rng.random() * .1, glass(.6, 22, .05), .14, rng.uniform(-.8, .8), .6)
    put(57.9, clink(430, 2.2) * .8 + clink(655, 2.2) * .6, .32, .3, .9); put(58.9, boom(2.5, 140, 34, 1.2), .6, .3, .6); put(58.9, glass(1.8, 70), .4, .3, .7)
    put(59.9, whoosh(1.42, 180, 8500, .98), .70, 0, .5)
    # the chains fall
    put(62.68, boom(2.2, 150, 44, .8), .55, 0, .7)
    for i in range(46):
        put(62.68 + rng.exponential(.36), clink(rng.uniform(1000, 3700), .4), .10 * rng.random() + .03, rng.uniform(-.9, .9), .6)
    # morning
    for i in range(15):
        a = 66.95 + i * .16 if i < 9 else 72.8 + (i - 9) * 1.3
        put(a + rng.random() * .1, bird(40 + i), .055 if i < 9 else .034, rng.uniform(-.9, .9), .6)
    for i in range(8):
        put(80.1 + i * 1.25 + rng.random() * .4, bird(80 + i), .034, rng.uniform(-.9, .9), .6)
    st(66.6, 2.8, lambda s: windy(s, 300, 1200) * env(int(s * SR), [(0, 0), (.6, 1), (2.6, .6), (2.8, 0)]), .05)
    t = T(1.0)
    put(68.34, np.sin(2 * np.pi * np.cumsum(60 + 130 * t ** 2) / SR) * t ** 1.5, .42, 0, .3); put(68.2, whoosh(1.14, 160, 6500, .97), .62, 0, .4)
    put(69.34, boom(5, 115, 26, 1.6), 1.25, 0, .9); put(69.34, whoosh(1.8, 6500, 200, .03), .85, 0, .6)
    g = filt(noise(1.9), 'low', 230, 3) * 4 + filt(noise(1.9), 'band', (260, 1500)) * .8
    gr = np.abs(filt(noise(1.9), 'low', 26)) * 15
    put(69.42, np.tanh(g * np.clip(gr, .1, 1.7)) * env(len(g), [(0, 1.2), (.8, .8), (1.9, 0)]), .42, -.5, .5)
    for i in range(24):
        put(69.5 + rng.exponential(.5), boom(.3, 190, 80, .9) * np.exp(-T(.3) * 14), .22 * rng.random(), rng.uniform(-.8, .8), .4)
    st(72, 21, lambda s: windy(s, 260, 1300) * env(int(s * SR), [(0, 0), (1, 1), (18, .8), (21, 0)]), .035)
    # wings
    for q in (73.2, 84.6, 86.0):
        for i in range(12):
            L = .09
            put(q + i * .083, filt(noise(L), 'band', (500, 2600)) * np.sin(np.pi * T(L) / L) ** 2, .10 * (1 - i / 14), -.6 + i * .11, .3)
    put(83.4, whoosh(.62, 300, 6500, .96), .42, 0, .4); put(84.0, boom(4, 95, 30, .7), .75, 0, .8)
    t = T(4)
    put(85.6, sum(np.sin(2 * np.pi * f * t) * np.exp(-t * (1 + i * .25)) / (i + 1.5) for i, f in enumerate((1174.7, 1760, 2349, 2960, 3520, 4699))) * np.minimum(1, t * 20), .10, .2, .9)
    return dry, wet


def lerp_(a, b, u):
    return a + (b - a) * u


def hall(sec, bright, seed):
    r = np.random.default_rng(seed)
    n = int(sec * SR)
    t = np.arange(n) / SR
    out = []
    for c in range(2):
        x = r.normal(0, 1, n)
        lo, hi = filt(x, 'low', 1500), filt(x, 'high', 1500)
        ir = lo * np.exp(-t * 6.9 / sec) + hi * np.exp(-t * 6.9 / (sec * .45)) * bright
        ir[: int(.018 * SR)] *= np.linspace(0, 1, int(.018 * SR))
        out.append(ir / np.sqrt((ir ** 2).sum()))
    return np.array(out)


def stem_audio(a):
    name, st = a
    m, w = os.path.join(B, name + '.mid'), os.path.join(B, name + '.wav')
    st.save(m)
    subprocess.run(['fluidsynth', '-ni', '-q', '-g', '0.5', '-r', str(SR), '-R', '0', '-C', '0', '-o', 'synth.polyphony=512', '-F', w, '-T', 'wav', '-O', 's16', SF2, m], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    with wave.open(w) as f:
        x = np.frombuffer(f.readframes(f.getnframes()), np.int16).reshape(-1, 2).T / 32768.0
    y = np.zeros((2, N + SR * 8))
    n = min(x.shape[1], y.shape[1])
    y[:, :n] = x[:, :n]
    return name, y


def master():
    os.makedirs(B, exist_ok=True)
    S = compose()
    with Pool(4) as pool:
        fx_ = pool.apply_async(effects)
        stems = dict(pool.map(stem_audio, list(S.items()), chunksize=1))
        dry, wet = fx_.get()
    #            gain  hall send
    mixer = dict(strings=(1.25, .42), choir=(1.30, .60), brass=(1.0, .40), perc=(1.35, .32), keys=(1.05, .50), low=(1.10, .18))
    mus, snd = np.zeros_like(dry), np.zeros_like(dry)
    for n, (g, r) in mixer.items():
        x = stems[n] * g
        if n in ('strings', 'choir', 'brass'):
            x = np.array([filt(q, 'high', 70) for q in x])
        mus += x
        snd += x * r
    ir1, ir2 = hall(3.4, .8, 3), hall(4.6, .9, 5)
    rev = np.array([fftconvolve(snd[i], ir1[i])[: snd.shape[1]] for i in (0, 1)])
    rfx = np.array([fftconvolve(wet[i], ir2[i])[: wet.shape[1]] for i in (0, 1)])
    mus = mus + rev * .85
    sfx = dry + rfx * .9
    print('rms music %.4f  sfx %.4f' % (np.sqrt((mus ** 2).mean()), np.sqrt((sfx ** 2).mean())))
    mus *= .112 / np.sqrt((mus ** 2).mean())
    sfx *= .205
    # hits push the orchestra down for an instant
    e = np.abs(sfx).max(0)
    k = int(.004 * SR)
    e = np.maximum.reduceat(e, np.arange(0, len(e), k))
    d = np.zeros_like(e)
    v = 0.0
    for i, q in enumerate(e):
        v = max(q, v * .984)
        d[i] = v
    duck = np.interp(np.arange(mus.shape[1]), np.arange(len(d)) * k, 1 / (1 + .55 * np.clip(d - .12, 0, 2)))
    x = (mus * duck + sfx)[:, :N]
    # gentle glue, then a look-ahead limiter
    x = np.tanh(x * 1.05) / math.tanh(1.05)
    pk = np.abs(x).max(0)
    m = int(.003 * SR)
    b = np.maximum.reduceat(pk, np.arange(0, len(pk), m))
    b = np.maximum(b, np.r_[b[1:], 0])
    gr = np.minimum(1, .90 / np.maximum(b, 1e-6))
    gr = np.minimum(gr, np.r_[gr[1:], 1])
    for i in range(1, len(gr)):
        gr[i] = min(gr[i], gr[i - 1] + .010)
    x *= np.interp(np.arange(x.shape[1]), np.arange(len(gr)) * m, gr)
    t = np.arange(N) / SR
    x *= np.clip(t / .05, 0, 1) * np.clip((DUR - .05 - t) / 1.6, 0, 1) ** .8
    x *= .86                              # headroom for lossy encoding: true peak under -1 dB
    out = os.path.join(HERE, '..', 'build', 'score.wav')
    with wave.open(out, 'wb') as f:
        f.setnchannels(2), f.setsampwidth(2), f.setframerate(SR)
        f.writeframes((np.clip(x.T, -1, 1) * 32767).astype('<i2').tobytes())
    print('wrote', out, 'peak %.3f' % np.abs(x).max())


if __name__ == '__main__':
    master()
