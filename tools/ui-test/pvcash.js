// 마이 › 포트폴리오 현금 · 내 주식 매수가 모든 계정에 (v9.69) — node tools/ui-test/pvcash.js
//   앱을 먼저 띄운다: python3 -m http.server 8773 &   · CHANNEL=msedge 로 설치된 브라우저를 쓸 수 있다
//   계좌 요청은 모두 가짜 · 금액은 지어낸 것
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:8773/index.html';
const wait = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  for (const [role, linked] of [['admin', true], ['user', true], ['user', false]]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.route(/aquamel\.duckdns\.org|script\.google/, r => {
      const u = new (require('url').URL)(r.request().url()), a = u.searchParams.get('action');
      if (['getOneSheet', 'getBuyList', 'listSheetNames', 'dataStamps', 'getNames'].includes(a)) return r.continue({ url: r.request().url().replace(/([?&])token=[^&]*/, '$1x=') });
      let o = { ok: false, error: 'test' };
      if (a === 'me') o = { ok: true, user: { username: 'demo', role }, broker: linked ? { status: 'linked' } : null };
      else if (a === 'myTrades') o = { ok: true, trades: linked ? [{ order_id: 'a1', market: 'US', symbol: 'NVDA', side: 'BUY', quantity: 10, price: 100, filled_at: '2026-10-05T14:00:00+00:00' }] : [], split_mismatch: [] };
      else if (a === 'myHoldings') o = { ok: true, holdings: linked ? [{ symbol: 'NVDA', market: 'US', quantity: 10, avg_price: 100, last_price: 150 }] : [] };
      else if (a === 'managerToday') o = role === 'admin' ? { ok: true, run: { requested_at: '2026-11-30T11:00:00+00:00', cash: 2140 }, items: [], stocks: {} } : { ok: false, error: 'admin only' };
      else if (a === 'userDataGet') o = { ok: true, rows: [] };
      r.fulfill({ contentType: 'application/javascript', body: `${u.searchParams.get('callback')}(${JSON.stringify(o)})` });
    });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await p.evaluate(() => localStorage.setItem('aq_session_token', 'demo-token')); await p.reload({ waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => { try { return !!findTickerSeries('NVDA'); } catch (e) { return false; } }, null, { timeout: 60000 }); await wait(2500);
    const who = role + (linked ? ' · 토스 연결' : ' · 미연결');
    if (linked) {
      await p.evaluate(() => { document.querySelectorAll('#splashOverlay').forEach(x => x.style.display = 'none'); setMarket('US'); switchMobileTab('board'); setBoardSubtab('portfolio'); }); await wait(3000);
      const card = () => p.evaluate(() => (document.getElementById('aqPvCash') || {}).textContent || '');
      const c0 = await card(); ok(who + ': 현금 칸이 보임', /^현금/.test(c0), c0.slice(0, 60));
      await p.evaluate(() => { window.aqPrompt = async () => '1,500'; aqPvCashSet(); }); await wait(600); const c1 = await card();
      ok(who + ': 직접 입력하면 그 값 · 비중', /\$1,500/.test(c1) && /직접 입력/.test(c1), c1);
      if (process.env.OUT && role === 'user') await p.screenshot({ path: `${process.env.OUT}/cash.png` });
    }
    if (!linked) {
      await p.evaluate(() => { document.querySelectorAll('#splashOverlay').forEach(x => x.style.display = 'none'); setMarket('US'); switchMobileTab('board'); }); await wait(2000);
      const g = () => p.evaluate(() => { const e = document.getElementById('aqPvCash'); return e && e.getClientRects().length ? e.textContent : ''; });
      const a0 = await g(); ok(who + ': 마이에 현금 칸이 보임', /^현금/.test(a0), a0.slice(0, 60));
      await p.evaluate(() => { window.aqPrompt = async () => '900'; aqPvCashSet(); }); await wait(600); const a1 = await g();
      ok(who + ': 직접 입력하면 그 값', /\$900/.test(a1) && /직접 입력/.test(a1), a1);
      if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/cash-gate.png` });
    }
    await p.evaluate(() => { document.querySelectorAll('#splashOverlay').forEach(x => x.style.display = 'none'); setMarket('US'); openChart('NVDA'); }); await wait(2000);
    await p.click('#modalViewTabs [data-view="position"]'); await wait(1500);
    const btns = await p.evaluate(() => [...document.querySelectorAll('#positionPanel .aq-tr-btns button')].map(x => x.textContent).join());
    ok(who + ': 「내 주식」에 매수 버튼', btns.includes('매수'), btns);
    ok(who + ': 오류 없음', !errs.length, errs.join(' | ').slice(0, 200));
    await ctx.close();
  }
  console.log(fails ? `실패 ${fails}` : '모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('시험 실패', e.message); process.exit(1); });
