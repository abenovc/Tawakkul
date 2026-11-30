"""Озвучка 99 имён Аллаха нейроголосом Microsoft: audio/asma/01.m4a … 99.m4a

    python3 tools/asma_voice.py
"""
import asyncio, json, os, subprocess, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_voice import one  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


async def main():
    names = json.loads(subprocess.check_output(['node', '-e', 'global.window={};require(process.argv[1]);console.log(JSON.stringify(window.ASMA.map(x=>x[0])))', os.path.join(ROOT, 'js', 'data', 'asma.js')]))
    out = os.path.join(ROOT, 'audio', 'asma')
    os.makedirs(out, exist_ok=True)
    sem = asyncio.Semaphore(4)
    await asyncio.gather(*[one(sem, 'ar-SA-HamedNeural', n, '-25%', os.path.join(out, f'{i + 1:02d}.m4a')) for i, n in enumerate(names)])
    print('ok', len(os.listdir(out)))


if __name__ == '__main__':
    asyncio.run(main())
