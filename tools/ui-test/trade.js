// 앱에서 직접 지정가 주문 (v9.71) — node tools/ui-test/trade.js
//   파일은 이 저장소에서 바로 읽어 준다(웹 서버를 띄우지 않음) · CHANNEL=msedge 로 설치된 브라우저를 쓸 수 있다
//   계좌 · 주문 요청은 모두 가짜(진짜 서버 · 토스에는 아무것도 가지 않음)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '..', '..');
const URL = 'http://aq.local/index.html';
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css', '.woff2': 'font/woff2' };
const wait = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
const S = { orders: [], limits: null, posts: [], open: true, refuse: false, why: '' };
function answer(u, body) {
  const a = u.searchParams.get('action');
  if (S.refuse && ['order', 'myOrders'].includes(a)) return { ok: false, error: S.refuse };
  if (a === 'order') {
    S.posts.push([a, body]);
    const amount = body.qty * body.price, q = { ok: true, mode: body.mode, market: body.market, ticker: body.ticker, side: body.side, now: 150, price: body.price, qty: body.qty, amount, cash: 2140, sellable: 10, open: S.open, limits: S.limits, used: 0, warns: S.limits ? [] : ['1회 · 하루 주문 상한을 먼저 정해 주세요'], order_id: null };
    if (body.mode === 'quote') return q;
    if (S.limits && amount > S.limits.per_order && body.mode === 'live') return { ok: false, error: '1회 상한을 넘어요' };
    const o = { order_id: S.orders.length + 1, ticker: body.ticker, market: body.market, side: body.side, qty: body.qty, price: body.price, filled_qty: 0, filled_price: null, status: '접수', why: null, mode: body.mode, at: '2026-11-30T14:00:00+00:00' };
    S.orders.unshift(o); return { ...q, order_id: o.order_id, status: '접수' };
  }
  if (a === 'orderLimitsSet') { S.posts.push([a, body]); S.limits = { per_order: +body.per_order, per_day: +body.per_day }; return { ok: true, limits: S.limits }; }
  if (a === 'orderCancel') { S.posts.push([a, body]); const o = S.orders.find(x => x.order_id === body.order_id); o.status = '취소'; return { ok: true, status: '취소' }; }
  if (a === 'myOrders') return { ok: true, orders: S.orders.filter(o => o.ticker === u.searchParams.get('ticker')), limits: S.limits, used: 0, open: S.open };
  return null;
}
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  const make = async (w, h, linked, role = 'admin') => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
    await ctx.route('http://aq.local/**', r => { const f = path.join(ROOT, decodeURIComponent(new (require('url').URL)(r.request().url()).pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
    await ctx.route(/aquamel\.duckdns\.org|script\.google/, r => {
      const req = r.request(), u = new (require('url').URL)(req.url()), a = u.searchParams.get('action');
      if (['getOneSheet', 'getBuyList', 'listSheetNames', 'dataStamps', 'getNames'].includes(a)) return r.continue({ url: req.url().replace(/([?&])token=[^&]*/, '$1x=') });
      const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      if (req.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
      if (req.method() === 'POST') return r.fulfill({ contentType: 'application/json', headers: cors, body: JSON.stringify(answer(u, JSON.parse(req.postData() || '{}')) || { ok: false, error: 'test' }) });
      let o = answer(u) || { ok: false, error: 'test' };
      if (a === 'me') o = { ok: true, user: { username: 'demo', role }, broker: linked ? { status: 'linked', account_label: '예시' } : null };
      else if (a === 'myTrades') o = { ok: true, trades: linked ? [{ order_id: 'a1', market: 'US', symbol: 'NVDA', side: 'BUY', quantity: 10, price: 100, filled_at: '2026-10-05T14:00:00+00:00' }] : [], split_mismatch: [] };
      else if (a === 'myHoldings') o = { ok: true, holdings: linked ? [{ symbol: 'NVDA', market: 'US', quantity: 10, avg_price: 100, last_price: 150 }] : [], cash: linked ? { USD: 2140.5, KRW: 350000, at: '2026-11-30T12:00:00+00:00' } : null, cash_why: linked ? null : '토스를 연결하면 현금이 보여요' };
      if (a === 'myHoldings' && S.why) { o.cash = null; o.cash_why = S.why; }
      else if (a === 'userDataGet') o = { ok: true, rows: [] };
      r.fulfill({ contentType: 'application/javascript', body: `${u.searchParams.get('callback')}(${JSON.stringify(o)})` });
    });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await p.evaluate(() => localStorage.setItem('aq_session_token', 'demo-token')); await p.reload({ waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => { try { return !!findTickerSeries('NVDA'); } catch (e) { return false; } }, null, { timeout: 60000 }); await wait(2500);
    return { ctx, p, errs };
  };
  const pos = async (p, tk) => { await p.evaluate(t => { document.querySelectorAll('#splashOverlay').forEach(x => x.style.display = 'none'); window.__toss = 0; window.openTossInvest = () => { window.__toss++; }; setMarket('US'); openChart(t); }, tk); await wait(2200); await p.click('#modalViewTabs [data-view="position"]'); await wait(1500); };
  const sheet = p => p.evaluate(() => { const e = document.getElementById('aqOrder'); if (!e || e.hidden) return null; return { who: e.querySelector('.o-who').textContent, price: e.querySelector('[data-in="price"]').value, qty: e.querySelector('[data-in="qty"]').value, text: e.querySelector('.o-card').textContent, go: e.querySelector('.o-go').textContent, dis: e.querySelector('.o-go').disabled, fit: e.querySelector('.o-box').scrollWidth <= e.querySelector('.o-box').clientWidth + 1, note: (e.querySelector('.o-note') || {}).textContent || '' }; });

  let { ctx, p, errs } = await make(390, 844, true);
  await pos(p, 'NVDA');
  const btns = await p.evaluate(() => [...document.querySelectorAll('#positionPanel .aq-tr-btns button')].map(x => x.textContent).join());
  ok('「내 주식」: 매도 · 매수 + 알림 모아 두기', btns === '매도,매수' && !!(await p.$('#positionPanel .aq-fx-sw')), btns);
  await p.click('#positionPanel .aq-tr-btns .buy'); await wait(1500); let s = await sheet(p);
  const dlg = () => p.evaluate(() => { const d = document.querySelector('.aq-dlg.on'); if (!d) return null; const r = d.querySelector('input').getBoundingClientRect(), top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { title: d.querySelector('.aq-dlg-t').textContent, front: d.contains(top) }; });
  const type = async v => { await p.fill('.aq-dlg.on input', v); await p.click('.aq-dlg.on .ok'); await wait(900); };
  ok('매수를 누르면 앱 안의 지정가 주문 화면 (토스로 넘어가지 않음)', !!s && /demo 계정/.test(s.who) && (await p.evaluate(() => window.__toss)) === 0 && s.price !== '' && s.qty === '1', JSON.stringify(s));
  let d1 = await dlg();
  ok('상한이 없으면 주문 전에 1회 상한 입력창이 먼저 · 주문 화면 위에', !!d1 && /^1회 상한 \(달러\)/.test(d1.title) && d1.front, JSON.stringify(d1));
  if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/order-limit-first.png` });
  await p.click('.aq-dlg.on .no'); await wait(800); await p.click('#aqOrder [data-qs="1"]'); await wait(1200); s = await sheet(p);
  ok('취소하면 「1회 · 하루 상한 정하기」가 남고 입력창은 다시 안 뜸', /상한 정하기/.test(s.go) && !(await dlg()) && s.fit, s.go);
  ok('살 수 있는 현금', /\$2,140\.00/.test(s.text), s.text.slice(0, 60));
  await p.click('#aqOrder [data-qs="-1"]'); await wait(700); await p.click('#aqOrder .o-go'); await wait(600);
  await type('1000'); const d2 = await dlg(); await type('3000'); await wait(900); s = await sheet(p);
  ok('1회 → 하루 상한 저장 → 「길게 눌러 매수」', !!d2 && /^하루 상한/.test(d2.title) && JSON.stringify(S.limits) === '{"per_order":1000,"per_day":3000}' && s.go === '길게 눌러 매수' && !s.dis, JSON.stringify([d2, S.limits, s.go]));
  await p.click('#aqOrder [data-close]'); await wait(300); await p.click('#positionPanel .aq-tr-btns .buy'); await wait(1500);
  ok('상한이 있으면 다시 열 때 입력창이 안 뜸', !(await dlg()) && (await sheet(p)).go === '길게 눌러 매수');
  await p.click('#aqOrder [data-qs="1"]'); await p.click('#aqOrder [data-qs="1"]'); await p.click('#aqOrder [data-pc="-0.01"]'); await wait(1200); s = await sheet(p);
  ok('수량 + · 지금가 −1% 알약', s.qty === '3' && Math.abs(+s.price - 148.5) < 0.2, s.qty + ' ' + s.price);
  if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/order-sheet.png` });
  const live = () => S.posts.filter(x => x[0] === 'order' && x[1].mode === 'live');
  await p.click('#aqOrder .o-go'); await wait(500); ok('짧게 누르면 주문이 안 나감', live().length === 0);
  const bx = await p.locator('#aqOrder .o-go').boundingBox(); await p.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await p.mouse.down(); await wait(1600); await p.mouse.up(); await wait(1800);
  ok('1.2초 길게 → 지정가 주문 1건 · 화면 닫힘', live().length === 1 && live()[0][1].side === 'BUY' && live()[0][1].qty === 3 && /^w/.test(live()[0][1].client_id) && (await sheet(p)) === null, JSON.stringify(live().map(x => x[1])));
  let rows = await p.evaluate(() => [...document.querySelectorAll('#aqOrdList .aq-tr-n')].map(x => x.querySelector('b').textContent + '|' + x.querySelector('em').textContent));
  ok('「주문 · 체결」에 접수 줄', rows.length === 1 && /매수 3주/.test(rows[0]) && /접수/.test(rows[0]), rows.join());
  S.orders[0].status = '체결'; S.orders[0].filled_qty = 3; S.orders[0].filled_price = 148.4;
  await p.click('#positionPanel .aq-tr-h button'); await wait(1500);
  const t = await p.evaluate(() => ({ row: (document.querySelector('#aqOrdList .aq-tr-n') || {}).textContent || '', body: document.body.textContent }));
  ok('체결되면 줄이 바뀌고 알림', /체결/.test(t.row) && /NVDA 3주 매수 체결 · \$148\.40/.test(t.body), t.row.slice(0, 80));
  if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/order-list.png` });
  await p.click('#positionPanel .aq-fx-sw'); await wait(900);
  const q1 = await p.evaluate(() => ({ list: getComputedStyle(document.getElementById('aqOrdList')).display, chip: document.getElementById('aqOrdChip').textContent, hid: document.getElementById('aqOrdChip').hidden, on: document.querySelector('.aq-fx-sw').getAttribute('aria-checked') }));
  ok('「알림 모아 두기」 켜면 줄이 들어가고 개수만', q1.list === 'none' && q1.chip === '1' && !q1.hid && q1.on === 'true', JSON.stringify(q1));
  await p.click('#positionPanel .aq-fx-sw'); await wait(900);
  ok('끄면 다시 펼쳐짐', await p.evaluate(() => getComputedStyle(document.getElementById('aqOrdList')).display !== 'none'));
  // 매도 · 취소 · 시험 주문 · 장 마감
  await p.click('#positionPanel .aq-tr-btns .sell'); await wait(1500); s = await sheet(p);
  ok('매도 화면: 팔 수 있는 수량', /10주/.test(s.text) && s.go === '길게 눌러 매도', s.text.slice(0, 60));
  await p.click('#aqOrder .o-paper'); await wait(1800);
  ok('시험 주문은 paper로', S.posts.filter(x => x[0] === 'order' && x[1].mode === 'paper').length === 1 && (await sheet(p)) === null);
  await p.evaluate(() => { window.aqConfirm = async () => true; }); await p.click('#aqOrdList button.aq-tr-n'); await wait(1800);
  ok('접수 줄을 누르면 취소', S.posts.some(x => x[0] === 'orderCancel') && S.orders[0].status === '취소');
  S.open = false; await p.click('#positionPanel .aq-tr-btns .buy'); await wait(1500); s = await sheet(p);
  ok('정규장이 아니면 실제 주문 단추는 꺼지고 시험 주문만', s.dis && /정규장/.test(s.go), s.go);
  S.open = true; await p.evaluate(() => aqOrderClose());
  // 포트폴리오 현금
  await p.evaluate(() => { closeModal(); switchMobileTab('board'); setBoardSubtab('portfolio'); }); await wait(2500);
  const c = await p.evaluate(() => (document.getElementById('aqPvCash') || {}).textContent || '');
  ok('포트폴리오 현금 = 서버 값(직접 입력 없음)', /\$2,141|\$2,140/.test(c) && /매수 가능 금액/.test(c) && !/입력/.test(c), c);
  if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/order-cash.png` });
  ok('오류 없음', !errs.length, errs.join(' | ').slice(0, 300)); await ctx.close();

  // 모든 계정: 일반 계정(연결) · 미연결 계정 · 서버가 거절하는 계정
  const keep = S.limits; S.limits = null; ({ ctx, p, errs } = await make(390, 844, true, 'user')); await pos(p, 'NVDA');
  await p.click('#positionPanel .aq-tr-btns .buy'); await wait(1600);
  const ud = await p.evaluate(() => (document.querySelector('.aq-dlg.on .aq-dlg-t') || {}).textContent || '');
  ok('일반 계정도 상한이 없으면 입력창부터', /^1회 상한/.test(ud), ud);
  await p.click('.aq-dlg.on .no'); await wait(700); await p.click('#aqOrder [data-close]'); await wait(300); S.limits = keep;
  const ub = await p.evaluate(() => [...document.querySelectorAll('#positionPanel .aq-tr-btns button')].map(x => x.textContent).join());
  await p.click('#positionPanel .aq-tr-btns .buy'); await wait(1500); s = await sheet(p);
  ok('일반 계정: 매도 · 매수 · 주문 화면 · 살 수 있는 현금', ub === '매도,매수' && !!s && /\$2,140\.00/.test(s.text) && s.go === '길게 눌러 매수', ub + ' ' + (s && s.go));
  await p.evaluate(() => { aqOrderClose(); closeModal(); switchMobileTab('board'); setBoardSubtab('portfolio'); }); await wait(2200);
  const uc = await p.evaluate(() => (document.getElementById('aqPvCash') || {}).textContent || '');
  ok('일반 계정: 포트폴리오 현금이 보임', /\$2,14[01]/.test(uc) && !errs.length, uc); await ctx.close();
  ({ ctx, p, errs } = await make(390, 844, false, 'user')); await pos(p, 'NVDA');
  await p.click('#positionPanel .aq-tr-btns .buy'); await wait(1200); s = await sheet(p);
  ok('키 없는 계정: 매수 화면에서 「토스 키 넣으러 가기」', !!s && s.go === '토스 키 넣으러 가기' && !(await p.$('.aq-dlg')), s && s.go);
  await p.click('#aqOrder .o-go'); await wait(2200);
  const k = await p.evaluate(() => { const i = document.getElementById('aqGateKey'), r = i.getBoundingClientRect(); return { open: !document.getElementById('aqOrder').hidden, seen: r.width > 0 && r.top >= 0 && r.bottom <= innerHeight }; });
  ok('누르면 앱 키 입력 칸이 화면에 보임', !k.open && k.seen, JSON.stringify(k));
  await wait(500);
  const g = await p.evaluate(() => (document.getElementById('aqPvCash') || {}).textContent || '');
  ok('미연결 계정: 현금 칸에 이유', /토스를 연결하면/.test(g) && !errs.length, g); await ctx.close();
  // 서버(d320121)가 주는 문구를 화면에 그대로
  const ADM = '오늘은 관리자 계정만 주문할 수 있어요';
  for (const [msg, why, linked] of [[ADM, '오늘은 관리자 계정만 볼 수 있어요', true], ['시장과 종목이 맞지 않아요', '토스가 응답하지 않아요 — 잠시 뒤 다시', true], [ADM, '오늘은 관리자 계정만 볼 수 있어요', false]]) {
    S.refuse = msg; S.why = why; ({ ctx, p, errs } = await make(390, 844, linked, 'user')); await pos(p, 'NVDA');
    const who = linked ? '연결' : '미연결';
    const lt = await p.evaluate(() => (document.getElementById('aqOrdList') || {}).textContent || '');
    ok(`${who} · 주문 목록에 서버 문구 그대로: ${msg}`, lt === msg, lt);
    if (linked) {
      await p.click('#positionPanel .aq-tr-btns .buy'); await wait(1500); s = await sheet(p);
      ok(`${who} · 주문 화면에 서버 문구 그대로 · 주문 단추 꺼짐`, !!s && s.note === msg && s.dis, s && s.note);
      await p.evaluate(() => aqOrderClose());
    }
    await p.evaluate(() => { closeModal(); switchMobileTab('board'); try { setBoardSubtab('portfolio'); } catch (e) {} }); await wait(2300);
    const c = await p.evaluate(() => (document.querySelector('#aqPvCash small') || {}).textContent || '');
    ok(`${who} · 현금 칸에 cash_why 그대로: ${why}`, c === why && !errs.length, c + ' ' + errs.join('|').slice(0, 120));
    await ctx.close();
  }
  S.refuse = false; S.why = '';
  ({ ctx, p, errs } = await make(1280, 800, true)); await pos(p, 'NVDA');
  await p.click('#positionPanel .aq-tr-btns .buy'); await wait(1500);
  const w = await p.evaluate(() => { const o = document.getElementById('aqOrder').getBoundingClientRect(), bx = document.querySelector('#aqOrder .o-box').getBoundingClientRect(); return { left: o.left, wide: document.documentElement.classList.contains('aq-wide'), inside: bx.right <= innerWidth && bx.bottom <= innerHeight && bx.top >= 0 }; });
  ok('넓은 화면: 오른쪽 칸에 열리고 화면 안', w.inside && (!w.wide || w.left > 0) && !errs.length, JSON.stringify(w));
  if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/order-wide.png` });
  await ctx.close();
  console.log(fails ? `실패 ${fails}` : '모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('시험 실패', e.message); process.exit(1); });
