/* ============ Tawakkul — раздел «Коран»: 114 сур и мусхаф из 604 страниц ============ */
(function () {
'use strict';
const { $, $$, esc, plural, toArabicNum, S, P, saveS, saveP, touchDay, toast, stk, ic, applyTheme, RECITERS, URL, Sound, route, loadScript, pad3, tjLegend } = window.T;
const SUR = window.SURAHS, JUZ = window.JUZ, PAGES = window.PAGES || [];
const NPAGES = 604;
const CACHE = {}, MCACHE = {};
window.QSURAH = (n, rows) => { CACHE[n] = rows; };
window.MPAGE = (p, lines) => { MCACHE[p] = lines; };
/* на казахском перевод смыслов (Халифа Алтай) лежит отдельно: js/quran/kk/ */
const KKQ = {}, isKk = !!window.I18N && window.I18N.lang === 'kk';
window.QSURAHKK = (n, rows) => { KKQ[n] = rows; };
const load = n => CACHE[n] && (!isKk || KKQ[n]) ? Promise.resolve(CACHE[n]) : Promise.all([
  CACHE[n] || loadScript('js/quran/' + pad3(n) + '.js'), isKk && loadScript('js/quran/kk/' + pad3(n) + '.js')
]).then(() => { if (isKk) KKQ[n].forEach((t, i) => { CACHE[n][i][2] = t; }); return CACHE[n]; });
const loadPage = p => MCACHE[p] ? Promise.resolve(MCACHE[p]) : loadScript('js/mushaf/' + pad3(p) + '.js').then(() => MCACHE[p]);
const LEARN = {}; window.T.Q.surahs.forEach(s => { LEARN[s.n] = String(s.n); }); LEARN[2] = 'kursi';
['qtr', 'qtl', 'qtj'].forEach((k, i) => { if (S[k] === undefined) S[k] = [true, true, false][i]; });
if (!S.qfont) S.qfont = 'turk';
if (!S.mfont) S.mfont = 'madina';
if (!Array.isArray(P.qbm)) P.qbm = [];
const tr = t => window.arTr ? window.arTr(t) : '';
const place = s => s.place === 'makkah' ? 'мекканская' : 'мединская';
const ayahs = n => n + ' ' + plural(n, 'аят', 'аята', 'аятов');
const star = n => `<span class="qnum"><svg viewBox="0 0 48 48" aria-hidden="true"><rect x="9" y="9" width="30" height="30" rx="5"/><rect x="9" y="9" width="30" height="30" rx="5" transform="rotate(45 24 24)"/></svg><b>${n}</b></span>`;
const amark = (n, k) => `<span class="amark"${k ? ` data-k="${k}"` : ''} title="Аят ${n}"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15.5"/><circle cx="20" cy="20" r="12" class="in"/><path d="M20 2.5l2.2 3.2h-4.4zM20 37.5l2.2-3.2h-4.4zM2.5 20l3.2-2.2v4.4zM37.5 20l-3.2-2.2v4.4z"/></svg><b>${toArabicNum(n)}</b></span>`;
const pageHref = p => (S.pview === 'text' ? '#/qpage/' : '#/mushaf/') + p;
const pageOf = (s, a) => { let lo = 0; for (let i = 0; i < PAGES.length; i++) { const [ps, pa] = PAGES[i]; if (ps < s || (ps === s && pa <= a)) lo = i; else break; } return lo + 1; };
const juzOfPage = p => { const [s, a] = PAGES[p - 1] || [1, 1]; let j = 1; JUZ.forEach(([js, ja], i) => { if (js < s || (js === s && ja <= a)) j = i + 1; }); return j; };
const FONTSEG = (id, val) => `<div class="seg sm-seg" id="${id}" title="Шрифт">${[['turk', 'Турецкий'], ['madina', 'Мединский']].map(([v, n]) => `<button data-v="${v}" class="${val === v ? 'on' : ''}">${n}</button>`).join('')}</div>`;
window.T.quranPageOf = pageOf;

/* номер аята не должен отрываться от последнего слова */
function glue(html, mark) {
  let i = html.length;
  while ((i = html.lastIndexOf(' ', i - 1)) >= 0) {
    const tail = html.slice(i + 1), gt = tail.indexOf('>'), lt = tail.indexOf('<');
    if (gt === -1 || (lt !== -1 && lt < gt)) return html.slice(0, i + 1) + '<span class="nw">' + tail + mark + '</span>';
  }
  return '<span class="nw">' + html + mark + '</span>';
}
const pageNum = q => { const m = String(q).trim().toLowerCase().match(/^(?:стр\.?|страница|с\.|бет|p\.?|page)\s*(\d{1,3})$|^(\d{1,3})\s*(?:стр\.?|бет|с\.)$/); const n = m && +(m[1] || m[2]); return n >= 1 && n <= NPAGES ? n : 0; };
window.T.pageNum = pageNum;

/* ================= оглавление ================= */
route(/^quran(?:\/(juz|pages|learn))?$/, (root, tab = 'all') => {
  const last = P.qlast && SUR[P.qlast.s - 1];
  root.innerHTML = `
  <section class="q-hero">
    <div class="qh-text"><div class="eyebrow">Священный Коран</div><h1>Коран</h1>
      <p>114 сур и 604 страницы мусхафа — с переводом смыслов Э. Кулиева, транскрипцией и семью чтецами.</p>
      <div class="row">${last ? `<a class="btn gold" href="#/quran/${last.n}/${P.qlast.a}">${ic('play')} Продолжить: ${esc(last.name)}, ${P.qlast.a}</a>` : `<a class="btn gold" href="#/quran/1">${ic('play')} Начать с Аль-Фатихи</a>`}${window.T.goalPill('q')}</div>
    </div>
    <div class="qh-art" aria-hidden="true"><div class="qh-rose"><span>القرآن الكريم</span></div></div>
  </section>
  <label class="q-search q-main-search">${ic('search')}<input id="qs" type="search" placeholder="Номер суры или страницы, название" autocomplete="off" enterkeyhint="search"></label>
  ${tab === 'pages' ? '' : `<div class="seg q-tabs" id="qtab">${[['all', 'Суры'], ['juz', 'Джузы'], ['learn', 'Пословно']].map(([k, n]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</div>`}
  ${P.qbm.length && tab !== 'pages' ? `<div class="bm-list" style="margin-bottom:18px">${P.qbm.map(k => { const [s, a] = k.split(':'); const x = SUR[s - 1]; return `<a class="bm-chip" href="#/quran/${s}/${a}">${ic('bookmarked')}<b>${esc(x.name)}</b><span>${s}:${a}</span></a>`; }).join('')}</div>` : ''}
  <div id="qhit"></div><div id="qlist"></div>`;
  const list = $('#qlist');
  const card = s => `<a class="sura" href="#/quran/${s.n}" data-q="${esc((s.n + ' ' + s.name + ' ' + s.ru + ' ' + s.ar).toLowerCase())}">${star(s.n)}
    <div class="sura-t"><b>${esc(s.name)}</b><span>${esc(s.ru)}</span><small>${ayahs(s.ayahs)} · ${place(s)} · стр. ${s.pages[0]}${LEARN[s.n] ? ' · <i class="lrn">' + (s.n === 2 ? 'аят 255 пословно' : 'пословно') + '</i>' : ''}</small></div><span class="sura-ar">${s.ar}</span></a>`;
  const draw = () => {
    if (tab === 'juz') list.innerHTML = `<div class="juz-grid">${JUZ.map(([s, a], i) => `<a class="juz" href="#/mushaf/${pageOf(s, a)}"><span class="jn">${i + 1}</span><div><b>Джуз ${i + 1}</b><span>${esc(SUR[s - 1].name)} ${s}:${a} · стр. ${pageOf(s, a)}</span></div></a>`).join('')}</div>`;
    else if (tab === 'pages') {
      let h = '';
      for (let j = 0; j < 30; j++) {
        const from = pageOf(...JUZ[j]), to = j < 29 ? pageOf(...JUZ[j + 1]) - 1 : NPAGES;
        h += `<div class="pg-group"><div class="pg-h"><b>Джуз ${j + 1}</b><span>стр. ${from}–${to}</span></div><div class="pg-grid">`;
        for (let p = from; p <= to; p++) h += `<a href="${pageHref(p)}" class="${P.mpage === p ? 'on' : ''}" title="${esc(SUR[PAGES[p - 1][0] - 1].name)} ${PAGES[p - 1].join(':')}">${p}</a>`;
        h += '</div></div>';
      }
      const cp = P.mpage || P.qpage;
      list.innerHTML = `<div class="z-bar">${cp ? `<a class="btn sm" href="${pageHref(cp)}">${ic('play')} Продолжить: стр. ${cp}</a>` : ''}<span class="spacer"></span><span class="small muted">Открывать как</span><div class="seg sm-seg" id="pview">${[['mushaf', 'Мусхаф'], ['text', 'Текст с переводом']].map(([v, n]) => `<button data-v="${v}" class="${(S.pview || 'mushaf') === v ? 'on' : ''}">${n}</button>`).join('')}</div></div>` + h;
      $$('#pview button').forEach(b => b.onclick = () => { S.pview = b.dataset.v; saveS(); draw(); });
    }
    else if (tab === 'learn') list.innerHTML = `<div class="tip" style="margin-bottom:16px">Эти суры есть в режиме <b>«пословно»</b>: у каждого слова — перевод, транскрипция и голос чтеца. Удобно учить наизусть и разбирать смысл.</div>
      <div class="sura-grid">${window.T.ALL_SURAHS.map(s => `<a class="sura" href="#/read/${s.n === 2 ? 'kursi' : s.n}">${star(s.n === 2 ? '★' : s.n)}<div class="sura-t"><b>${esc(s.name)}</b><span>${esc(s.ru)}</span><small>пословный разбор</small></div><span class="sura-ar">${s.ar}</span></a>`).join('')}</div>`;
    else list.innerHTML = `<div class="sura-grid">${SUR.map(card).join('')}</div><p class="empty" id="qnone" hidden>Ничего не найдено</p>`;
  };
  draw();
  $$('#qtab button').forEach(b => b.onclick = () => { location.hash = '#/quran' + (b.dataset.t === 'all' ? '' : '/' + b.dataset.t); });
  const hitCard = (h, icon, eb, t, sub) => `<a class="card cont-card q-hitc" href="${h}">${stk(icon, 'md')}<div><div class="eyebrow">${eb}</div><h3>${t}</h3><span class="small muted">${sub}</span></div>${ic('right', 'go')}</a>`;
  $('#qs').oninput = e => {
    const q = e.target.value.trim().toLowerCase().replace(/ё/g, 'е');
    const sa = q.match(/^(\d{1,3})\s*[:.]\s*(\d{1,3})$/), sm = q.match(/^(?:сура|суре|сүре|surah?)\s*(\d{1,3})$/), pe = pageNum(q), bare = /^\d{1,3}$/.test(q) ? +q : 0;
    const hits = [];
    if (sa) { const x = SUR[+sa[1] - 1], a = +sa[2]; if (x && a >= 1 && a <= x.ayahs) hits.push(hitCard(`#/quran/${x.n}/${a}`, 'quran', 'Аят', `${esc(x.name)}, аят ${a}`, `Сура ${x.n} · ${esc(x.ru)}`)); }
    const sn = sm ? +sm[1] : pe ? 0 : bare;
    if (sn >= 1 && sn <= SUR.length) { const x = SUR[sn - 1]; hits.push(hitCard(`#/quran/${sn}`, 'quran', 'Сура ' + sn, `${esc(x.name)} <span class="muted">— ${esc(x.ru)}</span>`, `${ayahs(x.ayahs)} · ${place(x)} · стр. ${x.pages[0]}`)); }
    const pg = pe || (!sm && bare <= NPAGES ? bare : 0);
    if (pg >= 1) { const [ps, pa] = PAGES[pg - 1]; hits.push(hitCard(pageHref(pg), 'book', 'Страница ' + pg, `Страница ${pg} из ${NPAGES}`, `${esc(SUR[ps - 1].name)}, аят ${pa} · джуз ${juzOfPage(pg)}`)); }
    const num = !!(sa || sm || pe || bare);
    $('#qhit').innerHTML = hits.length ? `<div class="q-hits">${hits.join('')}</div>` : num ? '<p class="empty">Такого номера нет: суры — от 1 до 114, страницы — от 1 до 604, аят — «2:255».</p>' : '';
    list.hidden = num;
    if (num) return;
    if (tab !== 'all') { tab = 'all'; $$('#qtab button').forEach(x => x.classList.toggle('on', x.dataset.t === 'all')); draw(); }
    let n = 0; $$('.sura', list).forEach(a => { const ok = !q || a.dataset.q.includes(q); a.hidden = !ok; n += ok; });
    $('#qnone').hidden = n > 0;
  };
});

/* ================= чтение суры по аятам ================= */
const QR = { token: 0 };
route(/^quran\/(\d+)(?:\/(\d+))?$/, (root, n, goA) => {
  n = +n; const s = SUR[n - 1]; if (!s) { location.hash = '#/quran'; return; }
  const prev = SUR[n - 2], next = SUR[n];
  const hasBism = s.bism && n !== 1 && n !== 9;
  root.innerHTML = `
  <div class="crumbs"><a href="#/quran">${ic('left')} Все суры</a>${window.T.goalPill('q')}<span class="spacer"></span>
    ${prev ? `<a class="btn sm ghost" href="#/quran/${prev.n}">${ic('left')}<span class="cn"> ${esc(prev.name)}</span></a>` : ''}
    ${next ? `<a class="btn sm ghost" href="#/quran/${next.n}"><span class="cn">${esc(next.name)} </span>${ic('right')}</a>` : ''}</div>
  <header class="sura-head">
    <div class="sh-band">
      <span class="sh-med"><b>${toArabicNum(s.ayahs)}</b><small>${s.ayahs > 10 ? 'аятов' : ayahs(s.ayahs).split(' ')[1]}</small></span>
      <div class="sh-name">سُورَةُ ${s.ar}</div>
      <span class="sh-med"><b>${toArabicNum(n)}</b><small>сура</small></span>
    </div>
    <h1>${esc(s.name)} <span>— ${esc(s.ru)}</span></h1>
    <p>Сура ${n} · ${ayahs(s.ayahs)} · ${place(s)} · стр. ${s.pages[0]}${s.pages[1] !== s.pages[0] ? '–' + s.pages[1] : ''} мусхафа</p>
    <div class="row" style="justify-content:center"><a class="btn sm ghost" href="#/mushaf/${s.pages[0]}">${ic('book')} Открыть в мусхафе</a>
    ${LEARN[n] ? `<a class="btn sm ghost" href="#/read/${LEARN[n]}">${stk('cap', 'xs')} Пословный разбор${n === 2 ? ' Аята аль-Курси' : ''}</a>` : ''}</div>
  </header>
  <div class="q-tools">
    <div class="grp"><button class="btn sm" id="q-play">${ic('play')} Слушать</button>
      <select id="q-rec" aria-label="Чтец">${RECITERS.map(([k, nm]) => `<option value="${k}" ${k === S.reciter ? 'selected' : ''}>${nm}</option>`).join('')}</select></div>
    <button class="btn sm ghost tb-more" id="q-more">Настройки</button>
    <div class="grp q-opts"><label class="toggle"><input type="checkbox" data-o="qtr" ${S.qtr ? 'checked' : ''}> Перевод</label>
      <label class="toggle"><input type="checkbox" data-o="qtl" ${S.qtl ? 'checked' : ''}> Транскрипция</label>
      <label class="toggle"><input type="checkbox" data-o="qtj" ${S.qtj ? 'checked' : ''}> Таджвид</label>
      ${FONTSEG('q-font', S.qfont)}
      <select id="q-rep" aria-label="Повтор аята"><option value="1">Повтор ×1</option><option value="3">×3</option><option value="5">×5</option></select></div>
    <span class="spacer"></span>
    <div class="grp"><button class="icon-btn" id="q-dec" title="Мельче">A−</button><button class="icon-btn" id="q-inc" title="Крупнее">A+</button></div>
  </div>
  <div class="tj-legend" id="q-leg" ${S.qtj ? '' : 'hidden'}>${tjLegend()}</div>
  <div id="q-body" class="${S.qfont === 'madina' ? 'f-madina' : ''}"><div class="q-loading">${stk('quran', 'lg')}<p class="muted">Загружаем суру…</p></div></div>
  <div class="q-end">${prev ? `<a class="btn ghost" href="#/quran/${prev.n}">${ic('left')} ${esc(prev.name)}</a>` : '<span></span>'}${next ? `<a class="btn" href="#/quran/${next.n}">${esc(next.name)} ${ic('right')}</a>` : `<a class="btn" href="#/quran">К оглавлению</a>`}</div>`;

  const body = $('#q-body');
  let rows = null;
  const txt = r => S.qtj ? r[1] : esc(r[0]);
  const opts = () => { body.classList.toggle('no-tr', !S.qtr); body.classList.toggle('no-tl', !S.qtl); $('#q-leg').hidden = !S.qtj; };
  const draw = () => {
    if (!rows) return;
    const bism = hasBism ? `<div class="q-bism" data-bism title="Послушать басмалу">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>` : '';
    body.innerHTML = bism + rows.map((r, i) => `<article class="q-ayah" id="a-${i + 1}" data-i="${i}">
      <div class="qa-side"><span class="qa-k">${n}:${i + 1}</span><button data-act="play" title="Послушать аят">${ic('play')}</button><button data-act="loop" title="Повторять аят">${ic('repeat')}</button><button data-act="bm" class="${P.qbm.includes(n + ':' + (i + 1)) ? 'on' : ''}" title="Закладка">${ic(P.qbm.includes(n + ':' + (i + 1)) ? 'bookmarked' : 'bookmark')}</button></div>
      <div class="qa-main"><div class="qa-ar" lang="ar">${glue(txt(r), ' ' + amark(i + 1) + (r[6] ? '<span class="sj-mark" title="Аят земного поклона">۩</span>' : ''))}</div>
        <div class="qa-tl">${esc(tr(r[0]))}</div><p class="qa-ru">${esc(r[2])}</p>${r[6] ? '<span class="pill gold">Аят земного поклона (саджда)</span>' : ''}</div></article>`).join('');
    opts();
  };
  load(n).then(r => {
    rows = r; draw();
    const a = +goA;
    if (a) setTimeout(() => { const el = $('#a-' + a); if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('flash-hl'); setTimeout(() => el.classList.remove('flash-hl'), 2200); } }, 60);
    P.qlast = { s: n, a: a || (P.qlast && P.qlast.s === n ? P.qlast.a : 1) }; saveP();
  }).catch(() => { body.innerHTML = '<p class="empty">Не удалось загрузить суру. Обновите страницу.</p>'; });

  const els = () => $$('[data-i]', body);
  const reciter = () => RECITERS.find(r => r[0] === S.reciter)[1];
  const stop = () => { QR.token++; Sound.stop(); window.Reader.stop(); els().forEach(x => x.classList.remove('active')); };
  async function play(i, { only = false, loop = 0 } = {}) {
    stop(); const tk = QR.token; touchDay();
    if (hasBism && i === 0 && !only) {
      window.Reader.nowBar('Басмала · ' + reciter());
      const ok = await Sound.play(URL.ayah(1, 1), $('[data-bism]', body), { rate: S.rate }); if (!ok || tk !== QR.token) return;
    }
    const end = only ? i + 1 : rows.length;
    for (let k = i; k < end; k++) {
      const el = els()[k]; els().forEach(x => x.classList.remove('active')); el.classList.add('active');
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      P.qlast = { s: n, a: k + 1 }; saveP();
      const times = loop || +$('#q-rep').value;
      for (let t = 0; t < times; t++) {
        window.Reader.nowBar(s.name + ' · аят ' + (k + 1) + (times > 1 && times < 99 ? ' · ' + (t + 1) + '/' + times : times >= 99 ? ' · повтор' : '') + ' · ' + reciter());
        const ok = await Sound.play(URL.ayah(n, k + 1), null, { rate: S.rate }); if (!ok || tk !== QR.token) return;
      }
    }
    if (!only && tk === QR.token) toast('Сура прочитана. Машааллах!', 'trophy');
    stop();
  }
  body.onclick = e => {
    if (e.target.closest('[data-bism]')) { stop(); Sound.play(URL.ayah(1, 1), e.target.closest('[data-bism]')); return; }
    const b = e.target.closest('[data-act]'); if (!b) return;
    const i = +b.closest('[data-i]').dataset.i, key = n + ':' + (i + 1);
    if (b.dataset.act === 'play') play(i, { only: true });
    if (b.dataset.act === 'loop') play(i, { only: true, loop: 99 });
    if (b.dataset.act === 'bm') {
      const on = P.qbm.includes(key); P.qbm = on ? P.qbm.filter(x => x !== key) : P.qbm.concat(key); saveP();
      b.classList.toggle('on', !on); b.innerHTML = ic(on ? 'bookmark' : 'bookmarked'); toast(on ? 'Закладка удалена' : 'Аят ' + key + ' в закладках', on ? '' : 'bookmark');
    }
  };
  $('#q-play').onclick = () => rows && play(0);
  $('#q-rec').onchange = e => { S.reciter = e.target.value; saveS(); stop(); toast('Чтец: ' + reciter(), 'mic'); };
  $$('[data-o]').forEach(c => c.onchange = () => { S[c.dataset.o] = c.checked; saveS(); if (c.dataset.o === 'qtj') draw(); else opts(); });
  $$('#q-font button').forEach(b => b.onclick = () => { S.qfont = b.dataset.v; saveS(); $$('#q-font button').forEach(x => x.classList.toggle('on', x === b)); body.classList.toggle('f-madina', S.qfont === 'madina'); });
  $('#q-more').onclick = () => $('.q-tools').classList.toggle('open');
  const fs = d => { S.scale = Math.min(1.8, Math.max(.7, +(S.scale + d).toFixed(2))); saveS(); applyTheme(); };
  $('#q-dec').onclick = () => fs(-.1); $('#q-inc').onclick = () => fs(.1);
});

/* ================= мусхаф: 604 страницы по 15 строк ================= */
let autoplayNext = false;
route(/^mushaf\/(\d+)$/, (root, p) => {
  p = Math.min(NPAGES, Math.max(1, +p || 1));
  P.mpage = p; if (!Array.isArray(P.mpages)) P.mpages = []; if (!P.mpages.includes(p)) P.mpages.push(p); saveP();
  const juz = juzOfPage(p);
  root.innerHTML = `
  <div class="crumbs"><a href="#/quran">${ic('left')} Коран</a>${window.T.goalPill('q')}<span class="spacer"></span><span class="small muted" id="m-surs"></span></div>
  <div class="q-tools m-tools">
    <div class="grp"><button class="btn sm" id="m-play">${ic('play')} Слушать</button>
      <select id="m-rec" aria-label="Чтец">${RECITERS.map(([k, nm]) => `<option value="${k}" ${k === S.reciter ? 'selected' : ''}>${nm}</option>`).join('')}</select></div>
    <div class="seg sm-seg"><button class="on">Мусхаф</button><a class="seg-a" href="#/qpage/${p}" data-pview="text">Текст с переводом</a></div>
    <label class="toggle"><input type="checkbox" id="m-tj" ${S.qtj ? 'checked' : ''}> Таджвид</label>
    ${FONTSEG('m-font', S.mfont)}
    <span class="spacer"></span>
    <form class="q-page" id="m-go"><span>Стр.</span><input type="number" min="1" max="${NPAGES}" value="${p}" inputmode="numeric" aria-label="Номер страницы"><button class="btn sm ghost">Перейти</button></form>
  </div>
  <div class="tj-legend" id="m-leg" ${S.qtj ? '' : 'hidden'}>${tjLegend()}</div>
  <div class="m-nav-wrap">
    <a class="m-arrow next" href="#/mushaf/${Math.min(NPAGES, p + 1)}" title="Следующая страница (←)" ${p === NPAGES ? 'hidden' : ''}>${ic('left')}</a>
    <div class="mpage ottoman ${S.mfont === 'madina' ? 'f-madina' : 'f-turk'} ${p <= 2 ? 'first' : ''} ${S.qtj ? '' : 'no-tj'}" id="mpage">
      <div class="m-head"><span>الجزء ${toArabicNum(juz)}</span><span id="m-sname"></span></div>
      <div class="m-lines" id="m-lines" lang="ar"><div class="q-loading">${stk('quran', 'lg')}</div></div>
      <div class="m-foot">${toArabicNum(p)}</div>
    </div>
    <a class="m-arrow prev" href="#/mushaf/${Math.max(1, p - 1)}" title="Предыдущая страница (→)" ${p === 1 ? 'hidden' : ''}>${ic('right')}</a>
  </div>
  <div class="m-bottom">
    <a class="btn" href="#/mushaf/${Math.min(NPAGES, p + 1)}" ${p === NPAGES ? 'hidden' : ''}>${ic('left')} Стр. ${p + 1}</a>
    <input type="range" id="m-range" min="1" max="${NPAGES}" value="${p}" dir="rtl" aria-label="Страница">
    <a class="btn ghost" href="#/mushaf/${Math.max(1, p - 1)}" ${p === 1 ? 'hidden' : ''}>Стр. ${p - 1} ${ic('right')}</a>
  </div>
  <p class="small muted" style="text-align:center">Страница ${p} из ${NPAGES} · джуз ${juz}. Нажмите на слово — прозвучит слово, на номер аята — чтение с этого места. Листайте стрелками ← → или свайпом.</p>
  <details class="m-trans card" id="m-trans"><summary>${stk('book', 'sm')} Перевод и транскрипция страницы</summary><div id="m-tr-body"></div></details>`;

  const linesEl = $('#m-lines');
  let keys = [];
  loadPage(p).then(lines => {
    const byLine = {}; lines.forEach(([ln, ws]) => { byLine[ln] = ws; });
    const maxLine = p <= 2 ? 8 : 15;
    const nextStart = PAGES[p] || null;
    const surs = [];
    let h = '';
    for (let ln = 1; ln <= maxLine; ln++) {
      const ws = byLine[ln];
      if (ws) {
        h += `<div class="ml">` + ws.map(w => {
          const k = w[0] + ':' + w[1];
          if (!keys.includes(k)) keys.push(k);
          if (!surs.includes(w[0])) surs.push(w[0]);
          if (w[2] === 0) return amark(w[1], k);
          return `<span class="mw" data-k="${k}" data-p="${w[2]}">${S.qtj ? w[4] : esc(w[3])}</span>`;
        }).join('') + '</div>';
        continue;
      }
      // пустая строка: заголовок суры или басмала перед её началом
      let j = ln; while (j <= maxLine && !byLine[j]) j++;
      const nextW = byLine[j] ? byLine[j][0] : null;
      const sn = nextW && nextW[1] === 1 && nextW[2] === 1 ? nextW[0] : (!nextW && nextStart && nextStart[1] === 1 ? nextStart[0] : 0);
      const gap = j - ln, hasB = sn && SUR[sn - 1].bism && sn !== 1 && sn !== 9 && gap >= 2;
      const slots = Array(gap).fill('');
      if (sn) { slots[hasB ? gap - 2 : gap - 1] = 'h'; if (hasB) slots[gap - 1] = 'b'; if (!surs.includes(sn)) surs.push(sn); }
      slots.forEach(t => {
        if (t === 'h') h += `<div class="ml mh"><span class="mh-in"><span class="mh-n">${toArabicNum(SUR[sn - 1].ayahs)}</span><span>سُورَةُ ${SUR[sn - 1].ar}</span><span class="mh-n">${toArabicNum(sn)}</span></span></div>`;
        else if (t === 'b') h += `<div class="ml mb" data-bism="${sn}">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>`;
        else h += '<div class="ml mempty"></div>';
      });
      ln = j - 1;
    }
    linesEl.innerHTML = h;
    $('#m-sname').textContent = surs.length ? 'سُورَةُ ' + SUR[surs[0] - 1].ar : '';
    $('#m-surs').innerHTML = surs.map(n => `<a href="#/quran/${n}">${n}. ${esc(SUR[n - 1].name)}</a>`).join(' · ');
    fit();
    if (autoplayNext) { autoplayNext = false; play(0); }
  }).catch(() => { linesEl.innerHTML = '<p class="empty">Не удалось загрузить страницу.</p>'; });

  /* подгонка строк по ширине страницы */
  function fit() {
    const page = $('#mpage'); if (!page) return;
    const w = linesEl.clientWidth; if (!w) return;
    const base = Math.min(40, w / (S.mfont === 'madina' ? 15.2 : 16.5));
    linesEl.style.fontSize = base + 'px';
    $$('.ml', linesEl).forEach(l => { l.style.fontSize = ''; if (l.scrollWidth > l.clientWidth + 1) l.style.fontSize = (base * l.clientWidth / l.scrollWidth * .985) + 'px'; });
  }
  const onResize = () => { if (!document.body.contains(linesEl)) { removeEventListener('resize', onResize); return; } fit(); };
  addEventListener('resize', onResize);
  document.fonts && document.fonts.ready.then(fit);

  /* звук: страница целиком, слово, аят */
  const reciter = () => RECITERS.find(r => r[0] === S.reciter)[1];
  const mark = k => $$('[data-k]', linesEl).forEach(x => x.classList.toggle('on', x.dataset.k === k));
  const stop = () => { QR.token++; Sound.stop(); window.Reader.stop(); mark(''); };
  async function play(from) {
    stop(); const tk = QR.token; touchDay();
    for (let i = from; i < keys.length; i++) {
      const [s, a] = keys[i].split(':').map(Number);
      if (a === 1 && s !== 1 && s !== 9 && (i > 0 || (PAGES[p - 1][1] === 1))) {
        window.Reader.nowBar('Басмала · ' + reciter());
        const okb = await Sound.play(URL.ayah(1, 1), $(`[data-bism="${s}"]`, linesEl), { rate: S.rate }); if (!okb || tk !== QR.token) return;
      }
      mark(keys[i]); P.qlast = { s, a }; saveP();
      const el = $(`[data-k="${keys[i]}"]`, linesEl); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      window.Reader.nowBar(SUR[s - 1].name + ' · аят ' + a + ' · стр. ' + p + ' · ' + reciter());
      const ok = await Sound.play(URL.ayah(s, a), null, { rate: S.rate }); if (!ok || tk !== QR.token) return;
    }
    if (tk !== QR.token) return;
    if (p < NPAGES) { autoplayNext = true; location.hash = '#/mushaf/' + (p + 1); } else stop();
  }
  linesEl.onclick = e => {
    const am = e.target.closest('.amark[data-k]'); if (am) { play(keys.indexOf(am.dataset.k)); return; }
    const bs = e.target.closest('[data-bism]'); if (bs) { stop(); Sound.play(URL.ayah(1, 1), bs); return; }
    const w = e.target.closest('.mw'); if (w) { stop(); const [s, a] = w.dataset.k.split(':'); Sound.play(URL.wbw(+s, +a, +w.dataset.p), w); mark(w.dataset.k); touchDay(); }
  };
  $('#m-play').onclick = () => keys.length && play(0);
  $('#m-rec').onchange = e => { S.reciter = e.target.value; saveS(); stop(); toast('Чтец: ' + reciter(), 'mic'); };
  $('#m-tj').onchange = e => { S.qtj = e.target.checked; saveS(); window.T.render(); };
  $$('#m-font button').forEach(b => b.onclick = () => { S.mfont = b.dataset.v; saveS(); window.T.render(); });
  $('#m-go').onsubmit = e => { e.preventDefault(); const v = +$('#m-go input').value; if (v >= 1 && v <= NPAGES) location.hash = '#/mushaf/' + v; };
  $('#m-range').onchange = e => { location.hash = '#/mushaf/' + e.target.value; };
  $('#m-range').oninput = e => { $('#m-go input').value = e.target.value; };

  /* перевод страницы */
  $('#m-trans').ontoggle = async () => {
    if (!$('#m-trans').open || $('#m-tr-body').dataset.done) return;
    const box = $('#m-tr-body'); box.dataset.done = 1; box.innerHTML = '<p class="muted">Загружаем…</p>';
    const ns = [...new Set(keys.map(k => +k.split(':')[0]))];
    await Promise.all(ns.map(load));
    box.innerHTML = keys.map(k => { const [s, a] = k.split(':').map(Number); const r = CACHE[s][a - 1];
      return `<div class="mt-row"><a class="mt-k" href="#/quran/${s}/${a}">${k}</a><div><div class="qa-tl">${esc(tr(r[0]))}</div><p class="qa-ru">${esc(r[2])}</p></div></div>`; }).join('');
  };

  /* листание: клавиши и свайп (страницы идут справа налево) */
  const go = d => { const np = p + d; if (np >= 1 && np <= NPAGES) location.hash = '#/mushaf/' + np; };
  const onKey = e => {
    if (!document.body.contains(linesEl)) { removeEventListener('keydown', onKey); return; }
    if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.key === 'ArrowLeft') go(1); if (e.key === 'ArrowRight') go(-1);
  };
  addEventListener('keydown', onKey);
  let x0 = null;
  $('#mpage').addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  $('#mpage').addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 70) go(dx > 0 ? 1 : -1); }, { passive: true });
});

/* ================= страница Корана текстом: аяты с переводом и транскрипцией ================= */
route(/^qpage\/(\d+)$/, (root, p) => {
  p = Math.min(NPAGES, Math.max(1, +p || 1));
  P.qpage = p; if (!Array.isArray(P.mpages)) P.mpages = []; if (!P.mpages.includes(p)) P.mpages.push(p); saveP();
  const [s0, a0] = PAGES[p - 1], end = PAGES[p] || [115, 1];
  const juz = juzOfPage(p);
  root.innerHTML = `
  <div class="crumbs"><a href="#/quran/pages">${ic('left')} Страницы</a>${window.T.goalPill('q')}<span class="spacer"></span><span class="small muted">Страница ${p} из ${NPAGES} · джуз ${juz}</span></div>
  <div class="q-tools">
    <div class="grp"><button class="btn sm" id="qp-play">${ic('play')} Слушать страницу</button>
      <select id="qp-rec" aria-label="Чтец">${RECITERS.map(([k, nm]) => `<option value="${k}" ${k === S.reciter ? 'selected' : ''}>${nm}</option>`).join('')}</select></div>
    <div class="seg sm-seg"><a class="seg-a" href="#/mushaf/${p}" data-pview="mushaf">Мусхаф</a><button class="on">Текст с переводом</button></div>
    <button class="btn sm ghost tb-more" id="qp-more">Настройки</button>
    <div class="grp q-opts"><label class="toggle"><input type="checkbox" data-o="qtr" ${S.qtr ? 'checked' : ''}> Перевод</label>
      <label class="toggle"><input type="checkbox" data-o="qtl" ${S.qtl ? 'checked' : ''}> Транскрипция</label>
      <label class="toggle"><input type="checkbox" data-o="qtj" ${S.qtj ? 'checked' : ''}> Таджвид</label></div>
    <span class="spacer"></span>
    <form class="q-page" id="qp-go"><span>Стр.</span><input type="number" min="1" max="${NPAGES}" value="${p}" inputmode="numeric" aria-label="Номер страницы"><button class="btn sm ghost">Перейти</button></form>
  </div>
  <div class="tj-legend" id="qp-leg" ${S.qtj ? '' : 'hidden'}>${tjLegend()}</div>
  <div id="qp-body" class="qp-body ${S.qfont === 'madina' ? 'f-madina' : ''}"><div class="q-loading">${stk('quran', 'lg')}</div></div>
  <div class="m-bottom">
    <a class="btn" href="#/qpage/${Math.min(NPAGES, p + 1)}" ${p === NPAGES ? 'hidden' : ''}>${ic('left')} Стр. ${p + 1}</a>
    <span class="qp-num">${toArabicNum(p)}</span>
    <a class="btn ghost" href="#/qpage/${Math.max(1, p - 1)}" ${p === 1 ? 'hidden' : ''}>Стр. ${p - 1} ${ic('right')}</a>
  </div>`;
  const body = $('#qp-body');
  const items = []; // [сура, аят, строка данных]
  const ns = []; for (let n = s0; n <= Math.min(114, end[0]); n++) ns.push(n);
  Promise.all(ns.map(load)).then(() => {
    for (const n of ns) {
      const rows = CACHE[n];
      for (let a = 1; a <= rows.length; a++) {
        if (n === s0 && a < a0) continue;
        if (n > end[0] || (n === end[0] && a >= end[1])) break;
        items.push([n, a, rows[a - 1]]);
      }
    }
    const opts = () => { body.classList.toggle('no-tr', !S.qtr); body.classList.toggle('no-tl', !S.qtl); $('#qp-leg').hidden = !S.qtj; };
    body.innerHTML = items.map(([n, a, r], i) => {
      const head = a === 1 ? `<div class="sh-band qp-sh"><span class="sh-med"><b>${toArabicNum(SUR[n - 1].ayahs)}</b></span><div class="sh-name">سُورَةُ ${SUR[n - 1].ar}</div><span class="sh-med"><b>${toArabicNum(n)}</b></span></div>
        <p class="qp-sname">${n}. ${esc(SUR[n - 1].name)} — ${esc(SUR[n - 1].ru)}</p>${SUR[n - 1].bism && n !== 1 && n !== 9 ? '<div class="q-bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>' : ''}` : '';
      return head + `<article class="q-ayah" data-i="${i}" id="qp-${n}-${a}">
        <div class="qa-side"><a class="qa-k" href="#/quran/${n}/${a}" title="Открыть суру">${n}:${a}</a><button data-act="play" title="Послушать аят">${ic('play')}</button><button data-act="bm" class="${P.qbm.includes(n + ':' + a) ? 'on' : ''}" title="Закладка">${ic(P.qbm.includes(n + ':' + a) ? 'bookmarked' : 'bookmark')}</button></div>
        <div class="qa-main"><div class="qa-ar" lang="ar">${glue(S.qtj ? r[1] : esc(r[0]), ' ' + amark(a) + (r[6] ? '<span class="sj-mark" title="Аят земного поклона">۩</span>' : ''))}</div>
          <div class="qa-tl">${esc(tr(r[0]))}</div><p class="qa-ru">${esc(r[2])}</p></div></article>`;
    }).join('');
    opts();
    $$('[data-o]').forEach(c => c.onchange = () => { S[c.dataset.o] = c.checked; saveS(); if (c.dataset.o === 'qtj') window.T.render(); else opts(); });
    if (autoplayNext) { autoplayNext = false; play(0); }
  }).catch(() => { body.innerHTML = '<p class="empty">Не удалось загрузить страницу.</p>'; });

  const reciter = () => RECITERS.find(r => r[0] === S.reciter)[1];
  const els = () => $$('[data-i]', body);
  const stop = () => { QR.token++; Sound.stop(); window.Reader.stop(); els().forEach(x => x.classList.remove('active')); };
  async function play(from, only = false) {
    stop(); const tk = QR.token; touchDay();
    for (let i = from; i < (only ? from + 1 : items.length); i++) {
      const [n, a] = items[i];
      if (a === 1 && n !== 1 && n !== 9 && !only) { window.Reader.nowBar('Басмала · ' + reciter()); const ok = await Sound.play(URL.ayah(1, 1), null, { rate: S.rate }); if (!ok || tk !== QR.token) return; }
      const el = els()[i]; els().forEach(x => x.classList.remove('active')); el.classList.add('active'); el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      P.qlast = { s: n, a }; saveP();
      window.Reader.nowBar(SUR[n - 1].name + ' · аят ' + a + ' · стр. ' + p + ' · ' + reciter());
      const ok = await Sound.play(URL.ayah(n, a), null, { rate: S.rate }); if (!ok || tk !== QR.token) return;
    }
    if (tk !== QR.token) return;
    if (!only && p < NPAGES) { autoplayNext = true; location.hash = '#/qpage/' + (p + 1); } else stop();
  }
  body.onclick = e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const i = +b.closest('[data-i]').dataset.i, [n, a] = items[i], key = n + ':' + a;
    if (b.dataset.act === 'play') play(i, true);
    if (b.dataset.act === 'bm') { const on = P.qbm.includes(key); P.qbm = on ? P.qbm.filter(x => x !== key) : P.qbm.concat(key); saveP(); b.classList.toggle('on', !on); b.innerHTML = ic(on ? 'bookmark' : 'bookmarked'); toast(on ? 'Закладка удалена' : 'Аят ' + key + ' в закладках', on ? '' : 'bookmark'); }
  };
  $('#qp-play').onclick = () => items.length && play(0);
  $('#qp-rec').onchange = e => { S.reciter = e.target.value; saveS(); stop(); };
  $('#qp-more').onclick = () => $('.q-tools').classList.toggle('open');
  $('#qp-go').onsubmit = e => { e.preventDefault(); const v = +$('#qp-go input').value; if (v >= 1 && v <= NPAGES) location.hash = '#/qpage/' + v; };
  const go = d => { const np = p + d; if (np >= 1 && np <= NPAGES) location.hash = '#/qpage/' + np; };
  const onKey = e => { if (!document.body.contains(body)) { removeEventListener('keydown', onKey); return; } if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return; if (e.key === 'ArrowLeft') go(1); if (e.key === 'ArrowRight') go(-1); };
  addEventListener('keydown', onKey);
});
/* переключатель «Мусхаф / Текст с переводом» запоминает выбор */
document.addEventListener('click', e => { const a = e.target.closest('[data-pview]'); if (a) { S.pview = a.dataset.pview; saveS(); } });
window.addEventListener('hashchange', () => { QR.token++; });
window.T.quran = { load, SUR };
})();
