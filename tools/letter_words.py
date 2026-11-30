"""Слова чтеца для тренажёров «Звук → буква» и «Похожие звуки».

Для каждой из 25 согласных — до 24 коротких слов Корана, где эта буква произносится.
Аудио — пословные записи чтеца Quran.com (сура_аят_слово; нумерация проверена распознаванием речи).
Чтобы ответ был однозначным, в «буквах слова» не учитываются: артикль ал-, непроизносимые буквы (۟),
та марбута, долгие гласные ا و ي. Слова в конце аята и перед знаком остановки не берутся (паузальное чтение).

    python3 tools/letter_words.py     # → js/data/letter_words.js
"""
import json, os, re, glob, random
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MARK = re.compile('[ً-ٰٟۖ-ۭـٓ-ٕ]')
CONS = 'بتثجحخدذرزسشصضطظعغفقكلمنه'
def letters(w):
    if '۟' in w or '۠' in w: return None              # есть непроизносимые буквы
    x = MARK.sub('', w)
    x = re.sub('^(وَ|فَ|بِ|لِ)?', '', x) if False else x
    x = re.sub('^(ٱل|ال)', '', x)                                  # артикль
    x = re.sub('^([وفبكل])(ٱل|ال)', r'\1', x)                       # союз/предлог + артикль
    if 'لله' in x: return None                                      # «Аллах»: лям особый
    return set(c for c in x if c in CONS)
random.seed(7)
cands = {c: [] for c in CONS}
for f in sorted(glob.glob(os.path.join(ROOT, 'js', 'quran', '*.js'))):
    n = int(os.path.basename(f)[:3]); s = open(f, encoding='utf-8').read()
    for a, r in enumerate(json.loads(s[s.index(',') + 1:-3]), 1):
        toks = r[0].split(' '); isw = lambda t: re.search('[ء-يٱ]', t)
        ws = [(t, i + 1 < len(toks) and not isw(toks[i + 1])) for i, t in enumerate(toks) if isw(t)]
        for p, (w, stop) in enumerate(ws, 1):
            if p == len(ws) or stop: continue
            ls = letters(w)
            if not ls or not (2 <= len(MARK.sub('', w)) <= 6): continue
            for c in ls: cands[c].append((w, f'{n:03d}_{a:03d}_{p:03d}', ''.join(sorted(ls))))
out = {}
for c, lst in cands.items():
    seen, pick = set(), []
    random.shuffle(lst)
    for w, f, ls in lst:
        k = MARK.sub('', w)
        if k in seen: continue
        seen.add(k); pick.append([w, f, ls])
        if len(pick) >= 24: break
    out[c] = pick
with open(os.path.join(ROOT, 'js', 'data', 'letter_words.js'), 'w', encoding='utf-8') as fh:
    fh.write('/* Сгенерировано tools/letter_words.py: буква → [[слово, аудио чтеца, буквы слова], …] */\nwindow.LETTER_WORDS=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print({c: len(v) for c, v in out.items()})
