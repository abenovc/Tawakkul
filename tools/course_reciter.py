"""Слова упражнений курса, которые дословно (с огласовкой) встречаются в Коране, озвучиваются
живым чтецом — пословным аудио Quran.com — вместо синтезатора.

    python3 tools/course_reciter.py     # пишет js/data/alippe_reciter.js: текст → "сура_аят_слово"
"""
import json, os, re, subprocess, glob, unicodedata
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WAQF = re.compile('[ۖ-ۜ۞۩]')

def norm(w):
    """Единая орфография: усманские знаки → обычные, без знаков остановки. Огласовка сохраняется."""
    w = unicodedata.normalize('NFC', w)
    w = WAQF.sub('', w).replace('ۡ', 'ْ').replace('ٱ', 'ا').replace('ـ', '')
    w = w.replace('۟', '').replace('۠', '').replace('ۢ', '').replace('ۭ', '').replace('ۥ', '').replace('ۦ', '')
    w = w.replace('ىٰ', 'ى').replace('ٰ', 'ا').replace('ى', 'ي')
    w = re.sub('اللّٰه|الله', 'الله', w.replace('َّ', 'َّ').replace('ِّ', 'ِّ').replace('ُّ', 'ُّ'))
    return w.strip()

index = {}
for f in sorted(glob.glob(os.path.join(ROOT, 'js', 'quran', '*.js'))):
    s = open(f, encoding='utf-8').read(); n = int(os.path.basename(f)[:3])
    rows = json.loads(s[s.index(',') + 1:-3])
    for a, r in enumerate(rows, 1):
        toks = r[0].split(' ')
        letter = lambda w: re.search('[ء-يٱ]', w)
        ws = [(w, i + 1 < len(toks) and not letter(toks[i + 1])) for i, w in enumerate(toks) if letter(w)]
        for p, (w, before_stop) in enumerate(ws, 1):
            # слово в конце аята или перед знаком остановки чтец читает в паузальной форме — не берём
            if p == len(ws) or before_stop or WAQF.search(w): continue
            index.setdefault(norm(w), f'{n:03d}_{a:03d}_{p:03d}')
course = json.loads(subprocess.check_output(['node', '-e', 'global.window={};require(process.argv[1]);console.log(JSON.stringify(Object.keys(window.ALIPPE_AUDIO)))', os.path.join(ROOT, 'js', 'data', 'alippe_audio.js')]))
hit = {t: index[norm(t)] for t in course if ' ' not in t.strip() and norm(t) in index}
with open(os.path.join(ROOT, 'js', 'data', 'alippe_reciter.js'), 'w', encoding='utf-8') as f:
    f.write('/* Сгенерировано tools/course_reciter.py: слова курса, найденные в Коране, → пословное аудио чтеца (Quran.com) */\nwindow.ALIPPE_RECITER=' + json.dumps(hit, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('course words', len(course), 'single words', sum(1 for t in course if ' ' not in t.strip()), 'found in Quran', len(hit))
