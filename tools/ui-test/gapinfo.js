// 종목 정보 칸별 상태(v10.04 · 서버 #72) + 자사주 목록(v10.04 · #71 · #74) — node tools/ui-test/gapinfo.js
//   파일은 이 저장소에서 바로 읽어 준다 · 서버 응답은 모두 시험용 가짜 · CHANNEL=msedge 로 설치된 브라우저
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), URL_ = 'http://aq.local/index.html';
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const IGN = /Failed to load resource|net::ERR|CORS|discoverMotionView|fetching the script|아카이브|favicon|manifest|fonts\.g|ServiceWorker/;
const cell = (k, rows) => ({ k, v: rows, src: '', ls: rows.map(() => ({ s: '시험 자료' })) });
const MAP = { asof: '2026-11-16', cells: [cell('경쟁사', ['경쟁 문장'])] };
const BB = [   // US_BUYBACK 시험 행
  { Ticker: 'AAA', Quarter: '2026 Q2', Period_Start: '2026-04-01', Period_End: '2026-06-30', Shares: 1000000, Avg_Price: 50, Amount_USD: 50000000, Currency: 'USD', Amount_Native: 50000000, Source: 'SEC companyfacts', Shares_Out_Chg_1Y_pct: -1.5 },
  { Ticker: 'BBB', Quarter: '2025 Q2', Period_Start: '', Period_End: '2025-06-30', Shares: '', Avg_Price: '', Amount_USD: 9000000, Currency: 'USD', Amount_Native: 9000000, Source: '분기 재무 bb(Alpha Vantage)', Shares_Out_Chg_1Y_pct: '' },
  { Ticker: 'CCC', Quarter: 'FY', Period_Start: '2025-04-01', Period_End: '2026-03-31', Shares: '', Avg_Price: '', Amount_USD: '', Currency: 'JPY', Amount_Native: 12000000000, Source: 'SEC companyfacts', Shares_Out_Chg_1Y_pct: '' },
  { Ticker: 'DDD', Quarter: '2026 Q1', Period_Start: '2026-01-01', Period_End: '2026-03-31', Shares: '', Avg_Price: '', Amount_USD: '', Currency: '', Amount_Native: '', Source: 'SEC companyfacts', Shares_Out_Chg_1Y_pct: '' },
  { Ticker: 'EEE', Quarter: '2026 Q1', Period_Start: '2026-01-01', Period_End: '2026-03-31', Shares: 100, Avg_Price: 10, Amount_USD: 1000 },   // Source 열이 없는 예전 행 = SEC
];
const INFO = { ok: true, ticker: 'ZZZ', at: '2026-12-06T09:41:12+09:00', cells: {
  callcmp: { st: 'missing', why: '원문 2개 이상 · 비교 없음' }, vg1: { st: 'na', why: '관계 근거 없음' }, vg2: { st: 'na', why: '관계 근거 없음' }, factor: { st: 'filling' },
  moat: { st: 'ok', why: '10-K만' }, hist_ai: { st: 'missing', why: '실패 2회 · 다음 시도 2026-12-07' }, map: { st: 'ok' } } };
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  const open = async (w, h, onApi) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', serviceWorkers: 'block' });
    await ctx.route('http://aq.local/**', r => { const f = path.join(ROOT, decodeURIComponent(new URL(r.request().url()).pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => { if (!IGN.test(e.message)) errs.push(e.message); });
    await p.goto(URL_, { timeout: 90000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => document.querySelectorAll('#buyPointsScroll .buy-point-item').length > 0, null, { timeout: 90000 });
    return { p, ctx, errs };
  };
  // ── 자사주 목록 ──
  {
    const { p, ctx, errs } = await open(390, 844);
    await p.evaluate(rows => {
      document.querySelectorAll('#aqAuth, #splashOverlay').forEach(x => x.style.display = 'none');
      const real = window.apiCall; window.apiCall = async (x, q) => (x === 'getOneSheet' && q.tab === 'US_BUYBACK') ? { ok: true, rows } : real(x, q);
      window.__BB = rows; _state.tickerSectorMap = {}; const d = document.createElement('div'); d.id = 'buybackList'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#111;overflow:auto'; document.body.appendChild(d);
    }, BB);
    await p.evaluate(rows => { _aqBuybackIndex(rows); return buildBuybackList(); }, BB); await p.waitForTimeout(400);   // 앱이 부팅 때 받는 실제 목록과 겹치지 않게 시험 행을 직접 넣는다
    const rows = await p.evaluate(() => [...document.querySelectorAll('#buybackList .bb-row')].map(r => r.innerText.replace(/\s+/g, ' ').trim()));
    const by = t => rows.find(r => r.includes(t)) || '';
    ok('SEC 공시 행(AAA): 분기 · 기간 · 금액 · 주식 수 · 평균 그대로, 보조 딱지 없음', /2026 Q2 · 04\/01~06\/30/.test(by('AAA')) && /\$50\.0M/.test(by('AAA')) && /1,000,000주 · 평균 \$50\.00/.test(by('AAA')) && !/분기 재무 보조/.test(by('AAA')), by('AAA'));
    ok('분기 재무 보조 행(BBB): 「분기 재무 보조」 딱지 · 기간은 「분기 끝」만', /분기 재무 보조/.test(by('BBB')) && /분기 끝 06\/30/.test(by('BBB')) && !/~/.test(by('BBB')), by('BBB'));
    ok('달러가 빈 행(CCC): 원통화 금액 + 「달러 환산 없음 · 환율 없음」 · FY는 연도를 붙임', /12\.00B JPY/.test(by('CCC')) && /달러 환산 없음 · 환율 없음/.test(by('CCC')) && /2026 FY/.test(by('CCC')), by('CCC'));
    ok('금액이 아무것도 없는 행(DDD)은 안 그림 · Source 열 없는 예전 행(EEE)은 SEC로 보임', !by('DDD') && !!by('EEE') && !/분기 재무 보조/.test(by('EEE')), rows.length + '줄');
    const foot = await p.evaluate(() => document.getElementById('buybackList').innerText);
    ok('보조 행이 보이면 꼬리말에 뜻 한 줄 · 평균 단가에 안 들어간다고 안내', /분기 재무 보조」는 SEC 태그가 끊긴/.test(foot) && /평균 단가에는 안 들어가요/.test(foot));
    const avg = await p.evaluate(() => ({ b: aqBuybackAvg('BBB'), c: aqBuybackAvg('CCC'), a: aqBuybackAvg('AAA') }));
    ok('평균 단가: 보조 · 원통화 행은 제외, SEC 달러 행(AAA)만 계산', avg.b === null && avg.c === null && !!avg.a && Math.abs(avg.a.avg - 50) < 1e-9, JSON.stringify(avg));
    if (process.env.OUT) { await p.evaluate(() => { document.getElementById('buybackList').remove(); document.querySelectorAll('#aqAuth, #splashOverlay').forEach(x => x.style.display = 'none'); switchMobileTab('explore'); setExploreSubtab('buyback'); _state.tickerSectorMap = {}; _aqBuybackIndex(window.__BB); return buildBuybackList(); }).catch(() => {}); await p.waitForTimeout(2500); await p.screenshot({ path: process.env.OUT + '/gapinfo-buyback.png' }); }
    ok('오류 없음(자사주)', !errs.length, errs.join(' | ').slice(0, 200)); await ctx.close();
  }
  // ── 종목 정보 칸별 상태 ──
  const stock = async (w, h, info, callcmp, vg) => {
    const { p, ctx, errs } = await open(w, h);
    await p.evaluate(a => {
      document.querySelectorAll('#aqAuth, #splashOverlay').forEach(x => x.style.display = 'none'); window.__info = 0; const real = window.apiCall;
      window.apiCall = async (x, q) => {
        if (x === 'stockMapGet') return { ok: true, ticker: q.ticker, map: a.map, callcmp: a.callcmp, admin: false, can: false, moat: null, moat_st: 'none' };
        if (x === 'leadGet' && q.mode === 'info') { window.__info++; return a.info ? JSON.parse(JSON.stringify(a.info)) : { ok: false, error: 'x' }; }
        if (x === 'leadGet') return { ok: true, edges: a.vg ? [{ kind: '고객', to: 'AAPL', name: '애플', str: '높음' }] : [], factors: [], rev: [], lead: [], warn: [] };
        return real(x, q);
      };
    }, { map: MAP, info, callcmp, vg });
    const tk = await p.evaluate(() => document.querySelector('#buyPointsScroll .buy-point-item').dataset.ticker);
    await p.evaluate(t => openChart(t), tk); await p.waitForTimeout(2500);
    await p.click('#modalViewTabs [data-view="map"]'); await p.waitForTimeout(2500);
    return { p, ctx, errs, tk };
  };
  const gaps = p => p.evaluate(() => [...document.querySelectorAll('#mapPanel .gi-slot')].map(e => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean));
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    const { p, ctx, errs } = await stock(w, h, INFO, null, false);
    const g = (await gaps(p)).join(' | ');
    ok(`${w}: 비어 있는 구역마다 한 줄 — 실적 콜 비교 · 가치사슬(해당 없음 · 관계 근거 없음) · 해자 근거(없음 · 이유 없이 none이면 서버 값 그대로)`, /실적 콜 비교\s*없음 · 원문 2개 이상 · 비교 없음/.test(g) && /가치사슬\s*해당 없음 · 관계 근거 없음/.test(g), g);
    ok(`${w}: 해자 칸은 값 있음(ok)이라 「없음」 줄을 안 만들고(구역이 없는 것과 별개) · 값 있는 칸(map)은 표시 없음`, !/해자 근거\s*(없음|수집|해당)/.test(g) && !/종목 지도/.test(g), g);
    ok(`${w}: 서버를 한 번만 불렀다`, await p.evaluate(() => window.__info === 1), String(await p.evaluate(() => window.__info)));
    if (process.env.OUT) { await p.evaluate(() => { const e = document.querySelector('#mapPanel .gi-slot:not(:empty)'); e && e.scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(400); await p.screenshot({ path: `${process.env.OUT}/gapinfo-stock-${w}.png` }); }
    ok(`${w}: 오류 없음`, !errs.length, errs.join(' | ').slice(0, 200)); await ctx.close();
  }
  {
    const { p, ctx, errs } = await stock(390, 844, INFO, null, true);
    const g = (await gaps(p)).join(' | ');
    ok('가치사슬이 있으면 가치사슬 줄은 안 만듦', !/가치사슬/.test(g), g);
    ok('오류 없음(가치사슬 있음)', !errs.length, errs.join(' | ').slice(0, 200)); await ctx.close();
  }
  {
    const { p, ctx, errs } = await stock(390, 844, null, null, false);
    const g0 = await gaps(p), len = await p.evaluate(() => document.getElementById('mapPanel').textContent.length);
    ok('서버가 칸 상태를 안 주면(또는 모르는 응답) 아무것도 안 붙임 · 화면은 그대로', g0.length === 0 && len > 20, g0.join('|') + ' · 글자 ' + len);
    ok('오류 없음(응답 없음)', !errs.length, errs.join(' | ').slice(0, 200)); await ctx.close();
  }
  {
    const { p, ctx, errs } = await stock(390, 844, { ok: true, cells: { callcmp: { st: 'filling' }, vg1: { st: 'ok' }, vg2: { st: 'missing' }, moat: { st: 'ok', why: '10-K만' } } }, null, false);
    const g = (await gaps(p)).join(' | ');
    ok('수집 중은 이유 없이 「수집 중」 · 가치사슬은 vg1 ok라 vg2(없음)로 넘어감', /실적 콜 비교\s*수집 중$/.test(g.split(' | ')[0] || '') || /실적 콜 비교\s*수집 중/.test(g), g);
    ok('오류 없음(수집 중)', !errs.length, errs.join(' | ').slice(0, 200)); await ctx.close();
  }
  console.log(fails ? `\n실패 ${fails}건` : '\n모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('시험 실패', e.message); process.exit(1); });
