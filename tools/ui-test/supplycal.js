// 일정 달력 수급 칸 시험 (v10.03 · 서버 #84) — node tools/ui-test/supplycal.js
//   앱을 먼저 띄운다: python3 -m http.server 8773 & · CHANNEL=msedge 로 설치된 브라우저 · 서버 응답은 모두 가짜 · 일반(비관리자) 계정
//   확인: 수급 일정은 일정 파일 하나에서만(supplyFoot의 시장 행은 안 그림) · 수급 칸으로 분류(만기·휴장 칸이 아님) · 기간(시작 · 진행 중 · 끝) · 겹치면 칩 하나
const { chromium } = require('playwright');
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
const URL = process.env.URL || 'http://localhost:8773/index.html';
const row = (id, kind, title, d, o) => Object.assign({ id, kind, category: 'supply', market: 'US', instrument_ids: [], title, end_date_kst: null, end_local_date: null, status: 'confirmed', basis: 'official', local_date: d, date_kst: d, time_precision: 'date', session: 'TIME_TBD' }, o || {});
const DEC = { schema_version: 2, month: '2026-12', revision: 'd1', items: [
  row('rebalance_notice:SP500_QUARTERLY:2026-12-04', 'rebalance_notice', 'S&P 500 분기 리밸런싱 종목 발표 (장 마감 뒤)', '2026-12-04'),
  row('rebalance:RUSSELL_RECON:2026-12-11', 'rebalance', '러셀 12월 재구성 (장 마감)', '2026-12-11'),
  row('rebalance_notice:NDX_ANNUAL:2026-12-11', 'rebalance_notice', '나스닥100 연례 재구성 결과 발표 (장 마감 뒤)', '2026-12-11'),
  row('fed_blackout:FOMC:2026-11-28:cont:2026-12', 'fed_blackout', '연준 발언 금지 기간 이어짐 (~12/10)', '2026-11-28', { date_kst: '2026-12-01', end_local_date: '2026-12-10', end_date_kst: '2026-12-10', span_cont: true, span_of: 'fed_blackout:FOMC:2026-11-28', basis: 'official_rule' }),   // v10.18: 서버 4dbc24a 「이어짐」 행
  row('fed_blackout:FOMC:2026-11-28:end', 'fed_blackout', '연준 발언 금지 끝 (다음 날부터 발언 가능)', '2026-12-10', { end_local_date: '2026-12-10', end_date_kst: '2026-12-10', span_end: true, basis: 'official_rule' }),
  row('buyback_quiet:NDX_WEIGHT:2026-12-31', 'buyback_quiet', '자사주 매입 조용한 기간 (~02/03 · 나스닥100 비중 최고 81% · 관행 기준)', '2026-12-31', { end_local_date: '2027-02-03', status: 'estimated', basis: 'practice' }),
  { id: 'expiry:US:2026-12-18', kind: 'expiry', category: 'expiry_filing', market: 'US', title: '미국 분기 옵션 만기', local_date: '2026-12-18', date_kst: '2026-12-18', time_precision: 'date', status: 'confirmed', basis: 'official' }] };
const NOV = { schema_version: 2, month: '2026-11', revision: 'n1', items: [
  row('fed_blackout:FOMC:2026-11-28', 'fed_blackout', '연준 발언 금지 기간 (~12/10)', '2026-11-28', { end_local_date: '2026-12-10', end_date_kst: '2026-12-10', basis: 'official_rule' })] };
const INDEX = { schema_version: 2, generated_at: '2026-12-07T00:00:00Z', status: 'ok', calendar: { '2026-11': 'calendar_2026-11.json', '2026-12': 'calendar_2026-12.json' }, earnings_season: {}, file_revisions: { 'calendar_2026-11.json': 'n1', 'calendar_2026-12.json': 'd1' }, revision: 'i1' };
const FILES = { 'schedule_index.json': INDEX, 'calendar_2026-11.json': NOV, 'calendar_2026-12.json': DEC };
const FOOT = { ok: true, d: '2026-12-05', at: '2026-12-06T07:12:00+09:00', names: {}, market: { on: [], vals: {}, state: '판정 없음', streak: 0 }, etf: {}, stk: {}, hist: [], miss: [],
  cal: [{ date: '2026-12-09', end: '2026-12-09', kind: 'fomc', title: '연준 회의 결정(옛 시장 행)', sort: '방향', scope: '시장', status: '공식' }, { date: '2026-12-10', end: '2026-12-10', kind: 'earnings', title: 'NVDA 실적 발표', sort: '방향', scope: 'NVDA', status: '추정' }] };
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, serviceWorkers: 'block', colorScheme: 'dark', timezoneId: 'Asia/Seoul', locale: 'ko-KR', reducedMotion: 'reduce' });
  await ctx.route(/aquamel\.duckdns\.org\/data\/schedule\//, r => { const f = r.request().url().split('/').pop().split('?')[0]; const body = FILES[f]; return body ? r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) }) : r.fulfill({ status: 404, body: '' }); });
  await ctx.route(/aquamel\.duckdns\.org\/(?!data\/schedule)/, r => r.abort());
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => { if (!/discoverMotionView/.test(e.message)) errs.push(e.message); });
  await p.clock.setFixedTime(new Date('2026-12-07T12:00:00+09:00'));
  await p.goto(URL, { timeout: 60000, waitUntil: 'domcontentloaded' }); await p.waitForTimeout(3000);
  await p.evaluate(reply => {
    document.querySelectorAll('#aqAuth, #splashOverlay').forEach(x => x.style.display = 'none'); document.body.removeAttribute('data-role');
    _sf.failAt = 0; _sf.d = null; _sf.ts = 0; const real = window.apiCall;
    window.apiCall = async (a, q) => { if (a === 'supplyFoot') return JSON.parse(JSON.stringify(reply)); return real ? real(a, q) : { ok: false }; };
  }, FOOT);
  await p.evaluate(() => { switchMobileTab('schedule'); setScheduleSubtab('cal'); aqCal.current = new Date(2026, 11, 1); aqCal.selected = '2026-12-04'; aqCalendarRender(); }); await p.waitForTimeout(3500);
  const ev = d => p.evaluate(d => aqCalSheetEventsFor(d).map(x => x.k + ':' + x.label), d);
  const tl = d => p.evaluate(async d => { aqCalendarSelectDate(d); await new Promise(r => setTimeout(r, 300)); return [...document.querySelectorAll('#calSelectedList .tl-row')].map(r => r.innerText.replace(/\s+/g, ' ')); }, d);
  ok('일정 파일이 들어왔다', await p.evaluate(() => AqSch.ready()));
  ok('12/4 칸: 수급 칩 하나 · 만기·휴장 칩이 아님', (await ev('2026-12-04')).join('|') === 'sup:S&P 500 분기 리밸런싱 종목 발표 (장 마감 뒤)', (await ev('2026-12-04')).join('|'));
  ok('12/11 칸: 같은 날 수급 2건은 「수급 일정 2건」 칩 하나', (await ev('2026-12-11')).join('|') === 'sup:수급 일정 2건', (await ev('2026-12-11')).join('|'));
  ok('12/18 칸: 수급(리밸런싱) 없는 날 · 만기는 만기·휴장 칩 그대로', (await ev('2026-12-18')).join('|') === 'exp:미국 분기 옵션 만기', (await ev('2026-12-18')).join('|'));
  ok('supplyFoot의 시장 행(12/9)은 더 안 그림 — 중복 없음', (await ev('2026-12-09')).length === 0 && !/옛 시장 행/.test((await tl('2026-12-09')).join(' ')), (await ev('2026-12-09')).join('|'));
  ok('12/10: 일정 파일의 「끝」 줄 + 종목 수급(NVDA)이 겹치면 칩 하나(2건)', (await ev('2026-12-10')).join('|') === 'sup:수급 일정 2건', (await ev('2026-12-10')).join('|'));
  const t10 = (await tl('2026-12-10')).join(' | ');
  ok('12/10 하루 목록: 발언 금지 끝 줄(공식 규칙) + NVDA 실적(내 종목 수급)', /연준 발언 금지 끝/.test(t10) && /공식 규칙/.test(t10) && /NVDA 실적 발표/.test(t10) && /추정 · 내 종목 · NVDA/.test(t10), t10.slice(0, 220));
  const t4 = (await tl('2026-12-04')).join(' | ');
  ok('12/4 하루 목록: 수급 일정 · 공식 발표', /리밸런싱 종목 발표/.test(t4) && /수급 일정 · 공식 발표/.test(t4), t4.slice(0, 160));
  const t8 = (await tl('2026-12-08')).join(' | ');
  ok('12/8(기간 가운데): 「진행 중 · 12/10까지」 줄 하나(칸에는 안 찍음)', /연준 발언 금지 기간/.test(t8) && /진행 중 · 12\/10까지/.test(t8) && (await ev('2026-12-08')).length === 0, t8.slice(0, 200));
  const t2 = (await tl('2026-12-02')).join(' | '), t1 = (await tl('2026-12-01')).join(' | ');
  ok('v10.18 이어짐 행: 앞 달 원 행이 있으면 빼서 「진행 중」이 한 번만(12/2) · 12/1 칸에 수급 칩 없음', (t2.match(/연준 발언 금지/g) || []).length === 1 && /진행 중 · 12\/10까지/.test(t2) && !/이어짐/.test(t1) && (await ev('2026-12-01')).length === 0, t2.slice(0, 200) + ' // ' + t1.slice(0, 120));
  const t31 = (await tl('2026-12-31')).join(' | ');
  ok('12/31: 기간 시작 — 제목 + 12/31~2/3 · 추정 · 관행 기준', /자사주 매입 조용한 기간/.test(t31) && /12\/31~2\/3/.test(t31) && /관행 기준/.test(t31) && /추정/.test(t31), t31.slice(0, 220));
  ok('수급 일정 점이 12/4 · 12/11 · 12/31 칸에 찍힘', await p.evaluate(() => ['2026-12-04', '2026-12-11', '2026-12-31'].every(d => !!document.querySelector(`.cal-cell[data-date="${d}"] .cal-dot-sch-sup`))));
  await p.screenshot({ path: (process.env.OUT || '.') + '/supplycal_month.png' });
  await p.evaluate(() => { aqCalToggleFilter('supply'); }); await p.waitForTimeout(300);
  ok('「수급」 칩을 끄면 일정 파일의 수급 일정도 사라짐', (await ev('2026-12-04')).length === 0 && (await ev('2026-12-10')).length === 0 && !/리밸런싱/.test((await tl('2026-12-04')).join(' ')));
  await p.evaluate(() => { aqCalToggleFilter('supply'); aqCalToggleFilter('expiry'); }); await p.waitForTimeout(300);
  ok('「만기·휴장」 칩을 꺼도 수급 일정은 그대로 · 만기만 사라짐', (await ev('2026-12-04')).length === 1 && (await ev('2026-12-18')).length === 0);
  await p.evaluate(() => { aqCalToggleFilter('expiry'); setMarket && setMarket('KR'); }); await p.waitForTimeout(500);
  ok('한국 시장에서는 미국 수급 일정을 안 그림', await p.evaluate(() => getCurrentMarket() !== 'KR' || aqCalSheetEventsFor('2026-12-04').every(x => x.k !== 'sup')));
  ok('오류 없음', errs.length === 0, errs.join(' | ').slice(0, 300));
  console.log(fails ? '\n실패 ' + fails + '건' : '\n모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})();
