const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const run = (context, file) => vm.runInContext(read(file), context, { filename: file });

test('fresh service worker install serves the entire app shell offline', async () => {
  const scope = 'https://example.test/Tawakkul/';
  const shell = scope + 'index.html';
  const handlers = new Map();
  const entries = new Map();
  const cache = {
    async addAll(requests) {
      for (const request of requests) entries.set(request.url, await network(request.url));
    },
    async put(key, response) { entries.set(key, response); },
    async match(key) { return entries.get(key); },
  };
  let online = true, claimed = false;
  async function network(url) {
    assert.ok(online, 'Unexpected network request: ' + url);
    assert.ok(url.startsWith(scope), 'Unexpected external request: ' + url);
    const file = fileFor(url);
    return new Response(fs.readFileSync(path.join(root, file)));
  }
  const fileFor = url => new URL(url).pathname.slice(new URL(scope).pathname.length);
  const retired = 'tawakkul:' + scope + ':previous';
  const cacheDeletes = [];
  const context = vm.createContext({
    self: {
      registration: { scope },
      addEventListener: (kind, handler) => handlers.set(kind, handler),
      skipWaiting: async () => {},
      clients: { async claim() { claimed = true; } },
    },
    caches: {
      open: async () => cache,
      keys: async () => [retired, 'unrelated-app'],
      delete: async key => cacheDeletes.push(key),
    },
    fetch: network, URL, Request, Response,
  });
  run(context, 'sw.js');
  const event = (kind, args = {}) => {
    let result;
    handlers.get(kind)({ ...args, waitUntil: p => { result = p; }, respondWith: p => { result = p; } });
    return result;
  };
  await event('install');
  await event('activate');
  assert.deepEqual(cacheDeletes, [retired]);
  assert.equal(claimed, true);
  online = false;
  const html = read('index.html');
  const assetPaths = [...html.matchAll(/<(?:script|link)\b[^>]*?\s(?:src|href)=["']([^"']+)["']/gi)]
    .map(([, file]) => new URL(file, scope).href)
    .filter(url => url.startsWith(scope));
  assert.ok(assetPaths.includes(scope + 'js/study-today.js'));
  for (const url of [shell, scope + '?offline=1']) {
    const response = await event('fetch', { request: { method: 'GET', mode: 'navigate', url, headers: new Headers() } });
    assert.equal(await response.clone().text(), html);
  }
  for (const url of assetPaths) {
    const response = await event('fetch', { request: new Request(url) });
    assert.equal(response.ok, true, fileFor(url));
  }
  assert.equal(await event('fetch', { request: new Request('https://everyayah.com/demo.mp3') }), undefined);
  const missing = await event('fetch', { request: new Request(scope + 'nothing.js') });
  assert.equal(missing.type, 'error');
});

test('Astana next prayer and local day are independent of the device time zone', () => {
  const before = process.env.TZ;
  let now = Date.parse('2026-12-07T07:00:00Z');
  class Clock extends Date { static now() { return now; } }
  const T = { S: { city: 'Астана' }, route() {}, esc: String };
  const context = vm.createContext({ window: { T }, Date: Clock, setInterval() {} });
  run(context, 'js/data/cities.js');
  run(context, 'js/prayer.js');
  function readWidget(tz) {
    process.env.TZ = tz;
    return T.prayerWidget();
  }
  try {
    const utc = readWidget('UTC');
    assert.match(utc, /До Зухра/);
    assert.equal(utc, readWidget('Asia/Almaty'));
    assert.equal(utc, readWidget('America/Los_Angeles'));
    now = Date.parse('2026-12-31T19:01:00Z');
    const rollover = readWidget('UTC');
    assert.match(rollover, /До Фаджра/);
    assert.match(rollover, new RegExp('fajr-' + Date.UTC(2027, 0, 1)));
    assert.equal(rollover, readWidget('America/Los_Angeles'));
  } finally {
    if (before === undefined) delete process.env.TZ;
    else process.env.TZ = before;
  }
});

test('daily study reuses missed letters and saves progress across visits', () => {
  let date = '2026-12-07';
  let quiz, onFinish;
  let snapshot;
  const routes = [];
  const nodes = new Map();
  const node = selector => {
    if (!nodes.has(selector)) nodes.set(selector, { focus() {} });
    return nodes.get(selector);
  };
  const P = { hifz: { 1: [2] }, letterReview: { ba: 2, ta: 1 }, alippe: {}, quiz: {} };
  const T = {
    $: node, P, today: () => date, saveP() { snapshot = JSON.parse(JSON.stringify(P)); },
    touchDay() {}, esc: String, ic: () => '', stk: () => '',
    route: (pattern, handler) => routes.push([pattern, handler]),
    shuffle: list => Array.from(list), sample: (list, n) => list.slice(0, n),
    pick: list => list[0],
    mountQuiz(el, questions, options) { quiz = questions; onFinish = options.onFinish; },
  };
  const context = vm.createContext({ window: { T } });
  for (const file of ['js/data/letters.js', 'js/data/alippe.js', 'js/data/quran.js']) run(context, file);
  T.Q = context.window.QURAN;
  T.LBY = Object.fromEntries(context.window.LETTERS.map(letter => [letter.id, letter]));
  T.alippe = { ALL: context.window.ALIPPE.flatMap(part => part.lessons) };
  T.alippe.nextA = () => T.alippe.ALL.find(lesson => !P.alippe[lesson.id]);
  run(context, 'js/practice.js');
  run(context, 'js/study-today.js');

  const rootEl = {};
  const render = routes.find(([pattern]) => pattern.test('study-today'))[1];
  render(rootEl);
  assert.match(rootEl.innerHTML, /#\/alippe\/1-1\/today/);
  assert.match(rootEl.innerHTML, /Аль-Фатиха · аят 2/);
  assert.equal(node('#study-progress').textContent, '0 из 3 шагов');
  node('#study-review-start').onclick();
  assert.equal(quiz.length, 3);
  assert.equal(quiz[0].a, 'ba');
  quiz[0].after(false);
  assert.equal(P.letterReview.ba, 3);
  quiz[0].after(true);
  assert.equal(P.letterReview.ba, undefined);
  onFinish();
  T.studyToday.finishLesson('1-1');
  node('#study-recall-done').onclick();

  assert.match(T.studyToday.homeCard(), /Занятие завершено/);
  P.studyToday = snapshot.studyToday;
  render(rootEl);
  assert.equal(node('#study-progress').textContent, 'Занятие завершено');
  assert.equal(P.studyToday.letters[0], 'ba');
  P.alippe['1-1'] = true;
  date = '2026-12-08';
  render(rootEl);
  assert.match(rootEl.innerHTML, /#\/alippe\/1-2\/today/);
  assert.equal(node('#study-progress').textContent, '0 из 3 шагов');
  assert.equal(P.studyToday.letters[0], 'ta');
});
