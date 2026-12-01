/* ============ Tawakkul — дуа на разные случаи ============ */
(function () {
'use strict';
const { $, $$, esc, S, P, saveS, saveP, touchDay, toast, stk, ic, route, URL, Sound } = window.T;
const D = window.DUA, CATS = window.DUA_CATS, DA = window.DUA_AUDIO || {};
if (!Array.isArray(P.dfav)) P.dfav = [];
if (S.dtl === undefined) S.dtl = true;
const tr = t => window.arTr ? window.arTr(t) : '';
const norm = s => String(s).toLowerCase().replace(/ё/g, 'е');

/* дуа из Корана: слова по очереди голосом чтеца */
let tok = 0;
async function playQ(id, btn) {
  const my = ++tok, files = DA[id] || [];
  Sound.stop(); btn.classList.add('playing'); touchDay();
  for (const f of files) { const ok = await Sound.play(URL.word(f + '.mp3'), null); if (!ok || my !== tok) break; }
  if (my === tok) btn.classList.remove('playing');
}

route(/^dua(?:\/(\w+))?$/, (root, cat = 'all') => {
  root.innerHTML = `
    <div class="page-head zhead"><div class="ph-text"><div class="eyebrow">Зикр</div><h1>Дуа на разные случаи</h1>
      <p>Короткие мольбы Пророка ﷺ и из Корана — перед сном, едой, в дорогу, в трудности. Выберите случай или найдите по слову.</p></div><div class="ph-art">${stk('pray', 'sticker xl')}</div></div>
    <div class="z-bar"><div class="seg z-tabs">${[['zikr/morning', 'Утро', 'sun'], ['zikr/evening', 'Вечер', 'night'], ['zikr/tasbih', 'Тасбих', 'tap'], ['dua', 'Дуа', 'pray']].map(([h, n, i]) => `<a href="#/${h}" class="${h === 'dua' ? 'on' : ''}">${stk(i, 'xs')} ${n}</a>`).join('')}</div>
      <span class="spacer"></span><label class="toggle"><input type="checkbox" id="d-tl" ${S.dtl ? 'checked' : ''}> Транскрипция</label></div>
    <label class="q-search d-search">${ic('search')}<input id="d-q" type="search" placeholder="Например: сон, еда, дорога, болезнь, родители" autocomplete="off"></label>
    <div class="d-cats">${[['all', 'Все', 'list'], ...CATS, ['fav', 'Избранное', 'bookmark']].map(([k, n, i]) => `<a href="#/dua${k === 'all' ? '' : '/' + k}" class="d-cat ${k === cat ? 'on' : ''}">${stk(i, 'sm')}<span>${n}</span></a>`).join('')}</div>
    <div class="d-list ${S.dtl ? '' : 'no-tl'}" id="d-list"></div>`;
  const list = $('#d-list');
  const draw = () => {
    const q = norm($('#d-q').value.trim());
    let items = D.filter(d => cat === 'all' || (cat === 'fav' ? P.dfav.includes(d.id) : d.c === cat));
    if (q) items = D.filter(d => norm(d.title + ' ' + d.ru + ' ' + (CATS.find(c => c[0] === d.c) || [])[1]).includes(q));
    if (!items.length) { list.innerHTML = `<p class="empty">${cat === 'fav' && !q ? 'Добавляйте дуа в избранное кнопкой с закладкой — они появятся здесь.' : 'Ничего не найдено.'}</p>`; return; }
    let lastCat = '';
    list.innerHTML = items.map(d => {
      const head = (cat === 'all' || q) && d.c !== lastCat ? `<h2 class="group-h">${(CATS.find(c => c[0] === d.c) || [])[1]}</h2>` : '';
      lastCat = d.c; const fav = P.dfav.includes(d.id);
      return head + `<article class="zk dua" data-id="${d.id}">
        <div class="zk-h"><b>${esc(d.title)}</b><span class="spacer"></span>${d.n ? `<span class="pill gold">${d.n} раз</span>` : ''}${d.q ? '<span class="pill">Коран</span>' : ''}</div>
        <div class="zk-ar" lang="ar">${esc(d.ar)}</div>
        <div class="zk-tl">${esc(tr(d.ar))}</div>
        <p class="zk-ru">${esc(d.ru)}</p>
        <div class="d-f"><span class="small muted">${esc(d.src)}</span><span class="spacer"></span>
          ${DA[d.id] && DA[d.id].length ? `<button class="btn sm" data-act="play">${ic('play')} Чтец</button>` : ''}
          ${d.link ? `<a class="btn sm ghost" href="${d.link[0]}">${d.link[1]}</a>` : ''}
          <button class="icon-btn ${fav ? 'on' : ''}" data-act="fav" title="В избранное">${ic(fav ? 'bookmarked' : 'bookmark')}</button>
          <button class="icon-btn" data-act="copy" title="Скопировать">${stk('memo', 'xs')}</button></div>
      </article>`;
    }).join('');
  };
  draw();
  $('#d-q').oninput = draw;
  $('#d-tl').onchange = e => { S.dtl = e.target.checked; saveS(); list.classList.toggle('no-tl', !S.dtl); };
  list.onclick = async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const d = D.find(x => x.id === b.closest('[data-id]').dataset.id);
    if (b.dataset.act === 'play') playQ(d.id, b);
    if (b.dataset.act === 'fav') {
      const on = P.dfav.includes(d.id); P.dfav = on ? P.dfav.filter(x => x !== d.id) : P.dfav.concat(d.id); saveP();
      b.classList.toggle('on', !on); b.innerHTML = ic(on ? 'bookmark' : 'bookmarked'); toast(on ? 'Убрано из избранного' : 'Дуа в избранном', on ? '' : 'bookmark');
      if (cat === 'fav') draw();
    }
    if (b.dataset.act === 'copy') { try { await navigator.clipboard.writeText(`${d.title}\n\n${d.ar}\n\n${tr(d.ar)}\n\n${d.ru}\n(${d.src})`); toast('Дуа скопировано', 'memo'); } catch (err) { toast('Не удалось скопировать'); } }
  };
});
window.addEventListener('hashchange', () => { tok++; });
})();
