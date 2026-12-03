// 일정 탭 › 수급 달력 시험 (v9.91) — node tools/ui-test/forcecal.js
//   앱을 먼저 띄운다: python3 -m http.server 8773 & · CHANNEL=msedge 로 설치된 브라우저 · 서버 응답은 모두 가짜 · 일반(비관리자) 계정
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const OUT = process.env.OUT || path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const URL = process.env.URL || 'http://localhost:8773/index.html';
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
const FOOT = { ok: true, d: '2026-12-02', at: '2026-12-03T07:12:00+09:00', names: {}, market: { on: [], vals: {}, state: '판정 없음', streak: 0 }, etf: {}, stk: {}, hist: [], miss: [],
  cal: [{ date: '2026-12-09', end: '2026-12-09', kind: 'fomc', title: '연준 회의 결정', sort: '방향', scope: '시장', status: '공식' }, { date: '2026-12-10', end: '2026-12-10', kind: 'earnings', title: 'NVDA 실적 발표', sort: '방향', scope: 'NVDA', status: '추정' }, { date: '2026-12-05', end: '2026-12-09', kind: 'blackout', title: '연준 발언 금지 기간', sort: '분위기', scope: '시장', status: '규칙' }] };
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block', colorScheme: 'dark' });
  await ctx.route('https://aquamel.duckdns.org/**', r => r.abort());
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => { if (!/discoverMotionView/.test(e.message)) errs.push(e.message); });
  await p.goto(URL, { timeout: 60000, waitUntil: 'domcontentloaded' }); await p.waitForTimeout(3000);
  await p.evaluate(reply => {
    document.querySelectorAll('#aqAuth, #splashOverlay').forEach(x => x.style.display = 'none'); document.body.removeAttribute('data-role');
    window.__calls = 0; _sf.failAt = 0; _sf.d = null; _sf.ts = 0; const real = window.apiCall;
    window.apiCall = async (a, q) => { if (a === 'supplyFoot') { window.__calls++; return JSON.parse(JSON.stringify(reply)); } return real ? real(a, q) : { ok: false }; };
  }, FOOT);
  await p.evaluate(() => { switchMobileTab('schedule'); setScheduleSubtab('cal'); aqCal.current = new Date(2026, 11, 1); aqCal.selected = '2026-12-09'; aqCalendarRender(); }); await p.waitForTimeout(2500);
  const tl = d => p.evaluate(async d => { aqCalendarSelectDate(d); await new Promise(r => setTimeout(r, 300)); return [...document.querySelectorAll('#calSelectedList .tl-row')].map(r => r.innerText.replace(/\s+/g, ' ')); }, d);
  ok('필터 줄에 「수급」 칩 · 5개가 잘리지 않고 한 줄에 들어가고 페이지가 가로로 안 넘침', await p.evaluate(() => !!document.querySelector('.cal-filter-chip[data-filter="supply"]') && document.querySelectorAll('.cal-filter-row .cal-filter-chip').length === 5 && document.documentElement.scrollWidth <= innerWidth + 1 && (r => r.scrollWidth <= r.clientWidth + 1)(document.querySelector('.cal-filter-row'))));
  ok('12/9 칸에 수급 점(점선)이 찍힘 · 12/8 · 12/6(발언 금지 기간 안)에도', await p.evaluate(() => ['2026-12-09', '2026-12-08', '2026-12-06'].every(d => !!document.querySelector(`.cal-cell[data-date="${d}"] .cal-dot-sch-sup`))) && await p.evaluate(() => !document.querySelector('.cal-cell[data-date="2026-12-12"] .cal-dot-sch-sup')));
  const t9 = (await tl('2026-12-09')).join(' | ');
  ok('12/9 하루 목록: 방향 일정(공식) + 기간 일정(규칙 · 12/5~12/9)', /연준 회의 결정/.test(t9) && /수급 달력 · 방향을 만드는 일정 · 공식/.test(t9) && /연준 발언 금지 기간/.test(t9) && /분위기를 키우는 일정 · 규칙 · 12\/5~12\/9/.test(t9), t9.slice(0, 200));
  const t10 = (await tl('2026-12-10')).join(' | ');
  ok('12/10: 내 종목 · NVDA 실적(추정) 줄', /NVDA 실적 발표/.test(t10) && /추정 · 내 종목 · NVDA/.test(t10), t10.slice(0, 160));
  ok('서버는 한 번만 불렀다(칸을 여러 번 다시 그려도)', await p.evaluate(() => window.__calls === 1), String(await p.evaluate(() => window.__calls)));
  await p.screenshot({ path: path.join(OUT, 'forcecal_month.png') });
  await p.evaluate(() => { aqCalToggleFilter('supply'); }); await p.waitForTimeout(300);
  ok('「수급」 칩을 끄면 칸 · 목록에서 사라지고 다른 일정은 그대로', await p.evaluate(() => !document.querySelector('.cal-dot-sch-sup')) && !/연준 회의 결정/.test((await tl('2026-12-09')).join(' ')));
  await p.evaluate(() => { aqCalToggleFilter('supply'); }); await p.waitForTimeout(300);
  ok('다시 켜면 돌아옴', await p.evaluate(() => !!document.querySelector('.cal-cell[data-date="2026-12-09"] .cal-dot-sch-sup')));
  await p.evaluate(() => { setAiSubtab && switchMobileTab('ai'); setAiSubtab('force'); }); await p.waitForTimeout(2200);
  ok('AI세력분석도 같은 응답(일정 탭이 받은 값)을 씀 — 서버 호출 2번 이내', await p.evaluate(() => window.__calls <= 2 && /연준 회의 결정/.test(document.getElementById('forceBox').innerText)), String(await p.evaluate(() => window.__calls)));
  ok('오류 없음', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();

  const c2 = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block' }); await c2.route('https://aquamel.duckdns.org/**', r => r.abort());
  const p2 = await c2.newPage(); const e2 = []; p2.on('pageerror', e => { if (!/discoverMotionView/.test(e.message)) e2.push(e.message); });
  await p2.goto(URL, { timeout: 60000, waitUntil: 'domcontentloaded' }); await p2.waitForTimeout(3000);
  await p2.evaluate(() => { document.querySelectorAll('#aqAuth, #splashOverlay').forEach(x => x.style.display = 'none'); document.body.removeAttribute('data-role'); window.__calls = 0; _sf.failAt = 0; _sf.d = null; _sf.ts = 0; window.apiCall = async a => { if (a === 'supplyFoot') { window.__calls++; return { ok: false, error: 'unknown action' }; } return { ok: false }; }; });
  await p2.evaluate(() => { switchMobileTab('schedule'); setScheduleSubtab('cal'); aqCal.current = new Date(2026, 11, 1); aqCalendarRender(); aqCalendarRender(); aqCalendarRender(); }); await p2.waitForTimeout(1500);
  ok('서버가 안 보내면 수급 일정은 그냥 없음 · 일정 탭은 멀쩡 · 계속 다시 부르지 않음(1분 쉼)', await p2.evaluate(() => !document.querySelector('.cal-dot-sch-sup') && !!document.querySelector('#calendarGrid .cal-cell') && window.__calls === 1), String(await p2.evaluate(() => window.__calls)));
  ok('오류 없음(서버 미응답)', e2.length === 0, e2.join(' | ').slice(0, 300));
  console.log(fails ? '\n실패 ' + fails + '건' : '\n모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})();
