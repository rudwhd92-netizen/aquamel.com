// AI › AI세력분석 시험 (v9.89 · v9.90 실제 서버 응답 모양 대응) — node tools/ui-test/force.js
//   앱을 먼저 띄운다: python3 -m http.server 8773 &   · CHANNEL=msedge 로 설치된 브라우저를 쓸 수 있다 · 서버 응답은 모두 가짜(진짜 서버에는 아무것도 안 감) · 일반(비관리자) 계정으로 시험
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const OUT = process.env.OUT || path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const URL = process.env.URL || 'http://localhost:8773/index.html';
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
const NAMES = { S1: '대량 하락', S2: '고점 윗꼬리', S3: '선 대량 이탈', S4: '급락 뒤 대량 양봉', S5: '장외 공매도 급증', S6: '풋 쏠림', S7: '공포 급등', S8: '기간 구조 역전', S9: '운용사 순매수 감소', S10: 'ETF 좌수' };
const days = ['2026-11-18', '2026-11-19', '2026-11-20', '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-27', '2026-11-30', '2026-12-01', '2026-12-02'];
const ST = ['판정 없음', '판정 없음', '누르기 시작', '누르기 시작', '누르는 중', '누르는 중', '누르는 중', '누르는 중', '누르는 중', '누르는 중'];
const ETFS = ['SMH', 'XLF', 'XLE', 'QQQ', 'XLK', 'XLV', 'XLY', 'XLP', 'XLI', 'XLU', 'XLB', 'XLRE', 'XLC'];
const FOOT = () => ({ ok: true, d: '2026-12-02', at: '2026-12-03T07:12:00+09:00', names: NAMES,
  market: { on: ['S1', 'S5', 'S6'], vals: { by: { SPY: { on: ['S1'], vals: { vol_mult: 1.8, change: -0.023 } } }, spike: true, short_mult: 1.6, pc: 1.34 }, state: '누르는 중' },
  etf: Object.fromEntries(ETFS.map((t, i) => [t, { label: '업종' + (i + 1), on: i === 0 ? ['S1', 'S3', 'S5'] : i === 1 ? ['S9'] : [], vals: {}, state: i === 0 ? '누르는 중' : i === 1 ? '누르기 시작' : '판정 없음' }])),
  stk: { NVDA: { on: ['S1', 'S5'], vals: { by: { NVDA: { on: ['S1'], vals: { vol_mult: 2.1, change: -0.04 } } }, short_mult: 1.5, off_exchange: 0.412, off_mult: 1.3, mexp: '12/19', cwall: 150, pwall: 120, mpain: 135 }, days: days.slice(-5).map((d, i) => ({ d, on: i >= 2 ? ['S1'] : [] })) }, AAPL: { on: ['S3'], vals: {}, days: [] }, MSFT: { on: [], vals: {}, days: [] } },
  cal: [{ date: '2026-12-09', end: '2026-12-09', kind: 'fomc', title: '연준 회의 결정', sort: '방향', scope: '시장', status: '공식' }, { date: '2026-12-10', end: '2026-12-10', kind: 'earnings', title: 'NVDA 실적 발표', sort: '방향', scope: 'NVDA', status: '추정' }, { date: '2026-12-05', end: '2026-12-09', kind: 'blackout', title: '연준 발언 금지 기간', sort: '분위기', scope: '시장', status: '규칙' }],
  hist: days.map((d, i) => ({ d, market: ST[i], etf: {} })),
  miss: [{ key: 'etf_shares:QQQ', why: 'no_source' }, 'futpos.json'] });
const SPY = days.map((d, i) => ({ Date: d, Close: 600 - i * 3 + (i % 3) }));
async function open(b, w, h, reply) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', deviceScaleFactor: 1, colorScheme: 'dark' });
  await ctx.route('https://aquamel.duckdns.org/**', r => r.abort());
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => { if (!/discoverMotionView/.test(e.message)) errs.push(e.message); });
  await p.goto(URL, { timeout: 60000, waitUntil: 'domcontentloaded' }); await p.waitForTimeout(3000);
  await p.evaluate(({ reply, SPY }) => {
    document.querySelectorAll('#aqAuth, #splashOverlay').forEach(x => x.style.display = 'none'); document.body.removeAttribute('data-role');
    window.__calls = []; const real = window.apiCall;
    window.apiCall = async (a, q) => { if (a === 'supplyFoot') { window.__calls.push(q); return reply === 'none' ? { ok: false, error: 'unknown action' } : JSON.parse(JSON.stringify(reply)); } return real ? real(a, q) : { ok: false }; };
    window.fetchAdhocOhlcv = async () => SPY;
  }, { reply, SPY });
  return { p, ctx, errs };
}
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  let { p, ctx, errs } = await open(b, 390, 900, FOOT());
  await p.evaluate(() => { switchMobileTab('ai'); setAiSubtab('force'); }); await p.waitForTimeout(2500);
  const t = () => p.evaluate(() => document.getElementById('forceBox').innerText.replace(/\s+/g, ' '));
  const txt = await t();
  ok('일반 계정: AI세력분석이 열리고 supplyFoot을 부름(내 종목 tks 포함 요청)', await p.evaluate(() => document.body.dataset.atab === 'market' && window.__calls.filter(c => c.hist != null || c.tks).length >= 1 && window.__calls.find(c => c.hist === 1)));
  ok('국면 · 일수(hist로 센 값) · 기준일', /누르는 중/.test(txt) && /6일째/.test(txt) && /기준 12\/2 · 07:12 계산/.test(txt), txt.slice(0, 120));
  ok('켜진 신호 3개: 이름표(names) + 근거 숫자', /대량 하락 SPY 거래량 20일 평균 1\.8배 · −2\.3%/.test(txt) && /장외 공매도 급증 1\.6배/.test(txt) && /풋콜 1\.34/.test(txt) && /악재 여부 미확인/.test(txt));
  ok('업종: 4줄 + 「나머지 9개 업종」 · 신호 많은 순', /나머지 9개 업종/.test(txt) && await p.evaluate(() => document.querySelectorAll('#forceBox .sf-card')[2].querySelectorAll('.sf-r').length === 4));
  await p.evaluate(() => aqSfTg('etfAll')); ok('업종 펼치면 13줄', await p.evaluate(() => document.querySelectorAll('#forceBox .sf-card')[2].querySelectorAll('.sf-r').length === 13));
  ok('내 종목: 신호 켜진 NVDA · AAPL만 먼저 · 나머지 접힘', /켜진 신호 없는 종목 1개/.test(txt) && !/MSFT|마이크로소프트/.test(txt));
  await p.evaluate(() => aqSfOpen('NVDA')); const t2 = await t();
  ok('종목 펼침: 5일 점 · 장외 거래 · 옵션 벽', /최근 5거래일/.test(t2) && /장외 거래 41\.2% · 20일 평균 1\.3배/.test(t2) && /12\/19 옵션 벽 콜 150 · 풋 120 · 최대 고통 135/.test(t2));
  ok('수급 달력: 방향 2건 · 분위기 1건 · 공식 · 규칙 · 추정 딱지', /방향을 만드는 일정 2건/.test(t2) && /분위기를 키우는 일정 1건/.test(t2) && /연준 회의 결정/.test(t2) && /12\/5–9/.test(t2) && /내 종목 · NVDA/.test(t2));
  await p.evaluate(() => aqSfTg('offAll')); const t3 = await t();
  ok('결측: 이유를 그대로(공식 원천 미확인) · 문자열 결측은 「값 없음」', /etf_shares:QQQ — 공식 원천 미확인 — 값 없음/.test(t3) && /futpos\.json — 값 없음/.test(t3));
  ok('2주 점검: 상태 띠 10칸 + SPY 선(캔버스)', await p.evaluate(() => document.querySelectorAll('#forceBox .sf-band i').length === 10 && !!document.getElementById('sfCv') && document.getElementById('sfChartW').style.display !== 'none'));
  ok('아직 안 오는 칸: 「곧 열려요」에 날짜(큰손 판단 12/8(화) 밤 · 대응 제안 12/10(목) 밤)로 자리만(v9.94 — 예전 「준비 중」 두 칸을 대신함)', /곧 열려요/.test(t3) && /큰손 판단 · 핑계 확인/.test(t3) && /12\/8\(화\) 밤부터/.test(t3) && /오늘 할 일\(대응 제안\)/.test(t3) && /12\/10\(목\) 밤부터/.test(t3));
  ok('가로로 넘치지 않음', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: path.join(OUT, 'force_real.png') });
  ok('오류 없음', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();

  ({ p, ctx, errs } = await open(b, 390, 900, 'none'));
  await p.evaluate(() => { switchMobileTab('ai'); setAiSubtab('force'); }); await p.waitForTimeout(1800);
  const e1 = await p.evaluate(() => document.getElementById('forceBox').innerText.replace(/\s+/g, ' '));
  ok('서버가 안 보내면 「서버가 아직 보내지 않아요」 · 가짜 값 없음', /서버가 아직 보내지 않아요/.test(e1) && !/누르는 중|\d배/.test(e1), e1.slice(0, 100));
  ok('오류 없음(서버 미응답)', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();

  const EMPTY = { ok: true, d: '2026-12-03', at: null, names: NAMES, market: { on: [], vals: {}, state: '판정 없음' }, etf: {}, stk: {}, cal: [], hist: [], miss: [{ key: 'etf_shares:QQQ', why: 'first_day' }] };
  ({ p, ctx, errs } = await open(b, 390, 900, EMPTY));
  await p.evaluate(() => { switchMobileTab('ai'); setAiSubtab('force'); }); await p.waitForTimeout(1800);
  const e2 = await p.evaluate(() => document.getElementById('forceBox').innerText.replace(/\s+/g, ' '));
  ok('수집 첫날: 판정 없음 · 업종/달력은 안내 글 · 일수 딱지 없음', /판정 없음/.test(e2) && /업종 자료가 아직 없어요/.test(e2) && /이 기간에 잡힌 일정이 없어요/.test(e2) && !/일째/.test(e2), e2.slice(0, 160));
  await p.screenshot({ path: path.join(OUT, 'force_real_empty.png') });
  ok('오류 없음(빈 자료)', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();

  // v9.90: 서버(#77)가 실제로 보내는 모양 — 계산 안 된 종목은 null · 종목 5일 칸의 on이 null · streak:market 결측 · 한 줄짜리 기록 · 실제 결측 키
  const REAL = FOOT(); REAL.market.streak = 1; REAL.stk.ZZZ = null; REAL.stk.NVDA.days = days.slice(-5).map((d, i) => ({ d, on: i === 4 ? ['S1'] : null })); REAL.hist = [{ d: '2026-12-02', market: '누르는 중', etf: {} }];
  REAL.miss = [{ key: 'etfshares.json:QQQ', file: 'etfshares.json', why: 'no_source' }, { key: 'streak:market', file: null, why: 'first_day' }, { key: 'foot_hist.json:NVDA', file: null, why: 'first_day' }, { key: 'ZZZ', file: null, why: 'no_source' }, { key: 'cal_stk', file: null, why: 'first_day' }];
  ({ p, ctx, errs } = await open(b, 390, 900, REAL));
  await p.evaluate(() => { switchMobileTab('ai'); setAiSubtab('force'); }); await p.waitForTimeout(1800);
  await p.evaluate(() => { aqSfTg('offAll'); aqSfTg('stkAll'); aqSfOpen('NVDA'); });
  const r1 = await p.evaluate(() => document.getElementById('forceBox').innerText.replace(/\s+/g, ' '));
  ok('실제 모양: 기록이 짧으면 「최소 1일째」', /최소 1일째/.test(r1), r1.slice(0, 120));
  ok('실제 모양: 결측 키를 한글로(QQQ · ETF 좌수 원자료 · 시장 국면 이어진 날수) · 종목 결측은 시장 카드에 안 섞임', /QQQ · ETF 좌수 원자료 — 공식 원천 미확인/.test(r1) && /시장 국면 이어진 날수 — 첫 수집/.test(r1) && /내 종목 일정\(실적 · 자사주 금지\) — 첫 수집/.test(r1) && await p.evaluate(() => !/ZZZ|5일 기록/.test(document.querySelectorAll('#forceBox .sf-card')[1].innerText)));
  ok('실제 모양: 계산 안 된 종목(null)은 「값 없음 — 이유」 · 죽지 않음', /ZZZ — ?값 없음|ZZZ.*값 없음 — 서버가 아직 계산하지 않은 종목/.test(r1) && await p.evaluate(() => document.querySelectorAll('#forceBox .sf-dot.nul').length >= 5));
  ok('실제 모양: 종목 5일 칸 on=null은 점선 · 이유 한 줄', await p.evaluate(() => document.querySelectorAll('#forceBox .sf-days .sf-dot.nul').length === 4) && /점선은 값 없음 — 첫 수집/.test(r1));
  ok('실제 모양: 한 줄 기록이면 2주 점검은 「기록이 아직 짧아요」', /기록이 아직 짧아요/.test(r1) && await p.evaluate(() => !document.getElementById('sfCv')));
  ok('실제 모양: 가로로 넘치지 않음', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: path.join(OUT, 'force_real_v90.png') }); await p.locator('#forceBox').screenshot({ path: path.join(OUT, 'force_real_v90_full.png') });
  ok('오류 없음(실제 모양)', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();

  const NOFOOT = { ok: true, d: null, at: null, names: NAMES, market: null, etf: {}, stk: { ZZZ: null }, cal: [], hist: [], miss: [{ key: 'foot.json', file: null, why: 'failed' }] };
  ({ p, ctx, errs } = await open(b, 390, 900, NOFOOT));
  await p.evaluate(() => { switchMobileTab('ai'); setAiSubtab('force'); }); await p.waitForTimeout(1800);
  const r2 = await p.evaluate(() => document.getElementById('forceBox').innerText.replace(/\s+/g, ' '));
  ok('발자국 판이 없으면(d·market null) 판정 없음으로 꾸미지 않고 이유를 씀', /수급 발자국 판이 아직 없어요/.test(r2) && /계산에 실패했어요/.test(r2) && !/판정 없음|일째/.test(r2), r2.slice(0, 120));
  ok('오류 없음(발자국 판 없음)', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();

  ({ p, ctx, errs } = await open(b, 390, 900, { ok: false, error: '종목 코드가 이상해요' }));
  await p.evaluate(() => { switchMobileTab('ai'); setAiSubtab('force'); }); await p.waitForTimeout(1800);
  const r3 = await p.evaluate(() => document.getElementById('forceBox').innerText.replace(/\s+/g, ' '));
  ok('서버가 이유를 달아 거절하면 그 말을 그대로 보여 줌', /서버가 이렇게 답했어요/.test(r3) && /종목 코드가 이상해요/.test(r3), r3.slice(0, 100)); await ctx.close();
  console.log(fails ? '\n실패 ' + fails + '건' : '\n모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})();
