"""Звуки букв и слогов нейроголосами Microsoft (edge-tts).

    pip install edge-tts
    python3 tools/gen_voice.py            # оба голоса
    python3 tools/gen_voice.py hamed      # один голос

Каждый файл обрезается по тишине, нормализуется и сохраняется в AAC (.m4a) через afconvert (macOS).
Долгие гласные (мадд) озвучиваются медленнее, чтобы на слух они были вдвое длиннее коротких.
"""
import asyncio, array, os, subprocess, sys, tempfile, wave

import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICES = {'hamed': 'ar-SA-HamedNeural', 'zariyah': 'ar-SA-ZariyahNeural'}
L = [('alif', 'ء', 'أَلِف'), ('ba', 'ب', 'بَاء'), ('ta', 'ت', 'تَاء'), ('tha', 'ث', 'ثَاء'), ('jim', 'ج', 'جِيم'), ('ha', 'ح', 'حَاء'),
     ('kha', 'خ', 'خَاء'), ('dal', 'د', 'دَال'), ('dhal', 'ذ', 'ذَال'), ('ra', 'ر', 'رَاء'), ('zay', 'ز', 'زَاي'), ('sin', 'س', 'سِين'),
     ('shin', 'ش', 'شِين'), ('sad', 'ص', 'صَاد'), ('dad', 'ض', 'ضَاد'), ('ta2', 'ط', 'طَاء'), ('za2', 'ظ', 'ظَاء'), ('ayn', 'ع', 'عَيْن'),
     ('ghayn', 'غ', 'غَيْن'), ('fa', 'ف', 'فَاء'), ('qaf', 'ق', 'قَاف'), ('kaf', 'ك', 'كَاف'), ('lam', 'ل', 'لَام'), ('mim', 'م', 'مِيم'),
     ('nun', 'ن', 'نُون'), ('ha2', 'ه', 'هَاء'), ('waw', 'و', 'وَاو'), ('ya', 'ي', 'يَاء')]
RATE = {'name': '-25%', 'aa': '-55%', 'ii': '-55%', 'uu': '-55%'}


def texts(id_, c, name):
    if id_ == 'alif':
        return {'name': name, 'a': 'أَ', 'i': 'إِ', 'u': 'أُ', 's': 'أَأْ', 'aa': 'آ', 'ii': 'إِي', 'uu': 'أُو', 'an': 'أً', 'in': 'إٍ', 'un': 'أٌ'}
    return {'name': name, 'a': c + 'َ', 'i': c + 'ِ', 'u': c + 'ُ', 's': 'أَ' + c + 'ْ', 'aa': c + 'َا', 'ii': c + 'ِي', 'uu': c + 'ُو',
            'an': c + 'ًا', 'in': c + 'ٍ', 'un': c + 'ٌ'}


def polish(src_mp3, dst_m4a, tmp):
    """mp3 -> обрезка тишины, нормализация, плавное затухание -> m4a"""
    w1, w2 = os.path.join(tmp, 'a.wav'), os.path.join(tmp, 'b.wav')
    subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEI16', src_mp3, w1], check=True)
    with wave.open(w1) as f:
        sr, n = f.getframerate(), f.getnframes()
        a = array.array('h', f.readframes(n))
    win = max(1, sr // 100)
    env = [max((abs(x) for x in a[i:i + win]), default=0) for i in range(0, len(a), win)]
    pk = max(env) or 1
    on = [i for i, e in enumerate(env) if e > pk * 0.04]
    s = max(0, (on[0] - 3) * win) if on else 0
    e = min(len(a), (on[-1] + 8) * win) if on else len(a)
    a = a[s:e]
    g = 0.89 * 32767 / max(abs(x) for x in a)
    fade = int(sr * 0.03)
    out = array.array('h', (int(max(-32767, min(32767, x * g * (min(1, (len(a) - i) / fade))))) for i, x in enumerate(a)))
    with wave.open(w2, 'wb') as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(sr); f.writeframes(out.tobytes())
    subprocess.run(['afconvert', w2, dst_m4a, '-f', 'm4af', '-d', 'aac', '-b', '48000'], check=True)


async def one(sem, voice, text, rate, dst):
    if os.path.exists(dst):
        return
    async with sem:
        with tempfile.TemporaryDirectory() as tmp:
            mp3 = os.path.join(tmp, 'x.mp3')
            for attempt in range(5):
                try:
                    await edge_tts.Communicate(text, voice, rate=rate).save(mp3)
                    break
                except Exception as e:  # сеть/лимиты
                    await asyncio.sleep(2 + attempt * 3)
            else:
                print('FAIL', dst); return
            polish(mp3, dst, tmp)


async def main(which):
    sem = asyncio.Semaphore(4)
    jobs = []
    for key in which:
        out = os.path.join(ROOT, 'audio', 'letters', key)
        os.makedirs(out, exist_ok=True)
        for id_, c, name in L:
            for k, t in texts(id_, c, name).items():
                jobs.append(one(sem, VOICES[key], t, RATE.get(k, '-20%'), os.path.join(out, f'{id_}_{k}.m4a')))
    await asyncio.gather(*jobs)
    print('ok', len(jobs))


if __name__ == '__main__':
    asyncio.run(main(sys.argv[1:] or list(VOICES)))
