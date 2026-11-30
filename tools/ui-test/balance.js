// 발견 › 밸런스종목 (v9.74) — node tools/ui-test/balance.js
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
    await wait(3500);
    return { p, ctx, errs };
  };
  const state = p => p.evaluate(() => {
    const row = document.getElementById('aqDiscoverCategories'), vis = id => { const e = document.getElementById(id); return !!e && e.getClientRects().length > 0; };
    const bs = [...row.querySelectorAll('button')];
    return { pills: bs.map(x => x.textContent).join('|'), on: (bs.find(x => x.classList.contains('active')) || {}).textContent, fit: row.scrollWidth <= row.clientWidth + 1, h: Math.min(...bs.map(x => x.getBoundingClientRect().height)),
      bal: vis('balanceCard'), feed: vis('feedCard'), title: document.querySelector('#buyPointsCard .card-header h2').textContent, rows: document.querySelectorAll('#balList .bal-row').length,
      sum: (document.getElementById('balSummary') || {}).textContent.slice(0, 40), list: (document.getElementById('balList') || {}).textContent.slice(0, 60),
      strip: [...document.querySelectorAll('#buyPointsScroll .buy-point-item[data-ticker]')].map(x => x.dataset.ticker), first: [...document.querySelectorAll('#balList .bal-row')].slice(0, 10).map(x => x.dataset.ticker),
      overflow: document.documentElement.scrollWidth - innerWidth };
  });
  const pick = async (p, kind) => { await p.click(`#aqDiscoverCategories button[data-kind="${kind}"]`); await wait(2600); };

  for (const [role, w, h] of [['admin', 390, 844], ['user', 360, 780], ['user', 1280, 800]]) {
    const who = `${role === 'admin' ? '관리자' : '일반 계정'} ${w}`;
    const { p, ctx, errs } = await open(role, w, h, HOLD);
    let v = await state(p);
    ok(`${who}: 알약 순서 · 한 줄 · 44px · 평소엔 피드`, v.pills === '전체보기|V시그널|내부자매수|밸런스종목|선제안' && v.fit && v.h >= 43.5 && v.feed && !v.bal, JSON.stringify([v.pills, v.fit, v.h, v.feed, v.bal]));
    await pick(p, 'balance'); v = await state(p);
    ok(`${who}: 밸런스종목 → 밸런스 화면 · 그룹 요약 · 목록, 피드는 숨김`, v.on === '밸런스종목' && v.bal && !v.feed && v.rows > 0 && /내 계좌 그룹/.test(v.sum) && v.title === '밸런스 상위' && v.overflow <= 0, JSON.stringify([v.on, v.bal, v.feed, v.rows, v.title, v.sum, v.list, v.overflow]));
    ok(`${who}: 위 로고 줄 = 아래 목록 상위 10 · 보유 종목은 없음`, v.strip.length > 0 && v.strip.every((t, i) => t === v.first[i]) && !v.strip.some(t => HOLD.some(x => x[0] === t)), v.strip.join() + ' / ' + v.first.join());
    if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/balance-${role}-${w}.png` });
    await p.evaluate(() => document.getElementById('balSortBtn').click()); await wait(300); await p.click('#balSortMenu button[data-mode="bal"]'); await wait(2000); v = await state(p);
    ok(`${who}: 정렬을 바꾸면 목록 · 로고 줄이 같이`, v.rows > 0 && v.strip.every((t, i) => t === v.first[i]), v.strip.slice(0, 4).join() + ' / ' + v.first.slice(0, 4).join());
    if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/balance-sort-${role}-${w}.png` });
    await p.evaluate(() => document.querySelector('#balList .bal-row').click()); await wait(1800);
    const sheet = await p.evaluate(() => { const e = document.getElementById('balMrCanvas'); return !!e && e.getClientRects().length > 0 && !!document.querySelector('.bal-mr'); });
    ok(`${who}: 종목 줄을 누르면 겹쳐 보기`, sheet);
    await p.evaluate(() => { try { aqMcSheetClose(); } catch (e) {} }); await wait(900);
    await p.evaluate(() => { document.getElementById('balSortBtn').click(); }); await wait(200); await p.click('#balSortMenu button[data-mode="add"]'); await wait(1200);
    await pick(p, 'all'); v = await state(p);
    ok(`${who}: 전체보기로 돌아가면 피드 · 「금주의 발견」`, v.feed && !v.bal && v.title === '금주의 발견', JSON.stringify([v.feed, v.bal, v.title]));
    await p.evaluate(() => { switchMobileTab('board'); }); await wait(1200); await p.evaluate(() => aqBalGoList('main')); await wait(3000); v = await state(p);
    ok(`${who}: 마이의 「밸런스 종목 보기」 → 발견 › 밸런스종목`, v.on === '밸런스종목' && v.bal && v.rows > 0 && (await p.evaluate(() => document.body.getAttribute('data-mtab'))) === 'discover', JSON.stringify([v.on, v.bal, v.rows]));
    await p.evaluate(() => switchMobileTab('news')); await wait(900);
    ok(`${who}: 다른 메뉴에는 밸런스 화면이 안 보임`, !(await state(p)).bal);
    ok(`${who}: 오류 없음`, !errs.length, errs.join(' | ').slice(0, 250)); await ctx.close();
  }
  { const { p, ctx, errs } = await open('user', 390, 844, []);
    await pick(p, 'balance'); const v = await state(p);
    ok('보유가 없는 계정: 이유를 보임', v.bal && !v.feed && /보유 종목이 없어요/.test(v.list) && !errs.length, v.list); await ctx.close(); }
  console.log(fails ? `실패 ${fails}` : '모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('시험 실패', e.message); process.exit(1); });
