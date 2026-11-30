// 발견 › 밸런스종목 거르기 (v9.75) — node tools/ui-test/balance.js
//   파일은 이 저장소에서 바로 읽어 준다(웹 서버를 띄우지 않음) · 계정 · 보유는 가짜 · 시세 같은 공개 자료만 실제로 읽음(토큰은 떼고)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css', '.woff2': 'font/woff2' };
const wait = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
const HOLD = [['NVDA', 10, 100], ['AAPL', 8, 150], ['MSFT', 4, 300], ['XOM', 12, 90], ['JPM', 6, 150], ['LLY', 2, 700]];

(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  const open = async (role, w, h, holdings) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
    await ctx.route('http://aq.local/**', r => { const f = path.join(ROOT, decodeURIComponent(new (require('url').URL)(r.request().url()).pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
    await ctx.route(/aquamel\.duckdns\.org|script\.google/, r => {
      const req = r.request(), u = new (require('url').URL)(req.url()), a = u.searchParams.get('action');
      if (['getOneSheet', 'getBuyList', 'listSheetNames', 'dataStamps', 'getNames'].includes(a)) return r.continue({ url: req.url().replace(/([?&])token=[^&]*/, '$1x=') });
      if (req.method() !== 'GET') return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: '{"ok":false}' });
      let o = { ok: false, error: 'test' };
      if (a === 'me') o = { ok: true, user: { username: 'demo', role }, broker: holdings.length ? { status: 'linked', account_label: '예시' } : null };
      else if (a === 'myTrades') o = { ok: true, split_mismatch: [], trades: holdings.map(([s, q, p], i) => ({ order_id: 't' + i, market: 'US', symbol: s, side: 'BUY', quantity: q, price: p, filled_at: '2026-09-01T14:00:00+00:00' })) };
      else if (a === 'myHoldings') o = { ok: true, holdings: holdings.map(([s, q, p]) => ({ symbol: s, market: 'US', quantity: q, avg_price: p, last_price: p })) };
      else if (a === 'userDataGet') o = { ok: true, rows: [] };
      r.fulfill({ contentType: 'application/javascript', body: `${u.searchParams.get('callback')}(${JSON.stringify(o)})` });
    });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://aq.local/index.html', { waitUntil: 'domcontentloaded', timeout: 90000 });
    await p.evaluate(() => localStorage.setItem('aq_session_token', 'demo-token'));
    await p.reload({ waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => document.querySelectorAll('#buyPointsScroll .buy-point-item').length > 0 && document.querySelector('#aqDiscoverCategories button'), null, { timeout: 90000 });
    await p.evaluate(() => { document.querySelectorAll('#splashOverlay, #aqAuth').forEach(x => x.style.display = 'none'); setMarket('US'); switchMobileTab('discover'); });
    await wait(5000);
    // 「밸런스 종목」 이유는 밸런스 상위 5 중 RSI 35 미만 · 3개월 바닥권일 때만 붙는다 → 시험은 실제 후보 중 조건에 맞는 것을 상위에 올려 놓고 거르기를 본다
    if (holdings.length) await p.evaluate(() => { const low = c => { const f = findTickerSeries(c.tk); if (!f || !f.rows || f.rows.length < 20) return false; const cl = f.rows.map(r => Number(r.Close)).filter(v => v > 0), last = cl[cl.length - 1], rsi = calcRSI(cl), w = sampleTimeframe(f.rows, '3M').map(r => Number(r.Close)).filter(v => v > 0); return (rsi[rsi.length - 1] < 35 || w.filter(v => v < last).length / w.length <= 0.2) && !_aqDiscExcluded(c.tk, 'US') && !aqOverSignaledSet().has(c.tk); };
      const L = _balGet().cands.filter(low).slice(0, 5); window._balSim = () => ({ list: L }); });
    // 목록을 끝까지 펼쳐 견줄 수 있게
    await p.evaluate(() => { aqDiscoverKind('all'); _state.bpShown = 999; _state.feedShown = 999; buildBuyPointsCard(); });
    await wait(2500);
    return { p, ctx, errs };
  };
  const state = p => p.evaluate(() => {
    const row = document.getElementById('aqDiscoverCategories'), vis = id => { const e = document.getElementById(id); return !!e && e.getClientRects().length > 0; };
    const bs = [...row.querySelectorAll('button')];
    const feed = [...document.querySelectorAll('#feedScroll .feed-item')];
    return { pills: bs.map(x => x.textContent).join('|'), on: (bs.find(x => x.classList.contains('active')) || {}).textContent, fit: row.scrollWidth <= row.clientWidth + 1, h: Math.min(...bs.map(x => x.getBoundingClientRect().height)),
      feedVis: vis('feedCard'), balCard: vis('balanceCard'), title: document.querySelector('#buyPointsCard .card-header h2').textContent,
      feed: feed.map(x => x.dataset.ticker), withBal: feed.filter(x => /밸런스 종목/.test(x.querySelector('.feed-sub').textContent)).map(x => x.dataset.ticker),
      strip: [...document.querySelectorAll('#buyPointsScroll .buy-point-item[data-ticker]')].map(x => x.dataset.ticker),
      empty: (document.querySelector('#feedScroll .buy-points-empty') || {}).textContent || '', overflow: document.documentElement.scrollWidth - innerWidth };
  });
  const pick = async (p, kind) => { await p.click(`#aqDiscoverCategories button[data-kind="${kind}"]`); await wait(1500); await p.evaluate(() => { _state.bpShown = 999; _state.feedShown = 999; buildBuyPointsCard(); }); await wait(1500); };

  for (const [role, w, h] of [['admin', 390, 844], ['user', 360, 780], ['user', 1280, 800]]) {
    const who = `${role === 'admin' ? '관리자' : '일반 계정'} ${w}`;
    const { p, ctx, errs } = await open(role, w, h, HOLD);
    const all = await state(p);
    ok(`${who}: 알약 순서 · 한 줄 · 44px`, all.pills === '전체보기|V시그널|내부자매수|밸런스종목|선제안' && all.fit && all.h >= 43.5, JSON.stringify([all.pills, all.fit, all.h]));
    ok(`${who}: 전체보기에 이유가 「밸런스 종목」인 줄이 있음`, all.withBal.length > 0, `전체 ${all.feed.length} · 밸런스 ${all.withBal.join()}`);
    await pick(p, 'balance'); const v = await state(p);
    ok(`${who}: 밸런스종목 → 전체보기의 밸런스 줄만, 같은 순서`, v.on === '밸런스종목' && v.feed.join() === all.withBal.join() && v.withBal.length === v.feed.length, v.feed.join() + ' / ' + all.withBal.join());
    ok(`${who}: 로고 줄도 같은 종목 · 같은 피드(다른 화면 없음)`, v.strip.join() === v.feed.join() && v.feedVis && !v.balCard && v.title === '금주의 발견' && v.overflow <= 0, JSON.stringify([v.strip, v.feedVis, v.balCard, v.title, v.overflow]));
    if (process.env.OUT) { await p.evaluate(() => scrollTo(0, 0)); await wait(500); await p.screenshot({ path: `${process.env.OUT}/balance-${role}-${w}.png` }); }
    await pick(p, 'all'); const back = await state(p);
    ok(`${who}: 전체보기로 돌아가면 그대로`, back.feed.join() === all.feed.join(), `${back.feed.length} / ${all.feed.length}`);
    await p.evaluate(() => { switchMobileTab('board'); }); await wait(1200); await p.evaluate(() => aqBalGoList('main')); await wait(2500);
    const go = await state(p);
    ok(`${who}: 마이의 「밸런스 종목 보기」 → 발견 › 밸런스종목`, go.on === '밸런스종목' && (await p.evaluate(() => document.body.getAttribute('data-mtab'))) === 'discover', JSON.stringify([go.on, go.feed]));
    ok(`${who}: 오류 없음`, !errs.length, errs.join(' | ').slice(0, 250)); await ctx.close();
  }
  { const { p, ctx, errs } = await open('user', 390, 844, []);
    await pick(p, 'balance'); const v = await state(p);
    ok('보유가 없는 계정: 다른 알약처럼 빈 안내', !v.feed.length && v.empty === '표시할 밸런스종목 항목이 없어요.' && !errs.length, v.empty); await ctx.close(); }
  console.log(fails ? `실패 ${fails}` : '모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('시험 실패', e.message); process.exit(1); });
