"""Весь Коран для раздела «Коран»: усманский текст (риваят Хафс), разметка таджвида,
перевод смыслов Э. Кулиева и латинская транскрипция — с Quran.com API v4.

    python3 tools/fetch_full.py

Пишет js/quran/001.js … 114.js (каждая сура подгружается только при открытии)
и js/data/surahs.js — оглавление из 114 сур.
"""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'js', 'quran')
API = 'https://api.quran.com/api/v4'


def get(url):
    for _ in range(5):
        r = subprocess.run(['curl', '-s', '--max-time', '60', url], capture_output=True)
        try:
            return json.loads(r.stdout)
        except Exception:
            pass
    raise SystemExit('fetch failed: ' + url)


def clean(t):
    t = re.sub(r'<sup.*?</sup>', '', t or '')
    return re.sub(r'<[^>]+>', '', t).replace(' ', ' ').strip()


def tajweed(t):
    t = re.sub(r'<span class=end>.*?</span>', '', t)
    t = re.sub(r'<tajweed class=([\w-]+)>', r'<b class=tj-\1>', t).replace('</tajweed>', '</b>')
    return t.strip()


def chapter(ch):
    n = ch['id']
    verses, page = [], 1
    while page:
        d = get(f'{API}/verses/by_chapter/{n}?fields=text_uthmani,text_uthmani_tajweed,page_number,juz_number,hizb_number&translations=45,57&per_page=50&page={page}')
        verses += d['verses']
        page = d['pagination']['next_page']
    rows = []
    for v in verses:
        tr = {t['resource_id']: clean(t['text']) for t in v['translations']}
        rows.append([v['text_uthmani'].strip(), tajweed(v['text_uthmani_tajweed']), tr.get(45, ''), tr.get(57, ''), v['page_number'], v['juz_number'], 1 if v.get('sajdah_number') else 0])
    with open(os.path.join(OUT, f'{n:03d}.js'), 'w', encoding='utf-8') as f:
        f.write('QSURAH(%d,%s);\n' % (n, json.dumps(rows, ensure_ascii=False, separators=(',', ':'))))
    print(n, ch['name_simple'], len(rows), flush=True)
    return n


def main():
    os.makedirs(OUT, exist_ok=True)
    chs = get(f'{API}/chapters?language=ru')['chapters']
    index = [{'n': c['id'], 'name': c['name_simple'], 'ar': c['name_arabic'], 'ru': c['translated_name']['name'], 'place': c['revelation_place'],
              'ayahs': c['verses_count'], 'pages': c['pages'], 'bism': c['bismillah_pre']} for c in chs]
    with open(os.path.join(ROOT, 'js', 'data', 'surahs.js'), 'w', encoding='utf-8') as f:
        f.write('/* Сгенерировано tools/fetch_full.py — оглавление Корана (Quran.com) */\nwindow.SURAHS=' + json.dumps(index, ensure_ascii=False, separators=(',', ':')) + ';\n')
    if '--index' not in sys.argv:
        todo = [c for c in chs if not os.path.exists(os.path.join(OUT, f"{c['id']:03d}.js"))] if '--resume' in sys.argv else chs
        with ThreadPoolExecutor(6) as ex:
            list(ex.map(chapter, todo))
    # начала 30 джузов: [сура, аят]
    juz = {}
    for c in chs:
        with open(os.path.join(OUT, f"{c['id']:03d}.js"), encoding='utf-8') as f:
            rows = json.loads(f.read()[len(f"QSURAH({c['id']},"):-3])
        for i, r in enumerate(rows):
            juz.setdefault(r[5], [c['id'], i + 1])
    with open(os.path.join(ROOT, 'js', 'data', 'surahs.js'), 'a', encoding='utf-8') as f:
        f.write('window.JUZ=' + json.dumps([juz[k] for k in sorted(juz)], separators=(',', ':')) + ';\n')
    subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'apply_ru_names.py')], check=True)  # русские названия сур
    print('ok')


if __name__ == '__main__':
    main()
