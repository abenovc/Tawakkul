/* ============ Tawakkul — хадисы: карточки с горизонтальным пролистыванием ============ */
(function () {
'use strict';
const { $, $$, esc, S, P, saveS, saveP, touchDay, toast, stk, ic, route, pick } = window.T;
const H = window.HADITH, TOPICS = window.HADITH_TOPICS;
if (!Array.isArray(P.hfav)) P.hfav = [];
if (S.htl === undefined) S.htl = true;
const tr = t => window.arTr ? window.arTr(t) : '';
const topicName = k => (TOPICS.find(t => t[0] === k) || ['', ''])[1];
const dayIdx = () => { const d = new Date(); return (d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate()) % H.length; };
window.T.hadithOfDay = () => ({ i: dayIdx(), h: H[dayIdx()] });

route(/^hadith(?:\/(\d+))?$/, (root, start) => {
  let topic = 'all', list = H.map((h, i) => i), pos = 0;
  root.innerHTML = `
    <div class="page-head compact"><div class="ph-text"><div class="eyebrow">Сунна</div><h1>Хадисы Пророка <span class="saw">ﷺ</span></h1><p>Короткие достоверные хадисы с переводом и источником. Листайте карточки влево и вправо — пальцем, стрелками или колёсиком.</p></div><div class="ph-art">${stk('quote', 'sticker xl')}</div></div>
    <div class="hd-bar"><div class="filters" id="hd-topics">${TOPICS.map(([k, n]) => `<button class="fchip ${k === 'all' ? 'on' : ''}" data-t="${k}">${n}</button>`).join('')}<button class="fchip" data-t="fav">${ic('bookmarked')} Избранное</button></div>
      <label class="toggle"><input type="checkbox" id="hd-tl" ${S.htl ? 'checked' : ''}> Транскрипция</label></div>
    <div class="hd-stage">
      <button class="hd-arrow prev" id="hd-prev" aria-label="Предыдущий">${ic('left')}</button>
      <div class="hd-track ${S.htl ? '' : 'no-tl'}" id="hd-track" tabindex="0"></div>
      <button class="hd-arrow next" id="hd-next" aria-label="Следующий">${ic('right')}</button>
    </div>
    <div class="hd-nav"><span class="hd-count" id="hd-count"></span><div class="hd-dots" id="hd-dots"></div>
      <button class="btn sm ghost" id="hd-rand">${stk('sparkles', 'xs')} Случайный</button></div>`;
  const track = $('#hd-track');
  const card = (i, k) => { const h = H[i], fav = P.hfav.includes(i);
    return `<article class="hd-card" data-i="${i}"><div class="hd-in">
      <div class="hd-top"><span class="pill gold">${topicName(h.t)}</span><span class="small muted">№ ${i + 1}</span></div>
      <div class="hd-ar" lang="ar">${esc(h.ar)}</div>
      <div class="hd-tl">${esc(tr(h.ar))}</div>
      <p class="hd-ru">«${esc(h.ru)}»</p>
      <div class="hd-src"><span>Передаёт <b>${esc(h.by)}</b></span><span>${esc(h.src)}</span></div>
      <div class="hd-act"><button data-act="fav" class="${fav ? 'on' : ''}" title="В избранное">${ic(fav ? 'bookmarked' : 'bookmark')}<span>${fav ? 'В избранном' : 'В избранное'}</span></button>
        <button data-act="copy" title="Скопировать">${stk('memo', 'xs')}<span>Копировать</span></button>
        <button data-act="share" title="Поделиться">${stk('link', 'xs')}<span>Поделиться</span></button></div>
    </div></article>`; };
  const draw = () => {
    if (!list.length) { track.innerHTML = `<div class="hd-card"><div class="hd-in hd-empty">${stk('bookmark', 'lg')}<p class="muted">Здесь появятся хадисы, которые вы добавите в избранное.</p></div></div>`; $('#hd-count').textContent = ''; $('#hd-dots').innerHTML = ''; return; }
    track.innerHTML = list.map(card).join('');
    $('#hd-dots').innerHTML = list.length <= 45 ? list.map((_, k) => `<i data-k="${k}"></i>`).join('') : '';
    go(Math.min(pos, list.length - 1), false);
  };
  const setPos = k => {
    pos = k; if (!Array.isArray(P.hseen)) P.hseen = []; if (list[k] !== undefined && !P.hseen.includes(list[k])) { P.hseen.push(list[k]); saveP(); }
    $('#hd-count').textContent = (k + 1) + ' / ' + list.length;
    $$('#hd-dots i').forEach((d, j) => d.classList.toggle('on', j === k));
    $('#hd-prev').disabled = k === 0; $('#hd-next').disabled = k === list.length - 1;
    if (topic === 'all') { P.hidx = list[k]; saveP(); history.replaceState(null, '', '#/hadith/' + (list[k] + 1)); }
  };
  function go(k, smooth = true) {
    k = Math.max(0, Math.min(list.length - 1, k));
    if (smooth) track.scrollTo({ left: k * track.clientWidth, behavior: 'smooth' });
    else { track.scrollLeft = k * track.clientWidth; requestAnimationFrame(() => { track.scrollLeft = k * track.clientWidth; }); }
    setPos(k);
  }
  let t0;
  track.addEventListener('scroll', () => { clearTimeout(t0); t0 = setTimeout(() => { const k = Math.round(track.scrollLeft / track.clientWidth); if (k !== pos) { setPos(k); touchDay(); } }, 90); }, { passive: true });
  $('#hd-prev').onclick = () => go(pos - 1);
  $('#hd-next').onclick = () => go(pos + 1);
  $('#hd-rand').onclick = () => go(pick(list.map((_, k) => k).filter(k => k !== pos)) || 0);
  $('#hd-dots').onclick = e => { const d = e.target.closest('[data-k]'); if (d) go(+d.dataset.k); };
  $('#hd-tl').onchange = e => { S.htl = e.target.checked; saveS(); track.classList.toggle('no-tl', !S.htl); };
  $$('#hd-topics .fchip').forEach(b => b.onclick = () => {
    topic = b.dataset.t; $$('#hd-topics .fchip').forEach(x => x.classList.toggle('on', x === b));
    list = topic === 'all' ? H.map((h, i) => i) : topic === 'fav' ? P.hfav.slice() : H.map((h, i) => i).filter(i => H[i].t === topic);
    pos = 0; draw();
  });
  track.onclick = async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const i = +b.closest('[data-i]').dataset.i, h = H[i];
    const text = `${h.ar}\n\n«${h.ru}»\n\n${(window.I18N ? window.I18N.tr : x => x)('Передаёт')} ${h.by}. ${h.src}`;
    if (b.dataset.act === 'fav') {
      const on = P.hfav.includes(i); P.hfav = on ? P.hfav.filter(x => x !== i) : P.hfav.concat(i); saveP();
      b.classList.toggle('on', !on); b.innerHTML = ic(on ? 'bookmark' : 'bookmarked') + `<span>${on ? 'В избранное' : 'В избранном'}</span>`;
      toast(on ? 'Убрано из избранного' : 'Хадис в избранном', on ? '' : 'bookmark');
    }
    if (b.dataset.act === 'copy') { try { await navigator.clipboard.writeText(text); toast('Хадис скопирован', 'memo'); } catch (err) { toast('Не удалось скопировать'); } }
    if (b.dataset.act === 'share') {
      if (navigator.share) { try { await navigator.share({ text }); } catch (err) { /* отмена */ } }
      else { try { await navigator.clipboard.writeText(text); toast('Текст скопирован — вставьте его в сообщение', 'link'); } catch (err) { toast('Не удалось поделиться'); } }
    }
  };
  /* перетаскивание мышью на компьютере */
  let drag = null;
  track.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.target.closest('button')) return; drag = { x: e.clientX, l: track.scrollLeft, k: pos }; track.classList.add('drag'); });
  addEventListener('pointermove', e => { if (drag) track.scrollLeft = drag.l - (e.clientX - drag.x); });
  addEventListener('pointerup', e => { if (!drag) return; const dx = e.clientX - drag.x, k = drag.k; drag = null; track.classList.remove('drag'); go(Math.abs(dx) > 60 ? k + (dx < 0 ? 1 : -1) : k); });
  const onKey = e => {
    if (!document.body.contains(track)) { removeEventListener('keydown', onKey); return; }
    if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(pos + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(pos - 1); }
  };
  addEventListener('keydown', onKey);
  addEventListener('resize', () => { if (document.body.contains(track)) go(pos, false); });
  const want = start ? +start - 1 : (P.hidx || 0);
  pos = Math.max(0, Math.min(H.length - 1, want));
  draw();
});
})();
