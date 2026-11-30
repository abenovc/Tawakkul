import json, urllib.request, re, sys
out = sys.argv[1]
import subprocess
def get(u):
    return json.loads(subprocess.run(['curl','-s',u],capture_output=True).stdout)
def _old(u):
    with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent':'quran-study-builder'})) as r: return json.load(r)
def clean_tr(t):
    t = re.sub(r'<sup.*?</sup>', '', t); return re.sub(r'<[^>]+>', '', t).strip()
def words(v):
    # ВАЖНО: audio_url из API сдвинут в аятах со знаками остановки (ۖ ۚ считаются там отдельными словами),
    # а файлы на audio.qurancdn.com пронумерованы по позиции слова. Поэтому имя файла строим по позиции.
    res=[]
    sn, an = map(int, v['verse_key'].split(':'))
    for w in v['words']:
        if w['char_type_name']!='word': continue
        res.append({'t':w['text_uthmani'],'tj':w['text_uthmani_tajweed'],'tr':w['transliteration']['text'],'en':w['translation']['text'],'a':f"{sn:03d}_{an:03d}_{len(res)+1:03d}.mp3"})
    return res
surahs=[1,103,104,105,106,107,108,109,110,111,112,113,114]
data={'surahs':[], 'extra':[]}
for n in surahs:
    ch=get(f'https://api.quran.com/api/v4/chapters/{n}?language=ru')['chapter']
    vs=get(f'https://api.quran.com/api/v4/verses/by_chapter/{n}?words=true&word_fields=text_uthmani,text_uthmani_tajweed&translations=45&per_page=50')['verses']
    data['surahs'].append({'n':n,'name':ch['name_simple'],'ar':ch['name_arabic'],'ru':ch['translated_name']['name'],'place':ch['revelation_place'],'bism':ch['bismillah_pre'],
      'verses':[{'k':v['verse_key'],'n':v['verse_number'],'ru':clean_tr(v['translations'][0]['text']),'w':words(v)} for v in vs]})
    print(n, ch['name_simple'], len(vs))
v=get('https://api.quran.com/api/v4/verses/by_key/2:255?words=true&word_fields=text_uthmani,text_uthmani_tajweed&translations=45')['verse']
data['extra'].append({'n':2,'name':'Ayat al-Kursi','ar':'آية الكرسي','ru':'Аят аль-Курси (2:255)','place':'madinah','bism':False,'verses':[{'k':v['verse_key'],'n':255,'ru':clean_tr(v['translations'][0]['text']),'w':words(v)}]})
json.dump(data, open(out,'w'), ensure_ascii=False)
