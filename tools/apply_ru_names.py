"""Русские названия сур (tools/surah_ru.json) в js/data/surahs.js и js/data/quran.js.

    python3 tools/apply_ru_names.py      # запускать после fetch_full.py / build.py
"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RU = json.load(open(os.path.join(ROOT, 'tools', 'surah_ru.json'), encoding='utf-8'))
assert len(RU) == 114
p = os.path.join(ROOT, 'js', 'data', 'surahs.js'); s = open(p, encoding='utf-8').read()
m = re.search(r'window\.SURAHS=(\[.*?\]);', s, re.S)
sur = json.loads(m.group(1))
for x in sur: x['name'] = RU[x['n'] - 1]
s = s.replace(m.group(0), 'window.SURAHS=' + json.dumps(sur, ensure_ascii=False, separators=(',', ':')) + ';')
open(p, 'w', encoding='utf-8').write(s)
p = os.path.join(ROOT, 'js', 'data', 'quran.js'); s = open(p, encoding='utf-8').read()
q = json.loads(s[s.index('=') + 1:].rstrip().rstrip(';'))
for x in q['surahs']: x['name'] = RU[x['n'] - 1]
for x in q['extra']: x['name'] = 'Аят аль-Курси'
open(p, 'w', encoding='utf-8').write('window.QURAN=' + json.dumps(q, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('ok')
