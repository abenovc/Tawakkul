/* ============ Tawakkul — курс по учебнику и библиотека ============ */
(function () {
'use strict';
const { $, $$, esc, shuffle, pick, sample, plural, S, P, saveP, addXP, touchDay, toast, stk, ic, LBY, URL, Sound, speak, syl, hlWord, route, mountQuiz } = window.T;
const PARTS = window.ALIPPE, BOOKS = window.BOOKS, AUD = window.ALIPPE_AUDIO || {};
const L = window.LETTERS;
const ALL = PARTS.flatMap(p => p.lessons.map(l => Object.assign(l, { part: p })));
if (!P.alippe || Array.isArray(P.alippe)) P.alippe = {};
if (!P.books || Array.isArray(P.books)) P.books = {};
const done = () => ALL.filter(l => P.alippe[l.id]).length;
const nextA = () => ALL.find(l => !P.alippe[l.id]) || ALL[ALL.length - 1];
const bookById = id => BOOKS.find(b => b.id === id);
const COURSE_BOOK = () => bookById(window.ALIPPE_BOOK);
const CHAR = {}; L.forEach(l => { CHAR[l.c] = l; }); CHAR['ء'] = LBY.alif; CHAR['ى'] = LBY.ya;
const tr = t => window.arTr ? window.arTr(t) : '';
const plain = t => t.replace(/ۜ/g, '');

/* ---------- звук ---------- */
const REC = window.ALIPPE_RECITER || {};
/* слово из Корана — голос чтеца (Quran.com), иначе — синтезатор; без интернета — запасной вариант */
const UNVER = new Set(window.ALIPPE_UNVERIFIED || []);
/* озвучка не проигрывается, если её нельзя считать надёжным образцом:
   неподтверждённые проверкой записи синтезатора и синтез речи браузера (он часто ошибается в огласовках) */
const noAudio = t => !REC[t] && (UNVER.has(t) || !AUD[t]);
function say(text, btn, rate) {
  touchDay();
  const r = REC[text], f = AUD[text], trusted = f && !UNVER.has(text);
  if (r) return Sound.play(URL.word(r + '.mp3'), btn, { rate, fallbackSrc: trusted ? 'audio/alippe/' + f : '' });
  if (trusted) return Sound.play('audio/alippe/' + f, btn, { rate });
  Sound.stop();
  toast('Для этого слога нет проверенной записи. Прочитайте по правилу урока и сверьтесь с учителем', 'warning');
  return Promise.resolve(true);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-say]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  b.classList.add('seen'); say(b.dataset.say, b);
});

/* ---------- блоки курса ---------- */
const HEAVY = 'خصضغطقظ';
const BOOK_MIX = 'مجتطشلدضبغقكنراعوثسصيحخهفذزظ';
function abcBlock(b) {
  const order = b.mixed ? [...BOOK_MIX].map(c => CHAR[c]) : L;
  return `<div class="abc-book ${b.mixed ? 'mixed' : ''}">${order.map(l => `<button class="ab ${b.heavy && HEAVY.includes(l.c) ? 'heavy' : ''}" data-snd="${l.id}_${b.mixed ? 'a' : 'name'}" title="${esc(l.name)}">
    <span class="ab-g">${l.c}</span>${b.mixed ? '' : `<span class="ab-n">${esc(l.name.split(' (')[0])}</span>`}</button>`).join('')}</div>` +
    (b.heavy ? `<div class="abc-legend"><span><i class="heavy"></i>«толстые» (жуан) — 7</span><span><i></i>«тонкие» (жіңішке) — 21</span></div>` : '');
}
function groupsBlock(b) {
  return `<div class="mgroups">${b.items.map(g => `<div class="mgroup"><div class="mg-l">${g.ar.split(' ').map(c => CHAR[c] ? `<button data-snd="${CHAR[c].id}_a" title="${esc(CHAR[c].name)}">${c}</button>` : `<span>${c}</span>`).join('')}</div><p>${g.h}</p></div>`).join('')}</div>`;
}
function drillCell(t, o = {}) {
  return `<button class="dcell ${o.show ? 'seen' : ''} ${REC[t] ? 'rec' : noAudio(t) ? 'mute' : ''}" data-say="${esc(t)}" title="${REC[t] ? 'Голос чтеца Корана' : noAudio(t) ? 'Нет проверенной записи — сверьтесь с учителем' : 'Синтезированный голос'}"><span class="da">${esc(t)}</span><span class="dt">${esc(tr(t))}</span></button>`;
}
const size = b => { if (b.wide) return 'wide'; const ph = b.items.filter(x => x.includes(' ')); if (!ph.length) return ''; return ph.reduce((n, x) => n + x.length, 0) / ph.length > 16 ? 'wide' : 'mid'; };
function drillBlock(b) {
  const box = el(`<div class="drill-box ${b.show ? 'show' : ''}">
    <div class="drill-bar"><button class="btn sm ghost" data-all>${ic('play')} Прочитать все</button>
      ${b.show ? '' : `<label class="toggle"><input type="checkbox" data-show> Показать транскрипцию</label>`}
      <span class="spacer"></span><span class="small muted">${b.items.length} ${plural(b.items.length, 'слово', 'слова', 'слов')}</span></div>
    <div class="drill ${size(b)}">${b.items.map(t => drillCell(t, b)).join('')}</div>
    <div class="drill-legend">${b.items.some(t => REC[t]) ? '<span><i class="l-rec"></i>голос чтеца Корана</span>' : ''}${b.items.some(t => !REC[t] && !noAudio(t)) ? '<span>без точки — синтезированный голос (ориентир)</span>' : ''}${b.items.some(noAudio) ? '<span><i class="l-mute"></i>нет проверенной записи — сверьтесь с учителем</span>' : ''}</div></div>`);
  let tk = 0;
  $('[data-all]', box).onclick = async e => {
    const my = ++tk, btn = e.currentTarget;
    if (btn.classList.contains('on')) { btn.classList.remove('on'); btn.innerHTML = ic('play') + ' Прочитать все'; Sound.stop(); return; }
    btn.classList.add('on'); btn.innerHTML = ic('stop') + ' Остановить';
    for (const c of $$('.dcell', box)) {
      c.classList.add('seen');
      if (noAudio(c.dataset.say)) continue; // без проверенной записи — пропускаем
      c.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      const ok = await say(c.dataset.say, c); if (!ok || my !== tk || !btn.classList.contains('on')) break;
      await new Promise(r => setTimeout(r, 350));
    }
    if (my === tk) { btn.classList.remove('on'); btn.innerHTML = ic('play') + ' Прочитать все'; }
  };
  const sh = $('[data-show]', box); if (sh) sh.onchange = () => box.classList.toggle('show', sh.checked);
  return box;
}
function pairsBlock(b) {
  if (b.text) return `<div class="dua">${b.items.map(([a, ru]) => `<button class="dua-ar" data-say="${esc(a)}">${esc(a)}</button><div class="dua-tr">${esc(tr(a))}</div><p class="dua-ru">${ru}</p>`).join('')}</div>`;
  if (b.meaning) return `<div class="mpairs">${b.items.map(([a, m]) => `<button class="mp" data-say="${esc(a)}"><span class="da">${esc(a)}</span><span class="mp-m">«${esc(m)}»</span></button>`).join('')}</div>`;
  return `<div class="pairs">${b.items.map(([a, c]) => c ? `<div class="pair"><button data-say="${esc(a)}" class="pa">${esc(a)}</button><span class="arr">${ic('left')}</span><button data-say="${esc(c)}" class="pb">${esc(c)}<small>${esc(tr(c))}</small></button></div>`
    : `<div class="pair one"><button data-say="${esc(a)}" class="pb">${esc(a)}<small>${esc(tr(a))}</small></button></div>`).join('')}</div>`;
}
function forms4Block(b) {
  const head = b.head || ['Буква', 'В начале', 'В середине', 'В конце'];
  return `<div class="f4-wrap"><table class="f4"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${b.rows.map(r => {
    const l = CHAR[r[0]];
    return `<tr><td class="f4-l">${l ? `<button data-snd="${l.id}_name" title="${esc(l.name)}">${r[0]}</button>` : r[0]}</td>${r.slice(1).map(w => `<td><button class="f4-w" data-say="${esc(w)}">${l ? hlWord(w, l) : esc(w)}</button></td>`).join('')}</tr>`;
  }).join('')}</tbody></table></div>`;
}
function drillQuiz(b) {
  const box = el('<div><h3 style="margin-top:10px">Проверьте себя</h3><div class="qbox"></div></div>');
  const make = () => sample(b.items, Math.min(6, b.items.length)).map((t, k) => {
    const others = sample(b.items.filter(x => x !== t && tr(x) !== tr(t)), 3);
    // вопрос «на слух» — только для слов с проверенной записью
    if (k % 2 === 0 || noAudio(t)) return { q: 'Как читается это слово?', prompt: `<div class="big-q">${esc(t)}</div>`, o: shuffle([t, ...others]).map(x => ({ h: `<span class="tr-opt">${esc(tr(x))}</span>`, v: x })), a: t, after: () => { if (!noAudio(t)) say(t); } };
    return { q: 'Какое слово прозвучало?', audio: btn => say(t, btn), o: shuffle([t, ...others]).map(x => ({ h: esc(x), v: x, cls: 'q-opt' })), a: t, explain: tr(t) };
  });
  mountQuiz($('.qbox', box), make(), { mini: true, xpPer: 1, regen: make });
  return box;
}
function el(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.children.length === 1 ? d.firstElementChild : d; }
function ablock(b) {
  switch (b.t) {
    case 'abc': return el(abcBlock(b));
    case 'groups': return el(groupsBlock(b));
    case 'drill': return drillBlock(b);
    case 'pairs': return el(pairsBlock(b));
    case 'forms4': return el(forms4Block(b));
    case 'drillquiz': return drillQuiz(b);
    case 'sajda': return el(`<div class="sajda">${window.SAJDA.map(([s, a, n], i) => `<div class="sj"><span class="sj-n">${i + 1}</span><div><b>${n}</b><span>сура ${s}, аят ${a}</span></div></div>`).join('')}</div>`);
    case 'waqfbook': return el('<div class="marks">' + window.WAQF.concat([
      { m: 'ط', name: 'Та (мутляк) — остановка уместна', desc: 'Здесь хорошо остановиться: части предложения независимы по смыслу.', plain: true },
      { m: 'ص', name: 'Сад (мурахас) — разрешённая остановка', desc: 'Можно остановиться, если аят длинный или не хватает дыхания.', plain: true }
    ]).map(m => `<div class="mark"><div class="mg ${m.plain ? 'mg-plain' : 'waqf'}">${m.m}</div><div><div class="mn">${m.name}</div><div class="md">${m.desc}</div></div></div>`).join('') + '</div>');
  }
  return window.T.block(b);
}

/* ---------- обложки книг ---------- */
function cover(bk, cls = '') {
  if (bk.cover) return `<div class="bcover img ${cls}"><img src="${bk.cover}" alt="Обложка: ${esc(bk.title)}" loading="lazy"></div>`;
  return `<div class="bcover ${bk.tone} ${cls}"><div class="bc-in"><div class="bc-ar">${bk.ar || ''}</div><div class="bc-t">${esc(bk.title)}</div><div class="bc-line"></div><div class="bc-a">${esc(bk.author)}</div></div></div>`;
}
const pdfUrl = (bk, page) => bk.file + (page ? '#page=' + (page + (bk.offset || 0)) : '');
const LANG = { ru: 'Русский', kz: 'Қазақша' };

/* ================= КУРС: обзор ================= */
route(/^alippe$/, root => {
  const bk = COURSE_BOOK(), nl = nextA(), n = done();
  root.innerHTML = `
  <div class="crumbs"><a href="#/lessons">${ic('left')} Все уроки</a></div>
  <section class="course-hero">
    <a class="ch-cover" href="#/book/${bk.id}" title="Открыть учебник">${cover(bk)}</a>
    <div class="ch-text">
      <span class="hero-badge">${stk('books', 'xs')} Курс по учебнику</span>
      <h1>${esc(bk.title)}</h1>
      <p class="ch-sub">${esc(bk.ru)} · ${esc(bk.author)}, ${bk.year}</p>
      <p>Тот же путь, что в книге: от алфавита — к харакатам, сукуну и шадде, долгим гласным, артиклю и правилам таджвида. Каждое слово из упражнений можно послушать, транскрипция открывается по нажатию, после уроков — тесты.</p>
      <div class="ch-prog"><div class="bar"><i style="width:${n / ALL.length * 100}%"></i></div><span><b>${n}</b> из ${ALL.length} уроков</span></div>
      <div class="row"><a class="btn lg gold" href="#/alippe/${nl.id}">${n ? 'Продолжить' : 'Начать'}: ${esc(nl.title)} ${ic('right')}</a><a class="btn lg ghost" href="#/book/${bk.id}">Открыть книгу</a></div>
    </div>
  </section>
  ${PARTS.map(p => { const d = p.lessons.filter(l => P.alippe[l.id]).length; return `
    <div class="stage-title">${stk(p.stk, 'sticker md')}<div><span class="eyebrow" style="margin:0">${p.n}-бөлім · раздел ${p.n}</span><h2>${p.title}</h2></div><span class="muted small">${p.desc}</span><span class="spacer"></span><span class="pill ${d === p.lessons.length ? 'ok' : ''}">${d} / ${p.lessons.length}</span></div>
    <div class="lesson-list two">${p.lessons.map(l => `<a class="litem ${P.alippe[l.id] ? 'done' : ''}" href="#/alippe/${l.id}">
      <div class="li-ic">${P.alippe[l.id] ? ic('check') : `<span class="li-num">${l.id.replace('-', '.')}</span>`}</div>
      <div><div class="li-n">${esc(l.kz)} · стр. ${l.page}</div><div class="li-t">${l.title}</div></div><div class="li-m">~${l.min} мин ${ic('right')}</div></a>`).join('')}</div>`; }).join('')}
  <p class="small muted section">Объяснения переведены на русский по учебнику Ғ. Тобашева «Құран әліппесі және тәжуид қағидалары» (Алматы, 2010). Слова из упражнений озвучены нейроголосом Microsoft — это подсказка, а эталон произношения — живые чтецы в разделе «Чтение». Проверяйте своё чтение у знающего учителя.</p>`;
});

/* ================= КУРС: урок ================= */
route(/^alippe\/([\d-]+)(?:\/(today))?$/, (root, id, fromToday) => {
  const ls = ALL.find(l => l.id === id); if (!ls) { location.hash = '#/alippe'; return; }
  const i = ALL.indexOf(ls), prev = ALL[i - 1], next = ALL[i + 1], bk = COURSE_BOOK();
  root.innerHTML = `<div class="lesson"><div class="crumbs"><a href="${fromToday ? '#/study-today' : '#/alippe'}">${ic('left')} ${fromToday ? 'Занятие на сегодня' : 'Курс по учебнику'}</a><span class="spacer"></span>
      <a class="btn sm ghost" href="#/book/${bk.id}/${ls.page}">${stk('book', 'xs')} Страница ${ls.page} в книге</a></div>
    <div class="lesson-head"><div class="lh-ic">${stk(ls.part.stk, 'md')}</div><div><div class="eyebrow">Раздел ${ls.part.n} · ${ls.part.title} · урок ${i + 1} из ${ALL.length}</div><h1>${ls.title}</h1><div class="lh-kz">${esc(ls.kz)} · стр. ${ls.page} · ~${ls.min} мин</div></div></div>
    <div class="lesson-body" id="lb"></div>
    <div class="card done-card">${stk(P.alippe[id] ? 'check' : 'clap', 'sticker lg')}
      ${P.alippe[id] ? '<p style="margin-bottom:12px"><b>Урок пройден</b></p>' : '<p class="muted" style="margin-bottom:12px">Прочитали все слова вслух? Отметьте урок, чтобы сохранить прогресс.</p>'}
      ${fromToday ? '<button class="btn" id="study-block">' + ic('check') + ' Блок разобран</button>' : ''}
      ${P.alippe[id] && fromToday ? '' : `<button class="btn ${P.alippe[id] || fromToday ? 'ghost' : ''}" id="done">${P.alippe[id] ? 'Пройти заново' : ic('check') + ' Урок пройден'}</button>`}</div>
    <div class="lnav">${prev ? `<a class="btn ghost" href="#/alippe/${prev.id}">${ic('left')} ${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a class="btn" href="#/alippe/${next.id}">${esc(next.title)} ${ic('right')}</a>` : `<a class="btn" href="#/read">К чтению сур ${ic('right')}</a>`}</div></div>`;
  const lb = $('#lb');
  ls.blocks.forEach(b => lb.appendChild(ablock(b)));
  P.alippeLast = id; saveP();
  function finishStudyBlock() {
    window.T.studyToday.finishLesson(id);
    location.hash = '#/study-today';
  }
  if (fromToday) $('#study-block').onclick = finishStudyBlock;
  const doneBtn = $('#done');
  if (doneBtn) doneBtn.onclick = () => {
    if (P.alippe[id]) { delete P.alippe[id]; saveP(); window.T.render(); return; }
    P.alippe[id] = true; addXP(10); toast('Урок пройден! +10 опыта', 'party');
    if (fromToday) finishStudyBlock();
    else location.hash = next ? '#/alippe/' + next.id : '#/alippe';
  };
});

/* ================= БИБЛИОТЕКА ================= */
route(/^books$/, root => {
  const [main, ...rest] = BOOKS;
  root.innerHTML = `<div class="page-head"><div class="ph-text"><div class="eyebrow">Библиотека</div><h1>Книги</h1><p>Учебник, по которому построен курс, и книги о вере и благом нраве. Читайте прямо на сайте или скачайте PDF.</p><div style="margin-top:12px">${window.T.goalPill('b')}</div></div><div class="ph-art">${stk('books', 'sticker xl')}</div></div>
    <a class="card feat-book" href="#/book/${main.id}">${cover(main, 'sm')}<div><span class="pill gold">Учебник курса</span><h2>${esc(main.title)}</h2><p class="muted" style="margin:0 0 6px">${esc(main.ru)} · ${esc(main.author)}, ${main.year}</p><p>${esc(main.desc)}</p>
      <div class="row"><span class="btn sm">${ic('book')} Читать книгу</span><span class="btn sm ghost" data-href="#/alippe">Пройти курс по ней ${ic('right')}</span></div></div></a>
    <div class="shelf">${rest.map(b => `<a class="bcard" href="#/book/${b.id}">${cover(b)}<div class="bc-meta"><span class="pill">${LANG[b.lang]}</span><h3>${esc(b.title)}</h3><p class="small muted">${esc(b.ru || '')}${b.ru ? ' · ' : ''}${esc(b.author)}${b.year ? ', ' + b.year : ''} · ${b.pages} стр.</p></div></a>`).join('')}</div>`;
  $$('[data-href]', root).forEach(x => x.onclick = e => { e.preventDefault(); e.stopPropagation(); location.hash = x.dataset.href; });
});

route(/^book\/([\w-]+)(?:\/(\d+))?$/, (root, id, pg) => {
  const bk = bookById(id); if (!bk) { location.hash = '#/books'; return; }
  let page = pg ? +pg : (P.books[id] || 0);
  root.innerHTML = `<div class="crumbs"><a href="#/books">${ic('left')} Библиотека</a><span class="spacer"></span>${window.T.goalPill('b')}</div>
    <div class="book-layout">
      <aside class="book-side">
        ${cover(bk)}
        <h1 class="bk-title">${esc(bk.title)}</h1>
        <p class="muted bk-by">${bk.ru ? esc(bk.ru) + '<br>' : ''}${esc(bk.author)}${bk.year ? ' · ' + bk.year : ''}</p>
        <div class="bk-facts"><span>${LANG[bk.lang]}</span><span>${bk.pages} стр.</span>${bk.publisher ? `<span>${esc(bk.publisher)}</span>` : ''}</div>
        <p class="small bk-desc">${esc(bk.desc)}</p>
        <div class="bk-btns">${bk.course ? `<a class="btn gold" href="#/alippe">${stk('books', 'xs')} Курс по этой книге</a>` : ''}
          <a class="btn ghost" id="bk-open" href="${pdfUrl(bk, page)}" target="_blank" rel="noopener">Открыть PDF в новой вкладке</a>
          <a class="btn ghost" href="${bk.file}" download>Скачать</a></div>
      </aside>
      <div class="book-main">
        <div class="card toc"><div class="card-h">${stk('tabs', 'md')}<div><h3>Содержание</h3><p class="small muted">Нажмите на главу — книга откроется на нужной странице.</p></div></div>
          <div class="toc-list">${bk.toc.map(([t, p]) => `<button data-p="${p}" class="${p === page ? 'on' : ''}"><span>${esc(t)}</span><b>${p}</b></button>`).join('')}</div></div>
        <div class="viewer"><iframe id="pdf" title="${esc(bk.title)}" src="${pdfUrl(bk, page)}"></iframe>
          <p class="small muted viewer-note">Если книга не отображается (например, в браузере телефона), откройте её кнопкой «Открыть PDF».</p></div>
      </div>
    </div>`;
  const go = p => {
    page = p; P.books[id] = p; saveP();
    const f = $('#pdf'), url = pdfUrl(bk, p);
    f.src = 'about:blank'; setTimeout(() => { f.src = url; }, 30);
    $('#bk-open').href = url;
    $$('.toc-list button').forEach(b => b.classList.toggle('on', +b.dataset.p === p));
    if (innerWidth < 900) f.scrollIntoView({ behavior: 'smooth' });
  };
  $$('.toc-list button').forEach(b => b.onclick = () => go(+b.dataset.p));
});

window.T.alippe = { ALL, done, nextA, cover, bookById };
})();
