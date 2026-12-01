/* ============ Tawakkul — первое знакомство и понятная навигация ============ */
(function () {
'use strict';
const { $, $$, esc, S, P, saveS, stk, ic, route } = window.T;

/* цели при первом запуске */
const FOCUS = [
  ['learn', 'Учусь читать Коран с нуля', 'Алфавит, огласовки и таджвид по учебнику — шаг за шагом, со звуком.', 'cap'],
  ['quran', 'Уже читаю — хочу читать и учить суры', 'Весь Коран с переводом и чтецами, мусхаф по страницам, заучивание.', 'quran'],
  ['worship', 'Намаз, азкары и дуа', 'Время намаза с уведомлениями, утренние и вечерние азкары, дуа на каждый случай.', 'mosque'],
  ['all', 'Хочу посмотреть всё', 'Покажем все разделы — выберете сами.', 'juz']
];
/* «Главное для вас» на главной — 4 плитки под выбранную цель */
window.T.focusTiles = () => {
  const A = window.T.alippe, na = A.nextA(), aDone = A.done(), aTotal = A.ALL.length;
  const ql = P.qlast && window.SURAHS[P.qlast.s - 1];
  const T = {
    course: ['#/alippe/' + na.id, 'books', aDone ? 'Продолжить урок' : 'Начать обучение', `${esc(na.title)} · урок ${A.ALL.indexOf(na) + 1} из ${aTotal}`, aDone / aTotal],
    abc: ['#/alphabet', 'abc', 'Алфавит', '28 букв со звуком и примерами'],
    practice: ['#/practice', 'target', 'Тренажёры', 'Звуки, буквы, слова на слух'],
    quran: [ql ? `#/quran/${ql.n}/${P.qlast.a}` : '#/quran', 'quran', ql ? 'Продолжить чтение' : 'Читать Коран', ql ? `${esc(ql.name)}, аят ${P.qlast.a}` : '114 сур с переводом и чтецами'],
    pages: [(S.pview === 'text' ? '#/qpage/' : '#/mushaf/') + (P.mpage || P.qpage || 1), 'book', 'Коран по страницам', 'Страница ' + (P.mpage || P.qpage || 1) + ' из 604'],
    hifz: ['#/hifz', 'brain', 'Заучивание сур', 'Слушать, скрывать слова, проверять себя'],
    namaz: ['#/namaz', 'mosque', 'Время намаза', 'Отсчёт до намаза и уведомления'],
    azkar: [`#/zikr/${new Date().getHours() < 15 ? 'morning' : 'evening'}`, 'zikr', new Date().getHours() < 15 ? 'Утренние азкары' : 'Вечерние азкары', '14 зикров со счётчиком'],
    dua: ['#/dua', 'pray', 'Дуа на разные случаи', 'Сон, еда, дорога, трудности'],
    tasbih: ['#/zikr/tasbih', 'tap', 'Тасбих', 'Счётчик зикров']
  };
  const set = { learn: ['course', 'abc', 'practice', 'quran'], quran: ['quran', 'pages', 'hifz', 'namaz'], worship: ['namaz', 'azkar', 'dua', 'quran'] }[S.focus] || ['course', 'quran', 'namaz', 'azkar'];
  return set.map(k => { const [h, i, t, d, p] = T[k]; return `<a class="qtile ${k === set[0] ? 'main' : ''}" href="${h}">${stk(i, 'md')}<div><b>${t}</b><br><span>${d}</span></div>${p !== undefined ? `<div class="bar"><i style="width:${p * 100}%"></i></div>` : ''}</a>`; }).join('');
};

/* каталог разделов, сгруппированный по смыслу */
const GROUPS = [
  ['Учиться читать', 'cap', [['#/alippe', 'books', 'Курс по учебнику', '31 урок: от алфавита до таджвида'], ['#/alphabet', 'abc', 'Алфавит', '28 букв, слоги, места выхода звуков'], ['#/tajweed', 'palette', 'Таджвид', 'Правила чтения с примерами'], ['#/practice', 'target', 'Тренажёры', 'Проверьте себя на слух и по виду'], ['#/lessons', 'cap', 'Все уроки', 'Курс по учебнику и базовый курс']]],
  ['Коран', 'quran', [['#/quran', 'quran', 'Коран по сурам', 'Перевод, транскрипция, 7 чтецов'], ['#/quran/pages', 'book', 'По страницам', '604 страницы: мусхаф или текст с переводом'], ['#/hifz', 'brain', 'Заучивание сур', 'Аят за аятом, с проверкой'], ['#/quran/learn', 'speaker', 'Пословный разбор', 'Перевод и голос каждого слова']]],
  ['Намаз и поклонение', 'mosque', [['#/namaz', 'mosque', 'Время намаза', 'Отсчёт, уведомления, таблица на месяц'], ['#/zikr', 'zikr', 'Утренние и вечерние азкары', '14 зикров со счётчиком'], ['#/dua', 'pray', 'Дуа на разные случаи', 'Сон, еда, дорога, трудности'], ['#/zikr/tasbih', 'tap', 'Тасбих', 'Счётчик зикров'], ['#/calendar', 'night', 'Исламский календарь', 'Праздники и дни поста']]],
  ['Знания', 'starcrescent', [['#/hadith', 'quote', 'Хадисы', 'Слова Пророка ﷺ карточками'], ['#/names', 'starcrescent', '99 имён Аллаха', 'Значения, озвучка, тест'], ['#/books', 'library', 'Книги', 'Учебник и книги о вере']]],
  ['Мой прогресс', 'chart', [['#/progress', 'chart', 'Прогресс и настройки', 'Цели дня, статистика, тема'], ['#/achievements', 'trophy', 'Достижения', 'Награды за учёбу и поклонение'], ['#/start', 'bulb', 'Как пользоваться', 'Короткий путеводитель и выбор цели']]]
];
window.T.directory = () => `<div class="dir">${GROUPS.map(([g, gi, items]) => `<section class="dir-g"><h3>${stk(gi, 'sm')}${g}</h3><div class="dir-items">${items.map(([h, i, n, d]) => `<a class="dir-i" href="${h}">${stk(i, 'sm')}<div><b>${n}</b><span>${d}</span></div>${ic('right', 'go')}</a>`).join('')}</div></section>`).join('')}</div>`;

/* ---------- приветствие при первом запуске ---------- */
function onboarding(force) {
  if ($('#onb')) return;
  let step = 0, focus = S.focus || '';
  const box = document.createElement('div'); box.id = 'onb'; box.className = 'onb';
  document.body.appendChild(box); document.body.classList.add('sp-open');
  const close = () => { box.remove(); document.body.classList.remove('sp-open'); };
  const draw = () => {
    if (step === 0) box.innerHTML = `<div class="onb-card">
      <div class="onb-top">${stk('starcrescent', 'sticker lg')}<div><div class="eyebrow">Ассаляму алейкум!</div><h2>Добро пожаловать в Tawakkul</h2></div></div>
      <p class="muted">Здесь много разделов. Скажите, что вам нужнее всего, — главная страница покажет это первым. Остальное всегда будет в «Ещё».</p>
      <div class="onb-opts">${FOCUS.map(([k, t, d, i]) => `<button class="onb-o ${focus === k ? 'on' : ''}" data-f="${k}">${stk(i, 'md')}<div><b>${t}</b><span>${d}</span></div></button>`).join('')}</div>
      <div class="onb-f">${force ? '<button class="btn ghost" data-x>Закрыть</button>' : '<button class="btn ghost" data-skip>Пропустить</button>'}<span class="spacer"></span><span class="onb-dots"><i class="on"></i><i></i><i></i></span></div></div>`;
    if (step === 1) box.innerHTML = `<div class="onb-card">
      <div class="onb-top">${stk('mosque', 'sticker lg')}<div><div class="eyebrow">Шаг 2 из 3</div><h2>Ваш город</h2></div></div>
      <p class="muted">Чтобы показывать время намаза. Можно изменить потом на странице «Намаз».</p>
      <select id="onb-city" class="onb-city">${window.CITIES.map(c => `<option ${c[0] === (S.city || 'Астана') ? 'selected' : ''}>${c[0]}</option>`).join('')}</select>
      <div class="onb-f"><button class="btn ghost" data-back>${ic('left')} Назад</button><span class="spacer"></span><span class="onb-dots"><i></i><i class="on"></i><i></i></span><button class="btn" data-next>Дальше ${ic('right')}</button></div></div>`;
    if (step === 2) box.innerHTML = `<div class="onb-card">
      <div class="onb-top">${stk('bulb', 'sticker lg')}<div><div class="eyebrow">Шаг 3 из 3</div><h2>Как здесь всё устроено</h2></div></div>
      <ul class="onb-tips">
        <li>${stk('home', 'sm')}<div><b>Главная</b> — то, что нужно вам каждый день: продолжить урок или чтение, время намаза, азкары.</div></li>
        <li>${stk('juz', 'sm')}<div><b>«Ещё»</b> — все разделы, разложенные по темам. Если что-то потерялось — ищите там.</div></li>
        <li>${stk('search', 'sm')}<div><b>Поиск</b> (лупа вверху) — находит суру, страницу Корана, букву, урок, дуа или хадис по одному слову.</div></li>
        <li>${stk('repeat', 'sm')}<div><b>Ничего не теряется</b> — разделы помнят, где вы остановились, а прогресс сохраняется на этом устройстве.</div></li>
      </ul>
      <div class="onb-f"><button class="btn ghost" data-back>${ic('left')} Назад</button><span class="spacer"></span><span class="onb-dots"><i></i><i></i><i class="on"></i></span><button class="btn" data-done>Начать ${ic('right')}</button></div></div>`;
  };
  draw();
  box.onclick = e => {
    const f = e.target.closest('[data-f]');
    if (f) { focus = f.dataset.f; S.focus = focus; saveS(); step = 1; draw(); return; }
    if (e.target.closest('[data-skip]')) { S.onboarded = 1; S.focus = S.focus || 'all'; saveS(); close(); window.T.render(); return; }
    if (e.target.closest('[data-x]')) { close(); return; }
    if (e.target.closest('[data-back]')) { step--; draw(); return; }
    if (e.target.closest('[data-next]')) { const c = $('#onb-city'); if (c) { S.city = c.value; saveS(); } step = 2; draw(); return; }
    if (e.target.closest('[data-done]')) { S.onboarded = 1; saveS(); close(); location.hash = '#/'; window.T.render(); }
  };
}
window.T.onboarding = onboarding;
setTimeout(() => { if (!S.onboarded) onboarding(false); }, 400);

/* «Как пользоваться» — путеводитель и смена цели */
route(/^start$/, root => {
  root.innerHTML = `<div class="page-head compact"><div class="ph-text"><div class="eyebrow">Путеводитель</div><h1>Как пользоваться Tawakkul</h1>
    <p>Коротко о том, где что находится. Вашу цель можно поменять — главная страница перестроится под неё.</p></div><div class="ph-art">${stk('bulb', 'sticker xl')}</div></div>
    <div class="card" style="margin-bottom:20px"><div class="card-h">${stk('target', 'md')}<div><h3>Ваша цель: ${esc((FOCUS.find(f => f[0] === S.focus) || FOCUS[3])[1])}</h3><p class="small muted">От неё зависят плитки «Главное для вас» на главной.</p></div><span class="spacer"></span><button class="btn" id="re-onb">Изменить</button></div></div>
    ${window.T.directory()}`;
  $('#re-onb').onclick = () => onboarding(true);
});
})();
