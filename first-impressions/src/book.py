"""Turn the Project Gutenberg text of Pride and Prejudice into a flat list of words, in order."""
import re, os, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def load():
    raw = open(os.path.join(ROOT, 'assets/pride-and-prejudice.txt'), encoding='utf-8-sig').read().replace('\r', '')
    a = raw.index('It is a truth universally')
    b = raw.index('*** END OF THE PROJECT')
    t = raw[a:b]
    # drop the 1894 edition's illustration captions (they can nest one level) and printer's marks
    out, depth, i = [], 0, 0
    while i < len(t):
        if t[i] == '[': depth += 1
        elif t[i] == ']': depth = max(0, depth - 1)
        elif depth == 0: out.append(t[i])
        i += 1
    t = ''.join(out)
    t = re.sub(r'\n\s*(CHISWICK PRESS|TOOKS COURT).*', '\n', t, flags=re.S)
    t = re.sub(r'\n[ ]+THE\n+[ ]+END\n', '\n', t)
    paras = [re.sub(r'\s+', ' ', p).strip() for p in re.split(r'\n\s*\n', t)]
    paras = [p for p in paras if p]
    paras = [p.replace('/* ', '').replace(' */', '').replace('/*', '').replace('*/', '').strip() for p in paras]
    paras = [p for p in paras if p]
    words, para, italic, chap = [], [], [], []
    c = 1
    for k, p in enumerate(paras):
        m = re.fullmatch(r'(?:CHAPTER|Chapter)\s+([IVXLC]+)\.?', p)
        if m: c += 1
        p = p.replace('--', '— ').replace('——', '— ').replace('—', '— ').replace('  ', ' ')
        it = False
        for w in p.split(' '):
            if not w or w == '—':
                if w and words: words[-1] += '—'
                continue
            st = it or w.startswith('_') or re.match(r'^[^\w]*_', w) is not None
            if w.count('_') % 2: it = not it
            w = w.replace('_', '')
            if not w: continue
            words.append(w); para.append(k); italic.append(bool(st)); chap.append(c)
    return words, para, italic, chap

if __name__ == '__main__':
    from collections import Counter, defaultdict
    w, p, it, ch = load()
    print(len(w), 'words', p[-1] + 1, 'paragraphs', ch[-1], 'chapters', len(set(w)), 'forms')
    print(' '.join(w[:40])); print(' '.join(w[-40:]))
    odd = [x for x in set(w) if re.search(r"[^A-Za-z’‘“”.,;:!?—\-()'&£0-9éèêàïæöç]", x)]
    print('odd', odd[:40]); print('long', sorted(set(w), key=len)[-12:])
    norm = lambda s: re.sub(r"[^a-z']", '', s.lower().replace('’', "'"))
    cnt = Counter(map(norm, w))
    tim = open('/tmp/claude-0/s/484186216084/scratchpad/old/pride-and-prejudice-watercolour/js/timing.js').read()
    T = json.loads(tim[tim.index('{"duration"'):tim.rindex('};') + 1])
    miss = Counter(); have = {}
    for l in T['lines']:
        for x, *_ in l['w']:
            n = norm(x)
            if cnt[n] == 0: miss[n] += 1
            else: have[n] = cnt[n]
    print('LYRIC WORDS NOT IN BOOK', dict(miss)); print(have)
    print({k: cnt[k] for k in ['darcy', "darcy's", 'elizabeth', 'lizzy', 'love', 'like', 'hate', 'pride', 'prejudice', 'pemberley', 'tolerable', 'perhaps', 'art', 'mind']})
    s = ' '.join(w)
    for q in ['handsome enough to tempt', 'I was in the middle', 'may be', 'Till this moment', 'Be not alarmed', 'might swear', 'decency of your connections']:
        j = s.find(q); print(q, '|', s[max(0, j - 60):j + 120] if j >= 0 else None)
