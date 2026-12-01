// 내 일정 · 바꾼 종목 이름 · 로고 · 숨긴 종목이 기기 사이에 같은지 (v9.77) — node tools/ui-test/mine.js
//   파일은 이 저장소에서 바로 읽어 준다(웹 서버를 띄우지 않음) · 계정 · 값 · 저장 칸은 모두 가짜(진짜 서버에는 계정 호출이 안 감)
//   두 기기 = 저장 공간이 따로인 두 창. 가짜 서버의 계정별 userData 를 같이 씀.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css', '.woff2': 'font/woff2' };
const wait = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };

(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  const server = { box: {}, down: false, failSet: false, sets: 0, maxUrl: 0, calls: 0 };
  const device = async (user, w = 390, h = 844) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
    await ctx.route('http://aq.local/**', r => { const f = path.join(ROOT, decodeURIComponent(new (require('url').URL)(r.request().url()).pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
    await ctx.route(/aquamel\.duckdns\.org|script\.google/, r => {
      const req = r.request(), u = new (require('url').URL)(req.url()), a = u.searchParams.get('action');
      if (['getOneSheet', 'getBuyList', 'listSheetNames', 'dataStamps', 'getNames'].includes(a)) return r.continue({ url: req.url().replace(/([?&])token=[^&]*/, '$1x=') });
      if (req.method() !== 'GET') return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: '{"ok":false}' });
      const dt = u.searchParams.get('dataType'), who = (u.searchParams.get('token') || '').replace('token-', '') || user, key = who + '/' + dt;
      let o = { ok: false, error: 'test' };
      if (a === 'me') o = { ok: true, user: { username: who, role: 'user' }, broker: null };
      else if (a === 'userDataGet') { if (/^MY_/.test(dt)) { server.calls++; o = server.down ? { ok: false } : { ok: true, rows: server.box[key] || [] }; } else o = { ok: true, rows: [] }; }
      else if (a === 'userDataSet') { if (/^MY_/.test(dt)) { server.maxUrl = Math.max(server.maxUrl, req.url().length); if (server.down || server.failSet) o = { ok: false }; else { server.box[key] = JSON.parse(u.searchParams.get('rows')); server.sets++; o = { ok: true }; } } else o = { ok: true }; }
      r.fulfill({ contentType: 'application/javascript', body: `${u.searchParams.get('callback')}(${JSON.stringify(o)})` });
    });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    const start = async () => {
      await p.waitForFunction(() => window.aqMineSync && document.querySelectorAll('#buyPointsScroll .buy-point-item').length > 0, null, { timeout: 90000 });
      await p.evaluate(() => { document.querySelectorAll('#splashOverlay, #aqAuth').forEach(x => x.style.display = 'none'); });
      await wait(3000);
    };
    await p.goto('http://aq.local/index.html', { waitUntil: 'domcontentloaded', timeout: 90000 });
    await p.evaluate(u => localStorage.setItem('aq_session_token', 'token-' + u), user);
    await p.reload({ waitUntil: 'domcontentloaded' }); await start();
    return { p, ctx, errs };
  };
  const state = p => p.evaluate(() => ({
    cal: aqCalLoadEvents().map(e => e.title).sort().join('|'), name: aqGetCustomName('AAPL'), logo: aqGetCustomLogo('AAPL'),
    hidden: [...getHiddenTickers()].sort().join('|') }));
  const sync = async p => { await wait(1500); await p.evaluate(() => aqMineSync()); await wait(500); };
  /* 화면의 입력창으로 일정 넣기 */
  const addEvent = (p, title, memo = '') => p.evaluate(([title, memo]) => {
    aqCal.editingId = null; document.getElementById('calInputTitle').value = title; document.getElementById('calInputDate').value = '2026-12-15';
    document.getElementById('calInputAllDay').checked = true; document.getElementById('calInputMemo').value = memo; aqCalendarSave();
  }, [title, memo]);

  /* 이미 기기에만 있던 값(예전 버전에서 만든 것) */
  const A = await device('demo');
  await A.p.evaluate(() => {
    localStorage.setItem('aq_calendar_events', JSON.stringify([{ id: 'evt_old', title: '[예전부터 있던 일정]', date: '2026-12-10', allDay: true, startTime: '', endTime: '', memo: '' }, { title: '[번호 없는 일정]', date: '2026-12-11', allDay: true }]));
    localStorage.removeItem('aqMineBase1');
  });
  await addEvent(A.p, '[A에서 넣은 일정]');
  await A.p.evaluate(() => { setMarket('US'); aqSetCustomName('AAPL', '[내 이름]'); aqSetCustomLogo('AAPL', '[내 로고]'); toggleTickerHidden('TSLA'); });
  await sync(A.p);
  ok('A: 고친 직후 계정에 저장', !!server.box['demo/MY_ITEMS'] && server.box['demo/MY_ITEMS'][0].items.length === 6, JSON.stringify(server.box['demo/MY_ITEMS'] && server.box['demo/MY_ITEMS'][0].items.map(x => x[0])));

  const B = await device('demo', 1280, 800);
  let v = await state(B.p);
  ok('B(빈 기기): 열기만 해도 일정 · 이름 · 로고 · 숨긴 종목이 옴', v.cal === '[A에서 넣은 일정]|[번호 없는 일정]|[예전부터 있던 일정]' && v.name === '[내 이름]' && v.logo === '[내 로고]' && v.hidden === 'TSLA', JSON.stringify(v));
  await B.p.evaluate(() => { switchMobileTab('schedule'); aqCal.current = new Date(2026, 11, 1); aqCal.selected = '2026-12-15'; aqCalendarRender(); }); await wait(800);
  ok('B: 일정 화면에 보임', await B.p.evaluate(() => /A에서 넣은 일정/.test(document.body.innerText)));

  /* 지운 것 · 바꾼 것 · 새로 넣은 것 */
  await B.p.evaluate(() => { aqCalSaveEvents(aqCalLoadEvents().filter(e => e.id !== 'evt_old')); aqSetCustomName('AAPL', '[B가 바꾼 이름]'); aqSetCustomLogo('AAPL', ''); toggleTickerHidden('TSLA'); toggleTickerHidden('NVDA'); });
  await addEvent(B.p, '[B에서 넣은 일정]'); await sync(B.p);
  await addEvent(A.p, '[A가 나중에 넣은 일정]'); await sync(A.p);
  v = await state(A.p);
  ok('A: B에서 지운 것은 지워지고 바꾼 것은 바뀜 · 그 사이 A에서 넣은 것도 남음', v.cal === '[A가 나중에 넣은 일정]|[A에서 넣은 일정]|[B에서 넣은 일정]|[번호 없는 일정]' && v.name === '[B가 바꾼 이름]' && v.logo === '' && v.hidden === 'NVDA', JSON.stringify(v));
  await sync(B.p); v = await state(B.p);
  ok('B: A에서 넣은 것이 옴 · 지운 것이 되살아나지 않음', v.cal === '[A가 나중에 넣은 일정]|[A에서 넣은 일정]|[B에서 넣은 일정]|[번호 없는 일정]' && v.hidden === 'NVDA', JSON.stringify(v));
  const sets0 = server.sets; await sync(A.p); await sync(B.p);
  ok('바뀐 것이 없으면 다시 쓰지 않음', server.sets === sets0, String(server.sets - sets0));

  /* 못 읽을 때 · 못 쓸 때 */
  server.down = true; await addEvent(A.p, '[연결이 안 될 때 넣은 일정]'); await sync(A.p); v = await state(A.p);
  ok('계정에 못 닿으면: 기기의 것은 그대로', /연결이 안 될 때/.test(v.cal) && v.name === '[B가 바꾼 이름]', v.cal);
  server.down = false; server.failSet = true; await sync(A.p); const keep = JSON.stringify(server.box['demo/MY_ITEMS']); v = await state(A.p);
  server.failSet = false; await sync(A.p); await sync(B.p); const v2 = await state(B.p);
  ok('쓰기가 실패해도 잃지 않고, 다시 되면 올라감', /연결이 안 될 때/.test(v.cal) && keep !== JSON.stringify(server.box['demo/MY_ITEMS']) && /연결이 안 될 때/.test(v2.cal), v2.cal);

  /* 많고 긴 일정 */
  await A.p.evaluate(() => { const L = aqCalLoadEvents(); for (let i = 0; i < 260; i++) L.push({ id: 'evt_many_' + i, title: '[긴 일정 ' + i + ']', date: '2026-12-20', allDay: true, startTime: '', endTime: '', memo: '메모를 길게 적은 일정 '.repeat(12) }); aqCalSaveEvents(L); });
  await wait(9000); await sync(A.p); await sync(B.p);
  const count = await B.p.evaluate(() => aqCalLoadEvents().length), head = server.box['demo/MY_ITEMS'][0];
  ok('긴 일정 260개 추가: 나눠 저장 · 다른 기기에 전부 · 주소 14,000자 아래', count === 265 && head.n > 27 && server.maxUrl < 14000, `${count}개 · 묶음 ${head.n} · 주소 ${server.maxUrl}`);

  /* 다른 계정 */
  const C = await device('other');
  v = await state(C.p);
  ok('다른 계정의 기기에는 안 보임', v.cal === '' && v.name === '' && !server.box['other/MY_ITEMS'], JSON.stringify(v));

  /* 같은 기기에서 계정 전환(앱의 전환과 같은 순서) → 앞 계정 값이 새 계정에 올라가지 않음 */
  const swap = (p, u) => p.evaluate(u => { _aqQuiet(); _aqSetTok('token-' + u); aqAccountReset(u); sessionStorage.removeItem('aq_acct_reload'); location.reload(); }, u).catch(() => {});
  await A.p.evaluate(() => { aqSetCustomName('AAPL', '[전환 직전에 고친 이름]'); });
  await swap(A.p, 'other'); await wait(10000);
  v = await state(A.p);
  ok('계정 전환 뒤: 앞 계정 값이 안 보이고 새 계정에 올라가지 않음', v.cal === '' && v.name === '' && !JSON.stringify(server.box['other/MY_ITEMS'] || []).includes('일정'), JSON.stringify(v));
  await swap(A.p, 'demo'); await wait(10000); await sync(A.p);
  v = await state(A.p);
  ok('돌아오면 앞 계정 값이 다시', v.cal.split('|').length === 265 && v.hidden === 'NVDA' && v.name === '[전환 직전에 고친 이름]', `${v.cal.split('|').length} · ${v.name}`);

  /* 창 두 개: 다른 창에서 전환해 로그인 정보만 바뀐 상태 → 아무것도 안 올림 */
  const before = JSON.stringify(server.box);
  await B.p.evaluate(() => { localStorage.setItem('aq_session_token', 'token-other'); localStorage.setItem('aq_data_owner', 'other'); aqSetCustomName('AAPL', '[옛 창에서 고친 것]'); });
  await wait(2500);
  ok('다른 창에서 전환된 뒤 옛 창은 올리지 않음', JSON.stringify(server.box) === before);

  const errs = A.errs.concat(B.errs, C.errs);
  ok('오류 없음', !errs.length, errs.join(' | ').slice(0, 250));
  console.log(fails ? `실패 ${fails}` : '모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('시험 실패', e.message); process.exit(1); });
