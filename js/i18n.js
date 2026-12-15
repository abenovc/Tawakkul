/* ============ Tawakkul — язык интерфейса: русский и казахский ============
   Страницы пишутся по-русски, а этот модуль переводит готовый текст на лету по словарю js/data/kk.js:
   текстовые узлы и подсказки (title, placeholder, aria-label). Числа в строке подставляются в шаблон:
   «Урок 3 из 31» ищется в словаре как «Урок {0} из {1}». Строки, которых нет в словаре, остаются русскими.
   Содержание (уроки, хадисы, дуа, перевод смыслов Корана) переводится в самих данных — см. CONTENT ниже и js/data/kk_content.js.
   Язык: настройка S.lang или ?lang=kk в адресе. Проверка полноты словаря: ?lang=kk&i18n-audit (см. ниже). */
(function () {
'use strict';
let lang = 'ru';
try { lang = JSON.parse(localStorage.getItem('tawakkul.settings') || '{}').lang === 'kk' ? 'kk' : 'ru'; } catch (e) {}
const qp = location.search.match(/[?&]lang=(kk|ru)\b/); if (qp) lang = qp[1];

const KK = window.KK || { dict: {}, patterns: () => [] };
const DICT = new Map(Object.entries(KK.dict));
const CYR = /[А-Яа-яЁё]/;
const KAZ = /[ӘәҚқҒғҢңҮүҰұҺһІіӨө]/; // строка уже по-казахски (транскрипция, названия из учебника)
const NUM = /\d+(?:[.,]\d+)?/g;
const PATTERNS = KK.patterns(tr);
/* содержание (уроки, таджвид, азкары, дуа, хадисы, книги, слова и аяты) переводится прямо в данных, до отрисовки: js/data/kk_content.js */
const CONTENT = window.KK_CONTENT;
if (lang === 'kk' && CONTENT) {
  const one = v => CONTENT.text[v] || tr(v);
  const deep = o => { for (const k in o) { const v = o[k]; if (typeof v === 'string') { if (CYR.test(v)) o[k] = one(v); } else if (v && typeof v === 'object') deep(v); } };
  ['STAGES', 'LESSONS', 'SIGNS', 'WAQF', 'ZONES', 'LETTERS', 'VOWELS', 'MUQ', 'TAJWEED', 'ALIPPE', 'SAJDA', 'AZKAR', 'TASBIH', 'DUA_CATS', 'DUA', 'HADITH_TOPICS', 'HADITH', 'ASMA', 'BOOKS']
    .forEach(n => window[n] && deep(window[n]));
  const Q = window.QURAN;
  if (Q) Q.surahs.concat(Q.extra || []).forEach(s => s.verses.forEach(v => { v.ru = CONTENT.verses[v.k] || v.ru; v.w.forEach(w => { w.ru = CONTENT.words[w.t] || w.ru; }); }));
}
/* названия букв подставляются прямо в данные: по тексту букву «Каф» не отличить от суры «Каф» */
if (lang === 'kk' && KK.letters) (window.LETTERS || []).forEach(l => { l.name = KK.letters[l.id] || l.name; });

/* перевод одной строки; пробелы по краям сохраняются */
function tr(s) {
  if (lang !== 'kk' || !s || !CYR.test(s)) return s;
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), core = m[2];
  const v = lookup(core);
  return v === undefined ? s : m[1] + v + m[3];
}
function lookup(core) {
  let v = DICT.get(core);
  if (v !== undefined) return v;
  const nums = [], key = core.replace(NUM, x => '{' + (nums.push(x) - 1) + '}');
  if (nums.length && (v = DICT.get(key)) !== undefined) return v.replace(/\{(\d)\}/g, (_, i) => nums[i]);
  for (const [re, rep] of PATTERNS) if (re.test(core)) { v = core.replace(re, rep); if (v !== core) return v; }
  /* составная строка: «58 аятов · мекканская · стр. 3» — переводим части; «Аль-Бакара — Корова» — только если переведены все части */
  for (const sep of [' · ', ' — ']) {
    if (!core.includes(sep)) continue;
    const parts = core.split(sep), out = parts.map(tr);
    const changed = out.some((p, i) => p !== parts[i]);
    const all = out.every((p, i) => p !== parts[i] || !CYR.test(p) || KAZ.test(p) || DICT.has(p.trim()));
    if (changed && (sep === ' · ' || all)) return out.join(sep);
  }
  return undefined;
}

/* ---------- перевод страницы ---------- */
const ATTRS = ['title', 'placeholder', 'aria-label'];
const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1 };
function trText(n) { const v = n.nodeValue, t = tr(v); if (t !== v) n.nodeValue = t; }
function trAttrs(el) { for (const a of ATTRS) { const v = el.getAttribute(a); if (v) { const t = tr(v); if (t !== v) el.setAttribute(a, t); } } }
function walk(root) {
  if (root.nodeType === 3) return trText(root);
  if (root.nodeType !== 1 || SKIP[root.tagName] || root.hasAttribute('data-noi18n')) return;
  trAttrs(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: n => n.nodeType === 1 && (SKIP[n.tagName] || n.hasAttribute('data-noi18n')) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
  });
  for (let n = w.nextNode(); n; n = w.nextNode()) n.nodeType === 3 ? (CYR.test(n.nodeValue) && trText(n)) : n.attributes.length && trAttrs(n);
}
function start() {
  document.documentElement.lang = 'kk';
  document.title = tr(document.title);
  const md = document.querySelector('meta[name="description"]'); if (md) md.content = tr(md.content);
  walk(document.body);
  new MutationObserver(ms => {
    for (const m of ms) {
      if (m.type === 'childList') m.addedNodes.forEach(walk);
      else if (m.type === 'characterData') trText(m.target);
      else trAttrs(m.target);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  /* системные окна подтверждения */
  const conf = window.confirm.bind(window), al = window.alert.bind(window);
  window.confirm = m => conf(tr(m)); window.alert = m => al(tr(m));
}
if (lang === 'kk') document.body ? start() : document.addEventListener('DOMContentLoaded', start);

function setLang(l) {
  try { const s = JSON.parse(localStorage.getItem('tawakkul.settings') || '{}'); s.lang = l; localStorage.setItem('tawakkul.settings', JSON.stringify(s)); } catch (e) {}
  if (window.T && window.T.S) window.T.S.lang = l;
  if (qp) location.replace(location.pathname + location.search.replace(/([?&])lang=(kk|ru)&?/, '$1').replace(/[?&]$/, '') + location.hash);
  else location.reload();
}
/* переключатель «Рус / Қаз»: кнопки с data-lang (настройки, приветствие) и кнопка в шапке */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-lang], #lang-btn'); if (!b) return;
  const l = b.dataset.lang || (lang === 'kk' ? 'ru' : 'kk');
  if (l !== lang) setLang(l);
});
const langSeg = () => `<div class="seg lang-seg" data-noi18n>${[['ru', 'Русский'], ['kk', 'Қазақша']].map(([k, n]) => `<button data-lang="${k}" class="${lang === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
function paintBtn() { const b = document.getElementById('lang-btn'); if (b) b.textContent = lang === 'kk' ? 'Рус' : 'Қаз'; }
document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', paintBtn) : paintBtn();

window.I18N = { lang, tr, setLang, langSeg };

/* ---------- аудит словаря: ?lang=kk&i18n-audit ----------
   Обходит все разделы, собирает русские строки, оставшиеся без перевода (числа заменены на {0}, {1}…),
   и выводит их JSON-ом в <pre id="i18n-audit">. Запуск без браузера:
   Chrome --headless=new --virtual-time-budget=90000 --dump-dom "http://localhost:8000/?lang=kk&i18n-audit#/" */
if (/[?&]i18n-audit\b/.test(location.search)) {
  const ROUTES = ['#/', '#/lessons', '#/alippe', '#/alippe/1-1', '#/alippe/3-2', '#/lesson/1', '#/lesson/18', '#/alphabet', '#/alphabet/forms', '#/letter/ba', '#/letter/ayn', '#/tajweed',
    '#/practice', '#/practice/sound', '#/practice/name', '#/practice/syllable', '#/practice/marks', '#/practice/forms', '#/practice/pairs', '#/practice/words', '#/practice/show',
    '#/quran', '#/quran/juz', '#/quran/pages', '#/quran/learn', '#/quran/1', '#/quran/112', '#/mushaf/1', '#/qpage/2', '#/read', '#/read/1', '#/hifz', '#/hifz/all', '#/hifz/112', '#/hifz/112/hide', '#/hifz/112/test',
    '#/namaz', '#/namaz/month', '#/zikr', '#/zikr/morning', '#/zikr/evening', '#/zikr/tasbih', '#/dua', '#/dua/sleep', '#/hadith', '#/hadith/1', '#/names', '#/names/learn', '#/names/test',
    '#/books', '#/book/tobashev-alippe', '#/calendar', '#/achievements', '#/progress', '#/more', '#/start'];
  const found = {};
  const collect = r => {
    const add = s => {
      s = (s || '').trim(); if (!CYR.test(s) || tr(s) !== s) return;
      const k = s.replace(NUM, '{n}'); (found[k] = found[k] || []).includes(r) || found[k].push(r);
    };
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) if (!SKIP[n.parentNode.tagName] && !n.parentNode.closest('#i18n-audit')) add(n.nodeValue);
    document.querySelectorAll('[title],[placeholder],[aria-label]').forEach(e => ATTRS.forEach(a => add(e.getAttribute(a))));
  };
  let i = 0;
  const nav = () => {
    if (i >= ROUTES.length) {
      const pre = document.createElement('pre'); pre.id = 'i18n-audit'; pre.textContent = JSON.stringify(found, null, 1); document.body.appendChild(pre); return;
    }
    location.hash = ROUTES[i++]; setTimeout(after, 900);
  };
  const after = () => {
    collect(ROUTES[i - 1]);
    if (i === 1 && window.T.openSearch) { // окно поиска: открыть, набрать слово, собрать, закрыть
      window.T.openSearch();
      const inp = document.querySelector('#sp-q'); if (inp) { inp.value = 'ба'; inp.dispatchEvent(new Event('input', { bubbles: true })); }
      return setTimeout(() => { collect('search'); inp && inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); nav(); }, 400);
    }
    nav();
  };
  addEventListener('load', () => setTimeout(nav, 600));
}
})();
