import json, re, sys
S=sys.argv[1]; out=sys.argv[2]
d=json.load(open(S+'/quran_raw.json')); ru=json.load(open(S+'/ru.json'))
for s in d['surahs']+d['extra']:
    for v in s['verses']:
        for w in v['w']:
            w['ru']=ru.get(w['en']) or (print('нет перевода:', w['en']) or w['en']); del w['en']
            w['a']=w['a'].replace('wbw/','')
open(out,'w').write('window.QURAN='+json.dumps(d,ensure_ascii=False,separators=(',',':'))+';\n')
# letter examples
strip=lambda t: re.sub(r'[ً-ٰٟۖ-ۭـ]','',t).replace('ٱ','ا')
letters='ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي'.split()
for L in letters:
    c=[]
    for s in d['surahs']+d['extra']:
        for v in s['verses']:
            for i,w in enumerate(v['w']):
                b=strip(w['t'])
                core=b[2:] if b.startswith('ال') else b
                score = 0 if b.startswith(L) else (1 if core.startswith(L) else (2 if L in b else 9))
                if score<9: c.append((score,len(b),f"{v['k']}:{i+1}",w['t'],w['tr'],w['ru']))
    c=sorted(set(c))[:5]
    print(L, ' | '.join(f"{x[2]} {x[3]} {x[4]} ({x[5]})" for x in c))
