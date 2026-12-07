// 일정 시험 — node tools/ui-test/sched.js   (v9.14: 실적시즌 시안 — 일정 요약본 · 분기 실적 블록 4개 · 서프라이즈 | 쇼크 · 흑자전환 · 분기 이동 · 시장 토글 · 하트 / v8.88: 통합캘린더 새 데이터 · 필터 4개 · 날짜 없는 내 종목 실적 · 한국 경제지표 한글 · 실적시즌 · Beat/Miss 조건부 · 종목명 폴백 · 한국 실적 · 예전 경로 폴백)
//   앱을 먼저 띄운다: python3 -m http.server 8773 &   · CHANNEL=msedge 로 설치된 브라우저를 쓸 수 있다
//   서버 데이터는 가짜(시험용 JSON)로 가로채서 준다 — 실서버 · 로그인 필요 없음. 오늘 = 2026-11-22(일)로 고정.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const OUT = process.env.OUT || path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
const URL = process.env.URL || 'http://localhost:8773/index.html';

/* ── 가짜 서버 파일 ── */
const m = (eps, rev, oi) => ({ eps: Object.assign({ unit: 'USD/share', actual: null, expected: null, previous: null, surprise_pct: null }, eps || {}), revenue: Object.assign({ unit: 'USD', actual: null, expected: null, previous: null }, rev || {}), operating_income: Object.assign({ unit: null, actual: null }, oi || {}) });
const US = (tk, name, wd, o) => Object.assign({ id: 'earnings:US:' + tk + ':2026-09-30', instrument_id: 'US:' + tk, ticker: tk, market: 'US', name, name_ko: null, status: 'estimated', currency: 'USD', week_start: '2026-11-23', weekday: wd, result_metric: 'eps', result: 'pending', session: 'AMC', time_precision: 'minute', category: 'earnings', metrics: m() }, o);   // 실제 실적 파일처럼 kind 없음
const KR = (tk, name, wd, o) => Object.assign({ id: 'earnings:KR:' + tk + ':2026-09-30', instrument_id: 'KR:' + tk, ticker: tk, market: 'KR', name, name_ko: name, status: 'reported', currency: 'KRW', week_start: '2026-11-23', weekday: wd, result_metric: 'operating_income', result: 'unknown', session: 'TIME_TBD', time_precision: 'date', category: 'earnings', starts_at_kst: null, metrics: m() }, o);
const OI = (actual, previous, basis, unit) => ({ unit: unit || 'USD', actual, previous, previous_basis: basis === undefined ? 'qoq' : basis });   // previous_basis: 'qoq'일 때만 전분기 비교에 쓰임
const P2 = (mk, tk, name, o) => Object.assign((mk === 'KR' ? KR : US)(tk, name, 2, { status: 'reported', session: 'BMO', date_kst: '2026-08-11', local_date: '2026-08-11', week_start: '2026-08-10', starts_at_kst: mk === 'KR' ? null : '2026-08-11T22:00:00+09:00' }), { period_end: '2026-06-30' }, o);
const EARN2 = { schema_version: 2, quarter: '2026q2', revision: 'r2', generated_at: '2026-11-21T16:51:22Z', items: [
  P2('US', 'P1', '지난비트1', { metrics: m({ provider_comparison: { actual: 1.5, expected: 1, surprise_pct: 50 } }, {}, OI(2e8, 1e8)) }),
  P2('US', 'P2', '지난비트2', { metrics: m({ provider_comparison: { actual: 1.0, expected: 0.9, surprise_pct: 11.1 } }, {}, OI(3e8, 1e8)) }),
  P2('US', 'P3', '지난턴', { metrics: m({ actual: 1 }, {}, OI(1e8, -2e8)) }),
  P2('KR', 'K1', '지난한국턴', { metrics: m({}, { unit: 'KRW', actual: 1e12 }, OI(5e9, -1e9, 'qoq', 'KRW')) }),
] };
const EARN = { schema_version: 2, quarter: '2026q3', revision: 'r1', generated_at: '2026-11-21T16:51:22Z', items: [
  US('ADI', '아날로그 디바이시스', 2, { session: 'BMO', date_kst: '2026-11-24', local_date: '2026-11-24', starts_at_kst: '2026-11-24T22:00:00+09:00', metrics: m({ expected: 3.88 }) }),
  US('ZJ', 'ZJ', 2, { date_kst: '2026-11-25', local_date: '2026-11-24', starts_at_kst: '2026-11-25T06:00:00+09:00', metrics: m({ expected: 2.12 }) }),
  US('NKO', '영문사전회사', 2, { name_ko: '이름있는회사', date_kst: '2026-11-25', local_date: '2026-11-24', starts_at_kst: '2026-11-25T06:00:00+09:00' }),
  US('BEAT', '비트회사', 3, { status: 'reported', session: 'BMO', date_kst: '2026-11-25', local_date: '2026-11-25', starts_at_kst: '2026-11-25T22:00:00+09:00', result: 'beat', metrics: m({ actual: 1.0, previous: 0.8, provider_comparison: { actual: 1.1, expected: 1.0, surprise_pct: 10 } }, { actual: 24397000000 }) }),
  US('MISS', '미스회사', 3, { status: 'reported', session: 'BMO', date_kst: '2026-11-25', local_date: '2026-11-25', starts_at_kst: '2026-11-25T22:00:00+09:00', result: 'miss', metrics: m({ actual: 0.5, previous: 0.9, provider_comparison: { actual: 0.5, expected: 0.6, surprise_pct: -5.2 } }) }),
  US('UNK', '언노운회사', 3, { status: 'reported', session: 'BMO', date_kst: '2026-11-25', local_date: '2026-11-25', starts_at_kst: '2026-11-25T22:00:00+09:00', result: 'unknown', metrics: m({ actual: 4.56, previous: 6.04 }, { actual: 112694000000 }) }),
  US('MYTBD', '내날짜없는회사', 4, { status: 'reported', session: 'TIME_TBD', date_kst: null, local_date: null, starts_at_kst: null, time_precision: 'date', result: 'unknown', metrics: m({ actual: 2.0, previous: 1.0 }) }),
  US('OTHTBD', '남날짜없는회사', 4, { status: 'reported', session: 'TIME_TBD', date_kst: null, local_date: null, starts_at_kst: null, time_precision: 'date', result: 'unknown', metrics: m({ actual: 1.0 }) }),
  KR('042660', '한화오션', 3, { date_kst: '2026-11-25', local_date: '2026-11-25', metrics: m({}, { unit: 'KRW', actual: 3413870310097 }, { unit: 'KRW', actual: 485689713072, previous: -1000000000, previous_basis: 'qoq', expected: 400000000000, surprise_pct: 21.4 }) }),
  KR('055550', '신한지주', 3, { date_kst: '2026-11-25', local_date: '2026-11-25', metrics: m({}, { unit: 'KRW', actual: null }, { unit: 'KRW', actual: 1234500000000 }) }),
  US('UNVER', '미확정회사', 2, { session: 'AMC', date_kst: '2026-11-24', local_date: '2026-11-24', starts_at_kst: '2026-11-24T22:30:00+09:00', flags: ['period_unverified'], metrics: m({ expected: 1.5 }) }),
  US('F1', '필러일', 2, { session: 'TIME_TBD', date_kst: null, local_date: '2026-11-24', starts_at_kst: null, time_precision: 'date', metrics: m({ expected: 0.1 }) }),
  US('F2', '필러이', 2, { session: 'TIME_TBD', date_kst: null, local_date: '2026-11-24', starts_at_kst: null, time_precision: 'date', metrics: m({ expected: 0.2 }) }),
  US('F3', '필러삼', 2, { session: 'TIME_TBD', date_kst: null, local_date: '2026-11-24', starts_at_kst: null, time_precision: 'date', metrics: m({ expected: 0.3 }) }),
  US('T1', '턴어라운드1', 5, { status: 'reported', session: 'BMO', date_kst: '2026-11-27', local_date: '2026-11-27', starts_at_kst: '2026-11-27T22:00:00+09:00', metrics: m({ actual: 1 }, { actual: 3e8 }, OI(5e8, -3e8)) }),
  US('T2', '턴어라운드2', 5, { status: 'reported', session: 'BMO', date_kst: '2026-11-27', local_date: '2026-11-27', starts_at_kst: '2026-11-27T22:00:00+09:00', metrics: m({ actual: 1 }, {}, OI(2e8, -1e8)) }),
  US('Z0', '영에서양', 5, { status: 'reported', session: 'BMO', date_kst: '2026-11-27', local_date: '2026-11-27', starts_at_kst: '2026-11-27T22:00:00+09:00', metrics: m({ actual: 1 }, {}, OI(1e8, 0)) }),
  US('YOY', '전년비교', 5, { status: 'reported', session: 'BMO', date_kst: '2026-11-27', local_date: '2026-11-27', starts_at_kst: '2026-11-27T22:00:00+09:00', metrics: m({ actual: 1 }, {}, OI(1e8, -1e8, 'yoy')) }),
  US('NOB', '기준없음', 5, { status: 'reported', session: 'BMO', date_kst: '2026-11-27', local_date: '2026-11-27', starts_at_kst: '2026-11-27T22:00:00+09:00', metrics: m({ actual: 1 }, {}, OI(1e8, -1e8, null)) }),
  US('DN', '감소회사', 5, { status: 'reported', session: 'BMO', date_kst: '2026-11-27', local_date: '2026-11-27', starts_at_kst: '2026-11-27T22:00:00+09:00', metrics: m({ actual: 1 }, {}, OI(1e8, 3e8)) }),
  US('QUOTE', '별표회사', 5, { status: 'reported', session: 'BMO', date_kst: '2026-11-27', local_date: '2026-11-27', starts_at_kst: '2026-11-27T22:00:00+09:00', metrics: m({ actual: 2, provider_comparison: { actual: 2, expected: 1, surprise_pct: 100, basis: 'announcement_quoted' } }) }),
  US('FILED', '접수일회사', 5, { status: 'reported', session: 'TIME_TBD', date_kst: null, local_date: '2026-11-27', starts_at_kst: null, time_precision: 'date', flags: ['sec_filing_date'], metrics: m({ actual: 1 }) }),
  US('ANN', '발표대기회사', 5, { status: 'announced_pending', session: 'BMO', date_kst: '2026-11-20', local_date: '2026-11-20', starts_at_kst: '2026-11-20T22:00:00+09:00', metrics: m({ expected: 1.0 }) }),   // 발표일은 지났는데 실제치가 아직 안 붙음
  KR('PRE1', '잠정회사', 3, { date_kst: '2026-11-25', local_date: '2026-11-25', flags: ['dart_preliminary_date'], metrics: m({}, { unit: 'KRW', actual: 1e11 }, { unit: 'KRW', actual: 5e9 }) }),   // 잠정실적 공시일 = 표시 없음
  KR('FIL1', '접수회사', 3, { date_kst: '2026-11-25', local_date: '2026-11-25', flags: ['dart_filing_date'], metrics: m({}, { unit: 'KRW', actual: 1e11 }, { unit: 'KRW', actual: 5e9 }) }),   // 정식 보고서 접수일 = 점선 밑줄
  US('REV', '정정회사', 5, { status: 'revised', session: 'BMO', date_kst: '2026-11-27', local_date: '2026-11-27', starts_at_kst: '2026-11-27T22:00:00+09:00', metrics: m({ actual: 1 }) }),
] };
const mac = (id, title, d, t, mk, kind) => ({ id, kind: kind || 'macro', market: mk, instrument_ids: [], title, local_date: d, date_kst: d, starts_at_kst: t ? d + 'T' + t + ':00+09:00' : null, time_precision: t ? 'minute' : 'date', session: t ? 'INTRADAY' : 'TIME_TBD', category: kind === 'market_holiday' || kind === 'expiry' ? (kind === 'market_holiday' ? 'holiday' : 'expiry_filing') : 'macro', metrics: kind ? {} : { CPI: { unit: 'percent_yoy', actual: null, expected: null, previous: 3.1 } } });
const gap = (tk, name, pe) => ({ id: 'earnings:US:' + tk + ':2026-09-30', kind: 'earnings', market: 'US', instrument_ids: ['US:' + tk], ticker: tk, name, title: name + ' 실적', status: 'estimated', period_end: pe, local_date: '2026-11-18', date_kst: '2026-11-19', starts_at_kst: '2026-11-19T06:00:00+09:00', time_precision: 'minute', session: 'AMC', metrics: {} });   // 분기 파일에서 빠진 실적(달력 파일에만 있음)
const CAL = { schema_version: 2, month: '2026-11', revision: 'c1', items: [
  mac('macro:US:CPI:2026-11-10', '미국 소비자물가(CPI)', '2026-11-10', '22:30', 'US'),
  mac('macro:KR:CSI:2026-11-24', 'Consumer Survey Index (CSI) for November 2026', '2026-11-24', '06:00', 'KR'),
  mac('expiry:US:2026-11-20', '미국 월간 옵션 만기', '2026-11-20', null, 'US', 'expiry'),
  mac('holiday:US:2026-11-26', '미국 증시 휴장', '2026-11-26', null, 'US', 'market_holiday'),
  gap('GAP1', '수집공백일', '2026-09-30'),
  gap('GAP2', '수집공백이'),
  gap('GAP3', '회계다른회사', '2026-10-31'),   // 회계 분기가 달라도(10월 결산) 시즌은 발표일로 정하므로 같은 시즌에 들어옴   // period_end가 없는 경우(실제 달력 파일) — 발표일로 분기를 추정
] };
const INDEX = { schema_version: 2, generated_at: '2026-11-22T00:00:00Z', status: 'partial', calendar: { '2026-11': 'calendar_2026-11.json' }, earnings_season: { '2026q3': 'earnings_2026q3.json', '2026q2': 'earnings_2026q2.json' }, file_revisions: { 'calendar_2026-11.json': 'c1', 'earnings_2026q3.json': 'r1', 'earnings_2026q2.json': 'r2' }, revision: 'i1' };
const FILES = { 'schedule_index.json': INDEX, 'calendar_2026-11.json': CAL, 'earnings_2026q3.json': EARN, 'earnings_2026q2.json': EARN2 };

(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined, executablePath: process.env.CHROMIUM_BIN || undefined });
  async function open(vp, mode) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, timezoneId: 'Asia/Seoul', locale: 'ko-KR', reducedMotion: 'reduce' }); const p = await ctx.newPage();   // 기본은 움직임 줄이기(바로 완성) — 움직임 시험은 아래에서 따로 풀어서
    p.on('pageerror', e => { console.log('PAGEERR ' + e.message); fails++; });
    await p.route('**/*', r => (new globalThis.URL(r.request().url()).origin === new globalThis.URL(URL).origin || r.request().url().startsWith('https://cdn.jsdelivr.net/npm/chart')) ? r.continue() : r.abort());
    if (process.env.CHART_JS) await p.route('**/chart.umd.min.js', r => r.fulfill({path: process.env.CHART_JS, contentType:'text/javascript'}));
    await p.route(/aquamel\.duckdns\.org\/data\/schedule\//, r => {
      if (mode === 'down') return r.abort();
      const f = r.request().url().split('/').pop().split('?')[0]; const body = FILES[f];
      if (!body) return r.fulfill({ status: 404, body: '' });
      return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
    });
    if (mode === 'down') await p.route(/aquamel\.duckdns\.org\/(api|data\.json)/, r => r.abort());   // 예전 시트 경로(/api)도 막아서 결과를 고정
    await p.clock.setFixedTime(new Date('2026-11-22T12:00:00+09:00'));
    await p.goto(URL, { timeout: 60000, waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500);
    await p.evaluate(() => { document.querySelectorAll('#aqAuth, #splashOverlay').forEach(x => x.style.display = 'none'); });
    await p.waitForTimeout(400); return p;
  }
  const until = async (p, fn, arg, n = 40) => { for (let i = 0; i < n; i++) { const r = await p.evaluate(fn, arg); if (r) return r; await p.waitForTimeout(250); } return null; };
  const stubMine = p => p.evaluate(() => { document.body.setAttribute('data-role','admin'); lsSet(lsKeyPF('US'), [{ ticker: 'ADI', qty: 3 }, { ticker: 'MYTBD', qty: 2 }]); });

  /* ───────── 폰 360 · 새 데이터 ───────── */
  {
    const p = await open({ width: 360, height: 780 }); await stubMine(p);
    let opened = []; await p.evaluate(() => { window.__opened = []; window.openChart = t => window.__opened.push(t); });
    await p.evaluate(() => { switchMobileTab('schedule'); setScheduleSubtab('cal'); aqCal.current = new Date(2026, 10, 1); aqCal.selected = '2026-11-24'; });
    const rdy = await until(p, () => window.AqSch && AqSch.ready());
    ok('통합캘린더: 새 일정 데이터를 받음(경제지표 · 만기 · 휴장 · 실적)', !!rdy);
    await p.evaluate(() => aqCalendarRender()); await p.waitForTimeout(500);

    // 필터 칩 4개 · 44px
    const chips = await p.evaluate(() => [...document.querySelectorAll('.cal-filter-chip')].map(c => ({ k: c.dataset.filter, t: c.textContent.trim(), h: Math.round(c.getBoundingClientRect().height) })));
    const fit = await p.evaluate(() => { const r = document.querySelector('.cal-filter-row'); return { sw: r.scrollWidth, cw: r.clientWidth }; });
    ok('필터 칩 5개(경제지표 · 실적 · 만기·휴장 · 매매 · 수급) · 높이 44 이상 · 360 폭에서 한 줄에 다 보임', JSON.stringify(chips.map(c => c.t)) === JSON.stringify(['경제지표', '실적', '만기·휴장', '매매', '수급']) && chips.every(c => c.h >= 44) && fit.sw <= fit.cw + 1, JSON.stringify({ chips, fit }));

    // 달력 점
    const dots = await p.evaluate(() => { const g = d => { const c = document.querySelector('.cal-cell[data-date="' + d + '"]'); return c ? [...c.querySelectorAll('.cal-cell-dot')].map(x => x.className.replace('cal-cell-dot ', '')) : null; }; return { d10: g('2026-11-10'), d20: g('2026-11-20'), d24: g('2026-11-24'), d25: g('2026-11-25'), d26: g('2026-11-26'), d23: g('2026-11-23') }; });
    ok('11/10 경제지표 점(파랑)', dots.d10 && dots.d10.includes('cal-dot-sch-mac'), JSON.stringify(dots.d10));
    ok('11/20 만기 점(회색)', dots.d20 && dots.d20.includes('cal-dot-sch-exp'), JSON.stringify(dots.d20));
    ok('11/24 미국 화면: 한국 경제지표(소비자심리지수) 점은 안 찍힘 — v10.08 시장 꼬리표로 거름', dots.d24 && !dots.d24.includes('cal-dot-sch-mac'), JSON.stringify(dots.d24));
    ok('11/25 남의 종목 실적 점(흰색)', dots.d25 && dots.d25.includes('cal-dot-sch-ear') && !dots.d25.includes('cal-dot-sch-my'), JSON.stringify(dots.d25));
    ok('11/24 내 종목 실적 점(속 빈 파란 테두리) — 보유 ADI', dots.d24 && dots.d24.includes('cal-dot-sch-my'), JSON.stringify(dots.d24));
    ok('11/26 휴장 점 + 날짜 없던 내 종목 실적(시간 미정) 점', dots.d26 && dots.d26.includes('cal-dot-sch-exp') && dots.d26.includes('cal-dot-sch-my'), JSON.stringify(dots.d26));

    // 고른 날 목록
    const tl = day => p.evaluate(async d => { aqCalendarSelectDate(d); await new Promise(r => setTimeout(r, 250)); return [...document.querySelectorAll('#calSelectedList .tl-row')].map(r => ({ t: r.querySelector('.tl-time').textContent, ti: r.querySelector('.tl-title').textContent.trim(), de: r.querySelector('.tl-detail').textContent.trim(), onclick: r.getAttribute('onclick') || '' })); }, day);
    const t24 = await tl('2026-11-24');
    ok('11/24 미국 화면 목록에 한국 경제지표가 안 섞임(v10.08)', !t24.some(r => /소비자심리지수|Consumer Survey/.test(r.ti)), JSON.stringify(t24.map(r => r.ti)));
    // v10.08: 한국 경제지표는 한국 화면에서 확인 → 확인 뒤 미국 화면으로 되돌려 아래 시험을 그대로 잇는다
    const krCal = await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); const show = () => { switchMobileTab('schedule'); setScheduleSubtab('cal'); aqCal.current = new Date(2026, 10, 1); aqCalendarRender(); };
      setMarket('KR'); show(); await w(500); const c = document.querySelector('.cal-cell[data-date="2026-11-24"]'); const dots = c ? [...c.querySelectorAll('.cal-cell-dot')].map(x => x.className.replace('cal-cell-dot ', '')) : null;
      aqCalendarSelectDate('2026-11-24'); await w(250); const ti = [...document.querySelectorAll('#calSelectedList .tl-row .tl-title')].map(x => x.textContent.trim());
      setMarket('US'); show(); await w(500); return { dots, ti, back: getCurrentMarket() }; });
    ok('11/24 한국 화면: 경제지표 점 + 영문 제목이 한글로(한국 11월 소비자심리지수)', krCal.dots && krCal.dots.includes('cal-dot-sch-mac') && krCal.ti.some(t => /한국 11월 소비자심리지수/.test(t)) && !krCal.ti.some(t => /Consumer Survey/.test(t)) && krCal.back === 'US', JSON.stringify(krCal));
    ok('11/24: 내 종목(ADI)은 한 줄씩 — 보유 · 장 시작 전 · EPS 예상', t24.some(r => /아날로그 디바이시스 실적 발표/.test(r.ti) && /보유/.test(r.de) && /장 시작 전/.test(r.de) && /EPS 예상 3\.88/.test(r.de)), JSON.stringify(t24.filter(r => /아날로그/.test(r.ti))));
    const t25 = await tl('2026-11-25');
    ok('11/25: 남의 종목 실적은 한 줄로 요약(5건) → 실적시즌으로 이동', t25.some(r => /실적 발표 5건 \(내 종목 외\)/.test(r.ti) && /aqSchGoEarn/.test(r.onclick)), JSON.stringify(t25.map(r => r.ti)));
    const t26 = await tl('2026-11-26');
    ok('11/26: 날짜 없던 내 종목(MYTBD)은 월요일+요일로 계산해 (시간 미정) 꼬리표', t26.some(r => /내날짜없는회사 실적 발표 \(시간 미정\)/.test(r.ti)), JSON.stringify(t26.map(r => r.ti)));
    ok('11/26: 날짜 없던 남의 종목(OTHTBD)은 달력 목록에 안 나옴(요약 줄에도 안 셈)', !t26.some(r => /남날짜없는회사/.test(r.ti)) && !t26.some(r => /실적 발표 \d+곳/.test(r.ti)), JSON.stringify(t26.map(r => r.ti)));
    ok('11/26: 미국 증시 휴장도 같은 날', t26.some(r => /미국 증시 휴장/.test(r.ti)));
    const t10 = await tl('2026-11-10');
    ok('경제지표: 이전 값만 있으면 「이전 3.1%」, 예상이 비면 「-」 없이 감춤', t10.some(r => /이전 3\.1%/.test(r.de) && !/예상/.test(r.de) && !/-\s*$/.test(r.de)), JSON.stringify(t10.map(r => r.de)));

    // 필터: 경제지표 끄면 점 · 목록에서 사라짐
    await p.evaluate(() => aqCalToggleFilter('macro')); await p.waitForTimeout(300);
    const off = await p.evaluate(() => { const c = document.querySelector('.cal-cell[data-date="2026-11-10"]'); return { dots: c.querySelectorAll('.cal-cell-dot').length, chip: document.querySelector('.cal-filter-chip[data-filter="macro"]').classList.contains('off') }; });
    ok('필터 「경제지표」 끄면 11/10 점이 사라지고 칩이 흐려짐', off.dots === 0 && off.chip, JSON.stringify(off));
    await p.evaluate(() => aqCalToggleFilter('macro'));

    /* ───── 실적시즌 (v9.14 시안) ───── */
    await p.evaluate(() => { window.__pvCalls = []; window.__pvRows = []; const o = window.apiCall; window.apiCall = async (n, q) => { if (n === 'userDataGet') { window.__pvCalls.push(q && q.dataType); return { ok: true, rows: (window.__pvRowsBy && window.__pvRowsBy[q && q.dataType]) || (q && q.dataType === 'KR_EARNINGS_REVIEW' ? window.__pvRows : []) }; } return o ? o(n, q) : { ok: false }; }; });   // 관리자 전용 검증 자료를 시험용 응답으로
    await p.evaluate(() => setScheduleSubtab('earn')); await p.waitForTimeout(700);
    const T = s => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, s);
    const rowsI = () => p.evaluate(() => [...document.querySelectorAll('#earList .ear-r')].map(r => ({ d: r.querySelector('.ear-d').innerText.replace(/\s+/g, ' ').trim(), filed: r.querySelector('.ear-d').classList.contains('filed'), nm: r.querySelector('.ear-nm').textContent, my: !!r.querySelector('.ear-my'), notes: [...r.querySelectorAll('.ear-note')].map(x => x.textContent), sub: (r.querySelector('.ear-sub') || {}).textContent || '', v: [...r.querySelectorAll('.ear-v > *')].map(x => x.textContent), vc: (r.querySelector('.ear-v > b:last-child') || {}).className || '', va: (r.querySelector('.ear-v > b:last-child') || { getAttribute() {} }).getAttribute('aria-label') || '', pend: (r.querySelector('.ear-p') || {}).innerText ? r.querySelector('.ear-p').innerText.replace(/\s+/g, ' ').trim() : '', first: r.classList.contains('first'), today: r.classList.contains('today') })));
    const blks = () => p.evaluate(() => [...document.querySelectorAll('#earBlocks .ear-blk')].map(b => ({ key: b.dataset.blk, h: b.querySelector('.ear-bh h4').innerText.replace(/\s+/g, ' ').trim(), cnt: b.querySelector('.cnt').textContent, empty: (b.querySelector('.ear-empty') || {}).textContent || '', colh: b.querySelector('.ear-ch').innerText.replace(/\s+/g, ' ').trim(), tip: !!b.querySelector('.tip'), rows: [...b.querySelectorAll('.ear-br')].map(r => ({ nm: r.querySelector('.ear-bn .ear-nm').textContent, a: r.querySelector('.ear-bv span').textContent, b: r.querySelector('.ear-bv b').textContent, cls: r.querySelector('.ear-bv b').className, aria: r.querySelector('.ear-bv b').getAttribute('aria-label') || '' })) })));
    const bk = (bs, k) => bs.find(b => b.key === k) || { rows: [] };
    const st = await p.evaluate(() => ({ card: getComputedStyle(document.getElementById('earnSeasonCard')).display, cal: getComputedStyle(document.getElementById('scheduleCard')).display }));
    ok('실적시즌 탭: 실적시즌 카드만(달력 숨김)', st.card !== 'none' && st.cal === 'none', JSON.stringify(st));
    const hd = { title: await T('#earTitle'), asof: await T('#earAsOf'), asofTitle: await p.evaluate(() => document.getElementById('earAsOf').title), colh: await T('#earColh'), gone: await p.evaluate(() => !document.getElementById('earDesc') && !document.getElementById('earMeta') && !document.getElementById('earAll')), q: await p.evaluate(() => [document.getElementById('earPrevQ').disabled, document.getElementById('earNextQ').disabled]) };
    ok('머리: 「2026년 3분기 실적」 · 갱신은 인덱스 시각 기준 「3시간 전 갱신」(분기 파일 시각 아님 · 눌러 보면 정확한 시각) · 이전 분기만 눌림', hd.title === '2026년 3분기 실적' && hd.asof === '3시간 전 갱신' && /11월 22일 09:00 기준/.test(hd.asofTitle) && hd.q[0] === false && hd.q[1] === true, JSON.stringify(hd));
    ok('글은 최소: 설명 문장 · 날짜 범위 줄이 없음', hd.gone, '');
    const sd = await p.evaluate(() => { const bs = [...document.querySelectorAll('#earDays .ear-day')]; return { n: bs.length, act: (document.querySelector('#earDays .ear-day.active') || {}).dataset.day, none: bs.filter(b => b.classList.contains('none')).map(b => b.dataset.day.slice(5)), c: Object.fromEntries(bs.map(b => [b.dataset.day.slice(5), b.querySelector('.c').textContent])), mo: [...document.querySelectorAll('#earDays .ear-mo')].map(x => x.textContent), h: Math.round(document.getElementById('earDays').getBoundingClientRect().height), pill: !!document.querySelector('#earDays > .aq-tp-ind'), shown: !document.getElementById('earDays').hidden, w: [...bs].slice(0, 2).map(b => Math.round(b.getBoundingClientRect().width)) }; });
    ok('일정 날짜 스트립(Tab pill): 평일을 이어서 8일 · 오늘(토)에 발표가 없으니 가장 가까운 예정일 11/24 선택 · 높이 68 · 알약 표시자 · 「11월」 표시', sd.shown && sd.n === 8 && sd.act === '2026-11-24' && JSON.stringify(sd.mo) === JSON.stringify(['11월']) && sd.pill && sd.h === 68 && sd.w[0] === 48, JSON.stringify(sd));
    ok('날짜마다 건수: 11/18 3건(달력 파일로 채운 수집 공백) · 11/20 1(발표됨) · 11/24 7 · 11/25 3 · 11/26 2 · 11/27 9 · 발표 없는 날(11/19 · 11/23)은 흐리게', sd.c['11-18'] === '3' && sd.c['11-20'] === '1' && sd.c['11-24'] === '7' && sd.c['11-25'] === '3' && sd.c['11-26'] === '2' && sd.c['11-27'] === '9' && JSON.stringify(sd.none) === JSON.stringify(['11-19', '11-23']), JSON.stringify(sd));
    const dh = await T('#earDayH');
    ok('고른 날 머리: 「11/24 화 · 한국 11/25  7건」(미국 현지 날짜 + 한국 날짜 병기 · 건수)', /^11\/24 화 · 한국 11\/25\s*7건$/.test(dh), dh);
    ok('글은 최소: 「전체 일정 보기」 단추 · 「외 N건」 꼬리말이 없음', await p.evaluate(() => !document.getElementById('earAll') && !document.querySelector('#earList .ear-more')));
    ok('컬럼 설명(미국): 한 줄 「EPS · 컨센 대비」', hd.colh === 'EPS · 컨센 대비', hd.colh);
    const ord = await p.evaluate(() => { const y = s => document.querySelector(s).getBoundingClientRect().top; return [y('#earTitle'), y('#earAsOf'), y('#earBoard'), y('#earBody .ear-sep'), y('#season-calendar')]; });
    ok('폰 읽는 순서: 분기 이동 → 그 아래 기준 시각 → 분기 실적 → 구분 띠 → 일정', ord.every((v, i) => i === 0 || v > ord[i - 1]), JSON.stringify(ord.map(Math.round)));
    const bleed = await p.evaluate(() => { const s = document.querySelector('#earBody .ear-sep').getBoundingClientRect(); return { l: Math.round(s.left), w: Math.round(s.width), vw: innerWidth }; });
    ok('구분 띠가 화면 좌우 끝까지', bleed.l === 0 && bleed.w === bleed.vw, JSON.stringify(bleed));

    // 요약본: 직전 발표일 · 오늘이 없으니 예정 3일
    let r2 = await rowsI();
    const so0 = await p.evaluate(() => { const b = document.getElementById('earSearchBox').getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height), open: document.getElementById('earH').classList.contains('open') }; });
    ok('종목 찾기는 평소 돋보기 원(40x40) 하나 — 큰 입력칸이 상시로 떠 있지 않음', so0.w === 40 && so0.h === 40 && !so0.open, JSON.stringify(so0));
    ok('요약본: 내 종목(ADI) 먼저 + 작은 점 · 앞으로의 줄에는 「발표 예정」만(한국시간은 오늘 줄에만)', r2[0].nm === '아날로그 디바이시스' && r2[0].my && r2[0].pend === '발표 예정', JSON.stringify(r2[0]));
    const unv = r2.find(r => r.nm === '미확정회사');
    const unvU = await p.evaluate(() => { const rs = [...document.querySelectorAll('#earList .ear-r')], r = rs.find(x => x.querySelector('.ear-nm').textContent === '미확정회사'), u = r.querySelector('.ear-p .unv'); return { u: !!u, title: u && u.title, aria: r.querySelector('.ear-p').getAttribute('aria-label'), others: rs.filter(x => x !== r).some(x => x.querySelector('.ear-p .unv')) }; });
    ok('분기 미확정(period_unverified): 줄마다 글자를 붙이지 않고 「발표 예정」 점선 밑줄 + 읽어 주는 글 · 해당 종목만', !!unv && unv.notes.length === 0 && unvU.u && unvU.title === '분기 미확정' && /분기 미확정/.test(unvU.aria) && !unvU.others && unv.pend === '발표 예정', JSON.stringify([unv, unvU]));
    ok('목록 아래 점선 안내는 한 줄 · 짧게(발표 예정 = 분기 미확정)', /^점선 밑줄: .*발표 예정 = 분기 미확정/.test(await T('#earList .ear-foot')) && (await p.evaluate(() => document.querySelectorAll('#earList .ear-foot').length)) === 1, await T('#earList .ear-foot'));
    ok('앞으로의 미국 줄에는 한국 날짜 · 시간 · 「시간 미정」을 붙이지 않음(글이 많아지지 않게)', r2.filter(r => /필러|미확정/.test(r.nm) || r.nm === '아날로그 디바이시스').every(r => r.pend === '발표 예정'), JSON.stringify(r2.slice(0, 6).map(r => r.pend)));

    ok('고른 날(11/24)의 7건이 모두 보임(5줄 제한 없음)', r2.length === 7 && r2.every(r => r.d === ''), r2.length + '건');
    ok('종목명: 서버 name이 코드뿐(ZJ)이면 코드, name_ko 있으면 name_ko', await p.evaluate(() => { const n = [...document.querySelectorAll('#earList .ear-nm')].map(x => x.textContent); return n.includes('ZJ') && n.includes('이름있는회사') && !n.includes('영문사전회사'); }));
    const ch = await p.evaluate(() => { const c = document.querySelector('#earList .ear-chip').getBoundingClientRect(), r = document.querySelector('#earList .ear-r').getBoundingClientRect(); return { chip: Math.round(c.height), row: Math.round(r.height), ow: document.documentElement.scrollWidth <= document.documentElement.clientWidth }; });
    ok('앱 종목 줄과 같은 높이 56(누르는 영역도 56) · 가로 넘침 없음', ch.chip === 56 && ch.row === 56 && ch.ow, JSON.stringify(ch));
    await p.waitForTimeout(900);   // 줄이 떠오르는 움직임이 끝난 뒤에 재기
    await p.evaluate(() => document.querySelector('#earList .ear-chip').scrollIntoView({ block: 'center' })); await p.waitForTimeout(200);
    const hit = await p.evaluate(() => { const c = document.querySelector('#earList .ear-chip'), r = c.getBoundingClientRect(); const x = r.left + 10, y = r.top + 50; const el = document.elementFromPoint(x, y); return !!el && (el === c || c.contains(el)); });
    ok('종목 줄 아래쪽 끝까지 눌림(줄 전체가 버튼)', hit);
    const ln = await p.evaluate(() => ({ r: getComputedStyle(document.querySelector('#earList .ear-r')).borderBottomWidth, last: getComputedStyle(document.querySelector('#earList .ear-r.last')).borderBottomWidth, b: getComputedStyle(document.querySelector('#earBlocks .ear-br')).borderBottomWidth }));
    ok('선 대신 간격: 일정 줄 · 분기 실적 줄 사이에 가는 선이 없음', ln.r === '0px' && ln.last === '0px' && ln.b === '0px', JSON.stringify(ln));
    const tone = await p.evaluate(() => { const b = document.querySelector('#earBoard .ear-tone button'), r = b.getBoundingClientRect(), a = getComputedStyle(b, '::after'); return { h: Math.round(r.height), pill: !!document.querySelector('#earBoard .ear-tone.xtab-row > .aq-tp-ind') }; });
    ok('서프라이즈 | 쇼크는 앱 Tab pill(.xtab-row · 높이 36 · 알약 표시자 있음)', tone.h === 36 && tone.pill, JSON.stringify(tone));
    await p.waitForTimeout(1500);   // 타일 숫자가 올라가는 움직임이 끝난 뒤
    const tiles = await p.evaluate(() => [...document.querySelectorAll('#earTiles .ear-tile')].map(x => ({ l: x.querySelector('.l').textContent, n: x.querySelector('.n').textContent, bars: x.querySelectorAll('.bars i').length, pr: x.getAttribute('aria-pressed') })));
    ok('요약 타일 3개(서프라이즈 · 쇼크 · 흑자전환): 이번 분기 개수가 블록과 같고 · 서프라이즈가 눌린 상태 · 막대 있음', tiles.length === 3 && tiles[0].l === '서프라이즈' && tiles[1].l === '쇼크' && tiles[2].l === '흑자전환' && tiles.every(x => /^\d/.test(x.n) && x.bars > 0 || /^-/.test(x.n)) && tiles[0].pr === 'true' && tiles[1].pr === 'false', JSON.stringify(tiles));
    const tnum = await p.evaluate(() => [...document.querySelectorAll('#earTiles .ear-tile .n b')].map(b => b.textContent.replace(/,/g, '')));
    const cnts = await p.evaluate(() => ['c-beat', 'c-miss', 'c-turn'].map(k => { const b = document.querySelector('#earBlocks [data-blk="' + k + '"] .cnt'); return b ? b.textContent.replace(/[^0-9]/g, '') : null; }));
    ok('타일 숫자 = 이번 분기 서프라이즈 블록의 개수(움직임이 끝나면 정확한 값)', tnum[0] === cnts[0], JSON.stringify([tnum, cnts]));
    await p.emulateMedia({ reducedMotion: 'no-preference' });
    const hb = await p.evaluate(() => { const r = document.querySelector('#earBlocks .ear-br'), a = getComputedStyle(r, '::before'); return { w: r.style.getPropertyValue('--w'), an: a.animationName, h: Math.round(r.getBoundingClientRect().height) }; });
    ok('분기 실적 줄: 뒤 막대 길이(--w) 있음 · 자라나는 움직임 · 줄 높이 56', parseFloat(hb.w) > 0 && parseFloat(hb.w) <= 1 && hb.an === 'earGrow' && hb.h === 56, JSON.stringify(hb));
    await p.emulateMedia({ reducedMotion: 'reduce' });
    // 오늘 줄에만 한국 날짜 · 시간: 시계를 미국 현지 11/24 새벽으로
    await p.clock.setFixedTime(new Date('2026-11-24T18:00:00+09:00')); await p.evaluate(() => { setMarket('KR'); setMarket('US'); }); await p.waitForTimeout(700);
    const tdy = (await rowsI()).filter(r => r.today);
    ok('오늘(미국 현지) 줄: 「4시간 후」 + 한국 날짜 · 시간 — 「4시간 후 한국 11/24 22:00」 · 시각 없는 줄은 「오늘 발표 시간 미정」', tdy.some(r => r.nm === '아날로그 디바이시스' && r.pend === '4시간 후 한국 11/24 22:00') && tdy.some(r => /필러/.test(r.nm) && r.pend === '오늘 발표 시간 미정'), JSON.stringify(tdy.slice(0, 4).map(r => [r.nm, r.pend])));
    await p.clock.setFixedTime(new Date('2026-11-22T12:00:00+09:00')); await p.evaluate(() => { setMarket('KR'); setMarket('US'); }); await p.waitForTimeout(500);

    // 날짜 스트립으로 날짜를 바꿔 가며 읽기
    const dayRows = async d => { await p.click('#earDays .ear-day[data-day="' + d + '"]'); await p.waitForTimeout(350); return rowsI(); };
    const r18 = await dayRows('2026-11-18'); const dh18 = await T('#earDayH');
    ok('수집 공백(11/17~22)은 달력 파일의 같은 분기 실적으로 채움: 11/18에 3건(상태 estimated와 무관 · 회계 분기가 달라도 시즌은 발표일로) · 이미 지난 날이라 「발표 대기」 · 한국 날짜 병기', r18.length === 3 && r18.some(r => /회계다른/.test(r.nm)) && r18.every(r => /수집공백|회계다른/.test(r.nm) && r.pend === '발표 대기') && /한국 11\/19/.test(dh18), JSON.stringify([r18.map(r => [r.nm, r.pend]), dh18]));
    const r20 = await dayRows('2026-11-20');
    const annAria = await p.evaluate(() => (document.querySelector('#earList .ear-p') || {}).getAttribute('aria-label'));
    ok('새 상태 announced_pending: 「발표됨 · 실제치 대기」로 따로 표시(예정 · 대기와 구분) — 읽어 주는 글도 함께', r20.length === 1 && r20[0].nm === '발표대기회사' && r20[0].pend === '발표됨 실제치 대기' && annAria === '발표됨, 실제치 대기', JSON.stringify([r20, annAria]));
    const r24 = await dayRows('2026-11-24'), r25 = await dayRows('2026-11-25'), r26 = await dayRows('2026-11-26'), r27 = await dayRows('2026-11-27');
    r2 = r24.concat(r25, r26, r27);


    ok('날짜별 줄 수: 11/24 7 · 11/25 3 · 11/26 2 · 11/27 9 = 분기 파일 21건', r24.length === 7 && r25.length === 3 && r26.length === 2 && r27.length === 9, [r24, r25, r26, r27].map(r => r.length).join(' '));
    const by = n => r2.find(r => r.nm === n) || {};
    ok('발표 완료 줄: 오른쪽 EPS + 컨센대비(상회 초록 · 하회 빨강 · 컨센 없으면 「-」) · 매출은 이름 아래 작은 줄', JSON.stringify(by('비트회사').v) === JSON.stringify(['1.10', '+10.0%']) && by('비트회사').sub === '매출 244억' && by('비트회사').vc === 'up' && by('미스회사').v[1] === '−5.2%' && by('미스회사').vc === 'dn' && JSON.stringify(by('언노운회사').v) === JSON.stringify(['4.56', '-']) && by('언노운회사').sub === '매출 1,127억', JSON.stringify([by('비트회사'), by('미스회사'), by('언노운회사')]));
    ok('같은 숫자로: 공급자 EPS 1.10(= 계산에 쓴 실제값)을 보여줌', by('비트회사').v[0] === '1.10');
    ok('발표문 기준값은 별표(*) + 읽어 주는 글 「발표문 인용 기준」', by('별표회사').v[1] === '+100%*' && /발표문 인용 기준/.test(by('별표회사').va), JSON.stringify(by('별표회사')));
    ok('공시 접수일(sec_filing_date)은 날짜에 점선 밑줄', by('접수일회사').filed === true && by('비트회사').filed === false, JSON.stringify([by('접수일회사').filed, by('비트회사').filed]));
    ok('정정 공시(status revised)는 발표 완료 숫자 + 「정정 공시」 딱지', by('정정회사').notes.includes('정정 공시') && by('정정회사').v.length === 2, JSON.stringify(by('정정회사')));
    ok('날짜 없던 내 종목(MYTBD)은 요일로 계산한 날짜(11/26 목)에', r2.some(r => r.nm === '내날짜없는회사') && r2.find(r => r.nm === '내날짜없는회사').my === true);
    await p.click('#earDays .ear-day[data-day="2026-11-24"]'); await p.waitForTimeout(300);
    ok('다시 11/24를 누르면 그 날 7건으로 돌아옴(알약이 11/24에)', (await rowsI()).length === 7 && /^11\/24 화/.test(await T('#earDayH')) && await p.evaluate(() => document.querySelector('#earDays .ear-day.active').dataset.day === '2026-11-24'));
    await p.evaluate(() => document.getElementById('earJl').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300);
    const jl0 = await p.evaluate(() => { const e = document.getElementById('earJl'); return { cls: !!e && e.classList.contains('aqj'), role: e && e.getAttribute('role'), min: e && e.getAttribute('aria-valuemin'), max: e && e.getAttribute('aria-valuemax'), now: e && e.getAttribute('aria-valuenow'), tl: [...document.querySelectorAll('#earJl .aqj-tl')].map(x => x.textContent), h: e && Math.round(e.getBoundingClientRect().height), strip: !document.getElementById('earDays').hidden, goo: !!document.querySelector('#earJl .aqj-goo'), th: !!document.querySelector('#earJl .aqj-th') && !!document.querySelector('#earJl .aqj-b') }; });
    ok('젤리 슬라이더(공용 aqJelly · 섹터동향 날짜별 σ와 같은 부품): 날짜 스트립은 그대로 두고 그 아래에 · 8칸(0~7) · 지금 11/24 = 4 · 양 끝 날짜 표시(11/18 · 11/27) · 높이 84 · 손잡이 + 방울(goo)', jl0.cls && jl0.role === 'slider' && jl0.min === '0' && jl0.max === '7' && jl0.now === '4' && JSON.stringify(jl0.tl) === JSON.stringify(['11/18', '11/27']) && jl0.h === 84 && jl0.strip && jl0.goo && jl0.th, JSON.stringify(jl0));
    await p.focus('#earJl'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(500);
    const jk = await p.evaluate(() => ({ day: document.querySelector('#earDays .ear-day.active').dataset.day, now: document.getElementById('earJl').getAttribute('aria-valuenow'), rows: document.querySelectorAll('#earList .ear-r').length, txt: document.getElementById('earJl').getAttribute('aria-valuetext') }));
    ok('젤리 키보드 →: 다음 날(11/25)로 — 스트립 · 목록(3건) · 손잡이 값이 함께', jk.day === '2026-11-25' && jk.now === '5' && jk.rows === 3 && jk.txt === '11/25', JSON.stringify(jk));
    const jb = await (await p.$('#earJl')).boundingBox();
    await p.mouse.move(jb.x + 20, jb.y + 60); await p.mouse.down(); await p.mouse.move(jb.x + jb.width / 2, jb.y + 60, { steps: 6 }); await p.mouse.move(jb.x + jb.width + 40, jb.y + 60, { steps: 6 }); await p.waitForTimeout(250);
    const jdrag = await p.evaluate(() => ({ drag: document.getElementById('earJl').classList.contains('drag'), lab: Number(getComputedStyle(document.querySelector('#earJl .aqj-lab')).opacity) }));
    await p.mouse.up(); await p.waitForTimeout(800);
    const jr = await p.evaluate(() => ({ day: document.querySelector('#earDays .ear-day.active').dataset.day, now: document.getElementById('earJl').getAttribute('aria-valuenow'), rows: document.querySelectorAll('#earList .ear-r').length, drag: document.getElementById('earJl').classList.contains('drag') }));
    ok('젤리 끌기: 누르면 방울이 위로 솟고(날짜 글자) · 오른쪽 끝까지 끌고 놓으면 마지막 날(11/27 · 9건)이 골라지고 스트립도 따라감', jdrag.drag && jr.day === '2026-11-27' && jr.now === '7' && jr.rows === 9 && !jr.drag, JSON.stringify([jdrag, jr]));
    await p.mouse.move(jb.x + jb.width - 20, jb.y + 60); await p.mouse.down(); await p.mouse.move(jb.x - 40, jb.y + 60, { steps: 10 }); await p.mouse.up(); await p.waitForTimeout(800);
    const jl2 = await p.evaluate(() => ({ day: document.querySelector('#earDays .ear-day.active').dataset.day, rows: document.querySelectorAll('#earList .ear-r').length }));
    ok('왼쪽 끝까지 끌고 놓으면 첫 날(11/18 · 수집 공백 채움 3건)', jl2.day === '2026-11-18' && jl2.rows === 3, JSON.stringify(jl2));
    await p.evaluate(() => document.querySelector('#earDays .ear-day[data-day="2026-11-24"]').click()); await p.waitForTimeout(700);
    ok('스트립의 날짜를 누르면 젤리 손잡이가 그 날짜로 따라감(11/24 = 4)', await p.evaluate(() => document.getElementById('earJl').getAttribute('aria-valuenow') === '4'));

    // 검색
    await p.click('#earSearchBtn'); await p.waitForTimeout(700);
    const so1 = await p.evaluate(() => ({ open: document.getElementById('earH').classList.contains('open'), w: Math.round(document.getElementById('earSearchBox').getBoundingClientRect().width), foc: document.activeElement && document.activeElement.id }));
    ok('종목 찾기: 돋보기 원을 누르면 가로로 늘어나 입력칸이 되고 바로 입력할 수 있음', so1.open && so1.w > 250 && so1.foc === 'earSearch', JSON.stringify(so1));
    await p.fill('#earSearch', '비트'); await p.waitForTimeout(250); r2 = await rowsI();
    ok('종목 찾기: 이름이 맞는 종목만(전체 날짜에서 찾음) · 날짜 스트립은 숨고 「검색 결과 1건」', r2.length === 1 && r2[0].nm === '비트회사' && await p.evaluate(() => document.getElementById('earDays').hidden) && (await T('#earSr')) === '검색 결과 1건' && await p.evaluate(() => document.getElementById('earJlw').hidden), JSON.stringify(r2.map(r => r.nm)));
    await p.fill('#earSearch', '없는이름zz'); await p.waitForTimeout(250);
    ok('종목 찾기: 없으면 「찾는 종목이 없어요.」', /찾는 종목이 없어요/.test(await T('#earList')));
    await p.click('#earSearchX'); await p.waitForTimeout(700);
    const so2 = await p.evaluate(() => ({ open: document.getElementById('earH').classList.contains('open'), w: Math.round(document.getElementById('earSearchBox').getBoundingClientRect().width), v: document.getElementById('earSearch').value, days: !document.getElementById('earDays').hidden, jl: !document.getElementById('earJlw').hidden }));
    ok('찾기 닫기(×): 입력이 비워지고 다시 돋보기 원으로 줄어들며 날짜 스트립이 돌아옴', !so2.open && so2.w === 40 && so2.v === '' && so2.days && so2.jl, JSON.stringify(so2));

    // 분기 실적 — 미국
    let bs = await blks();
    ok('분기 실적 블록 4개(지난 분기 · 이번 분기 서프라이즈 · 지난 분기 · 이번 분기 흑자전환)', bs.length === 4 && /^지난 분기 서프라이즈 2개 2026년 2분기/.test(bs[0].h) && /^이번 분기 서프라이즈 2개 2026년 3분기/.test(bs[1].h) && /^지난 분기 흑자전환 1개/.test(bs[2].h) && /^이번 분기 흑자전환 2개/.test(bs[3].h), JSON.stringify(bs.map(b => b.h)));
    ok('서프라이즈 줄: EPS 실제 + 굵은 예상 대비 — 큰 순서(+100%* → +10.0%)', JSON.stringify(bk(bs, 'c-beat').rows.map(r => [r.nm, r.a, r.b])) === JSON.stringify([['별표회사', '2.00', '+100%*'], ['비트회사', '1.10', '+10.0%']]), JSON.stringify(bk(bs, 'c-beat').rows));
    ok('흑자전환: 이전 < 0 < 이번만(0→양수 · 전년 비교 · 기준 없음은 제외) — 개선 폭 큰 순서', JSON.stringify(bk(bs, 'c-turn').rows.map(r => [r.nm, r.a, r.b])) === JSON.stringify([['턴어라운드1', '−3억 →', '5억'], ['턴어라운드2', '−1억 →', '2억']]), JSON.stringify(bk(bs, 'c-turn').rows));
    ok('컬럼 머리: 「EPS · 예상 대비」 · 「2분기 실적 → 3분기 실적」 · 「1분기 실적 → 2분기 실적」 · 흑자전환에만 ⓘ', bk(bs, 'c-beat').colh === 'EPS · 예상 대비' && bk(bs, 'c-turn').colh === '2분기 실적 → 3분기 실적' && bk(bs, 'p-turn').colh === '1분기 실적 → 2분기 실적' && bk(bs, 'c-turn').tip && !bk(bs, 'c-beat').tip);
    ok('별표 설명은 짧게 한 줄(* 발표문 인용 기준)이 블록 아래에', /^\* 발표문 인용 기준$/.test(await T('#earBlocks .ear-foot')), await T('#earBlocks .ear-foot'));
    await p.click('#earBoard .ear-tone button[data-tone="miss"]'); await p.waitForTimeout(250); bs = await blks();
    ok('쇼크로 바꾸면 앞 두 블록만 바뀜(이번 분기 1개 · 지난 분기 「해당 종목이 없어요」)', /^지난 분기 쇼크 0개/.test(bs[0].h) && bk(bs, 'p-miss').empty === '해당 종목이 없어요.' && /^이번 분기 쇼크 1개/.test(bs[1].h) && bk(bs, 'c-miss').rows[0].b === '−5.2%' && bk(bs, 'c-miss').rows[0].cls === 'dn' && /흑자전환 2개/.test(bs[3].h), JSON.stringify(bs.map(b => b.h + ' ' + b.empty)));
    await p.click('#earBoard .ear-tone button[data-tone="beat"]'); await p.waitForTimeout(200);
    // 분기 이동
    await p.click('#earPrevQ'); await p.waitForTimeout(300); bs = await blks();
    const q2 = { title: await T('#earTitle'), q: await p.evaluate(() => [document.getElementById('earPrevQ').disabled, document.getElementById('earNextQ').disabled]) };
    ok('분기 이동: 2026년 2분기(이전 분기 막힘 · 다음 분기 열림)', q2.title === '2026년 2분기 실적' && q2.q[0] === true && q2.q[1] === false, JSON.stringify(q2));
    ok('그 앞 분기 파일이 없으면 지난 분기 블록은 「이전 분기 자료가 없어요.」', bk(bs, 'p-beat').empty === '이전 분기 자료가 없어요.' && /—/.test(bk(bs, 'p-beat').cnt) && /^이번 분기 서프라이즈 2개 2026년 2분기/.test(bs[1].h), JSON.stringify(bs.map(b => b.h + ' ' + b.empty)));
    ok('분기를 옮기면 젤리 슬라이더도 그 분기의 날짜 수로 다시 만들어짐(2분기 · 10칸 넘음)', await p.evaluate(() => Number(document.getElementById('earJl').getAttribute('aria-valuemax')) > 10));
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(600);
    const pg = await p.evaluate(() => { const r = document.getElementById('earPager').getBoundingClientRect(), b = document.getElementById('earPrevQ').getBoundingClientRect(), re = document.getElementById('earReel'); return { h: Math.round(r.height), btn: Math.round(b.width) + 'x' + Math.round(b.height), role: re.getAttribute('role'), now: !document.getElementById('earNow').hidden, outs: re.querySelectorAll('.ear-lbl.out').length, ow: document.documentElement.scrollWidth <= document.documentElement.clientWidth }; });
    ok('분기 이동 알약(MonthPager): 알약 안 ‹ 글자 › · 둥근 단추 40x40 · spinbutton · 이번 분기가 아니면 「이번 분기」 단추 · 글자 교체가 끝나면 나가는 글자는 치워짐', pg.h === 52 && pg.btn === '40x40' && pg.role === 'spinbutton' && pg.now && pg.outs === 0 && pg.ow, JSON.stringify(pg));
    await p.waitForTimeout(100);
    await p.click('#earNow'); await p.waitForTimeout(700);
    const nw = await p.evaluate(() => ({ title: document.getElementById('earTitle').textContent, now: document.getElementById('earNow').hidden, next: document.getElementById('earNextQ').disabled }));
    ok('「이번 분기」를 누르면 가장 최근 분기로 돌아가고 단추는 사라짐', nw.title === '2026년 3분기 실적' && nw.now && nw.next, JSON.stringify(nw));
    await p.focus('#earReel'); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(700);
    const kb = await p.evaluate(() => document.getElementById('earTitle').textContent);
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(700);
    const kb2 = await p.evaluate(() => document.getElementById('earTitle').textContent);
    ok('키보드: ← 이전 분기 · → 다음 분기', kb === '2026년 2분기 실적' && kb2 === '2026년 3분기 실적', kb + ' / ' + kb2);
    await p.emulateMedia({ reducedMotion: 'no-preference' });
    const mid = await p.evaluate(() => { document.getElementById('earPrevQ').click(); const re = document.getElementById('earReel'); return { outs: re.querySelectorAll('.ear-lbl.out').length, an: getComputedStyle(document.getElementById('earTitle')).animationName }; });
    ok('분기를 바꾸는 순간: 나가는 글자 + 들어오는 글자가 함께 옆으로 밀림(earIn · earOut)', mid.outs === 1 && /earIn-prev/.test(mid.an), JSON.stringify(mid));
    await p.waitForTimeout(700); await p.click('#earNextQ'); await p.waitForTimeout(700);
    await p.emulateMedia({ reducedMotion: 'reduce' });
    /* ───── 상단 미니 분기 알약 ───── */
    await p.evaluate(() => window.scrollTo(0, 1200)); await p.waitForTimeout(600);
    const mn = await p.evaluate(() => { const m = document.getElementById('earMini'), b = m.querySelectorAll('button'); return { on: m.classList.contains('on'), l: document.getElementById('earMiniL').textContent, title: document.getElementById('earTitle').textContent, top: Math.round(m.getBoundingClientRect().top), pos: getComputedStyle(m).position, prev: b[0].disabled, next: b[1].disabled, col: document.documentElement.classList.contains('aq-collapsing') }; });
    // v9.44: 스크롤해 머리글이 접히면(html.aq-collapsing) 알약은 접힌 머리글 아래(위에서 66px)로 내려옴 · 안 접혔으면 맨 위(8px)
    ok('미니 알약: 큰 알약이 화면 위로 지나가면 상단에 작게 따라옴(고정 · 접힌 머리글 아래 · 같은 분기 글자 · 최근 분기라 다음은 막힘)', mn.on && mn.pos === 'fixed' && (mn.col ? mn.top >= 58 && mn.top <= 80 : mn.top >= 0 && mn.top < 20) && mn.l === mn.title && !mn.prev && mn.next, JSON.stringify(mn));
    await p.click('#earMini button[data-step="-1"]'); await p.waitForTimeout(500);
    const mn2 = await p.evaluate(() => ({ title: document.getElementById('earTitle').textContent, l: document.getElementById('earMiniL').textContent, prev: document.getElementById('earMini').querySelectorAll('button')[0].disabled }));
    ok('미니 알약의 ‹ 로 이전 분기(2026년 2분기) · 글자 · 막힘이 같이 바뀜', mn2.title === '2026년 2분기 실적' && mn2.l === mn2.title && mn2.prev, JSON.stringify(mn2));
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(500);
    ok('맨 위로 올라오면 미니 알약은 사라짐', await p.evaluate(() => !document.getElementById('earMini').classList.contains('on')));
    await p.click('#earNow'); await p.waitForTimeout(500);

    /* ───── 움직임(움직임 줄이기 해제) ───── */
    await p.emulateMedia({ reducedMotion: 'no-preference' });
    await p.evaluate(() => { setScheduleSubtab('cal'); }); await p.waitForTimeout(300);
    await p.evaluate(() => { setScheduleSubtab('earn'); window.scrollTo(0, 0); }); await p.waitForTimeout(170);
    const tm = await p.evaluate(() => { const ts = [...document.querySelectorAll('#earTiles .ear-tile')]; return { op: ts.map(x => x.style.opacity), sc: [...ts[0].querySelectorAll('.bars i')].map(i => i.style.transform), cu: [...document.querySelectorAll('#earBlocks .ear-br .ear-bv b')].slice(0, 2).map(b => b.textContent) }; });
    await p.waitForTimeout(2600);
    const te = await p.evaluate(() => { const ts = [...document.querySelectorAll('#earTiles .ear-tile')]; return { op: ts.map(x => x.style.opacity + '|' + x.style.transform), n: ts.map(x => x.querySelector('.n b').textContent), bars: ts.map(x => [...x.querySelectorAll('.bars i')].map(i => i.style.transform).join('')), cu: [...document.querySelectorAll('#earBlocks .ear-br .ear-bv b')].slice(0, 2).map(b => b.textContent) }; });
    ok('타일: 탭에 들어올 때마다 아래에서 올라오고 막대가 하나씩 솟음 — 도중엔 덜 올라온 상태 · 끝나면 스타일이 치워지고 숫자가 최종값(서프라이즈 2 · 쇼크 1 · 흑자전환 2)', tm.op.some(o => o !== '' && parseFloat(o) < 1) && tm.sc.some(x => /scaleY\(/.test(x)) && te.op.every(o => o === '|') && te.bars.every(b => b === '') && JSON.stringify(te.n) === JSON.stringify(['2개', '1개', '2개'].map(x => x.replace('개', ''))), JSON.stringify([tm, te]));
    ok('분기 실적 줄의 숫자가 0에서 올라와 최종값이 됨(도중 값 ≠ 최종 값)', tm.cu[0] !== te.cu[0] && /^[+−]\d/.test(te.cu[0]), JSON.stringify([tm.cu, te.cu]));
    await p.click('#earBoard .ear-tone button[data-tone="miss"]'); await p.waitForTimeout(60);
    const ex = await p.evaluate(() => [...document.querySelectorAll('#earBlocks .ear-br')].filter(r => r.getAnimations().length > 0).length);
    await p.waitForTimeout(1200);
    ok('서프라이즈 → 쇼크: 줄이 아래로 빠지는 움직임이 먼저 돌고 · 뒤에 쇼크 블록으로 바뀜', ex > 0 && /^이번 분기 쇼크/.test((await blks())[1].h), ex + ' / ' + (await blks())[1].h);
    await p.click('#earBoard .ear-tone button[data-tone="beat"]'); await p.waitForTimeout(1200);
    await p.click('#earPrevQ'); await p.waitForTimeout(60);
    const qa = await p.evaluate(() => ['earTiles', 'earBlocks', 'earList'].map(id => document.getElementById(id).getAnimations().length));
    await p.waitForTimeout(1200);
    const qt = await p.evaluate(() => document.getElementById('earTitle').textContent);
    ok('분기 이동: 타일 · 분기 실적 · 일정이 함께 옛 내용은 빠지고 새 내용이 들어오는 움직임 · 글자는 바로 바뀜', qa.every(n => n > 0) && qt === '2026년 2분기 실적', JSON.stringify([qa, qt]));
    await p.click('#earNow'); await p.waitForTimeout(1200);
    await p.click('#earDays .ear-day[data-day="2026-11-25"]'); await p.waitForTimeout(60);
    const dsw = await p.evaluate(() => document.getElementById('earList').getAnimations().length);
    await p.waitForTimeout(600);
    ok('날짜를 바꾸면 줄 목록이 가는 방향으로 밀려 들어옴', dsw > 0 && (await rowsI()).length === 3, dsw + ' / ' + (await rowsI()).length);
    await p.click('#earDays .ear-day[data-day="2026-11-24"]'); await p.waitForTimeout(600);
    await p.emulateMedia({ reducedMotion: 'reduce' });
    // 한국
    await p.evaluate(() => setMarket('KR')); await p.waitForTimeout(500); bs = await blks(); r2 = await rowsI();
    const kr = { colh: await T('#earColh'), mk: await p.evaluate(() => [...new Set([...document.querySelectorAll('#earList .ear-chip')].map(c => c.dataset.mk))]) };
    ok('앱 시장 KR: 일정 · 컬럼 머리가 한국만(영업이익) · 설명 없음', kr.colh === '영업이익 · 컨센 대비' && kr.mk.length === 1 && kr.mk[0] === 'KR' && !(await p.evaluate(() => document.getElementById('earDesc'))), JSON.stringify(kr));
    const k = n => r2.find(r => r.nm === n) || {};
    ok('한국 줄: 오른쪽 영업이익 + 컨센대비 · 매출(조 · 억)은 작은 줄 · 매출이 없으면 종목 코드', JSON.stringify(k('한화오션').v) === JSON.stringify(['4,857억', '+21.4%']) && k('한화오션').sub === '매출 3.4조' && k('한화오션').vc === 'up' && JSON.stringify(k('신한지주').v) === JSON.stringify(['1.2조', '-']) && !/^매출/.test(k('신한지주').sub), JSON.stringify([k('한화오션'), k('신한지주')]));
    ok('한국 날짜: 잠정실적 공시일(dart_preliminary_date)은 표시 없이 · 정식 보고서 접수일(dart_filing_date)은 점선 밑줄', k('잠정회사').filed === false && k('접수회사').filed === true, JSON.stringify([k('잠정회사').filed, k('접수회사').filed]));
    ok('한국 모드: 줄마다 「한국」 딱지를 달지 않음(시장은 앱 토글 하나로만 구분)', !(await p.evaluate(() => /한국/.test([...document.querySelectorAll('#earList .ear-chip')].map(c => c.textContent).join('')))));
    ok('한국 블록: 예상 대비는 영업이익 기준(이번 분기 1개) · 지난 분기는 비교 자료 없음 → 「비교 자료가 아직 없어요.」', /^이번 분기 서프라이즈 1개/.test(bs[1].h) && bk(bs, 'c-beat').colh === '영업이익 · 예상 대비' && bk(bs, 'c-beat').rows[0].a === '4,857억' && bk(bs, 'p-beat').empty === '비교 자료가 아직 없어요.', JSON.stringify(bs.map(b => b.h + ' ' + b.empty)));
    ok('한국 흑자전환: 지난 분기 1개(영업이익 KRW) · 이번 분기 1개(한화오션 −10억 → 4,857억)', /흑자전환 1개/.test(bs[2].h) && bk(bs, 'p-turn').rows[0].b === '50억' && bk(bs, 'c-turn').rows[0].a === '−10억 →' && bk(bs, 'c-turn').rows[0].b === '4,857억', JSON.stringify(bs.map(b => b.h)));
    // 관리자 전용 검증 자료(KR_EARNINGS_REVIEW): 공개 쌍이 없는 한국 종목에만 겹쳐 씀 · 공개 쌍이 있으면 공개가 이김
    await p.evaluate(() => {
      const row = (quarter, tk, o) => ({ quarter, instrument_id: 'KR:' + tk, market: 'KR', ticker: tk, metrics: { operating_income: Object.assign({ unit: 'KRW' }, o) } });
      window.__pvRows = [
        row('2026q3', '055550', { actual: 1234500000000, expected: 1000000000000, surprise_pct: 23.46, estimate_as_of: '2026-11-10' }),
        row('2026q3', '042660', { actual: 485689713072, expected: 1, surprise_pct: 99999, estimate_as_of: '2026-11-01' }),
        row('2026q2', 'K1', { actual: 5e9, expected: 4e9, surprise_pct: 25, expected_kind: 'announcement_quoted' })
      ];
      window.__pvCalls = []; AqSch._priv.reset(); AqSch.marketChanged();
    });
    await p.waitForTimeout(900); bs = await blks(); r2 = await rowsI();
    const pvc = await p.evaluate(() => window.__pvCalls.slice());
    ok('관리자 + 한국: userDataGet으로 KR_EARNINGS_REVIEW(검토 · 코덱스 0466b43 연결 유지) · KR_EARNINGS_TIMING(발표 시점) · EARNINGS_FORECAST(예상)를 한 번씩 부름(미국 종류는 부르지 않음)', JSON.stringify(pvc.slice().sort()) === JSON.stringify(['EARNINGS_FORECAST', 'KR_EARNINGS_REVIEW', 'KR_EARNINGS_TIMING']), JSON.stringify(pvc));
    ok('겹쳐 쓰기: 이번 분기 서프라이즈 2개 — 신한지주(검증 자료 +23.5%, 점선 밑줄)가 앞 · 한화오션은 공개 쌍(+21.4%)이 이김', /^이번 분기 서프라이즈 2개/.test(bs[1].h) && JSON.stringify(bk(bs, 'c-beat').rows.map(r => [r.nm, r.b, /\bpv\b/.test(r.cls)])) === JSON.stringify([['신한지주', '+23.5%', true], ['한화오션', '+21.4%', false]]), JSON.stringify(bk(bs, 'c-beat').rows));
    ok('발표문 기준(expected_kind)은 별표 · 지난 분기 서프라이즈 1개(지난한국턴 +25.0%*)', /^지난 분기 서프라이즈 1개/.test(bs[0].h) && bk(bs, 'p-beat').rows[0].b === '+25.0%*' && /pv/.test(bk(bs, 'p-beat').rows[0].cls), JSON.stringify(bk(bs, 'p-beat').rows));
    const sh = r2.find(r => r.nm === '신한지주') || { v: [], vc: '' }, hw = r2.find(r => r.nm === '한화오션') || { v: [], vc: '' };
    ok('일정 줄에도: 신한지주 영업이익 컨센대비 +23.5%(점선 밑줄) · 공개 쌍 한화오션은 그대로', sh.v[1] === '+23.5%' && /pv/.test(sh.vc) && !/pv/.test(hw.vc), JSON.stringify([sh, hw]));
    ok('점선 안내: 「숫자 = 관리자 전용 자료」(블록 · 일정 둘 다) + 별표 설명은 짧게', /관리자 전용 자료/.test(await T('#earBlocks')) && /관리자 전용 자료/.test(await T('#earList')) && /발표문 인용 기준/.test(await T('#earBlocks')));
    await p.evaluate(() => { document.body.setAttribute('data-role', 'guest'); window.dispatchEvent(new Event('aq:logout')); }); await p.waitForTimeout(500);
    const lo = await p.evaluate(() => ({ pv: document.querySelectorAll('#earBody .pv').length, c: [...document.querySelectorAll('#earBlocks .ear-blk')][1].querySelector('.cnt').textContent }));
    ok('로그아웃(aq:logout) 하면 검증 자료를 비우고 공개 데이터만(이번 분기 서프라이즈 1개)', lo.pv === 0 && lo.c === '1개', JSON.stringify(lo));
    await p.evaluate(() => { document.body.setAttribute('data-role', 'admin'); window.dispatchEvent(new Event('aq:login')); }); await p.waitForTimeout(900);
    ok('다시 로그인(aq:login)하면 다시 읽어서 채움(이번 분기 서프라이즈 2개)', /이번 분기 서프라이즈 2개/.test((await blks())[1].h), (await blks())[1].h);
    const pvu = await p.evaluate(() => {
      const ev = (act, local) => ({ q: '2026q3', mk: 'KR', raw: { instrument_id: 'KR:X', local_date: local || '2026-11-25', metrics: { operating_income: { actual: act } } } });
      const t = (o, e) => { AqSch._priv.set(new Map([['2026q3|KR:X', { quarter: '2026q3', instrument_id: 'KR:X', metrics: { operating_income: Object.assign({ unit: 'KRW', actual: 100, expected: 80, surprise_pct: 25, estimate_as_of: '2026-11-01' }, o) } }]])); return AqSch._priv.pair(e || ev(100)); };
      const q = r => r && { quoted: r.quoted, pct: r.pct };
      return { dated: q(t({})), after: q(t({ estimate_as_of: '2026-11-26' })), calendar: t({ expected_kind: 'calendar_unnamed' }), untimed: t({ expected_kind: 'untimed' }), nodate: t({ estimate_as_of: '' }), mismatch: t({}, ev(200)), usd: t({ unit: 'USD' }), zero: t({ expected: 0 }), nopct: t({ surprise_pct: null }), consensus: q(t({ expected_kind: 'consensus_dated', estimate_as_of: '' })) };
    });
    ok('검증 자료 규칙: 기록일<발표일=발표 전(표시 없음) · 발표일 이후=별표 · 집계기관 미명시 · 기록 시점 미확인 · 실제값 불일치 · 단위 다름 · 예상 0 · 비율 없음은 쓰지 않음', !!pvu.dated && pvu.dated.quoted === false && !!pvu.after && pvu.after.quoted === true && pvu.calendar === null && pvu.untimed === null && pvu.nodate === null && pvu.mismatch === null && pvu.usd === null && pvu.zero === null && pvu.nopct === null && !!pvu.consensus && pvu.consensus.quoted === false, JSON.stringify(pvu));
    // 한국 발표 시점(KR_EARNINGS_TIMING): before = 발표 전 컨센서스 · after = 발표문 기준(별표) · 같은 날 · 공시 없음 · 미확인은 쓰지 않음 · 기록이 없으면 예상치 기록일로
    const pt = await p.evaluate(() => {
      const ev = { q: '2026q3', mk: 'KR', raw: { instrument_id: 'KR:X', local_date: '2026-11-25', metrics: { operating_income: { actual: 100 } } } };
      AqSch._priv.set(new Map([['2026q3|KR:X', { quarter: '2026q3', instrument_id: 'KR:X', metrics: { operating_income: { unit: 'KRW', actual: 100, expected: 80, surprise_pct: 25, estimate_as_of: '2026-11-01' } } }]]));
      const g = tm => { AqSch._priv.setType('KR_EARNINGS_TIMING', tm ? new Map([['2026q3|KR:X', { quarter: '2026q3', instrument_id: 'KR:X', timing: tm }]]) : new Map()); const r = AqSch._priv.pair(ev); return r && { quoted: r.quoted }; };
      return { before: g('before'), after: g('after'), same: g('same_day'), nopre: g('no_preliminary'), unv: g('unverified'), none: g('') };
    });
    ok('한국 발표 시점: before = 발표 전 컨센서스(표시 없음) · after = 발표문 기준(별표) · 같은 날 · 공시 없음 · 미확인은 쓰지 않음 · 기록이 없으면 기록일 비교로', pt.before && pt.before.quoted === false && pt.after && pt.after.quoted === true && pt.same === null && pt.nopre === null && pt.unv === null && pt.none && pt.none.quoted === false, JSON.stringify(pt));
    // 미국 쌍(US_EARNINGS_PAIRS) 규칙
    const pu = await p.evaluate(() => {
      const ev = a => ({ q: '2026q3', mk: 'US', raw: { instrument_id: 'US:X', metrics: { eps: { actual: a } } } });
      const g = (o, e) => { AqSch._priv.setType('US_EARNINGS_PAIRS', new Map([['2026q3|US:X', Object.assign({ quarter: '2026q3', instrument_id: 'US:X', unit: 'USD/share', actual: 1, expected: 0.8, surprise_pct: 25, basis: 'matches_public', public_actual_differs: false }, o)]])); return AqSch._priv.pair(e || ev(1)); };
      return { mp: g({}), mism: g({}, ev(2)), adj: g({ basis: 'provider_adjusted', public_actual_differs: true, actual: 1.4 }), adjNo: g({ basis: 'provider_adjusted' }), zero: g({ expected: 0 }), nopct: g({ surprise_pct: null }), unit: g({ unit: 'USD' }), other: g({ basis: 'x' }) };
    });
    ok('미국 쌍 규칙: matches_public(공개 실제와 같을 때만) · provider_adjusted(public_actual_differs true일 때만 · 그 출처의 실제값 그대로 · 조정 표시) · 예상 0 · 대비율 없음 · 단위 다름 · 모르는 basis는 쓰지 않음', pu.mp && pu.mp.adj === false && pu.mism === null && pu.adj && pu.adj.adj === true && pu.adj.actual === 1.4 && pu.adjNo === null && pu.zero === null && pu.nopct === null && pu.unit === null && pu.other === null, JSON.stringify(pu));
    // 관리자 + 미국: 화면에서
    await p.evaluate(() => {
      const row = (tk, o) => Object.assign({ quarter: '2026q3', instrument_id: 'US:' + tk, unit: 'USD/share', source: 'X', observed_at: '2026-11-25T00:00:00Z', release_date: '2026-11-25' }, o);
      window.__pvRowsBy = {
        US_EARNINGS_PAIRS: [
          row('UNK', { actual: 4.56, expected: 4, surprise_pct: 14, basis: 'matches_public', public_actual_differs: false }),
          row('MYTBD', { actual: 2.31, expected: 2, surprise_pct: 15.5, basis: 'provider_adjusted', public_actual_differs: true }),
          row('OTHTBD', { actual: 1.2, expected: 1, surprise_pct: 20, basis: 'provider_adjusted', public_actual_differs: false })
        ],
        EARNINGS_FORECAST: [
          { quarter: '2026q3', instrument_id: 'US:ADI', market: 'US', metric: 'eps', unit: 'USD/share', estimates: [{ expected: 3.88, source: 'A' }, { expected: 3.8, source: 'B' }] },
          { quarter: '2026q3', instrument_id: 'US:UNVER', market: 'US', metric: 'eps', unit: 'USD/share', estimates: [{ expected: 1.5, source: 'A' }] }
        ]
      };
      window.__pvCalls = []; AqSch._priv.reset(); setMarket('US'); AqSch.marketChanged();
    });
    await p.waitForTimeout(1000);
    const usCalls = await p.evaluate(() => window.__pvCalls.slice().sort());
    const f24 = await rowsI();
    const fa = f24.find(r => r.nm === '아날로그 디바이시스') || {}, fu = f24.find(r => r.nm === '미확정회사') || {}, fz = f24.find(r => r.nm === 'ZJ') || {};
    ok('관리자 + 미국: userDataGet으로 US_EARNINGS_PAIRS · EARNINGS_FORECAST를 한 번씩 부름(한국 종류는 부르지 않음)', JSON.stringify(usCalls) === JSON.stringify(['EARNINGS_FORECAST', 'US_EARNINGS_PAIRS']), JSON.stringify(usCalls));
    ok('발표 전 줄의 예상(EARNINGS_FORECAST): 이름 아래 「예상 3.88 (2곳)」 — 출처가 다르면 따로(곳 수) · 하나면 「예상 1.50」 · 자료 없는 줄은 코드 그대로', fa.sub === 'ADI · 예상 3.88 (2곳)' && fu.sub === 'UNVER · 예상 1.50' && fz.sub === 'ZJ', JSON.stringify([fa.sub, fu.sub, fz.sub]));
    ok('예상 값에는 출처별 값이 담긴 설명(점선 밑줄 · 관리자 전용)', await p.evaluate(() => { const s = [...document.querySelectorAll('#earList .ear-sub .pv')].map(x => x.title); return s.length === 2 && /A 3\.88 \/ B 3\.80/.test(s[0]); }));
    const u25 = await dayRows('2026-11-25'), u26 = await dayRows('2026-11-26');
    const unk = u25.find(r => r.nm === '언노운회사') || { v: [], vc: '' }, myt = u26.find(r => r.nm === '내날짜없는회사') || { v: [], vc: '' }, oth = u26.find(r => r.nm === '남날짜없는회사') || { v: [] };
    ok('미국 쌍(matches_public): 언노운회사 +14.0%(점선 밑줄 · 조정 표시 없음) · provider_adjusted: 내날짜없는회사 EPS 2.31 · +15.5% · 이름 아래 「조정 EPS」 · 읽어 주는 글 「조정 EPS 기준」 · 조정 표시가 없는 쌍(OTHTBD)은 쓰지 않음', unk.v[1] === '+14.0%' && /pv/.test(unk.vc) && !/조정/.test(unk.sub) && JSON.stringify(myt.v) === JSON.stringify(['2.31', '+15.5%']) && /pv/.test(myt.vc) && myt.sub === '조정 EPS' && /조정 EPS 기준/.test(myt.va) && oth.v[1] === '-', JSON.stringify([unk, myt, oth]));
    ok('일정 아래 점선 안내에 「조정 EPS = 비GAAP 기준」 + 「숫자 = 관리자 전용 자료」', /조정 EPS = 비GAAP 기준/.test(await T('#earList .ear-foot')) && /관리자 전용 자료/.test(await T('#earList .ear-foot')), await T('#earList .ear-foot'));
    const ubs = await blks();
    ok('분기 실적 블록에도: 서프라이즈 4개(별표 · 비트 · 언노운 + 조정 EPS 쌍) · 조정 줄은 코드 옆 「조정 EPS」 · 안내 한 줄', /^이번 분기 서프라이즈 4개/.test(ubs[1].h) && await p.evaluate(() => [...document.querySelectorAll('#earBlocks .ear-br .ear-sub')].some(x => x.textContent === 'MYTBD · 조정 EPS')) && /조정 EPS = 비GAAP 기준/.test(await T('#earBlocks')), ubs[1].h);
    await p.evaluate(() => { window.__pvRowsBy = {}; window.__pvRows = []; AqSch._priv.reset(); AqSch.marketChanged(); }); await p.waitForTimeout(700);
    await p.click('#earDays .ear-day[data-day="2026-11-24"]'); await p.waitForTimeout(300);
    await p.evaluate(() => { window.__pvRows = []; AqSch._priv.reset(); });
    await p.evaluate(() => setMarket('US')); await p.waitForTimeout(500);
    const back = { act: await p.evaluate(() => (document.querySelector('#earDays .ear-day.active') || {}).dataset.day), n: (await blks()).length, mk: await p.evaluate(() => [...new Set([...document.querySelectorAll('#earList .ear-chip')].map(c => c.dataset.mk))]), b0: (await blks())[1].h };
    ok('미국으로 돌아오면 일정 · 블록이 모두 미국으로(날짜는 다시 11/24)', back.act === '2026-11-24' && back.mk.length === 1 && back.mk[0] === 'US' && /서프라이즈 2개/.test(back.b0), JSON.stringify(back));

    // 블록 안에서
    await p.click('#earBlocks .ear-bn[data-tk="BEAT"]'); let op = await p.evaluate(() => window.__opened);
    ok('블록 줄의 종목을 누르면 종목페이지(openChart)', op.length === 1 && op[0] === 'BEAT', JSON.stringify(op));
    await p.click('#earList .ear-chip[data-tk="ADI"]'); op = await p.evaluate(() => window.__opened);
    ok('일정의 종목 알약을 누르면 종목페이지(openChart)', op.length === 2 && op[1] === 'ADI', JSON.stringify(op));
    const hh = await p.evaluate(() => { const b = document.querySelector('#earBlocks .ear-heart').getBoundingClientRect(); return { h: Math.round(b.height), w: Math.round(b.width) }; });
    ok('분기 실적 줄: 하트 누르는 칸 높이 44 이상', hh.h >= 44, JSON.stringify(hh));
    // 하트 = 관심(모의매수) 담기 · 빼기는 한 번 물음
    await p.evaluate(() => { window.__asked = 0; window.aqAskSimPrice = async () => 100; window.aqConfirm = async () => { window.__asked++; return window.__yes; }; try { localStorage.removeItem('aq_watchlist_v1'); } catch (e) {} });
    await p.click('#earBlocks .ear-heart[data-heart="BEAT"]'); await p.waitForTimeout(300);
    const h1 = await p.evaluate(() => ({ has: AqWatchStore.has('US', 'BEAT'), on: document.querySelector('#earBlocks .ear-heart[data-heart="BEAT"]').classList.contains('on'), pop: document.querySelector('#earBlocks .ear-heart[data-heart="BEAT"]').classList.contains('pop') }));
    await p.evaluate(() => { window.__yes = false; }); await p.click('#earBlocks .ear-heart[data-heart="BEAT"]'); await p.waitForTimeout(300);
    const h2 = await p.evaluate(() => ({ has: AqWatchStore.has('US', 'BEAT'), asked: window.__asked }));
    await p.evaluate(() => { window.__yes = true; }); await p.click('#earBlocks .ear-heart[data-heart="BEAT"]'); await p.waitForTimeout(300);
    const h3 = await p.evaluate(() => ({ has: AqWatchStore.has('US', 'BEAT'), asked: window.__asked, on: document.querySelector('#earBlocks .ear-heart[data-heart="BEAT"]').classList.contains('on') }));
    ok('하트: 누르면 담김(색이 채워지고 통통 튐 — pop)  · 다시 누르면 한 번 묻고 · 아니오면 그대로 · 예면 빠짐', h1.has && h1.on && h1.pop && h2.has && h2.asked === 1 && !h3.has && h3.asked === 2 && !h3.on, JSON.stringify({ h1, h2, h3 }));

    // 달력 → 실적시즌
    await p.evaluate(() => { setScheduleSubtab('cal'); }); await p.waitForTimeout(300);
    await p.evaluate(() => { aqCalendarSelectDate('2026-11-25'); }); await p.waitForTimeout(250);
    await p.evaluate(() => { const r = [...document.querySelectorAll('#calSelectedList .tl-row')].find(x => /내 종목 외/.test(x.textContent)); r.click(); }); await p.waitForTimeout(600);
    const go = await p.evaluate(() => ({ ctab: document.body.getAttribute('data-ctab'), g: !!document.querySelector('#earList [data-date="2026-11-25"]'), day: (document.querySelector('#earDays .ear-day.active') || {}).dataset.day, q: document.getElementById('earTitle').textContent }));
    ok('달력의 「실적 발표 N건」을 누르면 실적시즌이 열리고 그 날짜(11/25)가 스트립에서 골라진 채 · 같은 시장', go.ctab === 'earn' && go.g && go.day === '2026-11-25' && go.q === '2026년 3분기 실적', JSON.stringify(go));
    await p.screenshot({ path: path.join(OUT, 'sched_phone_earn.png') });
    await p.evaluate(() => { setScheduleSubtab('cal'); aqCal.selected = '2026-11-24'; aqCalendarRender(); }); await p.waitForTimeout(400);
    await p.screenshot({ path: path.join(OUT, 'sched_phone_cal.png') });

    // 종목명 폴백 순서
    const nm = await p.evaluate(() => {
      const mk = (raw, tk, mkt) => ({ raw, tk, mk: mkt || 'US' }); const f = AqSch.nameOf; const out = {};
      _state.tickerCompanyMaps = _state.tickerCompanyMaps || {}; _state.tickerCompanyMaps.US = _state.tickerCompanyMaps.US || {};
      out.a = f(mk({ name_ko: '한글이름', name: 'Eng' }, 'ZZA'));
      _state.tickerCompanyMaps.US.ZZB = '사전한글'; out.b = f(mk({ name: '서버이름' }, 'ZZB'));
      _state.tickerCompanyMaps.US.ZZC = 'English Dict Name'; out.c = f(mk({ name: '서버한글' }, 'ZZC'));
      out.d = f(mk({ name: 'ZZD' }, 'ZZD')); out.e = f(mk({ name: '서버이름E' }, 'ZZE')); out.f = f(mk({ name: '' }, 'ZZF'));
      return out;
    });
    ok('종목명 폴백: name_ko → 앱 한글 사전 → (코드와 다른) name → 코드', nm.a === '한글이름' && nm.b === '사전한글' && nm.c === '서버한글' && nm.d === 'ZZD' && nm.e === '서버이름E' && nm.f === 'ZZF', JSON.stringify(nm));
    const bm = await p.evaluate(() => [AqSch.beatMiss({ result: 'beat', metrics: { eps: {} } }), AqSch.beatMiss({ result: 'unknown', metrics: { eps: {} } }), AqSch.beatMiss({ result: 'pending', metrics: {} }), AqSch.beatMiss({ metrics: {} }), AqSch.beatMiss({ result: 'unknown', metrics: { eps: { provider_comparison: { result: 'miss', surprise_pct: -3 } } } })]);
    ok('Beat/Miss 분기: provider_comparison.result 우선 → 상위 result · unknown/pending/없음은 null', bm[0] && bm[0].r === 'beat' && bm[1] === null && bm[2] === null && bm[3] === null && bm[4] && bm[4].r === 'miss' && bm[4].pct === -3, JSON.stringify(bm));
    await p.context().close();
  }

  /* ───────── 관리자가 아니면 검증 자료를 부르지도 쓰지도 않음 ───────── */
  {
    const p = await open({ width: 360, height: 780 });
    await p.evaluate(() => { window.__pvCalls = []; const o = window.apiCall; window.apiCall = async (n, q) => { if (n === 'userDataGet') { window.__pvCalls.push(q && q.dataType); return { ok: true, rows: [] }; } return o ? o(n, q) : { ok: false }; }; switchMobileTab('schedule'); setScheduleSubtab('earn'); setMarket('KR'); });
    await until(p, () => window.AqSch && AqSch.ready()); await p.waitForTimeout(900);
    await p.evaluate(() => { AqSch._priv.set(new Map([['2026q3|KR:055550', { quarter: '2026q3', instrument_id: 'KR:055550', metrics: { operating_income: { unit: 'KRW', actual: 1234500000000, expected: 1e12, surprise_pct: 23.46, estimate_as_of: '2026-11-10' } } }]])); setMarket('US'); setMarket('KR'); }); await p.waitForTimeout(600);
    const na = await p.evaluate(() => ({ role: document.body.getAttribute('data-role'), calls: window.__pvCalls.length, pv: document.querySelectorAll('#earBody .pv').length, c: [...document.querySelectorAll('#earBlocks .ear-blk')][1].querySelector('.cnt').textContent }));
    ok('관리자가 아니면: userDataGet을 부르지 않고 · 검증 자료가 있어도 쓰지 않음(이번 분기 서프라이즈 1개 그대로)', na.role !== 'admin' && na.calls === 0 && na.pv === 0 && na.c === '1개', JSON.stringify(na));
    await p.context().close();
  }

  /* ───────── 와이드 1000×700 ───────── */
  {
    const p = await open({ width: 1000, height: 700 }); await stubMine(p);
    await p.evaluate(() => { window.__opened = []; window.openChart = t => window.__opened.push(t); switchMobileTab('schedule'); setScheduleSubtab('earn'); });
    await until(p, () => window.AqSch && AqSch.ready()); await p.waitForTimeout(600);
    const w = await p.evaluate(() => ({ wide: document.documentElement.classList.contains('aq-wide'), rows: document.querySelectorAll('#earList .ear-r').length, blocks: document.querySelectorAll('#earBlocks .ear-blk').length, ow: document.documentElement.scrollWidth <= document.documentElement.clientWidth, h: Math.min(...[...document.querySelectorAll('#earList .ear-r')].map(r => r.getBoundingClientRect().height)) }));
    ok('와이드: 실적시즌이 폰과 같은 구조(일정 줄 + 블록 4개)로 보임 · 가로 넘침 없음', w.wide && w.rows >= 3 && w.blocks === 4 && w.ow && w.h >= 32, JSON.stringify(w));
    await p.click('#earList .ear-chip'); const op = await p.evaluate(() => window.__opened);
    ok('와이드: 줄을 누르면 종목페이지를 연다(오른쪽 패널 · 중간 단계 없음)', op.length === 1, JSON.stringify(op));
    await p.screenshot({ path: path.join(OUT, 'sched_wide_earn.png') });
    await p.context().close();
  }

  /* ───────── 서버 파일을 못 받을 때 ───────── */
  {
    const p = await open({ width: 360, height: 780 }, 'down');
    await p.evaluate(() => { switchMobileTab('schedule'); setScheduleSubtab('cal'); aqCal.current = new Date(2026, 10, 1); aqCalendarRender(); }); await p.waitForTimeout(2500);
    const f = await p.evaluate(() => ({ ready: !!(window.AqSch && AqSch.ready()), cells: document.querySelectorAll('#calendarGrid .cal-cell').length, chips: document.querySelectorAll('.cal-filter-chip').length }));
    ok('받기 실패: 달력은 그대로 그려지고(예전 시트 경로) 새 데이터 없음으로 표시', !f.ready && f.cells >= 35 && f.chips === 5, JSON.stringify(f));
    await p.evaluate(() => setScheduleSubtab('earn')); await p.waitForTimeout(2500);
    const e = await p.evaluate(() => ({ txt: document.getElementById('earList').textContent.replace(/\s+/g, ' ').trim(), retry: !!document.querySelector('#earList .ear-retry') }));
    ok('받기 실패: 실적시즌은 빈 화면 대신 안내 + 다시 불러오기', /불러오지 못했어요/.test(e.txt) && e.retry, JSON.stringify(e));
    await p.context().close();
  }

  await b.close(); console.log(fails ? '\n실패 ' + fails + '건' : '\n전부 통과'); process.exit(fails ? 1 : 0);
})();
