/* ============ Tawakkul — страницы ============ */
(function () {
'use strict';
const { $, $$, esc, shuffle, pick, sample, plural, toArabicNum, S, P, saveS, saveP, addXP, touchDay, streak, toast, applyTheme, today, stk, ic, minutesToday, updateChips, store,
  ALL_SURAHS, WORDS, LBY, RECITERS, URL, Sound, strip, forms, syl, sylTr, tjHtml, wordHtml, phraseHtml, sylCell, sylTable, badges, route, mountQuiz } = window.T;
const L = window.LETTERS, LESSONS = window.LESSONS, STAGES = window.STAGES, MUQ = window.MUQ || [], NATIVE = window.NATIVE || {};

const lessonsDone = () => LESSONS.filter(l => P.lessons[l.n]).length;
const lettersDone = () => L.filter(l => P.letters[l.id]).length;
const nextLesson = () => LESSONS.find(l => !P.lessons[l.n]) || LESSONS[LESSONS.length - 1];
const surahById = id => ALL_SURAHS.find(s => (id === 'kursi' ? s.n === 2 : s.n === +id));
const sid = s => s.n === 2 ? 'kursi' : String(s.n);
const surahHref = (s, a) => '#/read/' + sid(s) + (a ? '/' + a : '');
const STATUS = [['Не начато', 'st0'], ['Читаю', 'st1'], ['Учу наизусть', 'st2'], ['Выучено', 'st3']];
const VOICES = [['hamed', 'Хамид', 'мужской голос'], ['zariyah', 'Зарийа', 'женский голос']];
const voiceName = () => (VOICES.find(v => v[0] === S.voice) || VOICES[0])[1];
const onBase = t => /^[\u064B-\u0652\u0670\u06D6-\u06ED]$/.test(t) ? 'ـ' + t : t;
const lessonIcon = ls => ls.icon.startsWith('stk:') ? stk(ls.icon.slice(4), 'md') : `<span class="ar">${onBase(ls.icon)}</span>`;

function head(eyebrow, title, text, sticker) {
  return `<div class="page-head"><div class="ph-text"><div class="eyebrow">${eyebrow}</div><h1>${title}</h1>${text ? `<p>${text}</p>` : ''}</div>${sticker ? `<div class="ph-art">${stk(sticker, 'sticker xl')}</div>` : ''}</div>`;
}
function ring(pct, size = 76, stroke = 8) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return `<svg class="gring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}"/><circle class="on" ${pct > 0 ? "" : "opacity=\"0\" "}cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" stroke-dasharray="${(Math.min(1, pct) * c).toFixed(1)} ${c.toFixed(1)}"/></svg>`;
}
const ORN = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="10" y="10" width="28" height="28" rx="3"/><rect x="10" y="10" width="28" height="28" rx="3" transform="rotate(45 24 24)"/></svg>';
const hijri = () => { try { return new Intl.DateTimeFormat('ru-RU-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()).replace(/(\s*(г\.|AH|ГХ|х\.))+\s*$/i, '').trim() + ' г. х.'; } catch (e) { return ''; } };

/* ================= HOME ================= */
route(/^$/, root => {
  const A = window.T.alippe, parts = window.ALIPPE, BOOKS = window.BOOKS;
  const na = A.nextA(), aDone = A.done(), aTotal = A.ALL.length, started = aDone > 0 || lessonsDone() > 0;
  const pool = []; ALL_SURAHS.forEach(s => s.verses.forEach(v => { if (v.w.length >= 3 && v.w.length <= 12) pool.push([s, v]); }));
  const d = new Date(); const seed = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate();
  const [ds, dv] = pool[seed % pool.length];
  const [vs, va] = dv.k.split(':');
  const mins = minutesToday(), goal = S.goal;
  const last = P.last && surahById(P.last);
  const bk = A.bookById(window.ALIPPE_BOOK);
  const hj = hijri();
  const ql = P.qlast && window.SURAHS[P.qlast.s - 1];

  root.innerHTML = `${window.T.prayerWidget ? window.T.prayerWidget() : ''}
  <section class="hero">
    <div class="hero-grid">
      <div class="hero-text">
        <span class="hero-badge">${stk('starcrescent', 'xs')} Путь к чтению Корана</span>
        <h1>Научитесь читать Коран <span class="gold">от первой буквы до таджвида</span></h1>
        <p>Курс по учебнику «Құран әліппесі» на русском: звучание каждой буквы, слога и слова из упражнений, примеры известных чтецов и тренажёры, которые закрепляют знания.</p>
        <div class="row hero-cta">
          <a class="btn lg" href="#/alippe/${na.id}">${aDone ? 'Продолжить курс' : 'Начать обучение'} ${ic('right')}</a>
          <a class="btn lg ghost" href="#/quran">${ic('book')} Открыть Коран</a>
        </div>
        <div class="hero-facts">
          <span>${stk('books', 'xs')}<b>${aTotal}</b> уроков по учебнику</span>
          <span>${stk('quran', 'xs')}<b>114</b> сур Корана</span>
          <span>${stk('mic', 'xs')}<b>7</b> чтецов</span>
          <span>${stk('notebook', 'xs')}<b>${BOOKS.length}</b> ${plural(BOOKS.length, 'книга', 'книги', 'книг')}</span>
        </div>
      </div>
      <div class="hero-art">
        <div class="arch"><div class="arch-in"><div class="hero-ar">اقْرَأْ</div><div class="hero-cap">«Читай!» — первое слово откровения · 96:1</div></div></div>
        ${[1, 2, 3, 4].map(k => `<span class="orn o${k}" aria-hidden="true">${ORN}</span>`).join('')}
      </div>
    </div>
  </section>

  <section class="quick">
    <a class="qtile main" href="#/alippe/${na.id}">${stk('books', 'md')}<div><b>${aDone ? 'Продолжить урок' : 'Начать обучение'}</b><br><span>${esc(na.title)} · урок ${A.ALL.indexOf(na) + 1} из ${aTotal}</span></div><div class="bar"><i style="width:${aDone / aTotal * 100}%"></i></div></a>
    <a class="qtile" href="${ql ? '#/quran/' + ql.n + '/' + P.qlast.a : '#/quran'}">${stk('quran', 'md')}<div><b>${ql ? 'Продолжить чтение' : 'Читать Коран'}</b><br><span>${ql ? esc(ql.name) + ', аят ' + P.qlast.a : 'Все 114 сур с переводом и чтецами'}</span></div></a>
    <a class="qtile" href="#/alphabet">${stk('abc', 'md')}<div><b>Алфавит</b><br><span>28 букв со звуком · выучено ${lettersDone()}</span></div><div class="bar"><i style="width:${lettersDone() / 28 * 100}%"></i></div></a>
    <a class="qtile goals-tile" href="#/progress"><div><b>Цели дня</b><br><span>${streak()} ${plural(streak(), 'день', 'дня', 'дней')} подряд</span></div>
      <div class="mini-goals">${[['all', 'Занятия'], ['q', 'Коран'], ['b', 'Книги']].map(([k, n]) => { const m = window.T.minutesOf(k), g = window.T.goalOf(k); return `<div class="mg"><span class="mg-r">${ring(m / g, 40, 5)}<i>${m}</i></span><small>${n}<br>${m}/${g} мин</small></div>`; }).join('')}</div></a>
  </section>

  <section class="section">
    <div class="sec-head"><h2>Каждый день</h2></div>
    <div class="daily">
      <div class="card dz">${stk('zikr', 'md')}<h3>Утренние и вечерние азкары</h3><p class="small muted" style="margin:0">Защита и поминание Аллаха — со счётчиком повторений.</p>
        ${[['m', 'morning', 'Утро', 'sun'], ['e', 'evening', 'Вечер', 'night']].map(([k, r, n, i]) => { const [d, t] = window.T.azkarDone(k); return `<a class="dz-part" href="#/zikr/${r}"><span class="zp-r">${window.T.ringSvg(d / t, 'zring')}<i>${d}</i></span><span>${n}</span><small class="muted">${d} из ${t}</small>${ic('right')}</a>`; }).join('')}</div>
      <a class="card dz" href="#/zikr/tasbih">${stk('tap', 'md')}<h3>Тасбих</h3><p class="small muted" style="margin:0">СубханаЛлах, Альхамдулиллях, Аллаху акбар и другие зикры — нажимайте и считайте.</p>
        <span class="small" style="margin-top:auto">Сегодня: <b>${(P.tasbih && P.tasbih.days && P.tasbih.days[window.T.today()]) || 0}</b> ${ic('right')}</span></a>
      ${(() => { const { i, h } = window.T.hadithOfDay(); return `<a class="card hd-day" href="#/hadith/${i + 1}"><div class="row">${stk('quote', 'sm')}<div class="eyebrow" style="margin:0">Хадис дня</div></div>
        <div class="hd-ar" lang="ar">${esc(h.ar.length > 90 ? h.ar.slice(0, h.ar.indexOf('،', 40) > 0 ? h.ar.indexOf('،', 40) : 90) + '…' : h.ar)}</div><p class="hd-ru">«${esc(h.ru)}»</p><span class="small muted">${esc(h.src)} · все хадисы ${ic('right')}</span></a>`; })()}
    </div>
  </section>

  <section class="section">
    <div class="sec-head"><h2>Путь обучения</h2><span class="spacer"></span><a href="#/alippe" class="link-more">Весь курс ${ic('right')}</a></div>
    <div class="course-band card">
      <a class="cb-book" href="#/book/${bk.id}" title="Открыть учебник">${A.cover(bk)}</a>
      <div class="cb-main">
        <div class="cb-top"><div><div class="eyebrow">Курс по учебнику</div><h3>${esc(bk.title)}</h3><p class="small muted" style="margin:0">${esc(bk.author)} · ${esc(bk.ru)}</p></div>
          <a class="btn" href="#/alippe/${na.id}">${aDone ? 'Урок ' + (A.ALL.indexOf(na) + 1) + ': ' + esc(na.title) : 'Первый урок'} ${ic('right')}</a></div>
        <div class="steps7">${parts.map(p => { const dn = p.lessons.filter(l => P.alippe[l.id]).length, full = dn === p.lessons.length, cur = p.lessons.includes(na) && !full;
          return `<a class="s7 ${full ? 'done' : ''} ${cur ? 'cur' : ''}" href="#/alippe/${(p.lessons.find(l => !P.alippe[l.id]) || p.lessons[0]).id}">
            <span class="s7-n">${full ? ic('check') : p.n}</span><span class="s7-t">${p.title}</span><span class="s7-b"><i style="width:${dn / p.lessons.length * 100}%"></i></span></a>`; }).join('')}</div>
      </div>
    </div>
  </section>



  <section class="section ayah-grid">
    <div class="card ayah-day">
      <div class="ad-head">${stk('night', 'md')}<div><div class="eyebrow" style="margin:0">Аят дня</div><div class="small muted">Сура «${esc(ds.name)}» · ${dv.k}${hj ? ' · ' + hj : ''}</div></div></div>
      <div class="ad-frame"><div class="q ad-ar" lang="ar">${dv.w.map((w, i) => `<span class="adw" data-w="${dv.k}:${i + 1}" title="${esc(window.arTr(w.t))} — ${esc(w.ru)}">${S.tj ? tjHtml(w.tj) : esc(w.t)}</span>`).join(' ')} <span class="end-mark">۝${toArabicNum(dv.n)}</span></div></div>
      <div class="ad-tr">${esc(window.arTr(dv.w.map(w => w.t).join(' ')))}</div>
      <p class="ad-ru">${esc(dv.ru)}</p>
      <div class="row"><button class="btn sm" id="day-play">${ic('play')} Послушать аят</button><button class="btn sm ghost" id="day-words">${ic('words')} По словам</button><a class="btn sm ghost" href="#/quran/${vs}/${va}">Читать суру ${ic('right')}</a></div>
    </div>
    <div class="card howto">
      <div class="ad-head">${stk('bulb', 'md')}<div class="eyebrow" style="margin:0">Как заниматься</div></div>
      <ul class="steps">
        <li>${stk('calendar', 'sm')}<div><b>10–15 минут каждый день.</b> Регулярность важнее длительности.</div></li>
        <li>${stk('ear', 'sm')}<div><b>Слушайте и повторяйте вслух.</b> Произносите звук, пока не получится так же.</div></li>
        <li>${stk('books', 'sm')}<div><b>Занимайтесь по учебнику</b> по порядку и закрепляйте уроки в <a href="#/practice">«Практике»</a>.</div></li>
        <li>${stk('pray', 'sm')}<div><b>Читайте знающему человеку.</b> Учитель услышит то, что трудно заметить самому.</div></li>
      </ul>
    </div>
  </section>

  <section class="section">
    <div class="sec-head"><h2>Библиотека</h2><span class="spacer"></span><a href="#/books" class="link-more">Все книги ${ic('right')}</a></div>
    <div class="shelf home-shelf">${BOOKS.map(b => `<a class="bcard" href="#/book/${b.id}">${A.cover(b)}<div class="bc-meta"><h3>${esc(b.title)}</h3><p class="small muted">${esc(b.author)}${b.year ? ', ' + b.year : ''}</p></div></a>`).join('')}</div>
  </section>

  <section class="section">
    <div class="sec-head"><h2>Что ещё есть на сайте</h2><span class="spacer"></span><a href="#/more" class="link-more">Все разделы ${ic('right')}</a></div>
    <div class="grid g3">
      <a class="pcard" href="#/hifz"><div class="pi">${stk('brain', 'sticker lg')}</div><h3>Заучивание сур</h3><p>Слушайте и повторяйте, скрывайте слова, проверяйте себя — аят за аятом.</p></a>
      <a class="pcard" href="#/names"><div class="pi">${stk('starcrescent', 'sticker lg')}</div><h3>99 имён Аллаха</h3><p>Значения, озвучка, карточки для запоминания и тест.</p></a>
      <a class="pcard" href="#/calendar"><div class="pi">${stk('night', 'sticker lg')}</div><h3>Исламский календарь</h3><p>Месяцы хиджры, праздники, памятные ночи и дни желательного поста.</p></a>
      <a class="pcard" href="#/achievements"><div class="pi">${stk('trophy', 'sticker lg')}</div><h3>Достижения</h3><p>Получено ${window.T.achSummary ? window.T.achSummary().join(' из ') : ''} — за учёбу, чтение Корана и зикр.</p></a>
      <a class="pcard" href="#/quran/learn"><div class="pi">${stk('book', 'sticker lg')}</div><h3>Пословный разбор сур</h3><p>14 сур, где у каждого слова есть перевод, транскрипция и голос чтеца.</p></a>
      <a class="pcard" href="#/practice"><div class="pi">${stk('target', 'sticker lg')}</div><h3>Тренажёры</h3><p>Звук → буква, похожие звуки, формы букв, слова на слух и карточки.</p></a>
    </div>
  </section>`;
  $('#day-play').onclick = e => Sound.play(URL.ayah(+vs, +va), e.currentTarget);
  let tk = 0;
  $('#day-words').onclick = async () => {
    const my = ++tk;
    for (const w of $$('.adw', root)) { const ok = await Sound.play(URL.word(WORDS[w.dataset.w].a), w); if (!ok || my !== tk) break; await new Promise(r => setTimeout(r, 200)); }
  };
});

/* ================= ALPHABET ================= */
const FILTERS = [
  ['all', 'Все 28', () => true], ['sun', 'Солнечные', l => l.sun, 'sun'], ['moon', 'Лунные', l => !l.sun, 'crescent'],
  ['heavy', 'Тяжёлые', l => l.heavy], ['qal', 'Калькаля', l => l.qalqala], ['nj', 'Не соединяются слева', l => !l.joins],
  ['throat', 'Горловые', l => l.zone === 'throat'], ['learned', 'Выученные', l => P.letters[l.id], 'check']
];
route(/^alphabet(?:\/(\w+))?$/, (root, tab = 'letters') => {
  const tabs = [['letters', 'Буквы'], ['syllables', 'Слоги'], ['forms', 'Формы'], ['zones', 'Места выхода']];
  root.innerHTML = head('Алфавит', '28 букв арабского алфавита', 'Нажмите на кнопку со звуком, чтобы услышать название буквы, или откройте карточку — там произношение, формы, слоги, живой голос и пример из Корана.', 'pen') + `
    <div class="row" style="margin-bottom:20px"><div class="seg">${tabs.map(([k, n]) => `<button class="${k === tab ? 'on' : ''}" data-tab="${k}">${n}</button>`).join('')}</div>
    <span class="spacer"></span><span class="small muted voice-note">${stk('speaking', 'xs')} Голос: ${voiceName()} · <a href="#/progress">сменить</a></span></div>
    <div id="abc-body"></div>`;
  $$('[data-tab]', root).forEach(b => b.onclick = () => { location.hash = '#/alphabet/' + b.dataset.tab; });
  const body = $('#abc-body');

  if (tab === 'letters') {
    let f = 'all', showForms = false;
    body.innerHTML = `<div class="row" style="margin-bottom:6px"><div class="filters">${FILTERS.map(([k, n, , s]) => `<button class="fchip ${k === f ? 'on' : ''}" data-f="${k}">${s ? stk(s, 'xs') : ''}${n}</button>`).join('')}</div>
      <span class="spacer"></span><label class="toggle"><input type="checkbox" id="sf"> Формы</label></div><div class="abc" id="abc"></div>
      <p class="small muted" style="margin-top:16px">Буквы расположены в арабском порядке — справа налево.</p>`;
    const draw = () => {
      const fn = FILTERS.find(x => x[0] === f)[2];
      $('#abc').innerHTML = L.map(l => { const fm = forms(l); return `<a class="lcard ${fn(l) ? '' : 'dim'} ${P.letters[l.id] ? 'learned' : ''}" href="#/letter/${l.id}">
        <button class="play" data-snd="${l.id}_name" aria-label="Послушать">${ic('play')}</button>${P.letters[l.id] ? `<span class="done-mark">${ic('check')}</span>` : ''}
        <div class="glyph">${l.c}</div><div class="nm">${l.name}</div><div class="tr">${l.tr}</div>
        ${showForms ? `<div class="forms-mini">${fm.ini} ${fm.med} ${fm.fin}</div>` : ''}</a>`; }).join('');
    };
    $$('[data-f]', body).forEach(b => b.onclick = () => { f = b.dataset.f; $$('[data-f]', body).forEach(x => x.classList.toggle('on', x === b)); draw(); });
    $('#sf').onchange = e => { showForms = e.target.checked; draw(); };
    draw();
  }

  if (tab === 'syllables') {
    const groups = [['short', 'Короткие гласные', ['a', 'i', 'u']], ['sukun', 'С сукуном', ['a', 's']], ['long', 'Долгие (мадд)', ['a', 'aa', 'i', 'ii', 'u', 'uu']], ['tanwin', 'Танвин', ['an', 'in', 'un']], ['all', 'Все', ['a', 'i', 'u', 's', 'aa', 'ii', 'uu', 'an', 'in', 'un']]];
    let g = 'short';
    body.innerHTML = `<div class="row" style="margin-bottom:16px"><div class="filters" style="margin:0">${groups.map(([k, n]) => `<button class="fchip ${k === g ? 'on' : ''}" data-g="${k}">${n}</button>`).join('')}</div></div>
      <div class="tip" style="margin-bottom:16px">Нажмите на слог, чтобы услышать его. Нажмите на букву в начале строки — прозвучит весь ряд по очереди. Повторяйте вслух за диктором. Долгие гласные звучат вдвое дольше коротких.</div>
      <div class="warn" style="margin-bottom:16px"><b>Слоги озвучены синтезатором речи — это ориентир, а не эталон.</b> Автоматическая проверка показала, что синтезатор может искажать межзубные и «тяжёлые» звуки (ث ذ ظ ص ض ط ق). Эталон — живой чтец: на странице каждой буквы есть пример из Корана в его исполнении. Сверяйте произношение с учителем.</div>
      <div class="card" style="padding:10px"><div id="syl"></div></div>`;
    const draw = () => {
      $('#syl').innerHTML = sylTable(L.map(l => l.id), groups.find(x => x[0] === g)[2]);
      $$('.syll th.rowh', body).forEach(th => { th.title = 'Проиграть ряд'; th.onclick = async () => {
        for (const b of $$('.scell', th.parentElement)) { const [id, k] = b.dataset.snd.split('_'); if (!(await Sound.play(URL.letter(id, k), b))) break; await new Promise(r => setTimeout(r, 220)); }
      }; });
    };
    $$('[data-g]', body).forEach(b => b.onclick = () => { g = b.dataset.g; $$('[data-g]', body).forEach(x => x.classList.toggle('on', x === b)); draw(); });
    draw();
  }

  if (tab === 'forms') {
    body.innerHTML = `<div class="tip" style="margin-bottom:16px">В слове буквы соединяются и меняют форму. Шесть букв (ا د ذ ر ز و) не соединяются со следующей — у них только две формы.</div>
      <div class="card" style="padding:8px 14px">${formsTable(L.map(l => l.id))}</div>`;
  }

  if (tab === 'zones') {
    const order = ['throat', 'root', 'mid', 'side', 'tip', 'lips', 'nose', 'jawf'];
    const zl = z => z === 'nose' ? 'نّ مّ' : z === 'jawf' ? 'ا و ي' : L.filter(l => l.zone === z).map(l => l.c).join(' ');
    body.innerHTML = `<p class="muted" style="max-width:760px">Каждый арабский звук рождается в определённом месте — <b>махрадже</b>. Если знать, откуда выходит звук, гораздо легче произнести его правильно. Звуки идут от глубины горла к губам:</p>
      <div class="card"><div class="zones">${order.map(z => `<button class="zone" data-z="${z}"><div class="zn">${window.ZONES[z].name}</div><div class="zl">${zl(z)}</div></button>`).join('')}</div>
      <div class="zone-flow"><span>${ic('left')} глубже: горло</span><span>ближе к выходу: губы, нос ${ic('right')}</span></div></div>
      <div id="zone-info" class="section" style="margin-top:20px"></div>`;
    const showZ = z => {
      $$('.zone', body).forEach(b => b.classList.toggle('on', b.dataset.z === z));
      const Z = window.ZONES[z]; const ls = L.filter(l => l.zone === z);
      $('#zone-info').innerHTML = `<div class="card"><div class="row"><h3 style="margin:0">${Z.name}</h3><span class="ar" style="font-size:22px;color:var(--accent-2);margin-left:auto">${Z.ar}</span></div>
        <p style="margin-top:8px">${Z.desc}</p>${ls.length ? `<div class="mletters">${ls.map(miniLetter).join('')}</div>` : ''}</div>`;
    };
    $$('.zone', body).forEach(b => b.onclick = () => showZ(b.dataset.z));
    showZ('throat');
  }
});

function formsTable(ids) {
  return `<table class="ftable"><thead><tr><th>Отдельно</th><th>В начале</th><th>В середине</th><th>В конце</th><th></th></tr></thead><tbody>` +
    ids.map(id => { const l = LBY[id], f = forms(l); return `<tr><td>${f.iso}</td><td>${f.ini}</td><td>${f.med}</td><td>${f.fin}</td><td class="nm"><a href="#/letter/${l.id}">${l.name}</a></td></tr>`; }).join('') + '</tbody></table>';
}
function miniLetter(l) {
  return `<a class="mletter" href="#/letter/${l.id}"><div class="top"><span class="g ar">${l.c}</span><button class="play" data-snd="${l.id}_name" aria-label="Послушать">${ic('play')}</button></div>
    <span class="n">${l.name} <span class="muted" style="font-weight:600">· ${l.tr}</span></span><span class="s">${l.sound}</span></a>`;
}
function muqCard(m, l) {
  const parts = m.ar;
  return `<button class="muq" data-muq="${m.k}" title="Послушать начало суры «${esc(m.sura)}»"><span class="muq-play">${ic('play')}</span>
    <span class="q muq-ar">${l ? parts : parts}</span><span class="muq-ru">${m.ru}</span><span class="muq-s">сура ${m.k.split(':')[0]} · ${m.sura}</span></button>`;
}

/* ================= LETTER ================= */
route(/^letter\/(\w+)$/, (root, id) => {
  const l = LBY[id]; if (!l) { location.hash = '#/alphabet'; return; }
  const f = forms(l), prev = L[l.i - 1], next = L[l.i + 1];
  const ex = WORDS[l.ex];
  const nat = (window.NATIVE_OK || []).includes(l.id) && NATIVE[l.id]; // только записи, подтверждённые проверкой
  const muq = MUQ.filter(m => m.ids.includes(l.id));
  root.innerHTML = `
    <div class="crumbs"><a href="#/alphabet">${ic('left')} Алфавит</a><span class="spacer"></span>
      ${prev ? `<a class="btn sm ghost" href="#/letter/${prev.id}" title="${prev.name}">${ic('left')} <span class="ar">${prev.c}</span><span class="cn"> ${prev.name}</span></a>` : ''}
      ${next ? `<a class="btn sm ghost" href="#/letter/${next.id}" title="${next.name}"><span class="cn">${next.name} </span><span class="ar">${next.c}</span> ${ic('right')}</a>` : ''}</div>
    <div class="lhero">
      <div class="lbig"><div class="glyph">${l.c}</div><div class="ar-name">${l.ar}</div>
        <div class="row" style="margin-top:12px;justify-content:center"><button class="play lg" data-snd="${l.id}_name" title="Название буквы">${ic('play')}</button><button class="btn sm ghost" data-snd="${l.id}_a">Звук «${syl(l, 'a')}»</button></div></div>
      <div class="card">
        <div class="eyebrow">Буква ${l.i + 1} из 28</div>
        <h1 style="margin-bottom:4px">${l.name} <span class="muted" style="font-size:.6em;font-family:var(--f-ui)">[${l.tr}]</span></h1>
        <p class="l-sound">${l.sound}</p>
        ${badges(l)}
        <p style="margin-top:14px">${l.desc}</p>
        <div class="tip">${l.tip}</div>
        <p class="small muted" style="margin:12px 0 0">Место выхода: <a href="#/alphabet/zones">${window.ZONES[l.zone].name}</a></p>
      </div>
    </div>

    <div class="section grid g2" style="margin-top:22px">
      <div class="card"><div class="card-h">${stk('headphone', 'md')}<div><h3>Послушайте</h3><p class="small muted">Сравните разные голоса и повторяйте вслух.</p></div></div>
        <div class="voices">
          <div class="vrow"><button class="play" data-snd="${l.id}_name" aria-label="Послушать">${ic('play')}</button><div><b>Название буквы</b><span>диктор ${voiceName()} · <a href="#/progress">сменить голос</a></span></div></div>
          ${nat ? `<div class="vrow"><button class="play gold" data-native="${l.id}" aria-label="Послушать">${ic('play')}</button><div><b>Живой голос носителя языка</b><span>запись <a href="${nat.src}" target="_blank" rel="noopener">Lingua Libre</a> · ${esc(nat.by)} · ${esc(nat.lic)}</span></div></div>` : ''}
          ${muq.map(m => `<div class="vrow"><button class="play gold" data-muq="${m.k}" aria-label="Послушать">${ic('play')}</button><div><b>В Коране: <span class="q vr-q">${m.ar}</span> — ${m.ru}</b><span>начало суры «${m.sura}» в исполнении чтеца</span></div></div>`).join('')}
        </div>
        ${muq.length ? `<p class="small muted" style="margin:10px 0 0">${stk('starcrescent', 'xs')} Эта буква — одна из 14 «букв-загадок», с которых начинаются суры. <a href="#/lesson/16">Подробнее</a></p>` : ''}
      </div>
      <div class="card"><div class="card-h">${stk('book', 'md')}<div><h3>Пример из Корана</h3><p class="small muted">Нажмите на слово — его прочитает чтец. Буква выделена цветом.</p></div></div>
        <div class="words" style="justify-content:center">${wordHtml(l.ex, { big: true, hlLetter: l })}</div>
        <p class="small muted" style="text-align:center;margin:10px 0 0">Сура ${ex.vk.split(':')[0]}, аят ${ex.vk.split(':')[1]}</p></div>
    </div>

    <div class="section card"><div class="card-h">${stk('speaker', 'md')}<div><h3>Все слоги с буквой ${l.name}</h3><p class="small muted">Короткие, с сукуном, долгие и с танвином. Синтезированный голос — ориентир; эталон — пример чтеца выше.</p></div></div>
      <div class="syll-wrap"><table class="syll"><tbody><tr>${window.VOWELS.map(v => `<td>${sylCell(l, v.key)}<div class="small muted" style="text-align:center;font-size:11px;margin-top:2px">${v.name}</div></td>`).join('')}</tr></tbody></table></div></div>

    <div class="section grid g2">
      <div class="card"><div class="card-h">${stk('puzzle', 'md')}<div><h3>Формы буквы</h3><p class="small muted">Как буква выглядит в разных частях слова.</p></div></div><div class="forms">
        <div class="form"><div class="f">${f.iso}</div><div class="fl">отдельно</div></div>
        <div class="form"><div class="f">${f.ini}</div><div class="fl">в начале</div></div>
        <div class="form"><div class="f">${f.med}</div><div class="fl">в середине</div></div>
        <div class="form"><div class="f">${f.fin}</div><div class="fl">в конце</div></div></div>
        ${!l.joins ? '<p class="small muted" style="margin:12px 0 0">Эта буква не соединяется со следующей, поэтому начальная форма совпадает с отдельной.</p>' : ''}
      </div>
      <div class="card"><div class="card-h">${stk('scale', 'md')}<div><h3>Не перепутайте</h3><p class="small muted">Похожие по звуку или написанию буквы. Сравните на слух:</p></div></div>
        <div class="compare">${l.similar.map(sid2 => { const s = LBY[sid2]; return `<div class="cpair">
          <div class="cside"><button data-snd="${l.id}_a">${syl(l, 'a')}</button><span>${l.name}</span></div><span class="vs">или</span>
          <div class="cside"><button data-snd="${s.id}_a">${syl(s, 'a')}</button><span><a href="#/letter/${s.id}">${s.name}</a></span></div></div>`; }).join('')}</div></div>
    </div>

    <div class="section row" style="justify-content:center">
      <button class="btn ${P.letters[l.id] ? 'ghost' : ''}" id="learn">${P.letters[l.id] ? ic('check') + ' Выучено — снять отметку' : 'Отметить как выученную'}</button>
      ${next ? `<a class="btn ghost" href="#/letter/${next.id}">Следующая: ${next.name} <span class="ar">${next.c}</span> ${ic('right')}</a>` : `<a class="btn ghost" href="#/practice">К тренажёрам ${ic('right')}</a>`}
    </div>`;
  $('#learn').onclick = () => {
    if (P.letters[l.id]) delete P.letters[l.id]; else { P.letters[l.id] = true; addXP(3); toast('Буква ' + l.name + ' выучена! +3 опыта', 'sparkles'); }
    saveP(); window.T.render();
  };
});

/* ================= LESSONS ================= */
route(/^lessons$/, root => {
  const A = window.T.alippe, bk = A.bookById(window.ALIPPE_BOOK), na = A.nextA();
  root.innerHTML = head('Курсы', 'Уроки', 'Два пути: подробный курс по учебнику «Құран әліппесі» и короткий базовый курс. Они дополняют друг друга — начните с курса по учебнику.', 'books') +
    `<div class="ref-tiles">${[['#/alphabet', 'abc', 'Алфавит'], ['#/alphabet/syllables', 'speaker', 'Слоги'], ['#/tajweed', 'palette', 'Таджвид'], ['#/practice', 'target', 'Тренажёры'], ['#/practice/cards', 'cards', 'Карточки']].map(([h, i, n]) => `<a class="ref" href="${h}">${stk(i, 'sm')}${n}</a>`).join('')}</div>
    <a class="card feat-book course-feat" href="#/alippe">${A.cover(bk, 'sm')}<div><span class="pill gold">Основной курс</span><h2>Курс по учебнику Тобашева</h2>
      <p class="muted" style="margin:0 0 8px">${esc(bk.title)} — 7 разделов, ${A.ALL.length} уроков, упражнения из книги со звуком и тесты.</p>
      <div class="ch-prog"><div class="bar"><i style="width:${A.done() / A.ALL.length * 100}%"></i></div><span><b>${A.done()}</b> из ${A.ALL.length}</span></div>
      <span class="btn sm">${A.done() ? 'Продолжить: ' + esc(na.title) : 'Начать курс'} ${ic('right')}</span></div></a>
    <div class="sec-head" style="margin-top:40px"><h2>Базовый курс</h2><span class="spacer"></span><span class="pill ${lessonsDone() === LESSONS.length ? 'ok' : ''}">${lessonsDone()} / ${LESSONS.length}</span></div>
    <p class="muted" style="margin:-4px 0 0">${LESSONS.length} коротких уроков: буквы по группам, огласовки, особые знаки Мусхафа и первое чтение Аль-Фатихи.</p>` +
    STAGES.map((st, i) => `<div class="stage-title">${stk(st.stk, 'sticker md')}<div><span class="eyebrow" style="margin:0">Этап ${i + 1}</span><h2>${st.name}</h2></div><span class="muted small">${st.desc}</span></div>
      <div class="lesson-list">${st.lessons.map(n => { const ls = LESSONS.find(x => x.n === n); return `<a class="litem ${P.lessons[n] ? 'done' : ''}" href="#/lesson/${n}">
        <div class="li-ic">${P.lessons[n] ? ic('check') : lessonIcon(ls)}</div><div><div class="li-n">УРОК ${n}</div><div class="li-t">${ls.title}</div></div><div class="li-m">~${ls.min} мин ${ic('right')}</div></a>`; }).join('')}</div>`).join('');
});

route(/^lesson\/(\d+)$/, (root, n) => {
  n = +n; const ls = LESSONS.find(x => x.n === n); if (!ls) { location.hash = '#/lessons'; return; }
  const prev = LESSONS.find(x => x.n === n - 1), next = LESSONS.find(x => x.n === n + 1);
  root.innerHTML = `<div class="lesson"><div class="crumbs"><a href="#/lessons">${ic('left')} Все уроки</a></div>
    <div class="lesson-head"><div class="lh-ic">${lessonIcon(ls)}</div><div><div class="eyebrow">Урок ${n} из ${LESSONS.length} · ~${ls.min} мин</div><h1>${ls.title}</h1></div></div>
    <div class="lesson-body" id="lb"></div>
    <div class="card done-card">
      ${stk(P.lessons[n] ? 'check' : 'clap', 'sticker lg')}
      ${P.lessons[n] ? '<p style="margin-bottom:12px"><b>Урок пройден</b></p>' : '<p class="muted" style="margin-bottom:12px">Разобрались с материалом? Отметьте урок, чтобы сохранить прогресс.</p>'}
      <button class="btn ${P.lessons[n] ? 'ghost' : ''}" id="done">${P.lessons[n] ? 'Пройти заново' : ic('check') + ' Урок пройден'}</button></div>
    <div class="lnav">${prev ? `<a class="btn ghost" href="#/lesson/${prev.n}">${ic('left')} ${prev.short}</a>` : '<span></span>'}${next ? `<a class="btn" href="#/lesson/${next.n}">Урок ${next.n}: ${next.short} ${ic('right')}</a>` : `<a class="btn" href="#/tajweed">К таджвиду ${ic('right')}</a>`}</div></div>`;
  const lb = $('#lb');
  ls.blocks.forEach(b => lb.appendChild(block(b)));
  $('#done').onclick = () => {
    if (P.lessons[n]) { delete P.lessons[n]; saveP(); window.T.render(); return; }
    P.lessons[n] = true;
    ls.blocks.filter(b => b.t === 'letters').forEach(b => b.ids.forEach(id => P.letters[id] = true));
    addXP(10); toast('Урок ' + n + ' пройден! +10 опыта', 'party');
    location.hash = next ? '#/lesson/' + next.n : '#/tajweed';
  };
});

function el(html) { const d = document.createElement('div'); d.innerHTML = html; return d.children.length === 1 ? d.firstElementChild : d; }
function block(b) {
  switch (b.t) {
    case 'p': return el('<p>' + b.h + '</p>');
    case 'h': return el('<h3>' + b.h + '</h3>');
    case 'tip': return el('<div class="tip">' + b.h + '</div>');
    case 'warn': return el('<div class="warn">' + b.h + '</div>');
    case 'list': return el('<ul>' + b.items.map(x => '<li>' + x + '</li>').join('') + '</ul>');
    case 'cta': return el('<div style="text-align:center"><a class="btn gold" href="' + b.href + '">' + b.h + ' ' + ic('right') + '</a></div>');
    case 'letters': return el('<div class="mletters">' + b.ids.map(id => miniLetter(LBY[id])).join('') + '</div>');
    case 'syll': return el('<div class="card" style="padding:10px">' + sylTable(b.ids, b.cols) + '</div>');
    case 'forms': return el('<div class="card" style="padding:8px 14px">' + formsTable(b.ids) + '</div>');
    case 'muq': return el('<div class="muqs">' + MUQ.map(m => muqCard(m)).join('') + '</div>');
    case 'words': {
      const hint = b.reveal ? '<p class="small muted" style="margin:0 0 8px">Прочитайте сами, затем нажмите на слово — откроется транскрипция и прозвучит чтец.</p>' : '';
      return el('<div>' + hint + '<div class="words">' + b.keys.map(k => {
        const hl = b.hl ? L.find(l => l.ex === k) : null;
        return wordHtml(k, { big: b.big, reveal: b.reveal, hlLetter: hl, showKey: true });
      }).join('') + '</div></div>');
    }
    case 'marks': return el('<div class="marks">' + b.items.map(m => `<div class="mark"><div class="mg">${m.m}</div><div><div class="mn">${m.name}</div><div class="ma">${m.ar}</div><div class="md">${m.desc}</div></div></div>`).join('') + '</div>');
    case 'signs': return el('<div class="marks">' + window.SIGNS.map(m => `<div class="mark"><div class="mg">${m.m}</div><div><div class="mn">${m.name}</div><div class="md">${m.desc}</div></div></div>`).join('') + '</div>');
    case 'waqf': return el('<div class="marks">' + window.WAQF.map(m => `<div class="mark"><div class="mg waqf">${m.m}</div><div><div class="mn">${m.name}</div><div class="md">${m.desc}</div></div></div>`).join('') + '</div>');
    case 'compare': return el('<div><p class="small muted" style="margin-bottom:8px">Послушайте разницу:</p><div class="compare">' + b.pairs.map(([a, c]) => { const A = LBY[a], C = LBY[c]; return `<div class="cpair">
      <div class="cside"><button data-snd="${A.id}_a">${syl(A, 'a')}</button><span>${A.name}</span></div><span class="vs">или</span>
      <div class="cside"><button data-snd="${C.id}_a">${syl(C, 'a')}</button><span>${C.name}</span></div></div>`; }).join('') + '</div></div>');
    case 'sunmoon': return el(`<div class="sunmoon"><div class="sm-box sun"><h3>${stk('sun', 'sm')} Солнечные (14)</h3><div class="sml">${L.filter(l => l.sun).map(l => l.c).join(' ')}</div></div>
      <div class="sm-box moon"><h3>${stk('crescent', 'sm')} Лунные (14)</h3><div class="sml">${L.filter(l => !l.sun).map(l => l.c).join(' ')}</div></div></div>`);
    case 'surah': {
      const s = surahById(b.n);
      return el('<div class="card">' + s.verses.map(v => `<div style="margin-bottom:14px"><div class="words">${v.w.map((w, i) => wordHtml(v.k + ':' + (i + 1), { reveal: true })).join('')}<span class="end-mark q">۝${toArabicNum(v.n)}</span></div>
        <p class="small muted" style="margin:6px 4px 0">${esc(v.ru)}</p></div>`).join('') + '</div>');
    }
    case 'quiz': {
      const box = el('<div><h3 style="margin-top:10px">Проверьте себя</h3><div class="qbox"></div></div>');
      const make = () => b.q.map(q => ({ q: q.q, o: shuffle(q.o.map((h, k) => ({ h, v: k }))), a: q.a }));
      mountQuiz($('.qbox', box), make(), { mini: true, xpPer: 1, regen: make });
      return box;
    }
    case 'autoquiz': {
      const box = el('<div><h3 style="margin-top:10px">Проверьте себя</h3><div class="qbox"></div></div>');
      const make = () => letterQuiz(b.ids, 5);
      mountQuiz($('.qbox', box), make(), { mini: true, xpPer: 1, regen: make });
      return box;
    }
  }
  return el('<div></div>');
}
function letterQuiz(ids, n) {
  const pool = ids.map(id => LBY[id]);
  return Array.from({ length: n }, (_, k) => {
    const l = pick(pool); const others = sample(pool.filter(x => x !== l), 3);
    if (k % 2 === 0) return { q: 'Какую букву вы слышите?', audio: btn => Sound.play(URL.letter(l.id, 'a'), btn), o: shuffle([l, ...others]).map(x => ({ h: syl(x, 'a'), v: x.id, cls: 'ar-opt' })), a: l.id, explain: syl(l, 'a') + ' — ' + l.name };
    return { q: 'Как называется эта буква?', prompt: '<div class="big-ar">' + l.c + '</div>', o: shuffle([l, ...others]).map(x => ({ h: x.name, v: x.id })), a: l.id, after: () => window.T.letterName(l.id) };
  });
}
window.T.letterQuiz = letterQuiz;
window.T.block = block;
window.T.miniLetter = miniLetter;

/* ================= TAJWEED ================= */
route(/^tajweed$/, root => {
  const T = window.TAJWEED;
  const examples = r => {
    let keys = r.keys || [];
    if (r.auto && r.cls) {
      const seen = new Set(); keys = [];
      for (const k of window.T.WORD_KEYS) { const w = WORDS[k]; if (w.tj.includes('class=' + r.cls + '>') && !seen.has(w.t)) { seen.add(w.t); keys.push(k); if (keys.length >= 6) break; } }
    }
    return keys.map(k => r.pair ? phraseHtml(k, { tj: true, showKey: true }) : wordHtml(k, { tj: true, showKey: true })).join('');
  };
  root.innerHTML = head('Таджвид', 'Правила чтения Корана', 'Таджвид — это «украшение» чтения: правильное произношение каждой буквы и правила их взаимодействия. Цвета ниже совпадают с подсветкой в разделе «Чтение». Все примеры — живые: нажмите, чтобы услышать.', 'palette') + `
    <div class="tj-layout"><nav class="tj-side">${T.map(g => `<div class="g">${g.group}</div>` + g.items.map(r => `<a href="#/tajweed" data-go="${r.id}"><i style="background:${r.color}"></i>${r.name.split(' — ')[0]}</a>`).join('')).join('')}</nav>
    <div>${T.map(g => `<h2 class="group-h">${g.group}</h2>${g.intro ? `<p class="muted">${g.intro}</p>` : ''}` + g.items.map(r => `<div class="card rule" id="r-${r.id}" style="--rc:${r.color}">
      <div class="rule-h"><span class="sw" style="background:${r.color}"></span><h3>${r.name}</h3><span class="ra">${r.ar}</span></div>
      <p>${r.text}</p>${r.points ? '<ul>' + r.points.map(p => '<li>' + p + '</li>').join('') + '</ul>' : ''}
      <div class="ex-label">Примеры из Корана</div><div class="words">${examples(r)}</div></div>`).join('')).join('')}
      <div class="card section next-card">${stk('book', 'sticker lg')}<div><h3>Что дальше?</h3><p style="margin:0">Откройте любую суру в разделе <a href="#/read">Чтение</a> и включите «Таджвид» — правила будут подсвечены цветом прямо в тексте. Слушайте чтеца и сравнивайте со своим чтением.</p></div></div>
    </div></div>`;
  $$('[data-go]', root).forEach(a => a.onclick = e => { e.preventDefault(); $('#r-' + a.dataset.go).scrollIntoView({ behavior: 'smooth' }); });
});

/* ================= READ LIST ================= */
function surahMap() {
  return `<div class="smap">${ALL_SURAHS.map(s => { const st = P.surahs[sid(s)] || 0; return `<a class="smap-c ${STATUS[st][1]}" href="${surahHref(s)}" title="${esc(s.name)} — ${STATUS[st][0]}"><b>${s.n === 2 ? '2:255' : s.n}</b><span class="q">${s.ar}</span></a>`; }).join('')}</div>
    <div class="smap-legend">${STATUS.map(([n, c]) => `<span><i class="${c}"></i>${n}</span>`).join('')}</div>`;
}
route(/^read$/, root => {
  const last = P.last && surahById(P.last);
  const la = P.lastAyah && last && P.lastAyah.id === sid(last) ? P.lastAyah.n : 0;
  const bms = P.bm.map(k => { const [id, n] = k.split(':'); const s = surahById(id); return s && { s, n: +n, k }; }).filter(Boolean);
  root.innerHTML = head('Чтение', 'Суры для практики', 'Короткие суры, которые обычно учат первыми. Каждое слово можно послушать отдельно, аят — целиком, с выбором чтеца и повтором. Отмечайте, что уже читаете и учите наизусть.', 'book') + `
    ${last ? `<a class="card cont-card" href="${surahHref(last, la)}" style="margin-bottom:16px">${stk('bookmark', 'md')}<div><div class="eyebrow">Продолжить чтение</div><h3>${esc(last.name)} — ${esc(last.ru)}</h3>${la ? `<span class="small muted">аят ${la}</span>` : ''}</div><span class="q cont-q">${last.ar}</span></a>` : ''}
    ${bms.length ? `<div class="card" style="margin-bottom:16px"><div class="card-h">${stk('tabs', 'md')}<div><h3>Закладки</h3><p class="small muted">Аяты, которые вы отметили.</p></div></div><div class="bm-list">${bms.map(b => `<a class="bm-chip" href="${surahHref(b.s, b.n)}">${ic('bookmarked')}<b>${esc(b.s.name)}</b><span>аят ${b.n}</span></a>`).join('')}</div></div>` : ''}
    <div class="card" style="margin-bottom:22px"><div class="card-h">${stk('chart', 'md')}<div><h3>Карта сур</h3><p class="small muted">Статус меняется на странице суры. Выучено: <b>${Object.values(P.surahs).filter(v => v === 3).length} из ${ALL_SURAHS.length}</b>.</p></div></div>${surahMap()}</div>
    <div class="surah-list">${ALL_SURAHS.map(s => { const st = P.surahs[sid(s)] || 0; return `<a class="scard" href="${surahHref(s)}"><span class="sn">${s.n === 2 ? '★' : s.n}</span>
      <div><div class="st">${esc(s.name)}</div><div class="ss">${esc(s.ru)} · ${s.verses.length > 1 ? s.verses.length + ' ' + plural(s.verses.length, 'аят', 'аята', 'аятов') : '1 аят'}</div>${st ? `<span class="spill ${STATUS[st][1]}">${STATUS[st][0]}</span>` : ''}</div><span class="sar">${s.ar}</span></a>`; }).join('')}</div>
    <p class="small muted section">Тексты — Мусхаф (риваят Хафс от Асыма), Quran.com. Перевод смыслов — Э. Кулиев. Пословный перевод адаптирован на русский. Аудио — EveryAyah.com и Quran.com.</p>`;
});

/* ================= READER ================= */
const Reader = window.Reader = {
  token: 0,
  stop() { this.token++; Sound.stop(); $$('[data-vi].active, .qword.playing').forEach(x => x.classList.remove('active', 'playing')); const nb = $('#now-bar'); if (nb) nb.remove(); },
  nowBar(text) {
    let nb = $('#now-bar');
    if (!nb) { nb = document.createElement('div'); nb.id = 'now-bar'; nb.className = 'now-bar'; nb.innerHTML = '<span class="eq"><i></i><i></i><i></i></span><span class="nb-t"></span><button>' + ic('stop') + ' Стоп</button>'; document.body.appendChild(nb); nb.querySelector('button').onclick = () => this.stop(); }
    nb.querySelector('.nb-t').textContent = text;
  }
};
route(/^read\/(\w+)(?:\/(\d+))?$/, (root, id, goAyah) => {
  const s = surahById(id); if (!s) { location.hash = '#/read'; return; }
  const key = sid(s);
  P.last = key; saveP();
  const sNum = k => k.split(':').map(Number);
  const hasBism = s.bism && s.n !== 1;
  const status = () => P.surahs[key] || 0;
  root.innerHTML = `
    <div class="crumbs"><a href="#/quran/learn">${ic('left')} Учебные суры</a><span class="spacer"></span><a class="btn sm ghost" href="#/quran/${s.n === 2 ? '2/255' : s.n}">${ic('book')} Открыть в Коране</a></div>
    <div class="reader-head"><div class="rar">${s.n === 2 ? s.ar : 'سُورَةُ ' + s.ar}</div><h2 style="margin:0">${esc(s.name)}</h2>
      <p class="muted" style="margin:4px 0 0">${esc(s.ru)} · ${s.n === 2 ? 'сура «Корова», аят 255' : 'сура ' + s.n + ' · ' + s.verses.length + ' ' + plural(s.verses.length, 'аят', 'аята', 'аятов') + ' · ' + (s.place === 'makkah' ? 'мекканская' : 'мединская')}</p>
      <div class="status-seg"><span class="small muted">Мой статус:</span><div class="seg" id="status">${STATUS.map(([n, c], i) => `<button data-v="${i}" class="${status() === i ? 'on' : ''} ${c}">${n}</button>`).join('')}</div></div></div>
    <div class="toolbar">
      <div class="grp"><button class="btn sm" id="play-all">${ic('play')} Слушать</button>
        <select id="reciter" aria-label="Чтец">${RECITERS.map(([k, n]) => `<option value="${k}" ${k === S.reciter ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      <span class="sep"></span>
      <div class="grp"><div class="seg" id="rate">${[[.75, '0.75×'], [1, '1×']].map(([v, n]) => `<button data-v="${v}" class="${S.rate == v ? 'on' : ''}">${n}</button>`).join('')}</div>
        <select id="rep" aria-label="Повтор"><option value="1">Повтор ×1</option><option value="3">Повтор ×3</option><option value="5">Повтор ×5</option><option value="99">Повтор ∞</option></select></div>
      <span class="sep"></span>
      <div class="grp"><div class="seg" id="view">${[['ayah', 'Аяты'], ['mushaf', 'Мусхаф']].map(([v, n]) => `<button data-v="${v}" class="${S.view === v ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      <span class="sep"></span>
      <button class="btn sm ghost tb-more" id="tb-more">Настройки текста</button>
      <div class="grp tb-opts"><label class="toggle"><input type="checkbox" data-opt="tj" ${S.tj ? 'checked' : ''}> Таджвид</label>
        <label class="toggle"><input type="checkbox" data-opt="tr" ${S.tr ? 'checked' : ''}> Транскрипция</label>
        <label class="toggle"><input type="checkbox" data-opt="wbw" ${S.wbw ? 'checked' : ''}> Перевод слов</label>
        <label class="toggle"><input type="checkbox" data-opt="ru" ${S.ru ? 'checked' : ''}> Перевод аята</label>
        <label class="toggle" title="Транскрипция и перевод скрыты, пока вы не нажмёте на слово"><input type="checkbox" id="selfcheck"> Проверь себя</label></div>
      <span class="spacer"></span>
      <div class="grp"><button class="icon-btn" id="fs-dec" title="Мельче">A−</button><button class="icon-btn" id="fs-inc" title="Крупнее">A+</button></div>
    </div>
    <div class="legend" id="legend" ${S.tj ? '' : 'hidden'}>${window.T.tjLegend()}
      <a href="#/tajweed" style="margin-left:auto">Что это значит?</a></div>
    ${hasBism ? '<div class="bism" id="bism" title="Послушать басмалу">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</div>' : ''}
    <div id="ayahs"></div>
    <div class="row section" style="justify-content:center">${(() => { const i = ALL_SURAHS.indexOf(s); const p = ALL_SURAHS[i - 1], n = ALL_SURAHS[i + 1];
      return (p ? `<a class="btn ghost" href="${surahHref(p)}">${ic('left')} ${esc(p.name)}</a>` : '') + (n ? `<a class="btn ghost" href="${surahHref(n)}">${esc(n.name)} ${ic('right')}</a>` : ''); })()}</div>`;

  const box = $('#ayahs');
  const ayahEls = () => $$('[data-vi]', box);
  const bmKey = v => key + ':' + v.n;
  const applyOpts = () => { box.classList.toggle('no-tr', !S.tr); box.classList.toggle('no-wbw', !S.wbw); box.classList.toggle('no-ru', !S.ru); $('#legend').hidden = !S.tj; };
  const draw = () => {
    const sc = $('#selfcheck').checked;
    if (S.view === 'mushaf') {
      box.className = 'mushaf-box';
      box.innerHTML = '<div class="mushaf">' + s.verses.map((v, vi) => `<span class="m-ayah" data-vi="${vi}">${v.w.map((w, i) => wordHtml(v.k + ':' + (i + 1), { noTr: true })).join('')}<button class="end-mark q" data-act="ayah" title="Аят ${v.n}: послушать">۝${toArabicNum(v.n)}</button></span>`).join('') + '</div>' +
        '<p class="small muted" style="text-align:center;margin-top:12px">Нажмите на слово, чтобы послушать его, или на номер аята — чтобы послушать аят целиком.</p>';
    } else {
      box.className = '';
      box.innerHTML = s.verses.map((v, vi) => `<div class="ayah" data-vi="${vi}" id="a-${v.n}">
        <div class="ayah-tools"><span class="an">${v.k}</span><button data-act="ayah">${ic('play')} Аят</button><button data-act="words">${ic('words')} По словам</button><button data-act="loop">${ic('repeat')} Повторять</button>
          <span class="spacer"></span><button data-act="bm" class="bm ${P.bm.includes(bmKey(v)) ? 'on' : ''}" title="Закладка">${ic(P.bm.includes(bmKey(v)) ? 'bookmarked' : 'bookmark')}</button></div>
        <div class="ayah-words">${v.w.map((w, i) => wordHtml(v.k + ':' + (i + 1), { reveal: sc })).join('')}<span class="end-mark q">۝${toArabicNum(v.n)}</span></div>
        <p class="ayah-ru"><b>${v.n}.</b>${esc(v.ru)}</p></div>`).join('');
    }
    applyOpts();
  };
  draw();

  const remember = vi => { P.lastAyah = { id: key, n: s.verses[vi].n }; if (!P.surahs[key]) { P.surahs[key] = 1; $$('#status button').forEach(x => x.classList.toggle('on', x.dataset.v === '1')); } saveP(); };
  const rep = () => +$('#rep').value;
  const ayahUrl = v => { const [a, b] = sNum(v.k); return URL.ayah(a, b); };
  const reciterName = () => RECITERS.find(r => r[0] === S.reciter)[1];
  async function playFrom(vi, { only = false, loop = 0 } = {}) {
    Reader.stop(); const tk = Reader.token; touchDay();
    if (hasBism && vi === 0 && !only) {
      Reader.nowBar('Басмала · ' + reciterName()); $('#bism').classList.add('playing');
      const ok = await Sound.play(URL.ayah(1, 1), null, { rate: S.rate }); $('#bism').classList.remove('playing');
      if (!ok || tk !== Reader.token) return;
    }
    const end = only ? vi + 1 : s.verses.length;
    for (let i = vi; i < end; i++) {
      const v = s.verses[i]; const div = ayahEls()[i];
      ayahEls().forEach(x => x.classList.remove('active')); div.classList.add('active');
      div.scrollIntoView({ behavior: 'smooth', block: 'center' });
      remember(i);
      const times = loop || rep();
      for (let r = 0; r < times; r++) {
        Reader.nowBar('Аят ' + v.n + (times > 1 ? ' · повтор ' + (r + 1) + (times < 99 ? '/' + times : '') : '') + ' · ' + reciterName());
        const ok = await Sound.play(ayahUrl(v), null, { rate: S.rate });
        if (!ok || tk !== Reader.token) return;
      }
    }
    Reader.stop();
  }
  async function playWords(vi) {
    Reader.stop(); const tk = Reader.token; touchDay(); remember(vi);
    const v = s.verses[vi]; const div = ayahEls()[vi]; div.classList.add('active');
    const btns = $$('.qword', div);
    for (let i = 0; i < btns.length; i++) {
      Reader.nowBar('Аят ' + v.n + ' · слово ' + (i + 1) + ' из ' + btns.length);
      btns[i].classList.remove('hidden-tr');
      const ok = await Sound.play(URL.word(WORDS[btns[i].dataset.w].a), btns[i], { rate: S.rate });
      if (!ok || tk !== Reader.token) return;
      await new Promise(r => setTimeout(r, 250));
    }
    Reader.stop();
  }
  box.onclick = e => {
    const w = e.target.closest('.qword');
    if (w) { Reader.stop(); w.classList.remove('hidden-tr'); remember(+w.closest('[data-vi]').dataset.vi); Sound.play(URL.word(WORDS[w.dataset.w].a), w, { rate: S.rate }); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    const vi = +b.closest('[data-vi]').dataset.vi;
    if (b.dataset.act === 'ayah') playFrom(vi, { only: true });
    if (b.dataset.act === 'words') playWords(vi);
    if (b.dataset.act === 'loop') playFrom(vi, { only: true, loop: 99 });
    if (b.dataset.act === 'bm') {
      const k = bmKey(s.verses[vi]), on = P.bm.includes(k);
      if (on) P.bm = P.bm.filter(x => x !== k); else P.bm.push(k);
      saveP(); b.classList.toggle('on', !on); b.innerHTML = ic(on ? 'bookmark' : 'bookmarked');
      toast(on ? 'Закладка удалена' : 'Аят ' + s.verses[vi].n + ' добавлен в закладки', on ? '' : 'bookmark');
    }
  };
  $('#play-all').onclick = () => playFrom(0);
  if (hasBism) $('#bism').onclick = () => { Reader.stop(); Sound.play(URL.ayah(1, 1), $('#bism'), { rate: S.rate }); };
  $('#reciter').onchange = e => { S.reciter = e.target.value; saveS(); Reader.stop(); toast('Чтец: ' + reciterName(), 'mic'); };
  $$('#rate button').forEach(b => b.onclick = () => { S.rate = +b.dataset.v; saveS(); $$('#rate button').forEach(x => x.classList.toggle('on', x === b)); try { Sound.el.playbackRate = S.rate; } catch (e) {} });
  $$('#view button').forEach(b => b.onclick = () => { Reader.stop(); S.view = b.dataset.v; saveS(); $$('#view button').forEach(x => x.classList.toggle('on', x === b)); draw(); });
  $$('#status button').forEach(b => b.onclick = () => {
    const v = +b.dataset.v; P.surahs[key] = v; if (!v) delete P.surahs[key];
    if (v === 3) { addXP(5); toast('Сура «' + s.name + '» выучена! Машааллах', 'trophy'); } else saveP();
    $$('#status button').forEach(x => x.classList.toggle('on', x === b));
  });
  $$('[data-opt]').forEach(i => i.onchange = () => { S[i.dataset.opt] = i.checked; saveS(); if (i.dataset.opt === 'tj') draw(); else applyOpts(); });
  $('#selfcheck').onchange = draw;
  $('#tb-more').onclick = () => $('.toolbar').classList.toggle('open');
  const fs = d => { S.scale = Math.min(1.8, Math.max(.7, +(S.scale + d).toFixed(2))); saveS(); applyTheme(); };
  $('#fs-dec').onclick = () => fs(-.1); $('#fs-inc').onclick = () => fs(.1);
  if (goAyah) {
    const vi = s.verses.findIndex(v => v.n === +goAyah);
    if (vi >= 0) setTimeout(() => { const d = ayahEls()[vi]; d.scrollIntoView({ block: 'center' }); d.classList.add('flash-hl'); setTimeout(() => d.classList.remove('flash-hl'), 2200); }, 60);
  }
});

/* ================= PROGRESS ================= */
function heatmap(weeks = 18) {
  const d = new Date(); d.setHours(12); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - (weeks - 1) * 7);
  const key = x => x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  const days = new Set(P.days); const t = today();
  let cols = '', months = '', prevM = -1;
  for (let w = 0; w < weeks; w++) {
    let cells = '';
    for (let i = 0; i < 7; i++) {
      const k = key(d), m = Math.floor((P.time[k] || 0) / 60);
      const lv = k > t ? 'fut' : m >= 20 ? 'l4' : m >= 10 ? 'l3' : m >= 5 ? 'l2' : (m > 0 || days.has(k)) ? 'l1' : '';
      cells += `<i class="${lv}${k === t ? ' now' : ''}" title="${d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}: ${m} мин"></i>`;
      if (i === 0) { months += `<span>${d.getMonth() !== prevM ? d.toLocaleDateString('ru-RU', { month: 'short' }).replace('.', '') : ''}</span>`; prevM = d.getMonth(); }
      d.setDate(d.getDate() + 1);
    }
    cols += `<div>${cells}</div>`;
  }
  return `<div class="hm"><div class="hm-m">${months}</div><div class="hm-g">${cols}</div>
    <div class="hm-l"><span>меньше</span><i></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i><span>больше</span></div></div>`;
}
route(/^progress$/, root => {
  const quizNames = window.PRACTICE ? Object.fromEntries(window.PRACTICE.map(p => [p.id, p.name])) : {};
  const totalMin = Math.round(Object.values(P.time).reduce((a, b) => a + b, 0) / 60);
  const weekMin = (() => { let s = 0; const d = new Date(); for (let i = 0; i < 7; i++) { const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); s += P.time[k] || 0; d.setDate(d.getDate() - 1); } return Math.round(s / 60); })();
  const mins = minutesToday();
  root.innerHTML = head('Профиль', 'Прогресс и настройки', 'Всё хранится только в этом браузере — без регистрации. Сделайте резервную копию, чтобы перенести прогресс на другое устройство.', 'chart') + `
    <div class="grid g4">
      <div class="card stat-card">${stk('books', 'md')}<div><div class="big-n">${window.T.alippe.done()}<small> / ${window.T.alippe.ALL.length}</small></div><div class="small muted">уроков учебника · базовых ${lessonsDone()}/${LESSONS.length}</div></div></div>
      <div class="card stat-card">${stk('pen', 'md')}<div><div class="big-n">${lettersDone()}<small> / 28</small></div><div class="small muted">букв</div></div></div>
      <div class="card stat-card">${stk('gem', 'md')}<div><div class="big-n">${P.xp}</div><div class="small muted">очков опыта</div></div></div>
      <div class="card stat-card">${stk('fire', 'md')}<div><div class="big-n">${streak()}</div><div class="small muted">серия · всего ${P.days.length} ${plural(P.days.length, 'день', 'дня', 'дней')}</div></div></div>
    </div>
    <div class="section grid g2 goal-grid">
      <div class="card">
        <div class="card-h">${stk('calendar', 'md')}<div><h3>Время занятий</h3><p class="small muted">Считается, пока вы занимаетесь на сайте или слушаете чтеца.</p></div></div>
        <div class="time-stats"><div><b>${mins}</b><span>мин сегодня</span></div><div><b>${weekMin}</b><span>за 7 дней</span></div><div><b>${totalMin}</b><span>всего минут</span></div></div>
        ${heatmap()}
      </div>
      <div class="card goal-set">
        <div class="card-h">${stk('target', 'md')}<div><h3>Цели дня</h3><p class="small muted">Отдельно: все занятия, чтение Корана и чтение книг.</p></div></div>
        <div class="goals3">${[['all', 'goal', 'Все занятия', [5, 10, 15, 20, 30]], ['q', 'qgoal', 'Чтение Корана', [5, 10, 15, 20, 30, 45]], ['b', 'bgoal', 'Чтение книг', [10, 15, 20, 30, 45, 60]]].map(([k, key, name, opts]) => {
          const m = window.T.minutesOf(k), g = S[key];
          return `<div class="goal-row"><div class="goal-ring">${ring(m / g, 76, 8)}<span><b>${m}</b></span></div><div class="goal-row-t"><b>${name}</b><span class="small muted">${m} из ${g} мин сегодня${m >= g ? ' — выполнено!' : ''}</span>
            <div class="seg sm-seg" data-goalset="${key}">${opts.map(v => `<button data-v="${v}" class="${g === v ? 'on' : ''}">${v}</button>`).join('')}</div></div></div>`; }).join('')}</div>
        <p class="small muted" style="margin:10px 0 0">Время Корана идёт на страницах «Коран», «Мусхаф» и «Пословный разбор», время книг — в читалке библиотеки.</p>
      </div>
    </div>
    <div class="section card"><div class="card-h">${stk('book', 'md')}<div><h3>Карта сур</h3><p class="small muted">Отмечайте статус на странице каждой суры.</p></div></div>${surahMap()}</div>
    <div class="section grid g2">
      <div class="card"><div class="card-h">${stk('pen', 'md')}<h3>Буквы</h3></div><div class="abc mini-abc">${L.map(l => `<a href="#/letter/${l.id}" class="lcard ${P.letters[l.id] ? 'learned' : ''}"><div class="glyph">${l.c}</div></a>`).join('')}</div></div>
      <div class="card"><div class="card-h">${stk('trophy', 'md')}<h3>Лучшие результаты тренажёров</h3></div>${Object.keys(P.quiz).length ? '<ul class="list-check">' + Object.entries(P.quiz).map(([k, v]) => `<li>${quizNames[k] || k}: <b>${v.best}/${v.total}</b> · попыток: ${v.runs}</li>`).join('') + '</ul>' : `<p class="muted">Пока нет результатов. <a href="#/practice">Попробуйте тренажёры ${ic('right')}</a></p>`}</div>
    </div>
    <div class="section card"><div class="card-h">${stk('gear', 'md')}<h3>Настройки</h3></div>
      <div class="grid g2 settings">
        <div><div class="set-l">Голос для букв и слогов</div><div class="voice-pick">${VOICES.map(([k, n, d]) => `<button class="vpick ${S.voice === k ? 'on' : ''}" data-voice="${k}"><b>${n}</b><span>${d}</span></button>`).join('')}
          <button class="play" data-snd="ba_a" title="Послушать пример">${ic('play')}</button></div>
          <p class="small muted" style="margin:6px 0 0">Нейроголоса Microsoft (арабский, Саудовская Аравия). Эталон произношения — чтецы Корана.</p></div>
        <div style="grid-column:1/-1"><div class="set-l">Фон приложения</div>${window.T.bgPicker()}<p class="small muted" style="margin:6px 0 0">Фото — Wikimedia Commons, свободные лицензии; авторы указаны в разделе «Ещё». Изображений пророков нет: в исламе их изображать запрещено.</p></div>
        <div><div class="set-l">Тема</div><div class="seg" id="theme">${[['auto', 'Авто'], ['light', 'Светлая'], ['dark', 'Тёмная']].map(([k, n]) => `<button data-v="${k}" class="${S.theme === k ? 'on' : ''}">${n}</button>`).join('')}</div></div>
        <div><div class="set-l">Размер арабского текста: <b id="sc-v">${Math.round(S.scale * 100)}%</b></div><input type="range" id="sc" min="0.7" max="1.8" step="0.1" value="${S.scale}" style="width:100%;accent-color:var(--accent)"></div>
        <div><div class="set-l">Чтец по умолчанию</div><select id="rc" style="width:100%">${RECITERS.map(([k, n]) => `<option value="${k}" ${k === S.reciter ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      </div>
      <div class="q" style="font-size:calc(34px * var(--ar-scale));margin-top:16px;text-align:center">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</div>
      <div class="row" style="margin-top:20px;border-top:1px solid var(--line);padding-top:16px"><button class="btn ghost sm" id="export">Скачать резервную копию</button><label class="btn ghost sm" style="cursor:pointer">Загрузить копию<input type="file" id="import" accept=".json" hidden></label><span class="spacer"></span><button class="btn sm danger" id="reset">Сбросить прогресс</button></div>
    </div>`;
  $$('#theme button').forEach(b => b.onclick = () => { S.theme = b.dataset.v; saveS(); applyTheme(); $$('#theme button').forEach(x => x.classList.toggle('on', x === b)); });
  $$('[data-goalset] button').forEach(b => b.onclick = () => { S[b.parentElement.dataset.goalset] = +b.dataset.v; saveS(); updateChips(); window.T.render(); });
  $$('[data-voice]').forEach(b => b.onclick = () => { S.voice = b.dataset.voice; saveS(); $$('[data-voice]').forEach(x => x.classList.toggle('on', x === b)); Sound.play(URL.letter('ba', 'name'), b); });
  $('#sc').oninput = e => { S.scale = +e.target.value; $('#sc-v').textContent = Math.round(S.scale * 100) + '%'; saveS(); applyTheme(); };
  $('#rc').onchange = e => { S.reciter = e.target.value; saveS(); };
  $('#reset').onclick = () => { if (confirm('Удалить весь прогресс? Это нельзя отменить.')) { store.clear('progress'); location.reload(); } };
  $('#export').onclick = () => { const a = document.createElement('a'); a.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify({ app: 'tawakkul', progress: P, settings: S })); a.download = 'tawakkul-progress.json'; a.click(); };
  $('#import').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { try { const d = JSON.parse(t); if (d.progress) store.set('progress', d.progress); if (d.settings) store.set('settings', d.settings); location.reload(); } catch (err) { toast('Не удалось прочитать файл'); } }); };
});
})();
