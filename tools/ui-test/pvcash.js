// 마이 › 포트폴리오 현금 (v9.68) — node tools/ui-test/pvcash.js
//   앱을 먼저 띄운다: python3 -m http.server 8773 &   · CHANNEL=msedge 로 설치된 브라우저를 쓸 수 있다
//   계좌 요청은 모두 가짜 · 현금 값은 지어낸 것
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:8773/index.html';
const wait = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  for (const role of ['admin', 'user']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.route(/aquamel\.duckdns\.org|script\.google/, r => {
      const u = new (require('url').URL)(r.request().url()), a = u.searchParams.get('action');
      if (['getOneSheet', 'getBuyList', 'listSheetNames', 'dataStamps', 'getNames'].includes(a)) return r.continue({ url: r.request().url().replace(/([?&])token=[^&]*/, '$1x=') });
      let o = { ok: false, error: 'test' };
      if (a === 'me') o = { ok: true, user: { username: 'demo', role }, broker: { status: 'linked' } };
      else if (a === 'myTrades') o = { ok: true, trades: [{ order_id: 'a1', market: 'US', symbol: 'NVDA', side: 'BUY', quantity: 10, price: 100, filled_at: '2026-10-05T14:00:00+00:00' }], split_mismatch: [] };
      else if (a === 'myHoldings') o = { ok: true, holdings: [{ symbol: 'NVDA', market: 'US', quantity: 10, avg_price: 100, last_price: 150 }] };
      else if (a === 'managerToday') o = { ok: true, run: { day: '2026-11-30', requested_at: '2026-11-30T11:00:00+00:00', cash: 2140, status: 'done' }, items: [], stocks: {} };
      else if (a === 'userDataGet') o = { ok: true, rows: [] };
      r.fulfill({ contentType: 'application/javascript', body: `${u.searchParams.get('callback')}(${JSON.stringify(o)})` });
    });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await p.evaluate(() => localStorage.setItem('aq_session_token', 'demo-token')); await p.reload({ waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => { try { return !!findTickerSeries('NVDA'); } catch (e) { return false; } }, null, { timeout: 60000 }); await wait(3500);
    await p.evaluate(() => { document.querySelectorAll('#splashOverlay').forEach(x => x.style.display = 'none'); setMarket('US'); switchMobileTab('board'); setBoardSubtab('portfolio'); }); await wait(4500);
    const s = await p.evaluate(() => ({ cards: document.querySelectorAll('#aqPvCash').length, text: (document.getElementById('aqPvCash') || {}).textContent || '', after: !!document.querySelector('#aqPvTop .pv-hero + #aqPvCash'), fit: document.documentElement.scrollWidth <= innerWidth }));
    if (role === 'admin') ok('관리자: 평가금 바로 아래 현금 한 칸 · 「지금 잔액 아님」과 시각', s.cards === 1 && s.after && /\$2,140/.test(s.text) && /지금 잔액 아님/.test(s.text) && s.fit && !errs.length, JSON.stringify(s) + ' ' + errs.join('|').slice(0, 200));
    else ok('일반 계정: 현금 칸 없음', s.cards === 0 && !errs.length, JSON.stringify(s));
    if (process.env.OUT && role === 'admin') await p.screenshot({ path: `${process.env.OUT}/cash.png` });
    await ctx.close();
  }
  console.log(fails ? `실패 ${fails}` : '모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('시험 실패', e.message); process.exit(1); });
