"""Дуа из Корана → диапазон слов в аяте для пословного аудио чтеца (Quran.com).

    python3 tools/dua_audio.py     # → js/data/dua_audio.js: id → ["сура_аят_слово", …]
Ищет в аяте самый длинный подряд идущий отрезок слов, совпадающий со словами дуа (без огласовок).
"""
import json, os, re, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def sk(w):
    w = re.sub('[ً-ٰٟۖ-ۭـ]', '', w)
    w = w.translate(str.maketrans({'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ى': 'ي', 'ة': 'ه', 'ؤ': 'و', 'ئ': 'ي'}))
    # алиф, алиф максура и йа на письме в Мусхафе и в обычном тексте расходятся (إِلَى / إِلَىٰ, مَوْلَانَا / مَوْلَىٰنَا, فِي / فِى)
    return re.sub('[اءي]', '', w)
dua = json.loads(subprocess.check_output(['node', '-e', 'global.window={};require(process.argv[1]);console.log(JSON.stringify(window.DUA.filter(d=>d.q)))', os.path.join(ROOT, 'js', 'data', 'dua.js')]))
out, report = {}, []
for d in dua:
    dw = [sk(w) for w in re.sub('[،.]', ' ', d['ar']).split() if sk(w)]
    files, used = [], 0
    for s, a in d['q']:
        src = open(os.path.join(ROOT, 'js', 'quran', f'{s:03d}.js'), encoding='utf-8').read()
        rows = json.loads(src[src.index(',') + 1:-3])
        toks = [w for w in rows[a - 1][0].split(' ') if re.search('[ء-يٱ]', w)]
        aw = [sk(w) for w in toks]
        best = (0, 0, 0)
        for i in range(len(aw)):
            for j in range(used, len(dw)):
                k = 0
                while i + k < len(aw) and j + k < len(dw) and aw[i + k] == dw[j + k]: k += 1
                if k > best[0]: best = (k, i, j)
        k, i, j = best
        if k == 0: continue
        used = j + k
        files += [f'{s:03d}_{a:03d}_{p + 1:03d}' for p in range(i, i + k)]
    out[d['id']] = files
    report.append((d['id'], len(files), len(dw)))
with open(os.path.join(ROOT, 'js', 'data', 'dua_audio.js'), 'w', encoding='utf-8') as f:
    f.write('/* Сгенерировано tools/dua_audio.py: дуа из Корана → пословные записи чтеца */\nwindow.DUA_AUDIO=' + json.dumps(out, separators=(',', ':')) + ';\n')
for r in report: print(r)
