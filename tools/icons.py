"""Иконки сайта: линейные иконки Tabler Icons (MIT) → js/icons.js и assets/icons/*.svg.

    python3 tools/icons.py

Имена слева — те, что используются в коде (stk('book')), справа — иконка Tabler и тон значка.
"""
import json, os, re, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAP = {
    'beads': ('circle-dot', 'gold'), 'blossom': ('flower', 'green'), 'bolt': ('bolt', 'gold'), 'book': ('book', 'green'), 'bookmark': ('bookmark', 'gold'),
    'books': ('books', 'green'), 'brain': ('brain', 'green'), 'bulb': ('bulb', 'gold'), 'calendar': ('calendar', 'green'), 'candle': ('flame', 'gold'),
    'cap': ('school', 'green'), 'cards': ('cards', 'green'), 'chart': ('chart-bar', 'green'), 'check': ('circle-check', 'green'), 'clap': ('rosette-discount-check', 'gold'),
    'compass': ('compass', 'green'), 'crescent': ('moon', 'gold'), 'crown': ('crown', 'gold'), 'ear': ('ear', 'green'), 'eye': ('eye', 'green'),
    'fire': ('flame', 'gold'), 'gear': ('settings', 'green'), 'gem': ('diamond', 'gold'), 'glow': ('sparkles', 'gold'), 'headphone': ('headphones', 'green'),
    'hourglass': ('hourglass', 'green'), 'hundred': ('rosette-number-1', 'gold'), 'kaaba': ('building-mosque', 'green'), 'link': ('link', 'green'), 'lips': ('message-circle', 'green'),
    'lotus': ('plant-2', 'green'), 'medal': ('medal', 'gold'), 'memo': ('notes', 'green'), 'mic': ('microphone', 'green'), 'mosque': ('building-mosque', 'green'),
    'night': ('moon-stars', 'gold'), 'notebook': ('notebook', 'green'), 'open': ('book-2', 'green'), 'palette': ('palette', 'green'), 'palm': ('plant', 'green'),
    'party': ('confetti', 'gold'), 'pen': ('writing', 'green'), 'pencil': ('pencil', 'green'), 'pray': ('pray', 'green'), 'puzzle': ('puzzle', 'green'),
    'raise': ('hand-stop', 'green'), 'repeat': ('repeat', 'green'), 'rose': ('flower', 'gold'), 'ruler': ('ruler-2', 'green'), 'scale': ('scale', 'green'),
    'scroll': ('script', 'green'), 'search': ('search', 'green'), 'seedling': ('plant-2', 'green'), 'shooting': ('star', 'gold'), 'sparkles': ('sparkles', 'gold'),
    'speaker': ('volume', 'green'), 'speaking': ('message-chatbot', 'green'), 'speech': ('message-circle', 'green'), 'star': ('star', 'gold'), 'starcrescent': ('moon-stars', 'gold'),
    'sun': ('sun', 'gold'), 'tabs': ('list-details', 'green'), 'target': ('target-arrow', 'green'), 'thumbs': ('thumb-up', 'green'), 'tongue': ('wave-sine', 'green'),
    'trophy': ('trophy', 'gold'), 'warning': ('alert-triangle', 'gold'), 'wave': ('hand-stop', 'green'), 'writing': ('writing', 'green'),
    'quran': ('book', 'green'), 'library': ('books', 'green'), 'abc': ('alphabet-arabic', 'green'), 'home': ('home', 'green'), 'user': ('user-circle', 'green'),
    'quote': ('quote', 'gold'), 'zikr': ('pray', 'green'), 'tap': ('hand-click', 'green'), 'heart': ('heart', 'gold'),
    'play': ('player-play', 'green'), 'list': ('list-numbers', 'green'), 'juz': ('layout-grid', 'green'), 'download': ('download', 'green'), 'external': ('external-link', 'green'),
}


def fetch(name):
    r = subprocess.run(['curl', '-sL', '--max-time', '30', f'https://unpkg.com/@tabler/icons@3.24.0/icons/outline/{name}.svg'], capture_output=True, text=True)
    if '<svg' not in r.stdout:
        raise SystemExit('no icon: ' + name)
    return r.stdout


def main():
    os.makedirs(os.path.join(ROOT, 'assets', 'icons'), exist_ok=True)
    cache, out = {}, {}
    for key, (name, tone) in MAP.items():
        if name not in cache:
            svg = fetch(name)
            with open(os.path.join(ROOT, 'assets', 'icons', name + '.svg'), 'w') as f:
                f.write(svg)
            inner = re.search(r'<svg[^>]*>(.*)</svg>', svg, re.S).group(1)
            inner = re.sub(r'<path stroke="none" d="M0 0h24v24H0z" fill="none"\s*/>', '', inner)
            cache[name] = re.sub(r'\s+', ' ', inner).strip()
        out[key] = [cache[name], tone]
    with open(os.path.join(ROOT, 'js', 'icons.js'), 'w', encoding='utf-8') as f:
        f.write('/* Сгенерировано tools/icons.py. Иконки: Tabler Icons (MIT, tabler.io/icons). [svg-внутренности, тон значка] */\n')
        f.write('window.ICONS_SET=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('ok', len(out), 'icons,', len(cache), 'files')


if __name__ == '__main__':
    main()
