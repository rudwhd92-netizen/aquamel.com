// v10.46 평단 · 원가 · 보유 명단이 토스 값 그대로인지 — node tools/ui-test/tossbasis.js
//   앱을 먼저 띄운다: python3 -m http.server 8773 &   · 로그인하지 않은 새 브라우저 · 보유값은 지어낸 것
//   1) 이력 평단이 토스와 달라도(수량 같음) 평단 = 토스  2) 이력엔 없는 토스 보유 종목도 명단에  3) 토스에 없는 이력 종목은 빠짐
//   4) 토스 가격으로 잰 평가손익 = 토스 평가손익  5) 대조 결과(_aqTossRecon)에 다른 종목이 잡힘  6) 종목 페이지 내 주식 평단도 토스
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:8773/index.html';
const wait = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 }); await wait(2500);
  await p.waitForFunction(() => { try { return typeof simulatePortfolioDaily === 'function' && typeof getCurrentMarket === 'function'; } catch (e) { return false; } }, null, { timeout: 90000 });
  const r = await p.evaluate(() => {
    const mk = getCurrentMarket() === 'KR' ? 'KR' : 'US';
    lsSet(lsKeyPF(), []);
    lsSet(lsKeyTrades(), [
      { _id: 'a1', ticker: 'ZZA', action: '매수', qty: 10, price: 100, date: '2026-10-01' },   // 이력 평단 100, 토스 평단 80
      { _id: 'c1', ticker: 'ZZC', action: '매수', qty: 5, price: 50, date: '2026-10-02' },     // 토스엔 없음(이미 판 것)
    ]);
    localStorage.setItem('aq_toss_holdings', JSON.stringify({
      [mk + ':ZZA']: { qty: 10, avg: 80, px: 90, mv: 900, pl: 100 },
      [mk + ':ZZB']: { qty: 4, avg: 200, px: 250, mv: 1000, pl: 196 },   // 이력에 없음 · 원가 = mv − pl = 804 (수수료 포함 원가)
    }));
    invalidateDashSim();
    const H = computeHoldingsState().holdings; const g = tk => H.find(h => h.ticker === tk) || null;
    const A = g('ZZA'), B = g('ZZB'), C = g('ZZC');
    const plAtToss = H.reduce((s, h) => s + h.qty * ({ ZZA: 90, ZZB: 250 }[h.ticker] || 0) - h.cost, 0);
    return { A: A && { avg: A.avgpx, cost: A.cost, qty: A.qty }, B: B && { avg: B.avgpx, cost: B.cost, qty: B.qty, px: B.curPrice }, C: !!C, plAtToss, recon: window._aqTossRecon, my: aqMyAvg('ZZA') };
  });
  ok('수량 같고 이력 평단이 달라도 평단 = 토스 80', r.A && Math.abs(r.A.avg - 80) < 1e-9 && Math.abs(r.A.cost - 800) < 1e-9, JSON.stringify(r.A));
  ok('이력에 없는 토스 보유 종목도 명단에 · 원가 = 토스 평가금 − 평가손익', r.B && r.B.qty === 4 && Math.abs(r.B.cost - 804) < 1e-9 && r.B.px === 250, JSON.stringify(r.B));
  ok('토스에 없는 이력 종목은 명단에서 빠짐', !r.C);
  ok('토스 가격으로 잰 평가손익 합 = 토스 평가손익 합(296)', Math.abs(r.plAtToss - 296) < 1e-6, String(r.plAtToss));
  ok('대조 결과: 원가 다름 ZZA · 빠짐 ZZB · 토스에 없음 ZZC', r.recon && r.recon.cost.includes('ZZA') && r.recon.missing.includes('ZZB') && r.recon.extra.includes('ZZC'), JSON.stringify(r.recon));
  ok('지금 평단(aqMyAvg) = 토스', Math.abs(r.my - 80) < 1e-9, String(r.my));
  const r2 = await p.evaluate(() => { localStorage.removeItem('aq_toss_holdings'); invalidateDashSim(); const H = computeHoldingsState().holdings; return H.map(h => h.ticker + ':' + h.avgpx).sort().join(','); });
  ok('토스 보유를 한 번도 못 받았으면 예전 계산 그대로', r2 === 'ZZA:100,ZZC:50', r2);
  const errs2 = errs.filter(m => !/Chart is not defined/.test(m));   // 차트 라이브러리(CDN)를 못 받는 시험 환경 몫은 뺌
  ok('페이지 오류 없음', !errs2.length, errs2.join(' | '));
  console.log(fails ? `실패 ${fails}` : '모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('시험 실패', e.message); process.exit(1); });
