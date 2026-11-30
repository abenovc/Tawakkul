"""Мусхаф по страницам: 604 страницы мединского мусхафа, по 15 строк, с разметкой таджвида.

    python3 tools/fetch_pages.py

Источник — Quran.com API v4 (номер страницы и строки у каждого слова).
Пишет js/mushaf/001.js … 604.js:  MPAGE(n, [[номер_строки, [[сура, аят, слово, текст, таджвид] | [сура, аят, 0] — конец аята]], …]).
Строки без слов (заголовок суры, басмала) достраиваются при показе.
"""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tajweed_align import align  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'js', 'mushaf')
API = 'https://api.quran.com/api/v4'


def get(url):
    for _ in range(6):
        r = subprocess.run(['curl', '-s', '--max-time', '60', url], capture_output=True)
        try:
            return json.loads(r.stdout)
        except Exception:
            pass
    raise SystemExit('fetch failed: ' + url)


def page(p):
    dst = os.path.join(OUT, f'{p:03d}.js')
    if os.path.exists(dst) and '--force' not in sys.argv:
        return
    verses, n = [], 1
    while n:
        d = get(f'{API}/verses/by_page/{p}?words=true&word_fields=text_uthmani,text_uthmani_tajweed,line_number&per_page=50&page={n}')
        verses += d['verses']
        n = d['pagination']['next_page']
    lines = {}
    for v in verses:
        s, a = map(int, v['verse_key'].split(':'))
        for w in v['words']:
            row = lines.setdefault(w['line_number'], [])
            if w['char_type_name'] == 'end':
                row.append([s, a, 0])
            else:
                t = w['text_uthmani']
                row.append([s, a, w['position'], t, align(t, (w.get('text_uthmani_tajweed') or t).replace('<rule class=', '<b class='))])
    with open(dst, 'w', encoding='utf-8') as f:
        f.write('MPAGE(%d,%s);\n' % (p, json.dumps([[k, lines[k]] for k in sorted(lines)], ensure_ascii=False, separators=(',', ':'))))
    print(p, flush=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    with ThreadPoolExecutor(6) as ex:
        list(ex.map(page, range(1, 605)))
    starts = []
    for p in range(1, 605):
        with open(os.path.join(OUT, f'{p:03d}.js'), encoding='utf-8') as f:
            src = f.read()
        lines = json.loads(src[src.index(',') + 1:-3])
        w = lines[0][1][0]
        starts.append([w[0], w[1]])
    with open(os.path.join(ROOT, 'js', 'data', 'pages.js'), 'w', encoding='utf-8') as f:
        f.write('/* Сгенерировано tools/fetch_pages.py: первый аят каждой из 604 страниц мусхафа [сура, аят] */\nwindow.PAGES=' + json.dumps(starts, separators=(',', ':')) + ';\n')
    print('ok')


if __name__ == '__main__':
    main()
