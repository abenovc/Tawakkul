/* ============ Tawakkul — время намаза (расчёт по методике ДУМК, работает без интернета) ============
   Фаджр и Иша — солнце на 15° под горизонтом, Аср — по ханафитскому мазхабу (тень вдвое длиннее предмета),
   поправки (ихтият): восход −5 мин, Зухр, Аср и Магриб +5 мин, Иша +1 мин. Часовой пояс Казахстана — UTC+5. */
(function () {
'use strict';
const { $, $$, esc, S, saveS, toast, stk, ic, route } = window.T;
const CITIES = window.CITIES, TZ = window.KZ_TZ;
const HOUR = 3600000, DAY = 24 * HOUR;
// Казахстанское местное время в UTC-полях даты, независимо от часового пояса устройства.
const cityClock = (now = Date.now()) => new Date(now + TZ * HOUR);
const shiftDay = (d, days) => new Date(+d + days * DAY);
const dayStart = d => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
const instantAt = (d, h) => dayStart(d) + (h - TZ) * HOUR;
const timeOf = d => (+d - dayStart(d)) / HOUR;
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const sin = d => Math.sin(d * D2R), cos = d => Math.cos(d * D2R), tan = d => Math.tan(d * D2R);
const asin = x => R2D * Math.asin(x), acos = x => R2D * Math.acos(Math.max(-1, Math.min(1, x))), atan2 = (y, x) => R2D * Math.atan2(y, x), acot = x => R2D * Math.atan(1 / x);
const fix = (a, b) => { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; };
function sunPos(jd) {
  const D = jd - 2451545, g = fix(357.529 + 0.98560028 * D, 360), q = fix(280.459 + 0.98564736 * D, 360);
  const L = fix(q + 1.915 * sin(g) + 0.020 * sin(2 * g), 360), e = 23.439 - 0.00000036 * D;
  const RA = atan2(cos(e) * sin(L), cos(L)) / 15; let eqt = q / 15 - fix(RA, 24); if (eqt > 12) eqt -= 24; if (eqt < -12) eqt += 24;
  return { decl: asin(sin(e) * sin(L)), eqt };
}
function julian(y, m, d) { if (m <= 2) { y--; m += 12; } const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5; }
const METHOD = { fajr: 15, isha: 15, asr: 2, off: { fajr: 0, sunrise: -5, dhuhr: 5, asr: 5, maghrib: 5, isha: 1 } };
/* время в часах местного времени */
function calc(y, m, d, lat, lng, tz = TZ) {
  const jd = julian(y, m, d) - lng / 360;
  const noon = t => fix(12 - sunPos(jd + t).eqt, 24);
  const ang = (a, t, before) => { const s = sunPos(jd + t), x = acos((-sin(a) - sin(s.decl) * sin(lat)) / (cos(s.decl) * cos(lat))) / 15; return noon(t) + (before ? -x : x); };
  const asr = t => { const s = sunPos(jd + t); return ang(-acot(METHOD.asr + tan(Math.abs(lat - s.decl))), t); };
  let T = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, maghrib: 18, isha: 18 };
  for (let k = 0; k < 2; k++) {
    const t = x => x / 24;
    T = { fajr: ang(METHOD.fajr, t(T.fajr), true), sunrise: ang(0.833, t(T.sunrise), true), dhuhr: noon(t(T.dhuhr)), asr: asr(t(T.asr)), maghrib: ang(0.833, t(T.maghrib)), isha: ang(METHOD.isha, t(T.isha)) };
  }
  const out = {};
  for (const k in T) out[k] = T[k] + tz - lng / 15 + METHOD.off[k] / 60;
  return out;
}
const schedule = (d, p) => calc(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), p.lat, p.lng);
const NAMES = [['fajr', 'Фаджр', 'Таң'], ['sunrise', 'Восход', 'Күн шығуы'], ['dhuhr', 'Зухр', 'Бесін'], ['asr', 'Аср', 'Екінті'], ['maghrib', 'Магриб', 'Ақшам'], ['isha', 'Иша', 'Құптан']];
const hm = h => { const m = Math.round(fix(h, 24) * 60); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const place = () => S.geo && S.city === 'geo' ? { name: S.geo.name || 'Моё место', lat: S.geo.lat, lng: S.geo.lng } : (() => { const c = CITIES.find(c => c[0] === S.city) || CITIES[0]; return { name: c[0], lat: c[1], lng: c[2] }; })();
/* сегодня, текущий и следующий намаз */
function state() {
  const p = place(), d = cityClock(), t = schedule(d, p);
  const h = timeOf(d);
  const order = NAMES.map(n => n[0]);
  let next = order.find(k => t[k] > h), cur;
  let nextAt, curAt;
  if (next) { nextAt = t[next]; const i = order.indexOf(next); cur = i ? order[i - 1] : 'isha'; curAt = i ? t[cur] : schedule(shiftDay(d, -1), p).isha - 24; }
  else { next = 'fajr'; nextAt = schedule(shiftDay(d, 1), p).fajr + 24; cur = 'isha'; curAt = t.isha; }
  return { p, d, t, h, next, nextAt, cur, curAt };
}
const nameOf = k => NAMES.find(n => n[0] === k)[1];
const GEN = { fajr: 'Фаджра', sunrise: 'восхода', dhuhr: 'Зухра', asr: 'Асра', maghrib: 'Магриба', isha: 'Иша' };
const kzOf = k => NAMES.find(n => n[0] === k)[2];
const clock = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 3600) + ':' + String(Math.floor(s % 3600 / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
function phase(t, h) { return h < t.fajr || h >= t.isha ? 'night' : h < t.sunrise + .4 ? 'dawn' : h < t.asr ? 'day' : h < t.maghrib - .3 ? 'after' : 'dusk'; }
const dateRu = d => { const s = d.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }); return s.charAt(0).toUpperCase() + s.slice(1); };
const hijri = d => { try { return new Intl.DateTimeFormat('ru-RU-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d).replace(/(\s*(г\.|AH|ГХ|х\.))+\s*$/i, '').trim() + ' г. х.'; } catch (e) { return ''; } };

/* дуга солнца */
function arc(t, h) {
  const X0 = 50, X1 = 450, Y0 = 196, HT = 160;
  const fr = x => (x - t.sunrise) / (t.maghrib - t.sunrise);
  const pt = f => [X0 + (X1 - X0) * f, Y0 - HT * Math.sin(Math.PI * Math.max(0, Math.min(1, f)))];
  const path = (a, b) => { let d = ''; for (let i = 0; i <= 40; i++) { const f = a + (b - a) * i / 40, [x, y] = pt(f); d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); } return d; };
  const f = fr(h), day = f >= 0 && f <= 1;
  const pts = [['sunrise', 0], ['dhuhr', fr(t.dhuhr)], ['asr', fr(t.asr)], ['maghrib', 1]];
  let s = `<svg class="pt-arc" viewBox="0 0 500 270" aria-hidden="true"><line x1="10" y1="${Y0}" x2="490" y2="${Y0}" class="hz"/>`;
  s += `<path d="${path(0, day ? f : (f > 1 ? 1 : 0))}" class="done"/><path d="${path(day ? f : (f > 1 ? 1 : 0), 1)}" class="todo"/>`;
  s += `<line x1="${X0}" y1="${Y0}" x2="${X0}" y2="${Y0 + 40}" class="todo"/><line x1="${X1}" y1="${Y0}" x2="${X1}" y2="${Y0 + 40}" class="todo"/>`;
  pts.forEach(([k, fx]) => { const [x, y] = pt(fx); s += `<circle cx="${x}" cy="${y}" r="5" class="pt-dot"/><text x="${x + (k === 'sunrise' ? 14 : k === 'maghrib' ? -14 : 0)}" y="${k === 'dhuhr' ? y - 16 : k === 'asr' ? y - 12 : y - 14}" text-anchor="${k === 'sunrise' ? 'start' : k === 'maghrib' ? 'end' : k === 'asr' ? 'start' : 'middle'}">${nameOf(k)}</text>`; });
  s += `<circle cx="${X0}" cy="${Y0 + 40}" r="5" class="pt-dot"/><text x="${X0}" y="${Y0 + 66}" text-anchor="middle">${nameOf('fajr')}</text>`;
  s += `<circle cx="${X1}" cy="${Y0 + 40}" r="5" class="pt-dot"/><text x="${X1}" y="${Y0 + 66}" text-anchor="middle">${nameOf('isha')}</text>`;
  if (day) { const [x, y] = pt(f); s += `<circle cx="${x}" cy="${y}" r="30" class="sun-glow"/><circle cx="${x}" cy="${y}" r="15" class="sun"/>`; }
  else { const nx = h >= t.maghrib || h < t.fajr ? (h >= t.maghrib ? X1 - 60 : X0 + 60) : X0 + 30; s += `<circle cx="${nx}" cy="${Y0 + 28}" r="12" class="moon"/><circle cx="${nx + 6}" cy="${Y0 + 24}" r="10" class="moon-cut"/>`; }
  return s + '</svg>';
}
function citySelect(id) {
  return `<label class="pt-city"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>
    <select id="${id}" aria-label="Город">${CITIES.map(c => `<option value="${c[0]}" ${c[0] === place().name && S.city !== 'geo' ? 'selected' : ''}>${c[0]}</option>`).join('')}<option value="geo" ${S.city === 'geo' ? 'selected' : ''}>📍 ${S.geo && S.city === 'geo' ? esc(S.geo.name || 'Моё место') : 'Определить по геолокации'}</option></select></label>`;
}
function bindCity(sel) {
  sel.onchange = () => {
    if (sel.value !== 'geo') { S.city = sel.value; saveS(); window.T.render(); return; }
    if (!navigator.geolocation) { toast('Геолокация недоступна'); return; }
    navigator.geolocation.getCurrentPosition(pos => { S.geo = { lat: +pos.coords.latitude.toFixed(4), lng: +pos.coords.longitude.toFixed(4), name: 'Моё место' }; S.city = 'geo'; saveS(); window.T.render(); },
      () => { toast('Не удалось определить местоположение'); window.T.render(); }, { timeout: 10000 });
  };
}

/* ================= страница «Намаз» ================= */
route(/^namaz(?:\/(month))?$/, (root, month) => {
  const st = state(), d = st.d;
  root.innerHTML = `
  <section class="pt-hero ph-${phase(st.t, st.h)}" id="pt-hero">
    <div class="pt-clouds" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="pt-left">
      <div class="pt-top">${citySelect('pt-sel')}<span class="pt-date">${dateRu(d)}</span></div>
      <div class="pt-until">До ${GEN[st.next]} <span class="pt-kz">· ${kzOf(st.next)}</span></div>
      <div class="pt-count" id="pt-count">${clock((st.nextAt - st.h) * 3600)}</div>
      <div class="pt-bar"><i id="pt-bar"></i></div>
      <div class="pt-span">${nameOf(st.cur)} ${hm(st.curAt)} → ${nameOf(st.next)} ${hm(st.nextAt)}</div>
      <div class="pt-hijri">${hijri(d)} · <a href="#/namaz/${month ? '' : 'month'}">${month ? 'Сегодня' : 'На месяц'}</a> · <a href="#/calendar">Календарь</a></div>
    </div>
    <div class="pt-right">${arc(st.t, st.h)}</div>
    <div class="pt-tiles">${NAMES.map(([k, n, kz]) => `<div class="pt-tile ${k === st.cur && k !== 'sunrise' ? 'now' : ''} ${k === st.next ? 'next' : ''}"><span>${n}<small>${kz}</small></span><b>${hm(st.t[k])}</b></div>`).join('')}</div>
  </section>
  ${month ? monthTable(st.p, d) : notifyCard() + `
  <div class="grid g2 section pt-info">
    <a class="card cont-card" href="#/zikr/${st.h < st.t.asr && st.h >= st.t.fajr ? 'morning' : 'evening'}">${stk('zikr', 'md')}<div><div class="eyebrow">Азкары</div><h3>${st.h < st.t.asr && st.h >= st.t.fajr ? 'Утренние азкары — после Фаджра' : 'Вечерние азкары — после Асра'}</h3><span class="small muted">14 зикров со счётчиком</span></div>${ic('right', 'go')}</a>
    <div class="card"><div class="card-h">${stk('bulb', 'md')}<div><h3>Как считается время</h3></div></div><p class="small" style="margin:0">По методике Духовного управления мусульман Казахстана: Фаджр и Иша — солнце на 15° под горизонтом, Аср — по ханафитскому мазхабу, с поправками в несколько минут. Расчёт идёт прямо на устройстве, без интернета. Возможна разница с muftyat.kz в 1–2 минуты.</p></div>
  </div>`}`;
  bindCity($('#pt-sel'));
  if (!month) bindNotify();
  const tickEl = $('#pt-count');
  const tick = () => {
    if (!document.body.contains(tickEl)) { clearInterval(iv); return; }
    const s = state();
    if (s.next !== st.next || dayStart(s.d) !== dayStart(d)) { window.T.render(); return; }
    tickEl.textContent = clock((s.nextAt - s.h) * 3600);
    $('#pt-bar').style.width = Math.min(100, (s.h - s.curAt) / (s.nextAt - s.curAt) * 100) + '%';
  };
  const iv = setInterval(tick, 1000); tick();
});
/* ================= уведомления ================= */
const PN = () => { if (!S.pn) S.pn = { on: false, before: 0, list: { fajr: true, sunrise: false, dhuhr: true, asr: true, maghrib: true, isha: true } }; return S.pn; };
const perm = () => ('Notification' in window) ? Notification.permission : 'unsupported';
function notifyCard() {
  const pn = PN(), p = perm();
  const status = p === 'unsupported' ? 'Этот браузер не поддерживает уведомления — используйте календарь ниже.'
    : p === 'denied' ? 'Уведомления запрещены в настройках браузера. Разрешите их для этого сайта или используйте календарь.'
    : pn.on && p === 'granted' ? 'Включены. Придут, пока приложение открыто или свёрнуто.' : 'Выключены.';
  return `<div class="card section pn-card">
    <div class="card-h">${stk('bolt', 'md')}<div><h3>Уведомления о намазе</h3><p class="small muted" id="pn-status">${status}</p></div><span class="spacer"></span>
      <label class="toggle"><input type="checkbox" id="pn-on" ${pn.on && p === 'granted' ? 'checked' : ''} ${p === 'unsupported' ? 'disabled' : ''}> Включить</label></div>
    <div class="pn-grid">
      <div><div class="set-l">Какие намазы</div><div class="pn-list">${NAMES.map(([k, n]) => `<label class="fchip ${pn.list[k] ? 'on' : ''}"><input type="checkbox" data-pn="${k}" ${pn.list[k] ? 'checked' : ''} hidden>${n}</label>`).join('')}</div></div>
      <div><div class="set-l">Напомнить</div><div class="seg sm-seg" id="pn-before">${[[0, 'В момент'], [5, 'За 5 мин'], [10, 'За 10'], [15, 'За 15']].map(([v, t]) => `<button data-v="${v}" class="${pn.before === v ? 'on' : ''}">${t}</button>`).join('')}</div></div>
    </div>
    <div class="row" style="margin-top:14px"><button class="btn sm ghost" id="pn-test">Проверить уведомление</button><button class="btn sm" id="pn-ics">${stk('calendar', 'xs')} Добавить в календарь телефона (30 дней)</button></div>
    <p class="small muted" style="margin:10px 0 0">Браузер не может будить закрытое приложение. Чтобы напоминания приходили <b>всегда</b> — даже при закрытом приложении и без интернета, — нажмите «Добавить в календарь»: откроется файл с расписанием намазов на 30 дней и напоминаниями; подтвердите добавление в календарь iPhone или Android. Через месяц добавьте следующий.</p>
  </div>`;
}
function bindNotify() {
  const pn = PN();
  $('#pn-on').onchange = async e => {
    if (e.target.checked) {
      const r = await Notification.requestPermission();
      if (r !== 'granted') { e.target.checked = false; toast('Уведомления не разрешены браузером'); pn.on = false; saveS(); return; }
      pn.on = true; toast('Уведомления о намазе включены', 'bolt');
    } else pn.on = false;
    saveS(); $('#pn-status').textContent = pn.on ? 'Включены. Придут, пока приложение открыто или свёрнуто.' : 'Выключены.';
  };
  $$('[data-pn]').forEach(c => c.onchange = () => { pn.list[c.dataset.pn] = c.checked; c.parentElement.classList.toggle('on', c.checked); saveS(); });
  $$('#pn-before button').forEach(b => b.onclick = () => { pn.before = +b.dataset.v; saveS(); $$('#pn-before button').forEach(x => x.classList.toggle('on', x === b)); });
  $('#pn-test').onclick = async () => {
    if (perm() === 'default') await Notification.requestPermission();
    if (perm() !== 'granted') { toast('Сначала разрешите уведомления'); return; }
    show('Так будет выглядеть уведомление', 'Зухр — 12:08 · ' + place().name, 'test');
  };
  $('#pn-ics').onclick = () => downloadIcs();
}
async function show(title, body, tag) {
  const tr = window.I18N ? window.I18N.tr : x => x; title = tr(title); body = tr(body);
  const opt = { body, tag, icon: 'assets/app/icon-192.png', badge: 'assets/app/icon-192.png', vibrate: [200, 100, 200], renotify: true };
  try { const r = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (r) { r.showNotification(title, opt); return; } } catch (e) {}
  try { new Notification(title, opt); } catch (e) {}
}
/* проверка раз в 20 секунд: не пропустить намаз, даже если таймеры браузера «уснули» */
const fired = new Set();
setInterval(() => {
  const pn = S.pn; if (!pn || !pn.on || perm() !== 'granted') return;
  const p = place(), now = Date.now(), today = cityClock(now);
  for (const at of fired) if (now - at >= 10 * 60000) fired.delete(at);
  for (const day of [shiftDay(today, -1), today, shiftDay(today, 1)]) {
    const t = schedule(day, p);
    NAMES.forEach(([k, n]) => {
      if (!pn.list[k]) return;
      const at = Math.round(instantAt(day, t[k])) - (pn.before || 0) * 60000;
      if (now < at || now - at >= 10 * 60000 || fired.has(at)) return;
      fired.add(at);
      const when = pn.before ? `через ${pn.before} мин — ${hm(t[k])}` : 'наступило время намаза';
      show(k === 'sunrise' ? `Восход — ${hm(t[k])}` : `${n} — ${when}`, `${p.name} · ${k === 'sunrise' ? 'время Фаджра закончилось' : 'Аллаху акбар'}`, 'namaz-' + k);
      if (document.visibilityState === 'visible') toast(`${n}: ${pn.before ? 'через ' + pn.before + ' мин' : 'время намаза'}`, 'mosque');
    });
  }
}, 20000);
/* расписание на 30 дней в формате календаря (.ics) с напоминаниями */
function downloadIcs() {
  const pn = PN(), p = place(), now = Date.now(), today = cityClock(now);
  const utc = ms => new Date(Math.round(ms / 60000) * 60000).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const stamp = utc(now), tr = window.I18N ? window.I18N.tr : x => x;
  let ics = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Tawakkul//Namaz//RU\r\nCALSCALE:GREGORIAN\r\nMETHOD:PUBLISH\r\nX-WR-CALNAME:Намаз · ' + p.name + '\r\n';
  for (let i = 0; i < 30; i++) {
    const d = shiftDay(today, i), t = schedule(d, p);
    NAMES.forEach(([k, n]) => {
      if (k === 'sunrise' || !pn.list[k]) return;
      const start = utc(instantAt(d, t[k]));
      ics += 'BEGIN:VEVENT\r\nUID:' + start + '-' + k + '@tawakkul\r\nDTSTAMP:' + stamp + '\r\nDTSTART:' + start + '\r\nDURATION:PT15M\r\nSUMMARY:' + tr(n) + ' — намаз\r\nDESCRIPTION:' + tr(p.name) + ' · ' + tr('время по методике ДУМК') + ' (Tawakkul)\r\n' +
        'BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:' + tr(n) + '\r\nTRIGGER:' + (pn.before ? '-PT' + pn.before + 'M' : 'PT0M') + '\r\nEND:VALARM\r\nEND:VEVENT\r\n';
    });
  }
  ics += 'END:VCALENDAR\r\n';
  const a = document.createElement('a');
  a.href = URL_.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  a.download = 'namaz-' + p.name.toLowerCase() + '.ics'; document.body.appendChild(a); a.click(); a.remove();
  toast('Файл календаря скачан — откройте его и подтвердите добавление', 'calendar');
}
const URL_ = window.URL;

function monthTable(p, d) {
  const y = d.getUTCFullYear(), m = d.getUTCMonth(), n = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  let rows = '';
  for (let i = 1; i <= n; i++) {
    const dt = new Date(Date.UTC(y, m, i)), t = schedule(dt, p);
    rows += `<tr class="${i === d.getUTCDate() ? 'today' : ''} ${dt.getUTCDay() === 5 ? 'fri' : ''}"><td><b>${i}</b> <span>${dt.toLocaleDateString('ru-RU', { weekday: 'short', timeZone: 'UTC' })}</span></td>${NAMES.map(([k]) => `<td>${hm(t[k])}</td>`).join('')}</tr>`;
  }
  return `<div class="card section pt-month"><div class="card-h">${stk('calendar', 'md')}<div><h3>${d.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric', timeZone: 'UTC' })} · ${esc(p.name)}</h3><p class="small muted">Пятницы выделены. Время Казахстана (UTC+5).</p></div></div>
    <div class="pt-table-wrap"><table class="pt-table"><thead><tr><th>День</th>${NAMES.map(([, n]) => `<th>${n}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div></div>`;
}

/* ================= виджет на главной ================= */
window.T.prayerWidget = () => {
  const st = state();
  return `<a class="pt-mini ph-${phase(st.t, st.h)}" href="#/namaz">
    <div class="pm-l"><span class="pm-city">${esc(st.p.name)}</span><span class="pm-next">До ${GEN[st.next]}</span><b class="pm-count" data-ptcount="${st.next}-${dayStart(st.d)}">${clock((st.nextAt - st.h) * 3600)}</b></div>
    <div class="pm-times">${NAMES.map(([k, n]) => `<span class="${k === st.next ? 'next' : ''}"><small>${n}</small>${hm(st.t[k])}</span>`).join('')}</div></a>`;
};
setInterval(() => {
  const el = $('[data-ptcount]'); if (!el) return;
  const st = state();
  if (el.dataset.ptcount !== st.next + '-' + dayStart(st.d)) el.closest('.pt-mini').outerHTML = window.T.prayerWidget();
  else el.textContent = clock((st.nextAt - st.h) * 3600);
}, 1000);
window.T.prayerCalc = (date, lat, lng, tz) => calc(date.getFullYear(), date.getMonth() + 1, date.getDate(), lat, lng, tz);
})();
