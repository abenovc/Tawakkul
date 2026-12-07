/* ============ Tawakkul — тренажёры ============ */
(function () {
'use strict';
const { $, $$, esc, shuffle, pick, sample, S, P, saveP, addXP, LBY, WORDS, WORD_KEYS, URL, Sound, strip, forms, syl, sylTr, route, mountQuiz, toast, plural } = window.T;
const L = window.LETTERS, V = window.VOWELS, T = window.T;

const LW = window.LETTER_WORDS || {};
const wordInfo = (w, l) => { const [s, a] = w[1].split('_').map(Number); return '<span class="ar-inline">' + T.hlWord(w[0], l) + '</span> ' + esc(window.arTr(w[0])) + ' (сура ' + s + ', аят ' + a + ', голос чтеца).'; };
const PAIRS = [['ha', 'ha2'], ['ha', 'kha'], ['sin', 'sad'], ['ta', 'ta2'], ['dal', 'dad'], ['dhal', 'zay'], ['dhal', 'za2'], ['qaf', 'kaf'], ['kha', 'ghayn'], ['tha', 'sin'], ['ayn', 'ghayn']];

/* 4 варианта: правильный + похожие + случайные */
function letterOpts(l, n = 4, pool = L) {
  const sim = l.similar.map(id => LBY[id]).filter(x => pool.includes(x));
  const rest = shuffle(pool.filter(x => x !== l && !sim.includes(x)));
  return shuffle([l, ...sample(sim, 2), ...rest].slice(0, n));
}

const GEN = {
  /* Звук → буква: слово Корана в исполнении чтеца; вопрос — какая из букв в нём звучит.
     Варианты-«ловушки» — похожие буквы, которых в слове нет. */
  sound() {
    const l = pick(L.filter(x => LW[x.c])), w = pick(LW[l.c]);
    const sim = l.similar.map(id => LBY[id]).filter(x => LW[x.c] && !w[2].includes(x.c));
    const rest = shuffle(L.filter(x => LW[x.c] && x !== l && !sim.includes(x) && !w[2].includes(x.c)));
    const opts = shuffle([l, ...sample(sim, 2), ...rest].slice(0, 4));
    return { q: 'Какая из этих букв звучит в слове?', audio: b => Sound.play(URL.word(w[1] + '.mp3'), b),
      o: opts.map(x => ({ h: x.c, v: x.id, cls: 'ar-opt' })), a: l.id, report: w[0] + ' (' + w[1] + ')', explain: wordInfo(w, l) };
  },
  name(l = pick(L), readName = true) {
    return { q: 'Как называется эта буква?', prompt: '<div class="big-ar">' + l.c + '</div>',
      o: letterOpts(l).map(x => ({ h: x.name, v: x.id })), a: l.id, after: () => { if (readName && (window.LETTER_NAMES || {})[l.id]) window.T.letterName(l.id); } };
  },
  syllable() {
    const l = pick(L), keys = V.map(v => v.key);
    const k = pick(keys);
    const others = shuffle(keys.filter(x => x !== k && sylTr(l, x) !== sylTr(l, k))).slice(0, 3);
    return { q: 'Как читается этот слог?', prompt: '<div class="big-ar">' + syl(l, k) + '</div>',
      o: shuffle([k, ...others]).map(x => ({ h: sylTr(l, x), v: x })), a: k,
      explain: V.find(v => v.key === k).name };
  },
  marks() {
    const l = pick(L.filter(x => x.id !== 'alif'));
    const M = [['Фатха', 'َ'], ['Кясра', 'ِ'], ['Дамма', 'ُ'], ['Сукун', 'ْ'], ['Шадда', 'َّ'], ['Танвин фатха', 'ًا'], ['Танвин кясра', 'ٍ'], ['Танвин дамма', 'ٌ']];
    const m = pick(M); const opts = shuffle([m, ...sample(M.filter(x => x !== m), 3)]);
    return { q: 'Какой знак стоит над (или под) буквой?', prompt: '<div class="big-ar">' + l.c + m[1] + '</div>',
      o: opts.map(x => ({ h: x[0], v: x[0] })), a: m[0], explain: m[0] === 'Шадда' ? 'Шадда с фатхой — буква удваивается.' : '' };
  },
  forms() {
    const l = pick(L.filter(x => x.joins && x.id !== 'alif'));
    const pos = pick([['ini', 'в начале слова'], ['med', 'в середине слова'], ['fin', 'в конце слова']]);
    return { q: 'Какая это буква? (форма ' + pos[1] + ')', prompt: '<div class="big-ar">' + forms(l)[pos[0]] + '</div>',
      o: letterOpts(l, 4, L.filter(x => x.id !== 'alif')).map(x => ({ h: x.c, v: x.id, cls: 'ar-opt' })), a: l.id, explain: l.name };
  },
  /* Похожие звуки: слово чтеца, в котором есть только одна буква из пары */
  pairs() {
    let pr, l, w;
    for (let t = 0; t < 50; t++) {
      pr = pick(PAIRS); l = LBY[pick(pr)]; const o = LBY[pr[0] === l.id ? pr[1] : pr[0]];
      const ok = (LW[l.c] || []).filter(x => !x[2].includes(o.c)); if (ok.length) { w = pick(ok); break; }
    }
    return { q: 'Какой из двух звуков есть в этом слове?', audio: b => Sound.play(URL.word(w[1] + '.mp3'), b),
      o: shuffle(pr).map(id => ({ h: LBY[id].c + '<span style="font-family:var(--f-ui);font-size:14px;margin-left:10px">' + LBY[id].name + '</span>', v: id, cls: 'ar-opt' })), a: l.id,
      report: w[0] + ' (' + w[1] + ')', explain: wordInfo(w, l) + ' Сравните: ' + pr.map(id => LBY[id].name).join(' / ') + '.' };
  },
  words() {
    let k; do { k = pick(WORD_KEYS); } while (strip(WORDS[k].t).length < 3);
    const w = WORDS[k], base = strip(w.t);
    const opts = [k]; const seen = new Set([base]);
    for (const x of shuffle(WORD_KEYS)) { const b = strip(WORDS[x].t); if (!seen.has(b) && b.length >= 3) { seen.add(b); opts.push(x); if (opts.length === 4) break; } }
    return { q: 'Какое слово прочитал чтец?', audio: b => Sound.play(URL.word(w.a), b), one: false,
      o: shuffle(opts).map(x => ({ h: esc(WORDS[x].t), v: x, cls: 'q-opt' })), a: k, explain: '<span class="ar-inline">' + esc(w.t) + '</span> ' + esc(window.arTr(w.t)) + ' — «' + esc(w.ru) + '» (сура ' + w.vk.replace(':', ', аят ') + ')' };
  }
};

function trackLetter(question) {
  const original = question.after, id = question.a;
  question.after = correct => {
    if (!P.letterReview || typeof P.letterReview !== 'object' || Array.isArray(P.letterReview)) P.letterReview = {};
    const missed = Number(P.letterReview[id]) || 0;
    if (!correct) {
      P.letterReview[id] = missed + 1;
      saveP();
    } else if (missed) {
      delete P.letterReview[id];
      saveP();
    }
    if (original) original(correct);
  };
  return question;
}
const letterTrainers = new Set(['name', 'forms', 'sound', 'pairs']);

T.dailyLetters = day => {
  const missed = P.letterReview || {};
  const priority = L.filter(l => missed[l.id] > 0).sort((a, b) => missed[b.id] - missed[a.id]);
  const start = day % L.length;
  const rotated = L.slice(start).concat(L.slice(0, start));
  return [...new Set([...priority, ...rotated])].slice(0, 3).map(l => l.id);
};
T.dailyLetterQuestions = ids => ids.filter(id => Object.hasOwn(LBY, id))
  .map(id => trackLetter(GEN.name(LBY[id], false)));

window.PRACTICE = [
  { id: 'sound', name: 'Звук → буква', icon: 'ear', desc: 'Чтец читает слово из Корана — определите, какая буква в нём звучит. Варианты подобраны из похожих звуков.' },
  { id: 'pairs', name: 'Похожие звуки', icon: 'scale', desc: '<span class="ar-inline">ح</span> или <span class="ar-inline">ه</span>? <span class="ar-inline">س</span> или <span class="ar-inline">ص</span>? <span class="ar-inline">ق</span> или <span class="ar-inline">ك</span>? Слова в исполнении чтеца — тренировка самых трудных для русского уха пар.' },
  { id: 'name', name: 'Названия букв', icon: 'speech', desc: 'Узнавайте буквы по виду и вспоминайте их названия.' },
  { id: 'forms', name: 'Формы букв', icon: 'puzzle', desc: 'Узнавайте буквы в начале, середине и конце слова.' },
  { id: 'marks', name: 'Огласовки', icon: 'pencil', desc: 'Фатха, кясра, дамма, сукун, шадда и танвин — распознавайте знаки.' },
  { id: 'syllable', name: 'Чтение слогов', icon: 'speaking', desc: 'Читайте слоги со всеми видами огласовок и проверяйте себя на слух.' },
  { id: 'words', name: 'Слово на слух', icon: 'headphone', desc: 'Чтец произносит слово из Корана — найдите его среди четырёх написанных.' },
  { id: 'cards', name: 'Карточки букв', icon: 'cards', desc: 'Интервальное повторение: то, что помните хуже, показывается чаще.' }
];

route(/^practice$/, root => {
  root.innerHTML = `<div class="page-head"><div class="ph-text"><div class="eyebrow">Практика</div><h1>Тренажёры</h1>
    <p>Короткие упражнения по 10 вопросов. Отвечайте клавишами <span class="kbd">1</span>–<span class="kbd">4</span>, <span class="kbd">Enter</span> — дальше, <span class="kbd">Пробел</span> — повторить звук.</p></div><div class="ph-art">${T.stk('target', 'sticker xl')}</div></div>
    <div class="grid g4">${window.PRACTICE.map(p => { const r = P.quiz[p.id]; return `<a class="pcard" href="#/practice/${p.id}"><div class="pi">${T.stk(p.icon, 'sticker lg')}</div><h3>${p.name}</h3><p>${p.desc}</p>
      ${r ? `<div class="best">Лучший: ${r.best}/${r.total}</div>` : p.id === 'cards' ? `<div class="best">${Object.keys(P.cards).length} из 28 карточек начато</div>` : '<div class="best muted">Ещё не пройден</div>'}</a>`; }).join('')}</div>`;
});

route(/^practice\/(\w+)$/, (root, id) => {
  const p = window.PRACTICE.find(x => x.id === id); if (!p) { location.hash = '#/practice'; return; }
  root.innerHTML = `<div style="max-width:720px;margin:0 auto"><div class="crumbs"><a href="#/practice">${T.ic('left')} Все тренажёры</a></div>
    <div class="page-head compact"><div class="ph-text"><h1>${p.name}</h1><p>${p.desc}</p></div><div class="ph-art">${T.stk(p.icon, 'sticker lg')}</div></div><div id="qz"></div></div>`;
  if (id === 'cards') return cards($('#qz'));
  const make = () => Array.from({ length: 10 }, () => {
    const question = GEN[id]();
    return letterTrainers.has(id) ? trackLetter(question) : question;
  });
  mountQuiz($('#qz'), make(), { regen: make, backHref: '#/practice', backLabel: 'Другие тренажёры', xpPer: 2,
    onFinish(right, total) { const r = P.quiz[id] || { best: 0, total, runs: 0 }; r.runs++; r.best = Math.max(r.best, right); r.total = total; P.quiz[id] = r; saveP(); } });
});

/* ---------- карточки (система Лейтнера) ---------- */
function cards(root) {
  let cur = null, prevId = null;
  const boxOf = l => P.cards[l.id] || 0;
  const nextCard = () => {
    const pool = L.filter(l => l.id !== prevId);
    const weights = pool.map(l => [8, 4, 2, 1, .4][Math.min(boxOf(l), 4)]);
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < pool.length; i++) { r -= weights[i]; if (r <= 0) return pool[i]; }
    return pool[0];
  };
  function show() {
    cur = nextCard(); prevId = cur.id;
    const f = forms(cur);
    const dist = [0, 0, 0, 0, 0]; L.forEach(l => dist[Math.min(boxOf(l), 4)]++);
    root.innerHTML = `<div class="boxes">${['Новые', 'Учу', 'Знаю', 'Хорошо', 'Отлично'].map((n, i) => `<span>${n}: ${dist[i]}</span>`).join('')}</div>
      <div class="flash-wrap"><div class="flash" id="fl">
        <div class="side front"><div class="g">${cur.c}</div><p class="muted small">Вспомните название и звук — затем нажмите, чтобы перевернуть</p></div>
        <div class="side back"><div class="ar" style="font-size:60px;line-height:1.3">${cur.c}</div><h2 style="margin:4px 0">${cur.name}</h2><div class="muted">[${cur.tr}] · ${cur.sound}</div>
          <div class="ar" style="font-size:30px;margin:10px 0;letter-spacing:8px">${f.ini} ${f.med} ${f.fin}</div>
          <div class="row" style="justify-content:center"><button class="play" data-snd="${cur.id}_name" aria-label="Послушать">${T.ic('play')}</button><button class="btn sm ghost" data-snd="${cur.id}_a">${syl(cur, 'a')}</button><button class="btn sm ghost" data-snd="${cur.id}_i">${syl(cur, 'i')}</button><button class="btn sm ghost" data-snd="${cur.id}_u">${syl(cur, 'u')}</button></div></div>
      </div></div>
      <div class="row" style="justify-content:center;margin-top:20px" id="cb" hidden><button class="btn ghost" id="no">${T.ic('x')} Не помню</button><button class="btn" id="yes">${T.ic('check')} Помню</button></div>
      <p class="small muted" style="text-align:center;margin-top:14px">Буква попадает в «выученные», когда вы трижды подряд её вспомнили.</p>`;
    const fl = $('#fl');
    fl.onclick = e => { if (e.target.closest('[data-snd]')) return; fl.classList.toggle('flip'); if (fl.classList.contains('flip')) { $('#cb').hidden = false; window.T.letterName(cur.id); } };
    $('#no').onclick = () => { P.cards[cur.id] = 0; saveP(); show(); };
    $('#yes').onclick = () => {
      P.cards[cur.id] = boxOf(cur) + 1; addXP(1);
      if (P.cards[cur.id] >= 3 && !P.letters[cur.id]) { P.letters[cur.id] = true; toast('Буква ' + cur.name + ' выучена!', 'sparkles'); }
      saveP(); show();
    };
  }
  show();
}
})();
