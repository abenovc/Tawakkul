/* ============ Tawakkul — заучивание сур (хифз) ============
   Три шага: 1) слушать и повторять аят N раз, 2) читать с постепенно скрытыми словами, 3) проверка «какое слово дальше». */
(function () {
'use strict';
const { $, $$, esc, shuffle, sample, plural, S, P, saveS, saveP, addXP, touchDay, toast, stk, ic, route, RECITERS, URL, Sound } = window.T;
const SUR = window.SURAHS;
if (!P.hifz || Array.isArray(P.hifz)) P.hifz = {};
if (!S.hrep) S.hrep = 3;
const tr = t => window.arTr ? window.arTr(t) : '';
const known = n => P.hifz[n] || [];
const pct = n => known(n).length / SUR[n - 1].ayahs;
const SHORT = [1, ...Array.from({ length: 37 }, (_, i) => 78 + i)];
const LEARN_IDS = new Set(window.T.Q.surahs.map(s => s.n));
const ring = (p, cls = 'zring') => window.T.ringSvg(p, cls);
/* слова аята: знаки остановки присоединяем к предыдущему слову */
const words = text => text.split(' ').reduce((a, w) => { if (!/[ء-يٱ]/.test(w) && a.length) a[a.length - 1] += ' ' + w; else if (w) a.push(w); return a; }, []);
const firstLetter = w => (w.match(/^[ء-يٱ][ً-ٰٟۖ-ۭ]*/) || [w[0]])[0];

/* ================= список сур ================= */
route(/^hifz(?:\/(all))?$/, (root, all) => {
  const list = all ? SUR.map(s => s.n) : SHORT;
  const inWork = Object.keys(P.hifz).map(Number).filter(n => known(n).length);
  root.innerHTML = `
    <div class="page-head"><div class="ph-text"><div class="eyebrow">Хифз</div><h1>Заучивание сур</h1>
      <p>Учите аят за аятом: сначала <b>слушайте и повторяйте</b> за чтецом, потом <b>читайте, скрывая слова</b>, и в конце <b>проверьте себя</b>. Отмечайте выученные аяты — прогресс сохраняется.</p></div><div class="ph-art">${stk('brain', 'sticker xl')}</div></div>
    ${inWork.length ? `<h2 class="group-h">Продолжить</h2><div class="sura-grid" style="margin-bottom:24px">${inWork.map(card).join('')}</div>` : ''}
    <div class="z-bar"><div class="seg z-tabs"><a href="#/hifz" class="${all ? '' : 'on'}">Короткие суры (джуз «Амма» и Аль-Фатиха)</a><a href="#/hifz/all" class="${all ? 'on' : ''}">Все 114 сур</a></div></div>
    <div class="sura-grid">${list.map(card).join('')}</div>`;
  function card(n) {
    const s = SUR[n - 1], p = pct(n);
    return `<a class="sura hz-s ${p >= 1 ? 'full' : ''}" href="#/hifz/${n}"><span class="zp-r">${ring(p)}<i>${p >= 1 ? ic('check') : n}</i></span>
      <div class="sura-t"><b>${esc(s.name)}</b><span>${esc(s.ru)}</span><small>${known(n).length} из ${s.ayahs} ${plural(s.ayahs, 'аята', 'аятов', 'аятов')} выучено</small></div><span class="sura-ar">${s.ar}</span></a>`;
  }
});

/* ================= заучивание суры ================= */
const HZ = { token: 0 };
route(/^hifz\/(\d+)(?:\/(listen|hide|test))?$/, (root, n, mode = 'listen') => {
  n = +n; const s = SUR[n - 1]; if (!s) { location.hash = '#/hifz'; return; }
  let rows = null, level = S.hlevel || 1;
  root.innerHTML = `
    <div class="crumbs"><a href="#/hifz">${ic('left')} Все суры</a>${window.T.goalPill('q')}</div>
    <div class="hz-head card"><span class="zp-r big" id="hz-ring"></span><div><div class="eyebrow">Заучивание · сура ${n}</div><h1>${esc(s.name)} <span class="muted">— ${esc(s.ru)}</span></h1><p class="small muted" id="hz-cnt" style="margin:0"></p></div><span class="sura-ar">${s.ar}</span></div>
    <div class="hz-steps">${[['listen', '1', 'Слушать и повторять', 'ear'], ['hide', '2', 'Скрывать слова', 'eye'], ['test', '3', 'Проверка', 'target']].map(([k, i, t, icn]) => `<a href="#/hifz/${n}/${k}" class="${mode === k ? 'on' : ''}"><span>${i}</span>${stk(icn, 'xs')} ${t}</a>`).join('')}</div>
    <div class="q-tools hz-tools" id="hz-tools"></div>
    <div id="hz-body"><div class="q-loading">${stk('quran', 'lg')}</div></div>`;
  const body = $('#hz-body'), tools = $('#hz-tools');
  const upd = () => { $('#hz-ring').innerHTML = ring(pct(n)) + `<i>${Math.round(pct(n) * 100)}%</i>`; $('#hz-cnt').textContent = `Выучено ${known(n).length} из ${s.ayahs} ${plural(s.ayahs, 'аята', 'аятов', 'аятов')}`; };
  const setKnown = (a, on) => {
    const k = new Set(known(n)); if (on) k.add(a); else k.delete(a);
    P.hifz[n] = [...k].sort((x, y) => x - y);
    if (on) addXP(2);
    if (on && P.hifz[n].length === s.ayahs) { addXP(20); toast(`Сура «${s.name}» выучена наизусть! Машааллах`, 'trophy'); if (LEARN_IDS.has(n)) { P.surahs[String(n)] = 3; } }
    saveP(); upd();
  };
  const knowBtn = a => `<button class="hz-know ${known(n).includes(a) ? 'on' : ''}" data-know="${a}">${ic('check')}<span>${known(n).includes(a) ? 'Знаю' : 'Выучил'}</span></button>`;
  upd();
  window.T.quran.load(n).then(r => { rows = r; draw(); });

  function draw() {
    if (mode === 'listen') drawListen(); else if (mode === 'hide') drawHide(); else drawTest();
  }
  /* --- 1. слушать и повторять --- */
  function drawListen() {
    tools.innerHTML = `<div class="grp"><button class="btn sm" id="hz-all">${ic('play')} Учить по порядку</button>
      <select id="hz-rec" aria-label="Чтец">${RECITERS.map(([k, nm]) => `<option value="${k}" ${k === S.reciter ? 'selected' : ''}>${nm}</option>`).join('')}</select></div>
      <div class="grp"><span class="small muted">Повторять каждый аят</span><div class="seg sm-seg" id="hz-rep">${[3, 5, 7, 10].map(v => `<button data-v="${v}" class="${S.hrep === v ? 'on' : ''}">${v}×</button>`).join('')}</div></div>`;
    body.innerHTML = rows.map((r, i) => `<div class="hz-a" data-i="${i}">
      <div class="hz-a-h"><span class="qa-k">${n}:${i + 1}</span><button class="icon-btn" data-play title="Повторять этот аят">${ic('repeat')}</button><span class="spacer"></span>${knowBtn(i + 1)}</div>
      <div class="qa-ar" lang="ar">${esc(r[0])}</div><div class="qa-tl">${esc(tr(r[0]))}</div><p class="qa-ru">${esc(r[2])}</p></div>`).join('') +
      '<p class="small muted" style="text-align:center">Слушайте аят и повторяйте вслух в паузах. Когда сможете прочитать его, не глядя, — отметьте «Выучил».</p>';
    $('#hz-all').onclick = () => playSeq(0, true);
    $('#hz-rec').onchange = e => { S.reciter = e.target.value; saveS(); };
    $$('#hz-rep button').forEach(b => b.onclick = () => { S.hrep = +b.dataset.v; saveS(); $$('#hz-rep button').forEach(x => x.classList.toggle('on', x === b)); });
  }
  async function playSeq(i, cont) {
    HZ.token++; Sound.stop(); const tk = HZ.token; touchDay();
    for (let k = i; k < (cont ? rows.length : i + 1); k++) {
      const el = $(`.hz-a[data-i="${k}"]`); $$('.hz-a').forEach(x => x.classList.toggle('active', x === el)); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      for (let t = 0; t < S.hrep; t++) {
        window.Reader.nowBar(`${s.name} · аят ${k + 1} · повтор ${t + 1}/${S.hrep} — повторяйте вслух`);
        const ok = await Sound.play(URL.ayah(n, k + 1)); if (!ok || tk !== HZ.token) return;
        await new Promise(r => setTimeout(r, 1800)); if (tk !== HZ.token) return; // пауза, чтобы повторить
      }
    }
    window.Reader.stop(); $$('.hz-a').forEach(x => x.classList.remove('active'));
  }
  /* --- 2. скрывать слова --- */
  function drawHide() {
    tools.innerHTML = `<div class="grp"><span class="small muted">Сколько скрыть</span><div class="seg sm-seg" id="hz-lvl">${[[0, 'Ничего'], [1, 'Каждое второе'], [2, 'Первые буквы'], [3, 'Всё']].map(([v, t]) => `<button data-v="${v}" class="${level === v ? 'on' : ''}">${t}</button>`).join('')}</div></div>
      <span class="small muted">Нажмите на скрытое слово, чтобы подсмотреть.</span>`;
    body.innerHTML = rows.map((r, i) => `<div class="hz-a" data-i="${i}"><div class="hz-a-h"><span class="qa-k">${n}:${i + 1}</span><button class="icon-btn" data-play title="Послушать">${ic('play')}</button><span class="spacer"></span>${knowBtn(i + 1)}</div>
      <div class="qa-ar hz-words" lang="ar">${words(r[0]).map((w, j) => { const hide = level === 3 || (level === 1 && j % 2 === 1) || level === 2;
        return `<span class="hw ${hide ? 'h' + level : ''}" data-w="${esc(w)}">${hide && level === 2 ? esc(firstLetter(w)) + '<i>…</i>' : esc(w)}</span>`; }).join(' ')}</div></div>`).join('');
    $$('#hz-lvl button').forEach(b => b.onclick = () => { level = +b.dataset.v; S.hlevel = level; saveS(); drawHide(); });
    body.querySelectorAll('.hw[class*="h"]').forEach(w => w.onclick = () => { w.innerHTML = esc(w.dataset.w); w.className = 'hw peek'; touchDay(); });
  }
  /* --- 3. проверка: какое слово дальше --- */
  function drawTest() {
    const todo = rows.map((_, i) => i).filter(i => !known(n).includes(i + 1));
    let ai = todo.length ? todo[0] : 0, wi = 1, errors = 0;
    tools.innerHTML = `<div class="grp"><span class="small muted">Выберите следующее слово аята. Без ошибок — аят отмечается выученным.</span></div><span class="spacer"></span>
      <select id="hz-ay" aria-label="Аят">${rows.map((_, i) => `<option value="${i}" ${i === ai ? 'selected' : ''}>Аят ${i + 1}${known(n).includes(i + 1) ? ' ✓' : ''}</option>`).join('')}</select>`;
    $('#hz-ay').onchange = e => { ai = +e.target.value; wi = 1; errors = 0; step(); };
    const pool = rows.flatMap(r => words(r[0]));
    function step() {
      const ws = words(rows[ai][0]);
      if (wi >= ws.length) {
        body.innerHTML = `<div class="card hz-test done">${stk(errors ? 'seedling' : 'trophy', 'sticker lg pop')}<h3>Аят ${ai + 1} ${errors ? 'пройден, ошибок: ' + errors : 'без единой ошибки!'}</h3>
          <div class="qa-ar" lang="ar">${esc(rows[ai][0])}</div>
          <div class="row" style="justify-content:center"><button class="btn ghost" id="hz-re">Ещё раз</button>${ai + 1 < rows.length ? `<button class="btn" id="hz-nx">Аят ${ai + 2} ${ic('right')}</button>` : `<a class="btn" href="#/hifz">К списку сур</a>`}</div></div>`;
        if (!errors && !known(n).includes(ai + 1)) setKnown(ai + 1, true);
        $('#hz-re').onclick = () => { wi = 1; errors = 0; step(); };
        const nx = $('#hz-nx'); if (nx) nx.onclick = () => { ai++; wi = 1; errors = 0; $('#hz-ay').value = ai; step(); };
        Sound.play(URL.ayah(n, ai + 1)); return;
      }
      const right = ws[wi];
      const opts = shuffle([right, ...sample([...new Set(pool.filter(w => w !== right))], 2)]);
      body.innerHTML = `<div class="card hz-test"><div class="small muted">Аят ${ai + 1} · слово ${wi + 1} из ${ws.length}</div>
        <div class="qa-ar hz-so-far" lang="ar">${ws.slice(0, wi).map(esc).join(' ')} <span class="hz-gap">…</span></div>
        <div class="hz-opts">${opts.map(o => `<button class="opt q-opt" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>
        <div class="row" style="justify-content:center"><button class="btn sm ghost" id="hz-hint">${ic('play')} Подсказка: послушать аят</button></div></div>`;
      $$('.hz-opts .opt').forEach(b => b.onclick = () => {
        if (b.dataset.o === right) { b.classList.add('right'); touchDay(); setTimeout(() => { wi++; step(); }, 350); }
        else { b.classList.add('wrong'); errors++; }
      });
      $('#hz-hint').onclick = e => Sound.play(URL.ayah(n, ai + 1), e.currentTarget);
    }
    step();
  }
  body.onclick = e => {
    const kb = e.target.closest('[data-know]');
    if (kb) { const a = +kb.dataset.know, on = !known(n).includes(a); setKnown(a, on); kb.classList.toggle('on', on); kb.querySelector('span').textContent = on ? 'Знаю' : 'Выучил'; return; }
    const pb = e.target.closest('[data-play]');
    if (pb) { const i = +pb.closest('[data-i]').dataset.i; if (mode === 'listen') playSeq(i, false); else Sound.play(URL.ayah(n, i + 1), pb); }
  };
});
window.addEventListener('hashchange', () => { HZ.token++; });
})();
