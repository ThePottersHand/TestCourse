"""build/film.mp4 -> build/site/film-1.mp4, film-2.mp4 ... and film-index.json

A page file may be 32 MiB at most and the film is about 125. Each part is an ordinary, playable MP4 of its own stretch
of the film, cut at a keyframe. The index holds a header for the whole film whose sample tables point into the parts'
own media data, so the page gets the film back, sample for sample, by joining: header + the media data of every part."""
import base64, glob, json, os, struct, subprocess, sys
SRC, OUT, LIMIT = 'build/film.mp4', 'build/site/', 31_000_000

def boxes(b, a=0, z=None):
    z = len(b) if z is None else z
    while a < z:
        n, k = struct.unpack_from('>I4s', b, a); h = 8
        if n == 1: n = struct.unpack_from('>Q', b, a + 8)[0]; h = 16
        yield k.decode('latin1'), a, a + h, a + (n or z - a); a += n or z - a
def find(b, path, a=0, z=None):
    k, _, rest = path.partition('/'); r = []
    for q, s, i, e in boxes(b, a, z):
        if q == k: r += find(b, rest, i, e) if rest else [(s, i, e)]
    return r
def table(b, i, fmt, skip=8):
    n = struct.unpack_from('>I', b, i + skip - 4)[0]; w = struct.calcsize('>' + fmt)
    return [struct.unpack_from('>' + fmt, b, i + skip + k * w) for k in range(n)]
def tracks(b):
    """per track: kind, [(offset, size)] of every sample, keyframe numbers, box of the sample table"""
    out = []
    for s, i, e in find(b, 'moov/trak'):
        kind = b[find(b, 'mdia/hdlr', i, e)[0][1] + 8:][:4].decode(); st = find(b, 'mdia/minf/stbl', i, e)[0]; q = lambda k: find(b, k, st[1], st[2])
        z = q('stsz')[0][1]; one, n = struct.unpack_from('>II', b, z + 4); size = [one] * n if one else [v[0] for v in table(b, z, 'I', 12)]
        co = [v[0] for v in (table(b, q('stco')[0][1], 'I') if q('stco') else table(b, q('co64')[0][1], 'Q'))]; sc = table(b, q('stsc')[0][1], 'III') + [(len(co) + 1, 0, 0)]
        pos, k = [], 0
        for (c0, per, _), (c1, *_r) in zip(sc, sc[1:]):
            for c in range(c0, c1):
                o = co[c - 1]
                for _ in range(per): pos.append((o, size[k])); o += size[k]; k += 1
        assert k == n; out.append((kind, pos, [v[0] for v in table(b, q('stss')[0][1], 'I')] if q('stss') else [], st))
    return out
def rebuild(b, a, z, swap):
    """the box contents b[a:z] with some boxes replaced, sizes of their parents put right"""
    r = b''
    for k, s, i, e in boxes(b, a, z):
        if s in swap: r += swap[s]
        elif k in ('moov', 'trak', 'mdia', 'minf', 'stbl'): c = rebuild(b, i, e, swap); r += struct.pack('>I4s', len(c) + 8, k.encode()) + c
        else: r += b[s:e]
    return r
box = lambda k, c: struct.pack('>I4s', len(c) + 8, k) + c

if __name__ == '__main__':
    full = open(SRC, 'rb').read(); tr = tracks(full); v = next(t for t in tr if t[0] == 'vide')
    cuts, start = [], 0; ends = [0]
    for _, n in v[1]: ends.append(ends[-1] + n)
    scale = len(full) / ends[-1]; keys = [k - 1 for k in v[2]] + [len(v[1])]
    for a, b in zip(keys, keys[1:]):
        if (ends[b] - ends[start]) * scale > LIMIT: cuts.append(a); start = a
    for f in glob.glob(OUT + 'film-[0-9]*.mp4'): os.remove(f)
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', SRC, '-map', '0', '-c', 'copy', '-f', 'segment', '-segment_frames', ','.join(map(str, cuts)), '-segment_start_number', '1',
                    '-reset_timestamps', '1', '-segment_format', 'mp4', '-segment_format_options', 'movflags=+faststart', OUT + 'film-%d.mp4'], check=True)
    names = [f'film-{k + 1}.mp4' for k in range(len(cuts) + 1)]; parts = []; media = []; place = {t[0]: [] for t in tr}; at = 0
    for n in names:
        b = open(OUT + n, 'rb').read(); (_, i, e), = find(b, 'mdat'); parts.append([n, len(b), i, e]); media.append(b[i:e]); print(n, len(b), 'bytes')
        for kind, pos, *_ in tracks(b): place[kind] += [(o - i + at, s) for o, s in pos]
        at += e - i
    media = b''.join(media)
    for kind, pos, _, _ in tr:
        assert len(pos) == len(place[kind]), (kind, len(pos), len(place[kind]))
        assert all(full[o:o + n] == media[p:p + m] for (o, n), (p, m) in zip(pos, place[kind])), kind
    ftyp = full[slice(*[find(full, 'ftyp')[0][k] for k in (0, 2)])]; ms, mi, me = find(full, 'moov')[0]
    def head(base):
        swap = {}
        for kind, _, _, st in tr:
            for k in ('stco', 'co64'):
                for s, i, e in find(full, k, st[1], st[2]): swap[s] = box(b'stco', struct.pack('>II', 0, len(place[kind])) + b''.join(struct.pack('>I', base + o) for o, _ in place[kind]))
            s, i, e = find(full, 'stsc', st[1], st[2])[0]; swap[s] = box(b'stsc', struct.pack('>IIIII', 0, 1, 1, 1, 1))
        return ftyp + box(b'moov', rebuild(full, mi, me, swap)) + struct.pack('>I4s', len(media) + 8, b'mdat')
    h = head(len(head(0))); json.dump({'head': base64.b64encode(h).decode(), 'parts': parts}, open(OUT + 'film-index.json', 'w'))
    open('build/joined.mp4', 'wb').write(h + media); print(len(names), 'parts,', len(h), 'byte header, whole film', len(h) + len(media), 'bytes')
