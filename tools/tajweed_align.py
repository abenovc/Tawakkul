"""Цвета таджвида поверх основного усманского текста.

Разметка таджвида Quran.com (text_uthmani_tajweed) записана в немного другой орфографии,
чем основной текст (ٲ вместо малого алифа, ٮ вместо ى, сукун вместо «круглого нуля»), а цветные
фрагменты иногда обрывают огласовку от её буквы — из-за этого буквы на экране «разъезжаются».

Скрипт сопоставляет буквы двух версий и красит в основном тексте целые буквы вместе с их огласовками.

    python3 tools/tajweed_align.py      # перезаписывает разметку в js/quran/*.js и js/data/quran.js
"""
import difflib, glob, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MARK = re.compile('[ً-ٰٟۖ-ۭٲ‌]')
NORM = str.maketrans({'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ٮ': 'ى', 'ي': 'ى', 'ئ': 'ى', 'ؤ': 'و'})


def clusters(chars):
    """[(char, cls)] → [[base, text, cls]] — буква со всеми своими знаками.
    Цвет буквы — цвет её основы; цвет одних огласовок переносится на букву только для малого алифа (ٲ/ٰ)."""
    out = []
    for ch, cls in chars:
        if (MARK.match(ch) or ch == '\u0672') and out and out[-1][0] != ' ':
            out[-1][1] += ch
            if cls and not out[-1][2] and ch in '\u0672\u0670':
                out[-1][2] = cls
        else:
            out.append([ch, ch, cls])
    return out


def parse_tj(html):
    html = re.sub(r'<span class=end>.*?</span>', '', html)
    res, cls = [], None
    for tok in re.split(r'(<[^>]+>)', html):
        if not tok:
            continue
        m = re.match(r'<(?:b|tajweed|rule) class=([\w-]+)>', tok)
        if m:
            cls = m.group(1); continue
        if tok.startswith('</'):
            cls = None; continue
        if tok.startswith('<'):
            continue
        res += [(ch, cls) for ch in tok]
    return res


def align(plain, tj_html, tag='b', prefix='tj-'):
    a = clusters([(c, None) for c in plain])
    b = clusters(parse_tj(tj_html))
    a_idx = [i for i, c in enumerate(a) if c[0] != ' ']
    b_idx = [i for i, c in enumerate(b) if c[0] not in (' ', '\u200c')]
    sa = ''.join(a[i][0] for i in a_idx).translate(NORM)
    sb = ''.join(b[i][0] for i in b_idx).translate(NORM)
    cls = [None] * len(a)
    for blk in difflib.SequenceMatcher(None, sa, sb, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            cls[a_idx[blk.a + k]] = b[b_idx[blk.b + k]][2]
    # мадд на татвиле (ـٰ): окрашиваем и букву перед ним, чтобы не оставалась одинокая цветная черта
    for i, c in enumerate(a):
        if c[0] == '\u0640' and cls[i] and i and cls[i - 1] is None and a[i - 1][0] != ' ':
            cls[i - 1] = cls[i]
    # татвиль с малым алифом получает цвет соседней буквы
    for i, c in enumerate(a):
        if c[0] == 'ـ' and cls[i] is None and i and cls[i - 1]:
            cls[i] = cls[i - 1]
    out, cur = '', None
    for i, c in enumerate(a):
        k = cls[i] if c[0] != ' ' else None
        if k == 'end':
            k = None
        if k != cur:
            if cur: out += f'</{tag}>'
            if k: out += f'<{tag} class={prefix}{k}>' if tag == 'b' else f'<{tag} class={k}>'
            cur = k
        out += c[1]
    if cur: out += f'</{tag}>'
    return out


def main():
    n = 0
    for f in sorted(glob.glob(os.path.join(ROOT, 'js', 'quran', '*.js'))):
        s = open(f, encoding='utf-8').read()
        head = s[:s.index(',') + 1]
        rows = json.loads(s[len(head):-3])
        for r in rows:
            r[1] = align(r[0], r[1].replace('class=tj-', 'class='))
            n += 1
        with open(f, 'w', encoding='utf-8') as fh:
            fh.write(head + json.dumps(rows, ensure_ascii=False, separators=(',', ':')) + ');\n')
    # пословные данные учебных сур
    p = os.path.join(ROOT, 'js', 'data', 'quran.js')
    s = open(p, encoding='utf-8').read()
    data = json.loads(s[s.index('=') + 1:].rstrip().rstrip(';'))
    w = 0
    for sur in data['surahs'] + data['extra']:
        for v in sur['verses']:
            for word in v['w']:
                word['tj'] = align(word['t'], word['tj'], tag='rule')
                w += 1
    with open(p, 'w', encoding='utf-8') as fh:
        fh.write('window.QURAN=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('ok', n, 'ayahs,', w, 'words')


if __name__ == '__main__':
    main()
