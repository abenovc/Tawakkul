/* ============ Tawakkul — 99 имён Аллаха, исламский календарь, достижения, «Ещё» ============ */
(function () {
'use strict';
const { $, $$, esc, shuffle, sample, plural, S, P, saveS, saveP, addXP, touchDay, toast, stk, ic, route, mountQuiz, Sound, speak, streak, today } = window.T;
const tr = t => window.arTr ? window.arTr(t) : '';
/* имя — в паузальной форме, без падежного окончания: «Әр-Рахман» */
const trName = ar => tr(ar.replace(/[\u064B-\u0650]+$/, '')).replace(/-('?)(.)/g, (m, a, c) => '-' + a + c.toUpperCase());
const num = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

/* ================= 99 имён ================= */
const ASMA = window.ASMA;
if (!P.names || Array.isArray(P.names)) P.names = {};
const playName = (i, btn) => Sound.play('audio/asma/' + String(i + 1).padStart(2, '0') + '.m4a', btn, { fallback: ASMA[i][0] });
route(/^names(?:\/(learn|test))?$/, (root, mode = 'all') => {
  const known = () => Object.keys(P.names).length;
  root.innerHTML = `
    <div class="page-head"><div class="ph-text"><div class="eyebrow">Аль-асма аль-хусна</div><h1>99 имён Аллаха</h1>
      <p>«У Аллаха девяносто девять имён… Кто запомнит их, войдёт в Рай» (аль-Бухари 2736, Муслим 2677). Нажмите на имя, чтобы услышать его, и отмечайте выученные.</p></div><div class="ph-art">${stk('starcrescent', 'sticker xl')}</div></div>
    <div class="z-bar"><div class="seg z-tabs">${[['all', 'Все имена'], ['learn', 'Карточки'], ['test', 'Проверка']].map(([k, n]) => `<a href="#/names${k === 'all' ? '' : '/' + k}" class="${mode === k ? 'on' : ''}">${n}</a>`).join('')}</div>
      <span class="spacer"></span><span class="pill gold" id="nm-known">Выучено ${known()} из 99</span></div>
    <div id="nm-body"></div>`;
  const body = $('#nm-body');
  if (mode === 'all') {
    body.innerHTML = `<div class="nm-grid">${ASMA.map(([ar, ru], i) => `<div class="nm ${P.names[i] ? 'known' : ''}" data-i="${i}">
      <span class="nm-n">${i + 1}</span><button class="nm-ar" data-play lang="ar" title="Послушать">${ar}</button>
      <div class="nm-tl">${esc(trName(ar))}</div><div class="nm-ru">${esc(ru)}</div>
      <button class="nm-k" data-know>${ic('check')} <span>${P.names[i] ? 'Выучено' : 'Отметить'}</span></button></div>`).join('')}</div>`;
    body.onclick = e => {
      const c = e.target.closest('.nm'); if (!c) return; const i = +c.dataset.i;
      if (e.target.closest('[data-play]')) { playName(i, e.target.closest('[data-play]')); touchDay(); }
      if (e.target.closest('[data-know]')) {
        if (P.names[i]) delete P.names[i]; else { P.names[i] = 1; addXP(1); }
        saveP(); c.classList.toggle('known', !!P.names[i]); c.querySelector('[data-know] span').textContent = P.names[i] ? 'Выучено' : 'Отметить';
        $('#nm-known').textContent = `Выучено ${known()} из 99`;
      }
    };
  }
  if (mode === 'learn') {
    let order = ASMA.map((_, i) => i).filter(i => !P.names[i]); if (!order.length) order = ASMA.map((_, i) => i);
    let k = 0, flipped = false;
    const draw = () => {
      const i = order[k], [ar, ru] = ASMA[i];
      body.innerHTML = `<div class="nm-card-wrap"><div class="nm-card ${flipped ? 'flip' : ''}" id="nm-card">
        <div class="side front"><span class="nm-n">${i + 1}</span><div class="nm-big" lang="ar">${ar}</div><p class="muted small">Нажмите, чтобы увидеть значение</p></div>
        <div class="side back"><div class="nm-big sm" lang="ar">${ar}</div><div class="nm-tl">${esc(trName(ar))}</div><div class="nm-ru big">${esc(ru)}</div></div></div>
        <div class="row" style="justify-content:center;margin-top:16px"><button class="btn ghost" id="nm-prev">${ic('left')}</button><button class="btn ghost" id="nm-say">${ic('play')} Послушать</button>
        <button class="btn ghost" id="nm-again">Ещё повторю</button><button class="btn" id="nm-ok">${ic('check')} Знаю</button><button class="btn ghost" id="nm-next">${ic('right')}</button></div>
        <p class="small muted" style="text-align:center">${k + 1} из ${order.length}</p></div>`;
      $('#nm-card').onclick = () => { flipped = !flipped; $('#nm-card').classList.toggle('flip', flipped); if (flipped) playName(i); };
      $('#nm-say').onclick = () => playName(i, $('#nm-say'));
      const go = d => { k = (k + d + order.length) % order.length; flipped = false; draw(); };
      $('#nm-prev').onclick = () => go(-1); $('#nm-next').onclick = () => go(1); $('#nm-again').onclick = () => go(1);
      $('#nm-ok').onclick = () => { if (!P.names[i]) { P.names[i] = 1; addXP(1); saveP(); } $('#nm-known').textContent = `Выучено ${known()} из 99`; go(1); };
      touchDay();
    };
    draw();
  }
  if (mode === 'test') {
    const make = () => sample(ASMA.map((_, i) => i), 10).map((i, q) => {
      const others = sample(ASMA.map((_, j) => j).filter(j => j !== i), 3);
      if (q % 2) return { q: 'Что означает это имя?', prompt: `<div class="big-q">${ASMA[i][0]}</div>`, o: shuffle([i, ...others]).map(j => ({ h: esc(ASMA[j][1].split(',')[0].split(' — ')[0]), v: j })), a: i, after: () => playName(i) };
      return { q: `Какое имя означает «${esc(ASMA[i][1].split(',')[0].split(' — ')[0])}»?`, o: shuffle([i, ...others]).map(j => ({ h: ASMA[j][0], v: j, cls: 'q-opt' })), a: i, explain: trName(ASMA[i][0]) };
    });
    body.innerHTML = '<div class="qbox" style="max-width:720px;margin:0 auto"></div>';
    mountQuiz($('.qbox', body), make(), { xpPer: 1, regen: make, backHref: '#/names', backLabel: 'К списку имён' });
  }
});

/* ================= исламский календарь ================= */
const HM = ['Мухаррам', 'Сафар', 'Раби аль-авваль', 'Раби ас-сани', 'Джумада аль-уля', 'Джумада ас-сания', 'Раджаб', 'Шаабан', 'Рамадан', 'Шавваль', 'Зуль-када', 'Зуль-хиджа'];
const HM_AR = ['مُحَرَّم', 'صَفَر', 'رَبِيع الأَوَّل', 'رَبِيع الآخِر', 'جُمَادَى الأُولَى', 'جُمَادَى الآخِرَة', 'رَجَب', 'شَعْبَان', 'رَمَضَان', 'شَوَّال', 'ذُو القَعْدَة', 'ذُو الحِجَّة'];
const EVENTS = [
  [1, 1, 'Новый год по хиджре', 'Начало года хиджры — переселения Пророка ﷺ в Медину.'],
  [1, 10, 'День Ашура', 'Желательный пост (вместе с 9-м или 11-м числом). Пост Ашуры искупает грехи прошлого года (Муслим 1162).'],
  [3, 12, 'Мавлид', 'Принято вспоминать рождение Пророка ﷺ.'],
  [7, 27, 'Ночь Исра и Мирадж', 'Ночное путешествие Пророка ﷺ и вознесение.'],
  [8, 15, 'Ночь Бараат', 'Ночь середины месяца Шаабан.'],
  [9, 1, 'Начало Рамадана', 'Первый день обязательного поста.'],
  [9, 27, 'Ночь Предопределения (ожидаемая)', 'Ляйлят аль-Кадр лучше тысячи месяцев; её ищут в последние десять ночей Рамадана.'],
  [10, 1, 'Ораза айт (Ид аль-Фитр)', 'Праздник разговения. В этот день пост запрещён.'],
  [12, 9, 'День Арафа', 'Пост в этот день искупает грехи прошлого и следующего года (Муслим 1162).'],
  [12, 10, 'Құрбан айт (Ид аль-Адха)', 'Праздник жертвоприношения, дни ташрика — 11–13 Зуль-хиджа.']
];
const hParts = d => { const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(d); const g = t => +f.find(p => p.type === t).value; return { d: g('day'), m: g('month'), y: g('year') }; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const firstOfMonth = (d) => addDays(d, -(hParts(d).d - 1));
const evFor = (m, d) => EVENTS.filter(e => e[0] === m && e[1] === d);
route(/^calendar(?:\/(-?\d+))?$/, (root, off = 0) => {
  off = +off;
  let start = firstOfMonth(new Date());
  for (let k = 0; k < Math.abs(off); k++) start = off > 0 ? firstOfMonth(addDays(start, 32)) : firstOfMonth(addDays(start, -2));
  const h0 = hParts(start), days = [];
  for (let x = new Date(start); hParts(x).m === h0.m; x = addDays(x, 1)) days.push(new Date(x));
  const t = new Date(); t.setHours(0, 0, 0, 0);
  const lead = (days[0].getDay() + 6) % 7;
  // ближайшие события
  const upcoming = [];
  for (let k = 0; k < 400 && upcoming.length < 10; k++) { const x = addDays(t, k), h = hParts(x); evFor(h.m, h.d).forEach(e => upcoming.push([x, h, e])); }
  const gr = d => d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  root.innerHTML = `
    <div class="page-head compact"><div class="ph-text"><div class="eyebrow">Хиджра</div><h1>Исламский календарь</h1><p>Лунный календарь хиджры с праздниками, памятными ночами и днями желательного поста. Даты по календарю Умм аль-Кура; в Казахстане ДУМК объявляет начало месяцев по наблюдению луны, поэтому возможна разница в один день.</p></div><div class="ph-art">${stk('night', 'sticker xl')}</div></div>
    <div class="cal-wrap">
      <div class="card cal">
        <div class="cal-h"><a class="icon-btn" href="#/calendar/${off - 1}" title="Предыдущий месяц">${ic('left')}</a>
          <div><h2>${HM[h0.m - 1]} ${h0.y}</h2><span class="ar cal-ar">${HM_AR[h0.m - 1]} ${num(h0.y)}</span><small>${gr(days[0])} — ${gr(days[days.length - 1])} ${days[days.length - 1].getFullYear()}</small></div>
          <a class="icon-btn" href="#/calendar/${off + 1}" title="Следующий месяц">${ic('right')}</a></div>
        <div class="cal-g">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(d => `<b>${d}</b>`).join('')}${'<span></span>'.repeat(lead)}${days.map((d, i) => {
          const hd = i + 1, ev = evFor(h0.m, hd), wd = d.getDay();
          const cls = [d.getTime() === t.getTime() ? 'today' : '', ev.length ? 'ev' : '', hd >= 13 && hd <= 15 && h0.m !== 9 ? 'white' : '', (wd === 1 || wd === 4) && h0.m !== 9 ? 'sunna' : '', h0.m === 9 ? 'ram' : '', wd === 5 ? 'fri' : ''].join(' ');
          return `<div class="cd ${cls}" title="${ev.map(e => e[2]).join(', ')}"><b>${hd}</b><small>${d.getDate()} ${d.toLocaleDateString('ru-RU', { month: 'short' }).replace('.', '')}</small>${ev.length ? '<i></i>' : ''}</div>`; }).join('')}</div>
        <div class="cal-legend"><span><i class="l-today"></i>Сегодня</span><span><i class="l-ev"></i>Праздник / памятная ночь</span><span><i class="l-white"></i>«Белые дни» (13–15) — желательный пост</span><span><i class="l-sunna"></i>Пн и Чт — желательный пост</span></div>
        ${off ? `<div style="text-align:center;margin-top:10px"><a href="#/calendar" class="btn sm ghost">К текущему месяцу</a></div>` : ''}
      </div>
      <div class="card"><div class="card-h">${stk('calendar', 'md')}<div><h3>Ближайшие даты</h3><p class="small muted">По календарю Умм аль-Кура.</p></div></div>
        <div class="ev-list">${upcoming.map(([x, h, e]) => { const dd = Math.round((x - t) / 864e5); return `<div class="ev-item"><div class="ev-d"><b>${x.getDate()}</b><small>${x.toLocaleDateString('ru-RU', { month: 'short' }).replace('.', '')}</small></div>
          <div><b>${e[2]}</b><span class="small muted">${h.d} ${HM[h.m - 1]} ${h.y} · ${dd === 0 ? 'сегодня' : dd === 1 ? 'завтра' : 'через ' + dd + ' ' + plural(dd, 'день', 'дня', 'дней')}</span><p class="small">${e[3]}</p></div></div>`; }).join('')}</div></div>
    </div>`;
});

/* ================= достижения ================= */
if (!P.ach || Array.isArray(P.ach)) P.ach = {};
const sum = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
const azDays = part => Object.entries(P.azkar || {}).filter(([k, v]) => k.endsWith(':' + part) && window.AZKAR.filter(z => !z.when || z.when === part).every(z => (v[z.id] || 0) >= z.n)).length;
const tasbihAll = () => Object.entries(P.tasbih || {}).filter(([k]) => k !== 'days').reduce((a, [, v]) => a + (v.all || 0), 0);
const hifzSurahs = () => Object.entries(P.hifz || {}).filter(([s, arr]) => window.SURAHS[s - 1] && arr.length >= window.SURAHS[s - 1].ayahs).length;
const A = [
  ['first-step', 'Первый шаг', 'Пройдите первый урок курса', 'seedling', () => window.T.alippe.done(), 1],
  ['letters', 'Знаток алфавита', 'Отметьте все 28 букв выученными', 'abc', () => Object.keys(P.letters).length, 28],
  ['course-half', 'Половина пути', 'Пройдите 16 уроков курса по учебнику', 'books', () => window.T.alippe.done(), 16],
  ['course', 'Выпускник курса', 'Пройдите все 31 урок курса', 'cap', () => window.T.alippe.done(), 31],
  ['streak3', 'Три дня подряд', 'Занимайтесь 3 дня подряд', 'fire', () => streak(), 3],
  ['streak7', 'Неделя постоянства', 'Занимайтесь 7 дней подряд', 'fire', () => streak(), 7],
  ['streak30', 'Месяц постоянства', 'Занимайтесь 30 дней подряд', 'crown', () => streak(), 30],
  ['quran30', 'Читающий', '30 минут чтения Корана', 'quran', () => Math.floor(sum(P.qtime) / 60), 30],
  ['quran300', 'Спутник Корана', '5 часов чтения Корана', 'quran', () => Math.floor(sum(P.qtime) / 60), 300],
  ['pages20', '20 страниц мусхафа', 'Откройте 20 разных страниц мусхафа', 'book', () => (P.mpages || []).length, 20],
  ['khatm', 'Хатм', 'Откройте все 604 страницы мусхафа', 'trophy', () => (P.mpages || []).length, 604],
  ['hifz1', 'Первая сура наизусть', 'Выучите наизусть одну суру в разделе «Заучивание»', 'brain', hifzSurahs, 1],
  ['hifz10', 'Хранитель сур', 'Выучите наизусть 10 сур', 'medal', hifzSurahs, 10],
  ['morning', 'Утро с поминанием', 'Прочитайте все утренние азкары', 'sun', () => azDays('m'), 1],
  ['evening', 'Вечер с поминанием', 'Прочитайте все вечерние азкары', 'night', () => azDays('e'), 1],
  ['azkar7', 'Неделя азкаров', 'Утренние азкары — 7 дней', 'zikr', () => azDays('m'), 7],
  ['tasbih1000', 'Тысяча поминаний', '1000 зикров на тасбихе', 'tap', tasbihAll, 1000],
  ['names33', '33 имени', 'Выучите 33 имени Аллаха', 'starcrescent', () => Object.keys(P.names || {}).length, 33],
  ['names99', 'Все 99 имён', 'Выучите все 99 имён Аллаха', 'gem', () => Object.keys(P.names || {}).length, 99],
  ['hadith', 'Слушающий Сунну', 'Прочитайте 20 хадисов', 'quote', () => (P.hseen || []).length, 20],
  ['books60', 'Книголюб', 'Час чтения книг', 'library', () => Math.floor(sum(P.btime) / 60), 60],
  ['xp500', '500 очков опыта', 'Наберите 500 очков опыта', 'sparkles', () => P.xp, 500]
];
const achState = () => A.map(([id, name, desc, icon, fn, goal]) => { const v = Math.min(goal, fn() || 0); return { id, name, desc, icon, v, goal, done: v >= goal }; });
function checkAch() {
  let changed = false;
  achState().forEach(a => { if (a.done && !P.ach[a.id]) { P.ach[a.id] = today(); changed = true; toast('Достижение: ' + a.name + '!', 'trophy'); } });
  if (changed) saveP();
}
setTimeout(checkAch, 3000); setInterval(checkAch, 20000);
window.addEventListener('hashchange', () => setTimeout(checkAch, 800));
window.T.achSummary = () => { const s = achState(); return [s.filter(a => a.done).length, s.length]; };
route(/^achievements$/, root => {
  checkAch();
  const st = achState(), d = st.filter(a => a.done).length;
  root.innerHTML = `
    <div class="page-head compact"><div class="ph-text"><div class="eyebrow">Профиль</div><h1>Достижения</h1><p>Получено <b>${d} из ${st.length}</b>. Достижения открываются сами, когда вы учитесь, читаете Коран, делаете зикр и заучиваете суры.</p></div><div class="ph-art">${stk('trophy', 'sticker xl')}</div></div>
    <div class="ach-grid">${st.map(a => `<div class="ach ${a.done ? 'done' : ''}">${stk(a.icon, 'sticker lg')}<div><b>${a.name}</b><span class="small muted">${a.desc}</span>
      <div class="bar"><i style="width:${a.v / a.goal * 100}%"></i></div><small class="muted">${a.done ? 'Получено ' + new Date(P.ach[a.id] || today()).toLocaleDateString('ru-RU') : a.v + ' / ' + a.goal}</small></div></div>`).join('')}</div>`;
});

/* ================= «Ещё» ================= */
let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
route(/^more$/, root => {
  const [ad, at] = window.T.achSummary();
  const T = [
    ['#/lessons', 'cap', 'Уроки', 'Курс по учебнику, базовый курс, алфавит, таджвид'], ['#/hifz', 'brain', 'Заучивание сур', 'Слушать, скрывать слова, проверять себя'],
    ['#/hadith', 'quote', 'Хадисы', 'Слова Пророка ﷺ карточками'], ['#/names', 'starcrescent', '99 имён Аллаха', 'Значения, озвучка, карточки и тест'],
    ['#/calendar', 'night', 'Исламский календарь', 'Месяцы хиджры, праздники, дни поста'], ['#/books', 'library', 'Книги', 'Учебник и книги о вере'],
    ['#/achievements', 'trophy', 'Достижения', `Получено ${ad} из ${at}`], ['#/practice', 'target', 'Тренажёры', 'Звуки, буквы, огласовки, слова'],
    ['#/alphabet', 'abc', 'Алфавит', '28 букв со звуком'], ['#/tajweed', 'palette', 'Таджвид', 'Правила с примерами'],
    ['#/progress', 'chart', 'Прогресс и настройки', 'Цели, статистика, тема, резервная копия'], ['#/zikr/tasbih', 'tap', 'Тасбих', 'Счётчик зикров']
  ];
  root.innerHTML = `<div class="page-head compact"><div class="ph-text"><div class="eyebrow">Tawakkul</div><h1>Все разделы</h1><p>Всё, что есть в приложении, по темам. Не нашли — воспользуйтесь поиском.</p></div></div>
    <label class="q-search more-search" id="more-search">${ic('search')}<input placeholder="Найти: сура, страница, дуа, буква, урок…" readonly></label>
    ${window.T.directory()}
    <div class="card section"><div class="card-h">${stk('palette', 'md')}<div><h3>Фон приложения</h3><p class="small muted">Обычный, узор, рисованные картины или фотографии святых мест и мечетей.</p></div></div>${window.T.bgPicker()}
      <p class="small muted bg-credits" style="margin:10px 0 0">Рисованные фоны нарисованы для Tawakkul. Фото: ${(window.BACKGROUNDS || []).filter(b => !b.art).map(b => `${esc(b.title)} — <a href="${b.page}" target="_blank" rel="noopener">${esc(b.artist || 'автор')}</a>, ${b.licenseUrl ? `<a href="${b.licenseUrl}" target="_blank" rel="noopener">${esc(b.license)}</a>` : esc(b.license)}`).join('; ')}. Wikimedia Commons. Изображений пророков нет — в исламе их изображать запрещено.</p></div>
    ${standalone() ? '' : `<div class="card install section">${stk('download', 'md')}<div><h3>Установить как приложение</h3>
      <p class="small muted" style="margin:0">${isIOS ? 'В Safari нажмите «Поделиться» <b>⎋</b>, затем «На экран „Домой“». Tawakkul откроется как приложение — на весь экран и без интернета.' : 'Tawakkul можно поставить на телефон или компьютер: иконка на главном экране, запуск на весь экран, работа без интернета.'}</p></div>
      ${isIOS ? '' : '<button class="btn" id="inst">Установить</button>'}</div>`}`;
  $('#more-search').onclick = () => window.T.openSearch();
  const ib = $('#inst');
  if (ib) ib.onclick = async () => {
    if (installEvt) { installEvt.prompt(); const r = await installEvt.userChoice; if (r.outcome === 'accepted') toast('Приложение установлено. Машааллах!', 'sparkles'); installEvt = null; }
    else toast(location.protocol === 'file:' ? 'Установка работает, когда сайт открыт по адресу http(s), а не как файл' : 'Откройте меню браузера → «Установить приложение»');
  };
});
})();
