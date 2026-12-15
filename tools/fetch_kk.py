"""Казахский перевод смыслов Корана (Халифа Алтай) с Quran.com API v4, ресурс 222.

    python3 tools/fetch_kk.py

Пишет js/quran/kk/001.js … 114.js — по строке на аят, подгружаются вместе с js/quran/NNN.js.
Текст дословный, кроме 2:255: там опущена вставка в скобках о Курси (комментарий издателя, не текст аята) —
на её месте «(…)». Решение можно отменить, очистив OMIT.
"""
import json, os, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'js', 'quran', 'kk')
URL = 'https://api.quran.com/api/v4/quran/translations/222?fields=verse_key'
OMIT = {'2:255': '(Алла тағаланың екі аяғына арналған орын)'}

rows = json.loads(subprocess.run(['curl', '-s', '--max-time', '90', URL], capture_output=True, check=True).stdout)['translations']
assert len(rows) == 6236, len(rows)
surahs = {}
for r in rows:
    k, text = r['verse_key'], ' '.join(r['text'].split())
    if k in OMIT:
        assert OMIT[k] in text, k
        text = text.replace(OMIT[k], '(…)')
    n, a = map(int, k.split(':'))
    surahs.setdefault(n, {})[a] = text
os.makedirs(OUT, exist_ok=True)
for n, v in surahs.items():
    assert sorted(v) == list(range(1, len(v) + 1)), n
    with open(os.path.join(OUT, f'{n:03d}.js'), 'w', encoding='utf-8') as f:
        f.write('QSURAHKK(%d,%s);\n' % (n, json.dumps([v[a] for a in sorted(v)], ensure_ascii=False, separators=(',', ':'))))
print('Готово:', len(surahs), 'сур,', len(rows), 'аятов')
