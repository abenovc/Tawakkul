"""Озвучка упражнений курса по учебнику (js/data/alippe.js) нейроголосом Microsoft.

    pip install edge-tts
    python3 tools/alippe_voice.py

Собирает все арабские слова и фразы из блоков drill / pairs / forms4 / drillquiz,
озвучивает голосом ar-SA-HamedNeural (медленнее обычного) и пишет карту
«текст → файл» в js/data/alippe_audio.js. Уже готовые файлы не перекачиваются.
"""
import asyncio, hashlib, json, os, subprocess, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_voice import one  # noqa: E402  (обрезка тишины и нормализация — как у звуков букв)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'audio', 'alippe')
JS = r"""
global.window = {}; require(process.argv[1]);
const out = new Set();
const ar = s => /[؀-ۿ]/.test(s);
for (const part of window.ALIPPE) for (const l of part.lessons) for (const b of l.blocks) {
  if (b.t === 'drill' || b.t === 'drillquiz') b.items.forEach(x => out.add(x));
  if (b.t === 'pairs' && !b.text) b.items.forEach(p => { out.add(p[0]); if (p[1] && !b.meaning && ar(p[1])) out.add(p[1]); });
  if (b.t === 'pairs' && b.meaning) b.items.forEach(p => out.add(p[0]));
  if (b.t === 'pairs' && b.text) b.items.forEach(p => out.add(p[0]));
  if (b.t === 'forms4') b.rows.forEach(r => r.slice(1).forEach(x => out.add(x)));
}
console.log(JSON.stringify([...out]));
"""


def fname(text):
    return hashlib.md5(text.encode('utf-8')).hexdigest()[:12] + '.m4a'


def speakable(text):
    # знаки, которые синтезатор не понимает: сакта, малый алиф-мадд, «круглый ноль»
    return text.replace('ۜ', ' ').replace('۟', '').replace('ٓ', '').replace('ـ', '').strip()


async def main():
    texts = json.loads(subprocess.check_output(['node', '-e', JS, os.path.join(ROOT, 'js', 'data', 'alippe.js')]))
    os.makedirs(OUT, exist_ok=True)
    sem = asyncio.Semaphore(4)
    jobs = []
    for t in texts:
        words = len(t.split())
        rate = '-35%' if words == 1 else '-25%'
        jobs.append(one(sem, 'ar-SA-HamedNeural', speakable(t), rate, os.path.join(OUT, fname(t))))
    await asyncio.gather(*jobs)
    have = {t: fname(t) for t in texts if os.path.exists(os.path.join(OUT, fname(t)))}
    with open(os.path.join(ROOT, 'js', 'data', 'alippe_audio.js'), 'w', encoding='utf-8') as f:
        f.write('/* Сгенерировано tools/alippe_voice.py: текст упражнения → файл в audio/alippe/ */\n')
        f.write('window.ALIPPE_AUDIO=' + json.dumps(have, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('ok', len(have), 'of', len(texts))


if __name__ == '__main__':
    asyncio.run(main())
