/* ============ Tawakkul — транскрипция огласованного арабского текста ============
   Казахская кириллица по правилам учебника Ғ. Тобашева: после «толстых» букв (خ ص ض ط ظ غ ق ح и ر) — «а», «ы»,
   после «тонких» — «ә», «и»; ع и хамза — апостроф, ه — «һ». Слитное чтение как в казахских изданиях:
   «бисмилләһир-рахманир-рахим», «раббил-'аләмин».
   Понимает обычную огласовку и знаки усманского письма (ٱ ٰ ۥ ۦ ۟ ۢ и др.).
   window.arTr(text) — казахская транскрипция; window.arTrLat(text) — латинская научная. */
(function () {
'use strict';
const STOPS = /[ۖ-ۜ۞۩۪-۬‌‍ۣۨ]/g;
const MARKS = 'ًٌٍَُِّْٰۭٓۡ۟۠ۢۥۦٕۧٔ';
const FA = 'َ', KA = 'ِ', DA = 'ُ', SU = 'ْ', SU2 = 'ۡ', SH = 'ّ', AN = 'ً', IN = 'ٍ', UN = 'ٌ', DAG = 'ٰ';
const ZERO = /[۟۠]/, SMALLM = /[ۭۢ]/;
const CONS = { 'ب':'b','ت':'t','ث':'th','ج':'j','ح':'ḥ','خ':'kh','د':'d','ذ':'dh','ر':'r','ز':'z','س':'s','ش':'sh','ص':'ṣ','ض':'ḍ','ط':'ṭ','ظ':'ẓ',
  'ع':'ʿ','غ':'gh','ف':'f','ق':'q','ك':'k','ل':'l','م':'m','ن':'n','ه':'h','و':'w','ي':'y','ة':'t','ء':'ʾ','أ':'ʾ','إ':'ʾ','ؤ':'ʾ','ئ':'ʾ' };
/* буквы-загадки в начале сур читаются по названиям */
const MUQ = { 'الٓمٓ':'алиф ләм мим', 'الٓمٓصٓ':'алиф ләм мим сад', 'الٓر':'алиф ләм ра', 'الٓمٓر':'алиф ләм мим ра', 'كٓهيعٓصٓ':'кәф һә йә \'айн сад', 'طه':'та һа',
  'طسٓمٓ':'та син мим', 'طسٓ':'та син', 'يسٓ':'йә син', 'صٓ':'сад', 'حمٓ':'ха мим', 'عٓسٓقٓ':'\'айн син қаф', 'قٓ':'қаф', 'نٓ':'нун', 'الم':'алиф ләм мим', 'يس':'йә син' };

function parse(w) {
  const out = [];
  for (const ch of w) {
    if (MARKS.includes(ch) && out.length) out[out.length - 1].m += ch;
    else out.push({ c: ch, m: '' });
  }
  return out;
}
const vow = m => m.includes(AN) ? 'an' : m.includes(IN) ? 'in' : m.includes(UN) ? 'un' : m.includes(FA) ? 'a' : m.includes(KA) ? 'i' : m.includes(DA) ? 'u' : m.includes(DAG) ? 'a' : '';
const isAlif = x => x && (x.c === 'ا' || x.c === 'ٱ');
const sukun = m => m.includes(SU) || m.includes(SU2);

/* фраза → список звуков: {c: согласная (лат. ключ) | '', v: гласная, long, dbl, split, sp (пробел перед), hy (дефис после), allah} */
function tokens(text) {
  text = text.replace(STOPS, '').trim();
  const words = text.split(/\s+/).filter(Boolean);
  const T = [];
  const last = () => T[T.length - 1];
  words.forEach((w, k) => {
    if (MUQ[w]) { T.push({ raw: MUQ[w], sp: k > 0 }); return; }
    const L = parse(w);
    let sp = k > 0, splitNext = false;
    const push = t => { t.sp = sp; sp = false; if (splitNext && t.c) { t.split = true; splitNext = false; } T.push(t); return t; };
    const allahAt = j => L[j] && L[j].c === 'ل' && !vow(L[j].m) && L[j + 1] && L[j + 1].c === 'ل' && L[j + 1].m.includes(SH) && L[j + 2] && L[j + 2].c === 'ه' && (!L[j + 3] || (L[j + 3].c === 'م' && !L[j + 4]));
    const waslAt = j => isAlif(L[j]) && !vow(L[j].m) && !L[j].m.includes('\u0653') && L[j + 1] && (L[j].c === 'ٱ' || sukun(L[j + 1].m) || L[j + 1].m.includes(SH) || (L[j + 1].c === 'ل' && !vow(L[j + 1].m) && L[j + 2]));
    for (let i = 0; i < L.length; i++) {
      const { c, m } = L[i], nx = L[i + 1];
      if (ZERO.test(m)) continue; // буква с «круглым нулём» не читается
      if (c === 'ـ') { // татвиль — подставка для хамзы или малого алифа
        if (m.includes('\u0654')) {
          const t = push({ c: 'ʾ', v: vow(m) });
          if (nx && !vow(nx.m) && ((t.v === 'u' && nx.c === 'و') || (t.v === 'i' && nx.c === 'ي') || (t.v === 'a' && nx.c === 'ا'))) { t.long = true; i++; }
        }
        else if (m.includes(DAG) && last()) { last().v = last().v || 'a'; last().long = true; }
        continue;
      }
      // و/ي/ى с малым алифом (صَلَوٰة, زَكَوٰة) читаются как долгое «а»
      if ('وىي'.includes(c) && m.includes(DAG) && !m.replace(DAG, '').trim() && last()) { last().v = last().v || 'a'; last().long = true; continue; }
      // союз و/ف + хамза: «уә иййәкә»
      if (i === 1 && 'أإ'.includes(c) && 'وف'.includes(L[0].c)) { sp = true; push({ c: '', v: vow(m) }); continue; }
      if (isAlif(L[i]) && i === 0) {
        if (vow(m) && c === 'ا' && !(vow(m) === 'a' && nx && nx.c === 'ل' && !vow(nx.m) && L[2])) { push({ c: '', v: vow(m) }); continue; }
        if (k > 0) sp = false; // хамза-васль: слитно с предыдущим словом
        if (allahAt(1)) { if (k === 0) push({ c: '', v: 'a' }); push({ c: 'l', v: 'a', long: true, dbl: true, allah: true }); push({ c: 'h', v: vow(L[3].m) }); if (L[4]) push({ c: 'm', v: vow(L[4].m), dbl: L[4].m.includes(SH) }); i = L[4] ? 4 : 3; continue; }
        if (nx && nx.c === 'ل' && !vow(nx.m) && L[2]) { // артикль
          if (k === 0) push({ c: '', v: 'a' });
          if (sukun(nx.m) || !L[2].m.includes(SH)) push({ c: 'l', v: '' }).hy = true;
          else splitNext = true; // солнечная буква: «әр-рахман»
          i = 1; continue;
        }
        if (k === 0) push({ c: '', v: nx && nx.c === 'ل' ? 'a' : (L[2] && L[2].m.includes(DA) ? 'u' : 'i') });
        if (nx && nx.m.includes(SH)) splitNext = true;
        continue;
      }
      if (c === 'آ') { const p = last(); if (i > 0 && p && p.v === 'a' && !p.long) { p.long = true; continue; } push({ c: i === 0 ? '' : 'ʾ', v: 'a', long: true }); continue; }
      if ((isAlif(L[i]) && allahAt(i + 1)) || (c === 'ل' && i > 0 && allahAt(i))) { // «Аллах» после предлога
        const s = isAlif(L[i]) ? i + 1 : i;
        push({ c: 'l', v: 'a', long: true, dbl: true, allah: true }); push({ c: 'h', v: vow(L[s + 2].m) }); i = s + 2; continue;
      }
      if (isAlif(L[i])) {
        if (waslAt(i)) {
          if (nx.c === 'ل' && !vow(nx.m) && L[i + 2]) { // артикль после предлога: وَٱلشَّمْسِ, بِٱلْحَقِّ
            if (sukun(nx.m) || !L[i + 2].m.includes(SH)) push({ c: 'l', v: '' }).hy = true; else splitNext = true;
            i++; continue;
          }
          if (nx.m.includes(SH)) splitNext = true;
          continue;
        }
        const p = last();
        if (c === 'ا' && !vow(m) && p && p.v === 'a' && !p.long) { p.long = true; continue; }
        if (vow(m)) push({ c: 'ʾ', v: vow(m) });
        continue;
      }
      if (c === 'ى') {
        const p = last();
        if (vow(m) && !m.includes(DAG)) { push({ c: 'y', v: vow(m), dbl: m.includes(SH) }); continue; }
        if (p && p.v !== 'an' && (p.v === 'a' || m.includes(DAG))) { p.v = p.v || 'a'; p.long = true; }
        continue;
      }
      let key = CONS[c];
      if (key === undefined) continue;
      if (m.includes('ٔ') || m.includes('ٕ')) key = 'ʾ';
      if ('أإؤئء'.includes(c) && i === 0) key = '';
      const v = vow(m), dbl = m.includes(SH);
      // согласная без огласовки и сукуна перед буквой с шаддой уподобляется ей (идгам)
      if (!v && !sukun(m) && !dbl && nx && nx.m.includes(SH) && !SMALLM.test(m) && key) continue;
      if (c === 'ن' && SMALLM.test(m) && !v) key = 'm'; // икляб
      const t = push({ c: key, v, dbl });
      if (SMALLM.test(m) && v.length === 2) t.mTan = true;
      if (m.includes(DAG) && v) t.long = true;
      if (m.includes('ۥ')) { t.v = t.v || 'u'; t.long = true; }
      if (m.includes('ۦ') || m.includes('ۧ')) { t.v = t.v || 'i'; t.long = true; }
      if (nx && !vow(nx.m) && !nx.m.includes(SH) && !ZERO.test(nx.m) && !SMALLM.test(nx.m)) {
        if (v === 'a' && (nx.c === 'ا' || nx.c === 'ى') && !waslAt(i + 1)) { t.long = true; i++; }
        else if (v === 'i' && nx.c === 'ي') { t.long = true; i++; }
        else if (v === 'u' && nx.c === 'و') { t.long = true; i++; if (isAlif(L[i + 1]) && !L[i + 2]) i++; }
      }
      if (v === 'an' && nx && (nx.c === 'ا' || nx.c === 'ى') && !L[i + 2]) i++;
    }
  });
  // танвин и нун перед словом, начинающимся с шадды, — слитно: «мир-раббиһим»
  for (let j = 1; j < T.length; j++) {
    const t = T[j], p = T[j - 1];
    if (!t.sp || !t.dbl || !t.c || p.raw) continue;
    if (/^(an|in|un)$/.test(p.v)) { p.v = p.v[0]; t.sp = false; t.split = true; t.dbl = false; }
    else if (p.c === 'n' && !p.v) { T.splice(j - 1, 1); j--; T[j].sp = p.sp; T[j].split = true; T[j].dbl = false; T[j].sp = false; }
  }
  return T;
}

/* ---------- казахская кириллица ---------- */
const KZ = { b:'б', t:'т', th:'с', j:'ж', 'ḥ':'х', kh:'х', d:'д', dh:'з', r:'р', z:'з', s:'с', sh:'ш', 'ṣ':'с', 'ḍ':'д', 'ṭ':'т', 'ẓ':'з', 'ʿ':'\'', gh:'ғ', f:'ф', q:'қ', k:'к', l:'л', m:'м', n:'н', h:'һ', w:'у', y:'й', 'ʾ':'\'' };
const HEAVY = new Set(['kh', 'ṣ', 'ḍ', 'ṭ', 'ẓ', 'gh', 'q', 'ḥ']);
const HEAVY7 = new Set(['kh', 'ṣ', 'ḍ', 'ṭ', 'ẓ', 'gh', 'q']);
const heavyTok = t => t && (HEAVY.has(t.c) || (t.c === 'r' && !/^i/.test(t.v || '')));
function kz(text) {
  const T = tokens(text); let s = '', prevV = '';
  T.forEach((t, i) => {
    if (t.sp) s += ' ';
    if (t.raw) { s += t.raw; prevV = 'a'; return; }
    let c = KZ[t.c] || '';
    const pt = T[i - 1];
    let heavy = heavyTok(t) || (t.allah && !/^i/.test(prevV)) || (pt && !pt.v && !pt.sp && !t.sp && heavyTok(pt) && t.c !== 'y');
    if (!t.c) heavy = !!(T[i + 1] && T[i + 1].allah);
    const v = t.v || '';
    let vo = v[0] === 'a' ? (heavy ? 'а' : 'ә') : v[0] === 'i' ? (HEAVY7.has(t.c) ? 'ы' : 'и') : v[0] === 'u' ? 'у' : '';
    if (t.c === 'y' && !t.dbl && !t.split && vo) { c = ''; vo = vo === 'у' ? 'ю' : vo === 'и' ? 'йи' : 'я'; }
    if (t.c === 'ʾ' && /-$/.test(s)) c = '';
    if (t.split) c = c + '-' + c; else if (t.dbl) c = c + c;
    s += c + vo + (v.length === 2 ? (t.mTan && i < T.length - 1 ? 'м' : 'н') : '') + (t.hy ? '-' : '');
    if (v) prevV = v;
  });
  s = s.replace(/''+/g, '\'').replace(/\s+/g, ' ').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/* ---------- латинская научная ---------- */
function lat(text) {
  const T = tokens(text); let s = '';
  const LONG = { a: 'ā', i: 'ī', u: 'ū' };
  T.forEach(t => {
    if (t.sp) s += ' ';
    if (t.raw) { s += t.raw; return; }
    let c = t.c || '';
    if (t.split) c = c + '-' + c; else if (t.dbl) c = c + c;
    const v = t.v || '';
    s += c + (v.length === 2 ? v[0] + (t.mTan ? 'm' : 'n') : t.long && v ? LONG[v] : v) + (t.hy ? '-' : '');
  });
  return s.replace(/\s+/g, ' ').trim();
}

/* знаки препинания (، .) разделяют фразы: каждая читается с начала */
const byPhrase = f => text => text.split(/\s*[،.؛۝\u0660-\u0669]+\s*/).filter(x => x.trim()).map((x, i) => { const r = f(x); return i && !/^Алла/.test(r) ? r.charAt(0).toLowerCase() + r.slice(1) : r; }).join(', ')
  .replace(/ууу/g, 'уу');
window.arTr = byPhrase(kz);
window.arTrLat = byPhrase(lat);
})();
