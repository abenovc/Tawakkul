/* Короткое ежедневное занятие: учебник, буквы, аят. */
(function () {
'use strict';
const T = window.T;
const { $, esc, ic, P, Q, saveP, touchDay, today, stk, route, mountQuiz } = T;
const ayahs = new Map(Q.surahs.flatMap(s => s.verses.map(v => [v.k, { surah: s, verse: v }])));

function plan() {
  const date = today();
  const existing = P.studyToday;
  if (existing?.date === date && Array.isArray(existing.letters) && existing.letters.length === 3 &&
      existing.letters.every(id => Object.hasOwn(T.LBY, id)) &&
      T.alippe.ALL.some(l => l.id === existing.lessonId) && ayahs.has(existing.ayah)) return existing;

  const known = [...ayahs.keys()].filter(key => {
    const [surah, ayah] = key.split(':').map(Number);
    return Array.isArray(P.hifz?.[surah]) && P.hifz[surah].includes(ayah);
  });
  const available = known.length ? known : Q.surahs.find(s => s.n === 1).verses.map(v => v.k);
  const day = Date.parse(date + 'T00:00:00Z') / 86400000;
  const session = {
    date, lessonId: T.alippe.nextA().id, letters: T.dailyLetters(day),
    ayah: available[day % available.length], lesson: false, review: false, recall: false,
  };
  P.studyToday = session;
  saveP();
  return session;
}

const doneCount = session => session ? Number(!!session.lesson) + Number(!!session.review) + Number(!!session.recall) : 0;
function finish(session, step) {
  if (session !== P.studyToday || session[step]) return;
  session[step] = true;
  touchDay();
  saveP();
}
function finishLesson(id) {
  const session = P.studyToday;
  if (session?.lessonId === id) finish(session, 'lesson');
}
function pill(done) {
  return done ? '<span class="pill ok">' + ic('check') + ' Готово</span>' : '';
}

function homeCard() {
  const session = P.studyToday?.date === today() ? P.studyToday : null;
  const count = doneCount(session);
  const status = count === 3 ? 'Занятие завершено' : count ? `${count} из 3 шагов` : 'Блок урока, 3 буквы и один аят';
  return `<a class="card cont-card study-entry" href="#/study-today">
    ${stk('target', 'md')}<div><h2>Занятие на сегодня</h2><span class="small muted">${status}</span></div>${ic('right', 'go')}
  </a>`;
}
T.studyToday = { homeCard, finishLesson };

route(/^study-today$/, root => {
  const session = plan();
  const lesson = T.alippe.ALL.find(l => l.id === session.lessonId);
  const { surah, verse } = ayahs.get(session.ayah);
  const arabic = verse.w.map(word => word.t).join(' ');
  const report = () => {
    const count = doneCount(session);
    $('#study-progress', root).textContent = count === 3 ? 'Занятие завершено' : `${count} из 3 шагов`;
  };
  root.innerHTML = `<div class="study-page">
    <div class="crumbs"><a href="#/">${ic('left')} Главная</a></div>
    <header class="page-head compact">
      <div class="ph-text"><h1>Занятие на сегодня</h1><p>Один блок урока, три буквы и один аят. Около пяти минут.</p></div>
      <div class="ph-art">${stk('target', 'sticker xl')}</div>
    </header>
    <p class="study-progress" id="study-progress" role="status"></p>
    <div class="study-steps">
      <section class="card study-step">
        <div class="card-h">${stk('books', 'md')}<div><h2>Урок</h2><p class="small muted">${esc(lesson.title)}</p></div><span class="spacer"></span>${pill(session.lesson)}</div>
        <p>Разберите один блок урока. Затем нажмите «Блок разобран».</p>
        <a class="btn sm ${session.lesson ? 'ghost' : ''}" href="#/alippe/${lesson.id}/today">${session.lesson ? 'Открыть ещё раз' : 'К уроку'} ${ic('right')}</a>
      </section>

      <section class="card study-step">
        <div class="card-h">${stk('abc', 'md')}<div><h2>Повторение букв</h2><p class="small muted">В занятие сначала попадают буквы, в которых вы ошибались.</p></div><span class="spacer"></span><span id="study-review-status">${pill(session.review)}</span></div>
        <div id="study-review"><button class="btn sm ${session.review ? 'ghost' : ''}" type="button" id="study-review-start">${session.review ? 'Повторить вопросы' : 'Начать повторение'}</button></div>
      </section>

      <section class="card study-step">
        <div class="card-h">${stk('brain', 'md')}<div><h2>Аят по памяти</h2><p class="small muted">${esc(surah.name)} · аят ${verse.n}</p></div><span class="spacer"></span><span id="study-recall-status">${pill(session.recall)}</span></div>
        <p>Прочитайте аят по памяти, затем откройте текст и проверьте себя.</p>
        <details class="study-ayah" id="study-ayah">
          <summary>Показать аят</summary>
          <p lang="ar" dir="rtl" class="ar">${esc(arabic)}</p>
          <button class="btn sm" type="button" id="study-recall-done"${session.recall ? ' disabled' : ''}>Проверил себя</button>
        </details>
      </section>
    </div>
  </div>`;
  report();
  $('#study-review-start', root).onclick = () => {
    const quiz = $('#study-review', root);
    const questions = T.dailyLetterQuestions(session.letters);
    if (!questions.length) return;
    mountQuiz(quiz, questions, {
      mini: true,
      onFinish() {
        finish(session, 'review');
        $('#study-review-status', root).innerHTML = pill(true);
        report();
      },
    });
    $('.opt', quiz)?.focus();
  };
  const recallButton = $('#study-recall-done', root);
  recallButton.onclick = () => {
    finish(session, 'recall');
    $('#study-recall-status', root).innerHTML = pill(true);
    recallButton.disabled = true;
    $('#study-ayah summary', root).focus();
    report();
  };
});
})();
