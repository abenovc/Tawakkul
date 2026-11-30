"""Живые записи букв носителями языка с Lingua Libre (Wikimedia Commons).

    python3 tools/native.py /путь/к/кэшу

Для каждой буквы берётся одна запись (предпочтительно одного диктора), обрезается по тишине,
нормализуется и сохраняется в audio/native/{id}.m4a. Список авторов и лицензий пишется в js/data/native.js.
Commons ограничивает частоту запросов, поэтому скрипт работает медленно и повторяет запросы при ошибке 429.
"""
import array, json, os, re, subprocess, sys, time, urllib.parse, wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = sys.argv[1] if len(sys.argv) > 1 else '/tmp/ll-cache'
UA = 'tawakkul-study-site/1.0 (educational, non-commercial)'
IDS = 'alif ba ta tha jim ha kha dal dhal ra zay sin shin sad dad ta2 za2 ayn ghayn fa qaf kaf lam mim nun ha2 waw ya'.split()
CH = 'ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي'.split()
NAMES = 'ألف باء تاء ثاء جيم حاء خاء دال ذال راء زاي سين شين صاد ضاد طاء ظاء عين غين فاء قاف كاف لام ميم نون هاء واو ياء'.split()
PREFER = ['AlNatiq', 'Nehaoua', 'Fjmustak', 'Zinou2go', 'Rashed Aljahdali', 'Kareem (Akbarali)', 'Raghda (Akbarali)', 'Lamya (Akbarali)', 'Spotless Mind1988']


def get(url, out=None):
    for attempt in range(20):
        r = subprocess.run(['curl', '-s', '-L', '-A', UA, '-w', '%{http_code}', '-o', out or '-', url], capture_output=True)
        code = r.stdout[-3:].decode() if r.stdout else '000'
        if code == '200':
            return r.stdout[:-3] if not out else True
        time.sleep(min(240, 45 + attempt * 30))
    raise RuntimeError('HTTP ' + code + ' ' + url)


def api(**p):
    p['format'] = 'json'
    return json.loads(get('https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(p)))


def find(c, name):
    found = []
    for t in (c, name):
        d = api(action='query', list='search', srnamespace=6, srlimit=50, srsearch=f'intitle:"LL-Q13955" intitle:"{t}"')
        for x in d['query']['search']:
            if x['title'].rsplit('-', 1)[-1][:-4] == t:
                found.append(x['title'])
        time.sleep(2)
    speaker = lambda ti: ti.split('-', 2)[2].rsplit('-', 1)[0]
    found.sort(key=lambda ti: PREFER.index(speaker(ti)) if speaker(ti) in PREFER else 99)
    return found


def polish(src, dst):
    tmp = dst + '.wav'
    if open(src, 'rb').read(4) != b'RIFF':  # mp3-копия -> wav
        subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEI16', src, src + '.wav'], check=True)
        src = src + '.wav'
    with wave.open(src) as f:
        sr, ch, sw, n = f.getframerate(), f.getnchannels(), f.getsampwidth(), f.getnframes()
        raw = f.readframes(n)
    if sw != 2:
        raise ValueError('not 16-bit')
    a = array.array('h', raw)
    if ch == 2:
        a = array.array('h', ((a[i] + a[i + 1]) // 2 for i in range(0, len(a), 2)))
    win = max(1, sr // 100)
    env = [max((abs(x) for x in a[i:i + win]), default=0) for i in range(0, len(a), win)]
    pk = max(env) or 1
    on = [i for i, e in enumerate(env) if e > pk * 0.06]
    a = a[max(0, (on[0] - 4) * win):min(len(a), (on[-1] + 10) * win)]
    g = 0.89 * 32767 / max(abs(x) for x in a)
    fade = int(sr * 0.03)
    out = array.array('h', (int(max(-32767, min(32767, x * g * min(1, (len(a) - i) / fade, (i + 1) / (sr * 0.005))))) for i, x in enumerate(a)))
    with wave.open(tmp, 'wb') as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(sr); f.writeframes(out.tobytes())
    subprocess.run(['afconvert', tmp, dst, '-f', 'm4af', '-d', 'aac', '-b', '64000'], check=True)
    os.unlink(tmp)
    return pk


def write_js(meta):
    with open(os.path.join(ROOT, 'js', 'data', 'native.js'), 'w') as f:
        f.write('/* Живые записи букв: Lingua Libre / Wikimedia Commons. Сгенерировано tools/native.py */\n')
        f.write('window.NATIVE = ' + json.dumps(meta, ensure_ascii=False, indent=1) + ';\n')


def main():
    os.makedirs(CACHE, exist_ok=True)
    outdir = os.path.join(ROOT, 'audio', 'native'); os.makedirs(outdir, exist_ok=True)
    meta_path = os.path.join(CACHE, 'meta.json')
    meta = json.load(open(meta_path)) if os.path.exists(meta_path) else {}
    for id_, c, name in zip(IDS, CH, NAMES):
        if id_ in meta and os.path.exists(os.path.join(outdir, id_ + '.m4a')):
            continue
        for title in find(c, name):
            d = api(action='query', prop='imageinfo|videoinfo', iiprop='url|extmetadata', viprop='derivatives', titles=title)
            page = next(iter(d['query']['pages'].values()))
            ii = page['imageinfo'][0]
            # оригиналы WAV на upload.wikimedia.org часто отдают 429; MP3-копии (transcoded) доступны
            mp3 = [x['src'] for x in page.get('videoinfo', [{}])[0].get('derivatives', []) if x.get('type', '').startswith('audio/mpeg')]
            src = os.path.join(CACHE, id_ + ('.mp3' if mp3 else '.wav'))
            get(mp3[0] if mp3 else ii['url'], src); time.sleep(3)
            try:
                pk = polish(src, os.path.join(outdir, id_ + '.m4a'))
            except Exception as e:
                print('skip', title, e); continue
            if pk < 6000:  # слишком тихая/пустая запись
                print('quiet', title); continue
            m = ii['extmetadata']
            meta[id_] = {'by': title.split('-', 2)[2].rsplit('-', 1)[0], 'lic': m.get('LicenseShortName', {}).get('value', ''),
                         'src': 'https://commons.wikimedia.org/wiki/' + urllib.parse.quote(title.replace(' ', '_'))}
            json.dump(meta, open(meta_path, 'w'), ensure_ascii=False, indent=1)
            write_js(meta)
            print(id_, meta[id_]['by'], meta[id_]['lic'], flush=True)
            break
    write_js(meta)
    print('done', len(meta))


if __name__ == '__main__':
    main()
