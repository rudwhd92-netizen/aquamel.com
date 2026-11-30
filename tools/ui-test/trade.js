// 「내 주식」 매수 · 매도(토스 열기) · 체결 확인 (v9.67) — node tools/ui-test/trade.js
//   앱을 먼저 띄운다: python3 -m http.server 8773 &   · CHANNEL=msedge 로 설치된 브라우저를 쓸 수 있다
//   계좌 요청은 모두 가짜 · 토스 열기는 바꿔치기(실제 주문 · 실제 이동 없음)
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:8773/index.html';
const wait = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
let filled = false, syncs = 0;
const T = () => [{ order_id: 'a1', market: 'US', symbol: 'NVDA', side: 'BUY', quantity: 10, price: 100, filled_at: '2026-10-05T14:00:00+00:00' }].concat(filled ? [{ order_id: 'a2', market: 'US', symbol: 'NVDA', side: 'BUY', quantity: 3, price: 148.2, filled_at: '2026-11-30T14:41:00+00:00' }] : []);
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route(/aquamel\.duckdns\.org|script\.google/, r => {
    const u = new (require('url').URL)(r.request().url()), a = u.searchParams.get('action');
    if (['getOneSheet', 'getBuyList', 'listSheetNames', 'dataStamps', 'getNames'].includes(a)) return r.continue({ url: r.request().url().replace(/([?&])token=[^&]*/, '$1x=') });
    let o = { ok: false, error: 'test' };
    if (a === 'me') o = { ok: true, user: { username: 'demo', role: 'user' }, broker: { status: 'linked' } };
    else if (a === 'myTrades') o = { ok: true, trades: T(), split_mismatch: [] };
    else if (a === 'myHoldings') o = { ok: true, holdings: [{ symbol: 'NVDA', market: 'US', quantity: filled ? 13 : 10, avg_price: 100, last_price: 150 }] };
    else if (a === 'brokerSync') { syncs++; o = { ok: true, holdings: 1, trades: T().length }; }
    else if (a === 'userDataGet') o = { ok: true, rows: [] };
    r.fulfill({ contentType: 'application/javascript', body: `${u.searchParams.get('callback')}(${JSON.stringify(o)})` });
  });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.evaluate(() => localStorage.setItem('aq_session_token', 'demo-token')); await p.reload({ waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => { try { return !!findTickerSeries('NVDA') && !!findTickerSeries('AAPL'); } catch (e) { return false; } }, null, { timeout: 60000 });
  await wait(4000);
  const open = async tk => { await p.evaluate(t => { document.querySelectorAll('#splashOverlay').forEach(x => x.style.display = 'none'); window.__toss = []; window.openTossInvest = () => window.__toss.push(_state.openTicker); setMarket('US'); openChart(t); }, tk); await wait(2500); await p.click('#modalViewTabs [data-view="position"]'); await wait(2000); };
  const read = () => p.evaluate(() => ({ btns: [...document.querySelectorAll('#positionPanel .aq-tr-btns button')].map(x => x.textContent), rows: [...document.querySelectorAll('#positionPanel .aq-tr-n b')].map(x => x.textContent), toss: window.__toss.slice(), text: document.body.textContent }));
  await open('NVDA'); let s = await read();
  ok('보유 종목: 매도 · 매수 + 받아 둔 체결', s.btns.join() === '매도,매수' && s.rows.join() === '매수 10주 체결', JSON.stringify([s.btns, s.rows]));
  await p.click('#positionPanel .aq-tr-btns .buy'); await wait(300); s = await read();
  ok('매수를 누르면 토스의 그 종목을 엶', s.toss.join() === 'NVDA', s.toss.join());
  filled = true;
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await wait(3500); s = await read();
  ok('돌아오면 한 번 확인 → 새 체결 줄 + 알림', syncs === 1 && s.rows[0] === '매수 3주 체결' && /매수 3주 체결 · \$148\.20/.test(s.text), JSON.stringify([syncs, s.rows]));
  if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/trade.png` });
  await p.click('#aqTrChk'); await wait(2500); s = await read();
  ok('「지금 확인」: 새 것이 없으면 그렇게 말함', syncs === 2 && /새로 체결된 것이 없어요/.test(s.text), String(syncs));
  await open('AAPL'); s = await read();
  ok('보유하지 않은 종목: 매수만', s.btns.join() === '매수' && s.rows.length === 0, JSON.stringify([s.btns, s.rows]));
  ok('페이지 오류 없음', !errs.length, errs.join(' | ').slice(0, 300));
  console.log(fails ? `실패 ${fails}` : '모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('시험 실패', e.message); process.exit(1); });
