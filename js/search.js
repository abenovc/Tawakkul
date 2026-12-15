/* ============ Tawakkul — поиск (⌘K / Ctrl+K) ============ */
(function () {
'use strict';
const { $, $$, esc, stk, ic, strip, ALL_SURAHS, WORDS, WORD_KEYS } = window.T;

const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ё/g, 'е').replace(/[ʿʾʼ'`«»"().,!?-]/g, ' ').replace(/\s+/g, ' ').trim();
const sidOf = s => s.n === 2 ? 'kursi' : s.n;

let INDEX = null;
function build() {
  const I = [];
  const tr = window.I18N && window.I18N.lang === 'kk' ? window.I18N.tr : null; // на казахском ищем и по переводу, и по русскому названию
  const add = (type, t, sub, h, keys, icon) => I.push({ type, t, sub, h, icon, k: norm((tr ? [tr(t), tr(sub)] : []).concat(t, sub, keys).join(' ')), ar: strip(String(keys || '')) });
  [['Главная', '#/', 'mosque', 'home начало'], ['Алфавит', '#/alphabet', 'pen', 'буквы'], ['Таблица слогов', '#/alphabet/syllables', 'speaker', 'слоги харакаты'],
   ['Формы букв', '#/alphabet/forms', 'puzzle', 'начало середина конец'], ['Места выхода звуков', '#/alphabet/zones', 'tongue', 'махрадж махраджи'],
   ['Уроки', '#/lessons', 'books', 'курс'], ['Таджвид', '#/tajweed', 'palette', 'правила'], ['Коран', '#/quran', 'quran', 'суры коран мусхаф чтение'], ['Пословный разбор сур', '#/quran/learn', 'book', 'чтение пословно'],
   ['Курс по учебнику', '#/alippe', 'books', 'тобашев әліппе алиппе учебник книга курс'], ['Книги', '#/books', 'notebook', 'библиотека pdf читать'],
   ['Практика', '#/practice', 'target', 'тренажеры тест'], ['Утренние азкары', '#/zikr/morning', 'sun', 'зикр азкар утро дуа'], ['Вечерние азкары', '#/zikr/evening', 'night', 'зикр азкар вечер дуа'], ['Тасбих', '#/zikr/tasbih', 'tap', 'зикр счетчик четки субханаллах'], ['Дуа на разные случаи', '#/dua', 'pray', 'дуа мольба молитва сон еда дорога болезнь родители'], ['Хадисы', '#/hadith', 'quote', 'сунна пророк хадис'], ['Прогресс и настройки', '#/progress', 'chart', 'профиль голос тема цель']]
    .forEach(([t, h, icon, k]) => add('Раздел', t, '', h, k, 'stk:' + icon));
  window.LETTERS.forEach(l => add('Буква', l.name + ' · ' + l.tr, l.sound, '#/letter/' + l.id, l.c + ' ' + l.ar, l.c));
  (window.ALIPPE || []).forEach(p => p.lessons.forEach(l => add('Учебник ' + l.id.replace('-', '.'), l.title, l.kz + ' · стр. ' + l.page, '#/alippe/' + l.id, '', 'stk:' + p.stk)));
  (window.BOOKS || []).forEach(b => add('Книга', b.title, (b.ru ? b.ru + ' · ' : '') + b.author, '#/book/' + b.id, '', 'stk:notebook'));
  (window.HADITH || []).forEach((h, i) => add('Хадис', h.ru.slice(0, 90), h.src, '#/hadith/' + (i + 1), h.ar, 'stk:quote'));
  (window.DUA || []).forEach(d => add('Дуа', d.title, d.ru.slice(0, 80), '#/dua/' + d.c, d.ar, 'stk:pray'));
  (window.AZKAR || []).forEach(z => add('Зикр', z.title, z.n + ' раз · ' + (z.when === 'e' ? 'вечер' : z.when === 'm' ? 'утро' : 'утро и вечер'), '#/zikr/' + (z.when === 'e' ? 'evening' : 'morning'), z.ar || '', 'stk:zikr'));
  window.LESSONS.forEach(l => add('Урок ' + l.n, l.title, '~' + l.min + ' мин', '#/lesson/' + l.n, l.short, l.icon));
  (window.TAJWEED || []).forEach(g => g.items.forEach(r => add('Таджвид', r.name, g.group, '#/tajweed#' + r.id, r.ar, 'dot:' + r.color)));
  (window.SURAHS || []).forEach(s => add('Сура ' + s.n, s.name + ' — ' + s.ru, s.ayahs + ' аятов', '#/quran/' + s.n, s.ar + ' ' + s.n, 'q:' + s.ar));
  ALL_SURAHS.forEach(s => add('Пословно', s.name, s.ru + (s.n === 2 ? ' · 2:255' : ' · сура ' + s.n), '#/read/' + sidOf(s), s.ar + ' ' + s.n, 'stk:book'));
  (window.PRACTICE || []).forEach(p => add('Тренажёр', p.name, p.desc.replace(/<[^>]+>/g, ''), '#/practice/' + p.id, '', 'stk:' + p.icon));
  const seen = new Set();
  WORD_KEYS.forEach(k => {
    const w = WORDS[k]; if (seen.has(w.t)) return; seen.add(w.t);
    const s = ALL_SURAHS.find(x => x.verses.some(v => v.k === w.vk));
    add('Слово', window.arTr(w.t) + ' — ' + w.ru, w.vk + ' · ' + (s ? s.name : ''), '#/read/' + sidOf(s) + '/' + w.vk.split(':')[1], w.t, 'q:' + w.t);
  });
  return I;
}

function iconHtml(i) {
  if (!i) return '';
  if (i.startsWith('stk:')) return stk(i.slice(4), 'sm');
  if (i.startsWith('dot:')) return '<i class="sp-dot" style="background:' + i.slice(4) + '"></i>';
  if (i.startsWith('q:')) return '<span class="q sp-q">' + esc(i.slice(2)) + '</span>';
  return '<span class="ar sp-ar">' + i + '</span>';
}

function search(q) {
  const n = norm(q), a = strip(q.trim());
  if (!n && !a) return [];
  const qq = q.trim().toLowerCase(), SU = window.SURAHS, PG = window.PAGES;
  const sa = qq.match(/^(\d{1,3})\s*[:.]\s*(\d{1,3})$/), pe = window.T.pageNum ? window.T.pageNum(qq) : 0, bare = /^\d{1,3}$/.test(qq) ? +qq : 0;
  if (sa || pe || bare) {
    const out = [], ph = p => (window.T.S.pview === 'text' ? '#/qpage/' : '#/mushaf/') + p;
    if (sa) { const x = SU[+sa[1] - 1], ay = +sa[2]; if (x && ay >= 1 && ay <= x.ayahs) out.push({ type: 'Аят', t: x.name + ', аят ' + ay, sub: 'Сура ' + x.n + ' · ' + x.ru, h: '#/quran/' + x.n + '/' + ay, icon: 'stk:quran' }); }
    if (!pe && bare >= 1 && bare <= SU.length) { const x = SU[bare - 1]; out.push({ type: 'Сура', t: bare + '. ' + x.name, sub: x.ru + ' · стр. ' + x.pages[0], h: '#/quran/' + bare, icon: 'stk:quran' }); }
    const pg = pe || (bare <= PG.length ? bare : 0);
    if (pg >= 1) { const [s0, a0] = PG[pg - 1]; out.push({ type: 'Страница', t: 'Страница ' + pg, sub: SU[s0 - 1].name + ', аят ' + a0, h: ph(pg), icon: 'stk:book' }); }
    return out;
  }
  const words = n.split(' ').filter(Boolean);
  const isAr = /[؀-ۿ]/.test(q);
  const res = [];
  for (const it of INDEX) {
    let score = 0;
    if (isAr) { if (it.ar.includes(a)) score = it.ar.split(' ').includes(a) ? 3 : 2; }
    else if (words.every(w => it.k.includes(w))) score = it.k.startsWith(words[0]) ? 3 : it.k.includes(' ' + words[0]) ? 2 : 1;
    if (score) res.push([score + (it.type === 'Слово' ? 0 : 1.5), it]);
  }
  return res.sort((x, y) => y[0] - x[0]).slice(0, 40).map(x => x[1]);
}

let box, input, list, sel = 0, results = [];
function open() {
  if (!INDEX) INDEX = build();
  if (!box) {
    box = document.createElement('div'); box.className = 'sp'; box.hidden = true;
    box.innerHTML = '<div class="sp-card" role="dialog" aria-label="Поиск"><div class="sp-in">' + ic('search') + '<input id="sp-q" placeholder="Буква, урок, правило, сура или слово…" autocomplete="off" spellcheck="false"><span class="kbd">Esc</span></div><div class="sp-list" id="sp-list"></div>' +
      '<div class="sp-foot"><span><span class="kbd">↑</span><span class="kbd">↓</span> выбор</span><span><span class="kbd">Enter</span> открыть</span><span class="spacer"></span><span>Можно искать по-арабски: <span class="ar">قل</span></span></div></div>';
    document.body.appendChild(box);
    input = $('#sp-q', box); list = $('#sp-list', box);
    box.addEventListener('click', e => { if (e.target === box) close(); const r = e.target.closest('[data-i]'); if (r) go(results[+r.dataset.i]); });
    input.addEventListener('input', () => { sel = 0; draw(); });
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(results.length - 1, sel + 1); draw(true); }
      if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); draw(true); }
      if (e.key === 'Enter' && results[sel]) go(results[sel]);
      if (e.key === 'Escape') close();
    });
  }
  box.hidden = false; document.body.classList.add('sp-open'); input.value = ''; sel = 0; draw(); setTimeout(() => input.focus(), 10);
}
function close() { if (box) box.hidden = true; document.body.classList.remove('sp-open'); }
function draw(keepScroll) {
  const q = input.value;
  results = q.trim() ? search(q) : INDEX.filter(i => i.type === 'Раздел');
  list.innerHTML = results.length ? results.map((r, i) => `<button class="sp-row ${i === sel ? 'on' : ''}" data-i="${i}"><span class="sp-ic">${iconHtml(r.icon)}</span><span class="sp-t"><b>${esc(r.t)}</b>${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</span><span class="sp-type">${r.type}</span></button>`).join('')
    : `<div class="sp-empty">${stk('search', 'lg')}<p>Ничего не найдено. Попробуйте «нун», «мадд», «Ихлас» или «милостивый».</p></div>`;
  const on = $('.sp-row.on', list); if (on && keepScroll) on.scrollIntoView({ block: 'nearest' });
}
function go(r) {
  close();
  const cut = r.h.indexOf('#', 1);
  const h = cut > 0 ? r.h.slice(0, cut) : r.h, anchor = cut > 0 ? r.h.slice(cut + 1) : null;
  const scroll = () => { const el = anchor && document.getElementById('r-' + anchor); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 2000); } };
  if (location.hash === h) { window.T.render(); setTimeout(scroll, 80); } else { location.hash = h; setTimeout(scroll, 120); }
}

document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); box && !box.hidden ? close() : open(); }
  else if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) && (!box || box.hidden)) { e.preventDefault(); open(); }
});
window.T.openSearch = open; window.T.searchFn = search;
})();
