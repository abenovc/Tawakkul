/* ============ Tawakkul — зикр: утренние и вечерние азкары, тасбих ============ */
(function () {
'use strict';
const { $, $$, esc, plural, S, P, saveS, saveP, addXP, touchDay, toast, stk, ic, today, route, ringSvg } = window.T;
const AZ = window.AZKAR, TB = window.TASBIH;
if (!P.azkar || Array.isArray(P.azkar)) P.azkar = {};
if (!P.tasbih || Array.isArray(P.tasbih)) P.tasbih = {};
if (S.ztl === undefined) S.ztl = true;
if (S.zru === undefined) S.zru = true;
const tr = t => window.arTr ? window.arTr(t) : '';
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
const nowPart = () => { const h = new Date().getHours(); return h >= 3 && h < 15 ? 'm' : 'e'; };
const PARTS = { m: ['Утренние азкары', 'После утреннего намаза и до восхода солнца — или в первой половине дня.', 'sun'], e: ['Вечерние азкары', 'После послеполуденного намаза (аср) и до наступления ночи.', 'night'] };
const listFor = part => AZ.filter(z => !z.when || z.when === part);
const dayKey = part => today() + ':' + part;
const counts = part => { const k = dayKey(part); if (!P.azkar[k]) P.azkar[k] = {}; return P.azkar[k]; };
function prune() { const ks = Object.keys(P.azkar).sort(); while (ks.length > 60) delete P.azkar[ks.shift()]; }
const quranText = z => {
  const Q = window.QURAN; if (!Q) return '';
  if (Array.isArray(z.quran[0])) return z.quran.map(q => quranText({ quran: q })).join('  ۞  ');
  if (z.quran[1]) { const s = Q.extra.find(x => x.verses[0].k === z.quran.join(':')); return s ? s.verses[0].w.map(w => w.t).join(' ') : ''; }
  const s = Q.surahs.find(x => x.n === z.quran[0]); return s ? s.verses.map(v => v.w.map(w => w.t).join(' ') + ' ۝' + String(v.n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d])).join(' ') : '';
};
const arOf = z => z.ar || quranText(z);
const doneOf = part => { const c = counts(part), L = listFor(part); return L.filter(z => (c[z.id] || 0) >= z.n).length; };
window.T.azkarDone = part => [doneOf(part), listFor(part).length];

const tabs = active => `<div class="seg z-tabs">${[['m', 'Утро', 'sun', '#/zikr/morning'], ['e', 'Вечер', 'night', '#/zikr/evening'], ['t', 'Тасбих', 'tap', '#/zikr/tasbih'], ['d', 'Дуа', 'pray', '#/dua']].map(([k, n, i, h]) => `<a href="${h}" class="${active === k ? 'on' : ''}">${stk(i, 'xs')} ${n}</a>`).join('')}</div>`;

/* ================= азкары ================= */
route(/^zikr(?:\/(morning|evening))?$/, (root, w) => {
  const part = w === 'morning' ? 'm' : w === 'evening' ? 'e' : nowPart();
  const L = listFor(part), c = counts(part);
  const [title, when, icon] = PARTS[part];
  root.innerHTML = `
    <div class="page-head zhead"><div class="ph-text"><div class="eyebrow">Зикр</div><h1>${title}</h1><p>${when} Листайте карточки и нажимайте большую кнопку после каждого повторения (или пробел). Когда число набрано, открывается следующий зикр.</p></div><div class="ph-art">${stk(icon, 'sticker xl')}</div></div>
    <div class="z-bar">${tabs(part)}<span class="spacer"></span>
      <div class="seg sm-seg" id="z-view"><button data-v="cards" class="${S.zview !== 'list' ? 'on' : ''}">Карточки</button><button data-v="list" class="${S.zview === 'list' ? 'on' : ''}">Список</button></div>
      <label class="toggle"><input type="checkbox" id="z-tl" ${S.ztl ? 'checked' : ''}> Транскрипция</label>
      <label class="toggle"><input type="checkbox" id="z-ru" ${S.zru ? 'checked' : ''}> Перевод</label></div>
    <div class="z-progress card zprog"><div class="zp-ring" id="zp-ring"></div><div><b id="zp-t"></b><div class="bar" style="margin-top:8px"><i id="zp-bar"></i></div></div>
      <button class="btn sm ghost" id="z-reset">Начать заново</button></div>
    <div class="z-nav" id="z-nav"><button class="icon-btn" id="z-prev" aria-label="Предыдущий">${ic('left')}</button><span id="z-pos"></span><button class="icon-btn" id="z-next" aria-label="Следующий">${ic('right')}</button></div>
    <div class="z-list ${S.zview !== 'list' ? 'cards' : ''} ${S.ztl ? '' : 'no-tl'} ${S.zru ? '' : 'no-ru'}" id="z-list">${L.map((z, i) => `
      <article class="zk ${(c[z.id] || 0) >= z.n ? 'done' : ''}" data-id="${z.id}" id="z-${z.id}">
        <div class="zk-h"><span class="zk-i">${i + 1}</span><b>${esc(z.title)}</b><span class="spacer"></span><span class="pill gold">${z.n} ${plural(z.n, 'раз', 'раза', 'раз')}</span></div>
        <div class="zk-body">
        <div class="zk-ar" lang="ar">${esc(arOf(z))}</div>
        <div class="zk-tl">${esc(tr(arOf(z)))}</div>
        <p class="zk-ru">${esc(z.ru)}</p>
        ${z.fadl ? `<p class="zk-fadl">${stk('sparkles', 'xs')} ${esc(z.fadl)}</p>` : ''}
        <div class="zk-src small muted">${esc(z.src)}</div>
        </div>
        <div class="zk-f">
          <button class="zk-undo" title="Отменить одно нажатие" aria-label="Отменить одно нажатие">−1</button>
          <button class="zk-tap" title="Нажмите после каждого повторения"><span class="zk-ring">${ringSvg((c[z.id] || 0) / z.n, 'zring')}</span><span class="zk-n"><b>${Math.min(c[z.id] || 0, z.n)}</b><small>из ${z.n}</small></span><span class="zk-hint">${(c[z.id] || 0) >= z.n ? 'Готово ✓' : 'Нажимайте после каждого повторения'}</span></button></div>
      </article>`).join('')}</div>
    <div class="card z-done-card" id="z-fin" hidden>${stk('trophy', 'sticker lg pop')}<h3>${title} прочитаны. Машааллах!</h3><p class="muted">Пусть Аллах примет. ${part === 'm' ? 'Вечерние азкары — после аср.' : 'Утренние азкары — после фаджр.'}</p>
      <a class="btn" href="#/zikr/tasbih">${stk('tap', 'xs')} Открыть тасбих</a></div>`;
  const upd = () => {
    const d = doneOf(part);
    $('#zp-ring').innerHTML = `<span class="zp-r">${ringSvg(d / L.length, 'zring')}<i>${d}</i></span>`;
    $('#zp-t').textContent = `Выполнено ${d} из ${L.length}`;
    $('#zp-bar').style.width = (d / L.length * 100) + '%';
    $('#z-fin').hidden = d < L.length;
  };
  upd();
  $('#z-list').onclick = e => {
    const card = e.target.closest('.zk'); if (!card) return;
    const z = AZ.find(x => x.id === card.dataset.id);
    const tap = e.target.closest('.zk-tap'), undo = e.target.closest('.zk-undo');
    if (!tap && !undo) return;
    let v = c[z.id] || 0;
    if (undo) v = Math.max(0, v - 1);
    else { if (v >= z.n) return; v++; touchDay(); buzz(12); }
    c[z.id] = v; prune(); saveP();
    card.querySelector('.zk-ring').innerHTML = ringSvg(v / z.n, 'zring');
    card.querySelector('.zk-n b').textContent = Math.min(v, z.n);
    card.querySelector('.zk-hint').textContent = v >= z.n ? 'Готово ✓' : 'Нажимайте после каждого повторения';
    const tb = card.querySelector('.zk-tap'); tb.classList.remove('bump'); void tb.offsetWidth; tb.classList.add('bump');
    const was = card.classList.contains('done');
    card.classList.toggle('done', v >= z.n);
    if (v >= z.n && !was) {
      buzz([30, 40, 30]); addXP(1);
      const nx = card.nextElementSibling;
      if (nx && !nx.classList.contains('done')) setTimeout(() => { if (cardsMode()) goCard(idx(card) + 1); else nx.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 450);
      if (doneOf(part) === L.length) { addXP(10); toast(title + ' прочитаны! +10 опыта', 'trophy'); }
    }
    upd();
  };
  $('#z-reset').onclick = () => { if (!confirm('Сбросить счёт азкаров за сегодня?')) return; P.azkar[dayKey(part)] = {}; saveP(); window.T.render(); };
  $('#z-tl').onchange = e => { S.ztl = e.target.checked; saveS(); $('#z-list').classList.toggle('no-tl', !S.ztl); };
  $('#z-ru').onchange = e => { S.zru = e.target.checked; saveS(); $('#z-list').classList.toggle('no-ru', !S.zru); };
  /* карточки: горизонтальная лента, по одному зикру; свайп, стрелки, клавиши ← → и пробел */
  const list = $('#z-list'), cards = () => $$('.zk', list);
  const cardsMode = () => list.classList.contains('cards');
  const idx = el => cards().indexOf(el);
  const cur = () => Math.round(list.scrollLeft / Math.max(1, list.clientWidth));
  const pos = () => { $('#z-pos').textContent = (cur() + 1) + ' из ' + L.length; $('#z-nav').hidden = !cardsMode(); };
  function goCard(k, smooth = true) { k = Math.max(0, Math.min(L.length - 1, k)); list.scrollTo({ left: k * list.clientWidth, behavior: smooth ? 'smooth' : 'instant' }); setTimeout(pos, smooth ? 400 : 0); }
  list.addEventListener('scroll', () => { clearTimeout(list._t); list._t = setTimeout(pos, 80); }, { passive: true });
  $('#z-prev').onclick = () => goCard(cur() - 1); $('#z-next').onclick = () => goCard(cur() + 1);
  $$('#z-view button').forEach(b => b.onclick = () => { S.zview = b.dataset.v; saveS(); window.T.render(); });
  const onKey = e => {
    if (!document.body.contains(list)) { removeEventListener('keydown', onKey); return; }
    if (!cardsMode() || /INPUT|SELECT/.test(document.activeElement.tagName)) return;
    if (e.key === 'ArrowRight') goCard(cur() + 1);
    if (e.key === 'ArrowLeft') goCard(cur() - 1);
    if (e.key === ' ') { e.preventDefault(); cards()[cur()].querySelector('.zk-tap').click(); }
  };
  addEventListener('keydown', onKey);
  const first = $('.zk:not(.done)');
  /* высота карточки — по экрану: между шапкой и нижним меню видны стрелки, текст и большая кнопка */
  const fit = () => {
    if (!document.body.contains(list) || !cardsMode()) return;
    const top = (document.querySelector('.topbar') || {}).offsetHeight || 0;
    const bottom = innerWidth <= 960 ? ((document.querySelector('.bottomnav') || {}).offsetHeight || 0) : 0;
    const navH = $('#z-nav').offsetHeight + 8;
    const h = Math.max(360, Math.min(760, innerHeight - top - bottom - navH - 20));
    cards().forEach(c => { c.style.height = h + 'px'; });
  };
  fit(); addEventListener('resize', fit);
  if (cardsMode()) setTimeout(() => {
    goCard(first ? idx(first) : 0, false);
    if (innerWidth <= 960) { const t = $('#z-nav').getBoundingClientRect().top + scrollY - ((document.querySelector('.topbar') || {}).offsetHeight || 0) - 6; window.scrollTo({ top: t, behavior: 'instant' }); }
  }, 60);
  else if (first && doneOf(part) > 0) setTimeout(() => first.scrollIntoView({ block: 'center' }), 80);
  pos();
});

/* ================= тасбих ================= */
route(/^zikr\/tasbih$/, root => {
  let cur = TB.find(t => t.id === S.tsel) || TB[0];
  const T = P.tasbih; if (!T.days) T.days = {};
  const dayTotal = () => (T.days && T.days[today()]) || 0;
  root.innerHTML = `
    <div class="page-head compact"><div class="ph-text"><div class="eyebrow">Зикр</div><h1>Тасбих</h1><p>Выберите зикр и нажимайте на большую кнопку (или пробел). Круг замыкается, когда набрано нужное число.</p></div><div class="ph-art">${stk('tap', 'sticker xl')}</div></div>
    <div class="z-bar">${tabs('t')}</div>
    <div class="tb-chips" id="tb-chips">${TB.map(t => `<button data-id="${t.id}" class="${t.id === cur.id ? 'on' : ''}"><span lang="ar">${t.ar}</span><small>${esc(t.ru)} · ${t.n}</small></button>`).join('')}</div>
    <div class="tb-main card">
      <div class="tb-ar" id="tb-ar" lang="ar"></div>
      <div class="tb-tl" id="tb-tl"></div>
      <div class="tb-ru" id="tb-ru"></div>
      <button class="tb-btn" id="tb-btn" aria-label="Посчитать"><span class="tb-ring" id="tb-ring"></span><span class="tb-c"><b id="tb-n">0</b><small id="tb-of"></small></span></button>
      <div class="tb-stats"><span>Кругов: <b id="tb-laps">0</b></span><span>Всего этим зикром: <b id="tb-all">0</b></span><span>Сегодня всего: <b id="tb-day">0</b></span></div>
      <div class="row" style="justify-content:center"><button class="btn sm ghost" id="tb-undo">−1</button><button class="btn sm ghost" id="tb-reset">Сбросить круг</button>
        <label class="toggle"><input type="checkbox" id="tb-vib" ${S.tvib !== false ? 'checked' : ''}> Вибрация</label></div>
    </div>`;
  const st = () => { if (!T[cur.id]) T[cur.id] = { n: 0, laps: 0, all: 0 }; return T[cur.id]; };
  const draw = () => {
    const s = st();
    $('#tb-ar').textContent = cur.ar; $('#tb-tl').textContent = tr(cur.ar); $('#tb-ru').textContent = cur.ru;
    $('#tb-n').textContent = s.n; $('#tb-of').textContent = 'из ' + cur.n;
    $('#tb-ring').innerHTML = ringSvg(s.n / cur.n, 'zring');
    $('#tb-laps').textContent = s.laps; $('#tb-all').textContent = s.all; $('#tb-day').textContent = dayTotal();
  };
  draw();
  const count = d => {
    const s = st();
    if (d < 0) { if (s.n > 0) { s.n--; s.all--; T.days[today()] = Math.max(0, dayTotal() - 1); } }
    else {
      s.n++; s.all++; T.days = T.days || {}; T.days[today()] = dayTotal() + 1;
      const ks = Object.keys(T.days).sort(); while (ks.length > 120) delete T.days[ks.shift()];
      touchDay(); if (S.tvib !== false) buzz(10);
      if (s.n >= cur.n) { s.n = 0; s.laps++; addXP(1); if (S.tvib !== false) buzz([40, 50, 40]); toast(`${cur.n} раз — круг завершён. Машааллах!`, 'sparkles'); $('#tb-btn').classList.add('lap'); setTimeout(() => $('#tb-btn') && $('#tb-btn').classList.remove('lap'), 700); }
    }
    saveP(); draw();
    const b = $('#tb-btn'); b.classList.remove('tap'); void b.offsetWidth; b.classList.add('tap');
  };
  $('#tb-btn').onclick = () => count(1);
  $('#tb-undo').onclick = () => count(-1);
  $('#tb-reset').onclick = () => { st().n = 0; saveP(); draw(); };
  $('#tb-vib').onchange = e => { S.tvib = e.target.checked; saveS(); };
  $$('#tb-chips button').forEach(b => b.onclick = () => { cur = TB.find(t => t.id === b.dataset.id); S.tsel = cur.id; saveS(); $$('#tb-chips button').forEach(x => x.classList.toggle('on', x === b)); draw(); });
  const onKey = e => {
    if (!document.body.contains($('#tb-btn') || document.createElement('i'))) { removeEventListener('keydown', onKey); return; }
    if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); count(1); }
  };
  addEventListener('keydown', onKey);
});
})();
