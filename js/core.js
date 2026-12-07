/* ============ Tawakkul — ядро ============ */
(function () {
'use strict';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.random() * a.length | 0];
const sample = (a, n) => shuffle(a).slice(0, n);
const toArabicNum = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const plural = (n, one, few, many) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? one : (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? few : many); };

/* ---------- storage ---------- */
const NS = 'tawakkul.';
// перенос данных со старого названия (Тартиль)
try { ['settings', 'progress'].forEach(k => { if (!localStorage.getItem(NS + k) && localStorage.getItem('tartil.' + k)) localStorage.setItem(NS + k, localStorage.getItem('tartil.' + k)); }); } catch (e) {}
const store = {
  get(k, d) { try { const v = localStorage.getItem(NS + k); return v ? Object.assign(Array.isArray(d) ? [] : {}, d, JSON.parse(v)) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(NS + k, JSON.stringify(v)); } catch (e) {} },
  clear(k) { try { localStorage.removeItem(NS + k); localStorage.removeItem('tartil.' + k); } catch (e) {} }
};
const S = store.get('settings', { theme: 'auto', scale: 1, reciter: 'Husary_128kbps', tr: true, wbw: true, ru: true, tj: true, rate: 1, voice: 'hamed', goal: 10, view: 'ayah' });
const P = store.get('progress', { lessons: {}, letters: {}, xp: 0, days: [], quiz: {}, cards: {}, last: null, time: {}, surahs: {}, bm: [] });
['time', 'surahs'].forEach(k => { if (!P[k] || Array.isArray(P[k])) P[k] = {}; });
if (!Array.isArray(P.bm)) P.bm = [];
const saveS = () => store.set('settings', S);
const saveP = () => { store.set('progress', P); updateChips(); };

const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
function touchDay() { const t = today(); if (!P.days.includes(t)) { P.days.push(t); if (P.days.length > 400) P.days.shift(); } }
function streak() {
  const set = new Set(P.days); let n = 0; const d = new Date();
  if (!set.has(today())) d.setDate(d.getDate() - 1);
  for (;;) { const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); if (set.has(k)) { n++; d.setDate(d.getDate() - 1); } else break; }
  return n;
}
function addXP(n) { P.xp += n; touchDay(); saveP(); }
function updateChips() {
  const x = $('#xp-chip'), s = $('#streak-chip');
  if (x) x.innerHTML = stk('gem', 'xs') + '<span>' + P.xp + '</span>';
  if (s) s.innerHTML = stk('fire', 'xs') + '<span>' + streak() + '</span>' + goalRing();
  $$('[data-goal]').forEach(e => { e.innerHTML = goalPillIn(e.dataset.goal); });
}
function toast(msg, sticker) {
  $$('.toast').forEach(t => t.remove());
  const t = document.createElement('div'); t.className = 'toast';
  t.innerHTML = (sticker ? stk(sticker, 'xs') : '') + '<span>' + esc(msg) + '</span>'; document.body.appendChild(t);
  setTimeout(() => t.classList.add('out'), 2300); setTimeout(() => t.remove(), 2700);
}

/* ---------- стикеры и иконки ---------- */
/* Значок: линейная иконка (Tabler Icons) в восьмиконечной звезде — той же форме, что у логотипа.
   Размер xs и иконки меню — без звезды, только линия. */
const ICSET = window.ICONS_SET || {};
function stk(name, cls = '') {
  const d = ICSET[name] || ICSET.book || ['', 'green'];
  const plain = /\b(xs|nav-stk|plain)\b/.test(cls);
  const g = '<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + d[0] + '</g>';
  return '<span class="stk ' + cls + ' t-' + d[1] + (plain ? ' plain' : ' bdg') + '" aria-hidden="true">' + (plain
    ? '<svg viewBox="0 0 24 24">' + g + '</svg>'
    : '<svg viewBox="0 0 48 48"><g class="bd"><rect x="9.5" y="9.5" width="29" height="29" rx="6.5"/><rect x="9.5" y="9.5" width="29" height="29" rx="6.5" transform="rotate(45 24 24)"/></g><g transform="translate(11 11) scale(1.0833)">' + g + '</g></svg>') + '</span>';
}
function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
}
const ICONS = {
  play: '<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor" stroke="none"/>',
  stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2.5" fill="currentColor" stroke="none"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  words: '<path d="M4 7h7M4 12h11M4 17h5"/><path d="M17 14v6l4-3z" fill="currentColor"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  bookmark: '<path d="M6 3.5h12v17l-6-4-6 4z"/>',
  bookmarked: '<path d="M6 3.5h12v17l-6-4-6 4z" fill="currentColor"/>',
  sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  book: '<path d="M3 5.5C5.5 4 8.5 4 12 6c3.5-2 6.5-2 9-.5v13c-2.5-1.5-5.5-1.5-9 .5-3.5-2-6.5-2-9-.5z"/><path d="M12 6v13"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>'
};
const ic = (n, cls = '') => '<svg class="ic ' + cls + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[n] + '</svg>';

/* ---------- учёт времени: общее, чтение Корана, чтение книг ---------- */
let lastAct = Date.now();
['pointerdown', 'keydown', 'scroll', 'touchstart', 'wheel'].forEach(ev => addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true }));
addEventListener('blur', () => { lastAct = Date.now(); }); // фокус ушёл в читалку PDF
['qtime', 'btime'].forEach(k => { if (!P[k] || Array.isArray(P[k])) P[k] = {}; });
if (!S.qgoal) S.qgoal = 10;
if (!S.bgoal) S.bgoal = 15;
const TIMERS = { all: ['time', 'goal', 'Цель дня'], q: ['qtime', 'qgoal', 'Цель по Корану'], b: ['btime', 'bgoal', 'Цель по книгам'] };
const minutesOf = kind => Math.floor((P[TIMERS[kind][0]][today()] || 0) / 60);
const minutesToday = () => minutesOf('all');
const goalOf = kind => S[TIMERS[kind][1]] || 10;
const timeKind = () => { const h = location.hash; return /^#\/(quran|mushaf|read|hifz)/.test(h) ? 'q' : /^#\/book\//.test(h) ? 'b' : ''; };
function ringSvg(pct, cls = 'ring') {
  const c = 2 * Math.PI * 8; pct = Math.min(1, pct);
  return '<svg class="' + cls + '" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8"/><circle cx="10" cy="10" r="8" class="on"' + (pct > 0 ? '' : ' opacity="0"') + ' stroke-dasharray="' + (pct * c).toFixed(1) + ' ' + c.toFixed(1) + '"/></svg>';
}
const goalRing = () => ringSvg(minutesToday() / (S.goal || 10));
/* значок цели на страницах Корана и книг */
const goalPillIn = kind => ringSvg(minutesOf(kind) / goalOf(kind)) + '<span>' + (kind === 'q' ? 'Коран' : 'Книги') + ' сегодня: <b>' + minutesOf(kind) + '</b> / ' + goalOf(kind) + ' мин</span>';
const goalPill = kind => '<a class="goal-pill" data-goal="' + kind + '" href="#/progress" title="' + TIMERS[kind][2] + '">' + goalPillIn(kind) + '</a>';
setInterval(() => {
  const kind = timeKind();
  const playing = Sound.el && !Sound.el.paused;
  const idle = kind === 'b' ? 300000 : 90000; // книгу читают дольше, не касаясь страницы
  if (kind === 'b' && document.activeElement && document.activeElement.tagName === 'IFRAME') lastAct = Date.now();
  if (document.visibilityState !== 'visible' || (!playing && Date.now() - lastAct > idle)) return;
  const t = today();
  const tick = k => {
    const [key, gk, label] = TIMERS[k], before = minutesOf(k);
    P[key][t] = (P[key][t] || 0) + 15;
    const days = Object.keys(P[key]).sort(); while (days.length > 400) delete P[key][days.shift()];
    if (before < S[gk] && minutesOf(k) >= S[gk]) toast(label + ' выполнена — ' + S[gk] + ' мин. Машааллах!', 'trophy');
    return minutesOf(k) !== before;
  };
  let changed = tick('all'); touchDay();
  if (kind) changed = tick(kind) || changed;
  store.set('progress', P);
  if (changed) updateChips();
}, 15000);

/* ---------- theme & scale ---------- */
function applyTheme() {
  const dark = S.theme === 'dark' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.documentElement.style.setProperty('--ar-scale', S.scale);
  const b = $('#theme-btn'); if (b) b.innerHTML = ic(dark ? 'sun' : 'moon');
  /* фон: обычный, узор или фотография (assets/bg) */
  const bg = S.bg || 'plain', root = document.documentElement;
  root.dataset.bg = bg === 'plain' || bg === 'pattern' ? bg : 'photo';
  let layer = document.getElementById('bg-layer');
  if (!layer && document.body) { layer = document.createElement('div'); layer.id = 'bg-layer'; layer.innerHTML = '<i></i><b></b>'; document.body.prepend(layer); }
  const bgi = (window.BACKGROUNDS || []).find(x => x.id === bg);
  if (layer) layer.firstChild.style.backgroundImage = root.dataset.bg === 'photo' ? `url("assets/bg/${bg}.${bgi && bgi.art ? 'svg' : 'jpg'}")` : 'none';
  root.classList.toggle('bg-art', !!(bgi && bgi.art));
}
/* выбор фона: общий компонент для настроек и страницы «Ещё» */
function bgPicker() {
  const B = window.BACKGROUNDS || [];
  const cell = ([id, n, img]) => `<button class="bgp ${(S.bg || 'plain') === id ? 'on' : ''} bgp-${id}" data-bg="${id}" title="${esc(n)}">${img ? `<img src="${img}" alt="" loading="lazy">` : '<span></span>'}<b>${esc(n)}</b></button>`;
  return `<div class="set-l" style="margin-top:4px">Обычные</div><div class="bg-pick">${[['plain', 'Обычный', ''], ['pattern', 'Узор', '']].map(cell).join('')}</div>
    <div class="set-l" style="margin-top:12px">Рисованные</div><div class="bg-pick">${B.filter(b => b.art).map(b => cell([b.id, b.title, `assets/bg/${b.id}-thumb.jpg`])).join('')}</div>
    <div class="set-l" style="margin-top:12px">Фотографии</div><div class="bg-pick">${B.filter(b => !b.art).map(b => cell([b.id, b.title, `assets/bg/${b.id}-thumb.jpg`])).join('')}</div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('button.bgp[data-bg]'); if (!b) return; // только кнопки выбора (у <html> тоже есть data-bg)
  S.bg = b.dataset.bg; saveS(); applyTheme();
  $$('button.bgp[data-bg]').forEach(x => x.classList.toggle('on', x.dataset.bg === S.bg));
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);

/* ---------- data indexes ---------- */
const Q = window.QURAN;
const ALL_SURAHS = Q.surahs.concat(Q.extra);
const WORDS = {};
ALL_SURAHS.forEach(s => s.verses.forEach(v => v.w.forEach((w, i) => { WORDS[v.k + ':' + (i + 1)] = Object.assign({ key: v.k + ':' + (i + 1), vk: v.k, i }, w); })));
const WORD_KEYS = Object.keys(WORDS);
const LBY = {}; window.LETTERS.forEach((l, i) => { l.i = i; l.joins = l.joins !== false; LBY[l.id] = l; });

const RECITERS = [
  ['Husary_128kbps', 'Махмуд Халиль аль-Хусари'],
  ['Husary_Muallim_128kbps', 'Аль-Хусари — учебное (медленно)'],
  ['Minshawy_Teacher_128kbps', 'Аль-Минщави — учебное (с повтором)'],
  ['Minshawy_Murattal_128kbps', 'Мухаммад Сиддик аль-Минщави'],
  ['Abdul_Basit_Murattal_192kbps', 'Абдуль-Басит Абдус-Самад'],
  ['Alafasy_128kbps', 'Мишари Рашид аль-Афаси'],
  ['Maher_AlMuaiqly_64kbps', 'Махер аль-Муайкли']
];
const pad3 = n => String(n).padStart(3, '0');
const URL = {
  letter: (id, k) => 'audio/letters/' + (S.voice === 'zariyah' ? 'zariyah' : 'hamed') + '/' + id + '_' + k + '.m4a',
  native: id => 'audio/native/' + id + '.m4a',
  wbw: (s, a, w) => 'https://audio.qurancdn.com/wbw/' + pad3(s) + '_' + pad3(a) + '_' + pad3(w) + '.mp3',
  word: f => 'https://audio.qurancdn.com/wbw/' + f,
  ayah: (s, a, r) => 'https://everyayah.com/data/' + (r || S.reciter) + '/' + pad3(s) + pad3(a) + '.mp3'
};

/* ---------- audio ---------- */
const Sound = {
  el: new Audio(), btn: null, seq: 0,
  play(src, btn, opts = {}) {
    this.stop();
    const my = ++this.seq;
    this.el = new Audio(src);
    this.el.playbackRate = opts.rate || 1;
    this.btn = btn || null;
    if (this.btn) this.btn.classList.add('playing');
    return new Promise(res => {
      const done = ok => { if (this.btn && my === this.seq) this.btn.classList.remove('playing'); res(ok && my === this.seq); };
      this.el.onended = () => done(true);
      this.el.onerror = () => {
        if (opts.fallbackSrc && my === this.seq) { const fb = opts.fallbackSrc; opts.fallbackSrc = ''; this.el.src = fb; this.el.play().catch(() => done(false)); return; }
        if (opts.fallback) speak(opts.fallback).then(() => done(true)); else { toast('Не удалось загрузить аудио — проверьте интернет'); done(false); } };
      this.el.play().catch(() => done(false));
    });
  },
  stop() { this.seq++; try { this.el.pause(); } catch (e) {} if (this.btn) this.btn.classList.remove('playing'); this.btn = null; if (window.speechSynthesis) speechSynthesis.cancel(); }
};
function speak(text) {
  return new Promise(res => {
    if (!window.speechSynthesis) return res();
    const u = new SpeechSynthesisUtterance(text); u.lang = 'ar-SA'; u.rate = .75;
    const v = speechSynthesis.getVoices().find(v => v.lang && v.lang.startsWith('ar')); if (v) u.voice = v;
    u.onend = res; u.onerror = res; speechSynthesis.speak(u);
  });
}

/* ---------- arabic helpers ---------- */
const DIAC = /[ً-ٰٟۖ-ۭـ]/g;
const strip = t => t.replace(DIAC, '').replace(/[ٱأإآ]/g, 'ا').replace('ى', 'ي');
const TATWEEL = 'ـ';
function forms(l) {
  const c = l.c;
  if (l.id === 'alif') return { iso: 'ا', ini: 'ا', med: 'ـا', fin: 'ـا' };
  if (!l.joins) return { iso: c, ini: c, med: TATWEEL + c, fin: TATWEEL + c };
  return { iso: c, ini: c + TATWEEL, med: TATWEEL + c + TATWEEL, fin: TATWEEL + c };
}
const ALIF_SYL = { a: 'أَ', i: 'إِ', u: 'أُ', s: 'أَأْ', aa: 'آ', ii: 'إِي', uu: 'أُو', an: 'أً', in: 'إٍ', un: 'أٌ' };
function syl(l, k) {
  if (l.id === 'alif') return ALIF_SYL[k];
  const v = window.VOWELS.find(v => v.key === k);
  if (k === 's') return 'أَ' + l.c + 'ْ';
  if (k === 'an') return l.c + 'ًا';
  return l.c + v.mark;
}
function sylTr(l, k) {
  const base = l.id === 'alif' ? 'ʾ' : l.tr.split(' ')[0];
  if (k === 's') return 'a' + base;
  const v = window.VOWELS.find(v => v.key === k); return base + v.tr;
}
const LETTER_MATCH = { alif: 'اأإآٱء', ya: 'يى', ha2: 'هة', ta: 'تة' };
function hlWord(t, l) {
  const set = LETTER_MATCH[l.id] || l.c;
  let out = '', i = 0;
  while (i < t.length) {
    const ch = t[i];
    if (set.includes(ch)) {
      let j = i + 1; while (j < t.length && /[ً-ٰٟۖ-ۭ]/.test(t[j])) j++;
      out += '<span class="hl">' + esc(t.slice(i, j)) + '</span>'; i = j;
    } else { out += esc(ch); i++; }
  }
  return out;
}
/* Разметка таджвида: огласовки не должны отрываться от своей буквы на границе цвета —
   иначе браузер рисует их отдельно и буквы «разъезжаются». Огласовки после закрывающего тега
   переносим внутрь, а стоящие в начале цветного фрагмента — к своей букве перед ним;
   если во фрагменте остались только знаки, окрашиваем всю букву. */
const TJM = 'ً-ٰٟۖ-ۭ';
const RE_TAIL = new RegExp('</(b|span)>([' + TJM + ']+)', 'g');
const RE_HEAD = new RegExp('(<(?:b|span) [^>]*>)([' + TJM + ']+)', 'g');
const RE_EMPTY = new RegExp('([^<>' + TJM + '\\s][' + TJM + ']*)<((?:b|span) [^>]*)></(b|span)>', 'g');
function tjFix(h) {
  for (let k = 0; k < 3; k++) h = h.replace(RE_TAIL, '$2</$1>').replace(RE_HEAD, '$2$1');
  return h.replace(RE_EMPTY, '<$2>$1</$3>').replace(/<(b|span) [^>]*><\/(b|span)>/g, '');
}
const tjHtml = tj => tjFix(tj.replace(/<rule class=custom[\w-]*>(.*?)<\/rule>/g, '$1')
  .replace(/<rule class=([\w-]+)>/g, '<span class="tj tj-$1">').replace(/<\/rule>/g, '</span>'));
const TJ_KEY = [['madd2', 'Мадд 2 — табиғи'], ['madd246', 'Мадд 2·4·6 — при остановке'], ['madd45', 'Мадд 4–5 — муттасиль, мунфасиль'], ['madd6', 'Мадд 6 — лязим'],
  ['ghunnah', 'Гунна'], ['ikhfa', 'Ихфа'], ['idghaam', 'Идгам с гунной'], ['idghaam-no', 'Идгам без гунны'], ['iqlab', 'Икляб'], ['qalqalah', 'Калькаля'], ['silent', 'Не читается']];
const tjLegend = () => TJ_KEY.map(([k, n]) => `<span><i style="background:var(--tw-${k})"></i>${n}</span>`).join('');

/* ---------- components ---------- */
function wordHtml(key, o = {}) {
  const w = WORDS[key]; if (!w) return '';
  let ar;
  if (o.hlLetter) ar = hlWord(w.t, o.hlLetter);
  else ar = (o.tj ?? S.tj) ? tjHtml(w.tj) : esc(w.t);
  return '<button class="qword' + (o.big ? ' big' : '') + (o.reveal ? ' hidden-tr' : '') + '" data-w="' + key + '" title="Нажмите, чтобы послушать">' +
    '<span class="qa q">' + ar + '</span>' +
    (o.noTr ? '' : '<span class="qt">' + esc(window.arTr ? window.arTr(w.t) : (w.tr || '')) + '</span><span class="qr">' + esc(w.ru) + '</span>') +
    (o.showKey ? '<span class="qk">' + w.vk + '</span>' : '') + '</button>';
}
function phraseHtml(key, o = {}) {
  const w = WORDS[key]; if (!w) return '';
  const [s, v, i] = key.split(':'); const next = s + ':' + v + ':' + (+i + 1);
  if (!WORDS[next]) return wordHtml(key, o);
  return '<span class="phrase" data-phrase="' + key + ',' + next + '">' + wordHtml(key, o) + wordHtml(next, o) + '</span>';
}
function sylCell(l, k) {
  return '<button class="scell" data-snd="' + l.id + '_' + k + '" title="' + esc(l.name) + '"><span class="sa">' + syl(l, k) + '</span><span class="st">' + sylTr(l, k) + '</span></button>';
}
function sylTable(ids, cols) {
  const V = window.VOWELS.filter(v => cols.includes(v.key)).sort((a, b) => cols.indexOf(a.key) - cols.indexOf(b.key));
  let h = '<div class="syll-wrap"><table class="syll"><thead><tr><th></th>' + V.map(v => '<th><span class="mk">ـ' + v.mark + '</span>' + v.name + '</th>').join('') + '</tr></thead><tbody>';
  ids.forEach(id => { const l = LBY[id]; h += '<tr><th class="rowh">' + l.c + '</th>' + V.map(v => '<td>' + sylCell(l, v.key) + '</td>').join('') + '</tr>'; });
  return h + '</tbody></table></div>';
}
function badges(l) {
  return '<div class="badges">' +
    (l.sun ? '<span class="badge sun">солнечная</span>' : '<span class="badge moon">лунная</span>') +
    (l.heavy ? '<span class="badge heavy">тяжёлая</span>' : '') +
    (l.qalqala ? '<span class="badge qal">калькаля</span>' : '') +
    (!l.joins ? '<span class="badge">не соединяется слева</span>' : '') + '</div>';
}

/* сообщение об ошибке в озвучке — новое обращение в репозитории проекта (личные данные не передаются) */
const reportUrl = what => 'https://github.com/abenovc/Tawakkul/issues/new?title=' + encodeURIComponent('Ошибка в звуке: ' + what.slice(0, 80)) +
  '&body=' + encodeURIComponent('Страница: ' + location.hash + '\nЧто звучит неправильно: ' + what + '\nКак должно быть: ');

/* ---------- название буквы: только проверенная запись (js/data/letter_names.js, проверка Whisper large-v3) ---------- */
function letterName(id, btn) {
  const src = (window.LETTER_NAMES || {})[id];
  if (src) return Sound.play(src.startsWith('wbw:') ? URL.word(src.slice(4) + '.mp3') : src, btn);
  toast('Для названия этой буквы нет проверенной записи — послушайте пример из Корана на странице буквы', 'warning');
  return Promise.resolve(true);
}

/* ---------- global click delegation ---------- */
document.addEventListener('click', async e => {
  const snd = e.target.closest('[data-snd]');
  if (snd) {
    e.preventDefault(); e.stopPropagation(); const [id, k] = snd.dataset.snd.split('_'); const l = LBY[id];
    // название буквы — запись живого носителя языка (Lingua Libre), синтезатор — запасной вариант
    if (k === 'name') letterName(id, snd);
    else Sound.play(URL.letter(id, k), snd, { fallback: k === 'name' ? l.ar : syl(l, k) });
    touchDay(); return;
  }
  const nat = e.target.closest('[data-native]');
  if (nat) { e.preventDefault(); e.stopPropagation(); Sound.play(URL.native(nat.dataset.native), nat); touchDay(); return; }
  const mq = e.target.closest('[data-muq]');
  if (mq) { e.preventDefault(); const [a, b, c] = mq.dataset.muq.split(':').map(Number); Sound.play(URL.wbw(a, b, c), mq); touchDay(); return; }
  const ph = e.target.closest('[data-phrase]');
  if (ph && !e.target.closest('.ayah-words')) {
    e.preventDefault(); const keys = ph.dataset.phrase.split(',');
    for (const k of keys) { const b = ph.querySelector('[data-w="' + k + '"]'); b.classList.remove('hidden-tr'); const ok = await Sound.play(URL.word(WORDS[k].a), b); if (!ok) break; }
    return;
  }
  const w = e.target.closest('[data-w]');
  if (w && !w.closest('.ayah-words')) { e.preventDefault(); w.classList.remove('hidden-tr'); Sound.play(URL.word(WORDS[w.dataset.w].a), w); touchDay(); return; }
});

/* ---------- router ---------- */
const routes = [];
const route = (re, fn) => routes.push([re, fn]);
function render() {
  Sound.stop();
  if (window.Reader) window.Reader.stop();
  const hash = location.hash.replace(/^#\/?/, '');
  const main = $('#app');
  for (const [re, fn] of routes) {
    const m = hash.match(re);
    if (m) {
      main.innerHTML = ''; main.className = 'fade-in';
      void main.offsetWidth;
      fn(main, ...m.slice(1));
      const sect = sectOf(location.hash);
      $$('.nav a, .bottomnav a').forEach(a => a.classList.toggle('active', a.dataset.r === sect));
      drawSubnav(sect, hash);
      const n = navLoad(); n.last = n.last || {}; n.last[sect] = location.hash || '#/'; navSave(n);
      restoreScroll();
      return;
    }
  }
  location.hash = '#/';
}
/* Возврат «назад» — на то же место страницы.
   Свой стек переходов: если новый адрес совпадает с предыдущим в стеке — это шаг назад, и прокрутка восстанавливается
   (несколько попыток, пока догружаются суры, страницы мусхафа и т. п.). Переход вперёд — страница открывается сверху. */
/* раздел меню, к которому относится адрес */
function sectOf(h) {
  const top = (h || '').replace(/^#\/?/, '').split('/')[0] || 'home', narrow = window.innerWidth < 960;
  return { letter: 'lessons', alphabet: 'lessons', tajweed: 'lessons', lesson: 'lessons', alippe: 'lessons', practice: 'lessons', 'study-today': 'home',
    read: 'quran', mushaf: 'quran', qpage: 'quran', hifz: 'quran', zikr: 'namaz', dua: 'namaz',
    book: 'more', books: 'more', names: 'more', calendar: 'more', achievements: 'more', progress: 'more', hadith: 'more', start: 'more' }[top] || top;
}
/* Четыре раздела-«подпроекта» и их подразделы: строка вкладок сверху страницы.
   Показывается только на главных страницах подразделов; во вложенных (урок, сура, страница) — кнопка «назад». */
const SUBNAV = {
  lessons: [['#/lessons', 'Уроки', 'books', /^(lessons|alippe)$/], ['#/alphabet', 'Алфавит', 'abc', /^alphabet(\/\w+)?$/], ['#/tajweed', 'Таджвид', 'palette', /^tajweed$/], ['#/practice', 'Тренажёры', 'target', /^practice$/]],
  quran: [['#/quran', 'Суры', 'quran', /^quran(\/(juz|learn))?$/], ['#/quran/pages', 'Страницы', 'book', /^quran\/pages$/], ['#/hifz', 'Заучивание', 'brain', /^hifz(\/all)?$/]],
  namaz: [['#/namaz', 'Время', 'mosque', /^namaz(\/month)?$/], ['#/zikr', 'Азкары', 'zikr', /^zikr(\/(morning|evening))?$/], ['#/dua', 'Дуа', 'pray', /^dua(\/\w+)?$/], ['#/zikr/tasbih', 'Тасбих', 'tap', /^zikr\/tasbih$/]],
  more: [['#/hadith', 'Хадисы', 'quote', /^hadith(\/\d+)?$/], ['#/names', '99 имён', 'starcrescent', /^names(\/\w+)?$/], ['#/books', 'Книги', 'library', /^books$/], ['#/calendar', 'Календарь', 'night', /^calendar(\/-?\d+)?$/]]
};
function drawSubnav(sect, hash) {
  const wrap = $('#subnav-wrap'); if (!wrap) return;
  const items = SUBNAV[sect] || [], cur = items.find(it => it[3].test(hash));
  wrap.hidden = !cur; document.body.classList.toggle('has-sub', !!cur);
  if (cur) $('#subnav').innerHTML = items.map(it => `<a href="${it[0]}" class="${it === cur ? 'on' : ''}">${stk(it[2], 'xs')}<span>${it[1]}</span></a>`).join('');
}
/* Разделы меню запоминают, где вы были: вернулись в раздел — та же страница на том же месте.
   Повторное нажатие на раздел, в котором вы уже находитесь, ведёт в его начало. */
let restoreNext = false;
document.addEventListener('click', e => {
  const a = e.target.closest('.nav a[data-r], .bottomnav a[data-r]'); if (!a || e.metaKey || e.ctrlKey) return;
  const target = a.dataset.r, here = sectOf(location.hash);
  if (target === here) return; // уже в разделе — обычный переход в начало
  const last = (navLoad().last || {})[target];
  if (!last) return;
  e.preventDefault(); restoreNext = true;
  if (last === location.hash) { restoreNext = false; return; }
  location.hash = last;
});
const navKey = 'tawakkul.nav';
const navLoad = () => { try { return JSON.parse(sessionStorage.getItem(navKey)) || { stack: [], pos: {} }; } catch (e) { return { stack: [], pos: {} }; } };
const navSave = n => { try { sessionStorage.setItem(navKey, JSON.stringify(n)); } catch (e) {} };
let navBack = false;
try { history.scrollRestoration = 'manual'; } catch (e) {}
const curPos = {};
let posHash = location.hash || '#/', restoring = false;
addEventListener('scroll', () => { if (!restoring && (location.hash || '#/') === posHash) curPos[posHash] = window.scrollY; }, { passive: true });
window.addEventListener('hashchange', e => {
  const i = e.oldURL.indexOf('#'), n = navLoad(), from = i >= 0 ? e.oldURL.slice(i) : '#/', to = location.hash || '#/';
  n.pos[from] = window.scrollY || curPos[from] || 0; // страница ещё старая — берём её прокрутку
  posHash = to; restoring = true;
  if (n.stack.length) n.stack[n.stack.length - 1] = from; else n.stack.push(from);
  const isBack = n.stack.length > 1 && n.stack[n.stack.length - 2] === to;
  if (isBack) n.stack.pop(); else { n.stack.push(to); if (n.stack.length > 60) n.stack.shift(); }
  navBack = isBack || restoreNext; restoreNext = false; // «назад» или возврат в раздел — восстановить место
  const keys = Object.keys(n.pos); if (keys.length > 80) delete n.pos[keys[0]];
  navSave(n);
  render();
});
function restoreScroll() {
  const y = navBack ? navLoad().pos[location.hash || '#/'] || 0 : 0;
  navBack = false; posHash = location.hash || '#/';
  setTimeout(() => { restoring = false; }, y ? 2200 : 50);
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (!y) return;
  let tries = 0;
  const go = () => { window.scrollTo({ top: y, behavior: 'instant' }); if (Math.abs(window.scrollY - y) > 4 && ++tries < 25) setTimeout(go, 80); };
  setTimeout(go, 0);
}

/* ---------- quiz engine ---------- */
/* q: {q, prompt(html), audio(fn), o:[{h, v, cls}], a: value, explain} */
function runQuiz(root, questions, opts = {}) {
  let i = 0, right = 0, answered = false;
  const total = questions.length;
  function show() {
    answered = false;
    const q = questions[i];
    root.innerHTML = '<div class="quiz' + (opts.mini ? ' mini-quiz' : '') + '">' +
      '<div class="quiz-top"><span class="cnt">' + (i + 1) + ' / ' + total + '</span><div class="bar"><i style="width:' + (i / total * 100) + '%"></i></div>' + (opts.mini ? '' : '<span class="cnt ok">' + ic('check') + right + '</span>') + '</div>' +
      (q.q ? '<div class="quiz-q">' + q.q + '</div>' : '') +
      (q.prompt || q.audio ? '<div class="quiz-prompt">' + (q.prompt || '') + (q.audio ? '<button class="play xl" data-replay aria-label="Повторить звук">' + ic('play') + '</button>' : '') + '</div>' : '') +
      '<div class="opts' + (q.one ? ' one' : '') + '">' + q.o.map((o, k) => '<button class="opt ' + (o.cls || '') + '" data-v="' + esc(o.v) + '"><span class="k">' + (k + 1) + '</span>' + o.h + '</button>').join('') + '</div>' +
      '<div class="quiz-fb"><span class="msg"></span><span></span></div></div>';
    const rp = $('[data-replay]', root);
    if (q.audio) { rp.onclick = () => q.audio(rp); setTimeout(() => q.audio(rp), 250); }
    $$('.opt', root).forEach(b => b.onclick = () => answer(b));
  }
  function answer(b) {
    if (answered) return; answered = true;
    const q = questions[i]; const ok = b.dataset.v === String(q.a);
    if (ok) right++;
    $$('.opt', root).forEach(x => { x.disabled = true; if (x.dataset.v === String(q.a)) x.classList.add('right'); });
    if (!ok) b.classList.add('wrong');
    const fb = $('.quiz-fb', root);
    fb.innerHTML = '<span class="msg ' + (ok ? 'ok' : 'bad') + '">' + (ok ? ic('check') + pick(['Верно!', 'Отлично!', 'Правильно!', 'Машааллах!']) : ic('x') + 'Не совсем.') + (q.explain ? ' <span class="muted" style="font-weight:600">' + q.explain + '</span>' : '') + '</span>' +
      (q.audio ? '<a class="report" target="_blank" rel="noopener" href="' + reportUrl((q.report || q.explain || '').replace(/<[^>]+>/g, '')) + '">Ошибка в звуке?</a>' : '') +
      '<button class="btn sm" data-next>' + (i + 1 < total ? 'Дальше ' + ic('right') : 'Результат') + '</button>';
    if (q.after) q.after(ok);
    $('[data-next]', fb).onclick = next;
    $('[data-next]', fb).focus();
  }
  function next() { i++; if (i < total) show(); else finish(); }
  function finish() {
    const pct = Math.round(right / total * 100);
    const xp = right * (opts.xpPer || 2);
    if (xp) addXP(xp);
    if (opts.onFinish) opts.onFinish(right, total);
    root.innerHTML = '<div class="quiz quiz-end' + (opts.mini ? ' mini-quiz' : '') + '">' + stk(pct === 100 ? 'trophy' : pct >= 70 ? 'medal' : 'seedling', 'xl pop') + '<div class="eyebrow">' + (pct === 100 ? 'Безупречно!' : pct >= 70 ? 'Хороший результат' : 'Есть над чем поработать') + '</div>' +
      '<div class="score">' + right + ' / ' + total + '</div><p class="muted xp-line">+' + xp + ' ' + stk('gem', 'xs') + ' опыта</p>' +
      '<div class="row" style="justify-content:center"><button class="btn" data-again>Ещё раз</button>' + (opts.backHref ? '<a class="btn ghost" href="' + opts.backHref + '">' + (opts.backLabel || 'Назад') + '</a>' : '') + '</div></div>';
    $('[data-again]', root).onclick = () => { questions = opts.regen ? opts.regen() : shuffle(questions); i = 0; right = 0; show(); };
  }
  root.onkeydown = null;
  show();
  return { keyHandler(e) {
    if (!root.isConnected) return;
    const n = +e.key; if (n >= 1 && n <= 9) { const b = $$('.opt', root)[n - 1]; if (b) b.click(); }
    if (e.key === 'Enter') { const nb = $('[data-next]', root); if (nb && document.activeElement !== nb) nb.click(); }
    if (e.key === ' ' && $('[data-replay]', root)) { e.preventDefault(); $('[data-replay]', root).click(); }
  } };
}
let activeQuiz = null;
document.addEventListener('keydown', e => {
  if (activeQuiz && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) activeQuiz.keyHandler(e);
});
function mountQuiz(root, qs, opts) { activeQuiz = runQuiz(root, qs, opts); return activeQuiz; }

/* ---------- boot ---------- */
function boot() {
  $$('[data-ic]').forEach(e => { e.outerHTML = stk(e.dataset.ic, e.className); });
  applyTheme(); updateChips();
  setInterval(updateChips, 60000);
  $('#theme-btn').onclick = () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    S.theme = dark ? 'light' : 'dark'; saveS(); applyTheme();
  };
  if (!location.hash) location.hash = '#/';
  render();
}

window.T = { $, $$, esc, shuffle, pick, sample, plural, toArabicNum, store, S, P, saveS, saveP, addXP, touchDay, streak, toast, applyTheme, today, stk, ic, minutesToday, minutesOf, goalOf, goalPill, ringSvg, goalRing, updateChips,
  Q, ALL_SURAHS, WORDS, WORD_KEYS, LBY, RECITERS, URL, Sound, speak, strip, forms, syl, sylTr, hlWord, tjHtml, tjFix, tjLegend,
  wordHtml, phraseHtml, sylCell, sylTable, badges, route, render, mountQuiz, boot, pad3, loadScript, bgPicker,
  /* название буквы: живой носитель языка, иначе синтезатор */
  letterName };
})();
