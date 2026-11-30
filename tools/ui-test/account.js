// 로그아웃 · 계정 바뀜에 앞 계정 값이 남지 않는지 (v9.64) — node tools/ui-test/account.js
//   앱을 먼저 띄운다: python3 -m http.server 8773 &   · CHANNEL=msedge 로 설치된 브라우저를 쓸 수 있다
//   서버는 전부 가짜(진짜 서버로 가는 요청은 모두 가로챔) · 계정 · 매매는 지어낸 것
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:8773/index.html';
const wait = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };

const USERS = { tokA: { username: 'owner_a', role: 'admin' }, tokB: { username: 'user_b', role: 'user' } };
const TRADES = { tokA: [{ order_id: 'a1', market: 'US', symbol: 'NVDA', side: 'BUY', quantity: 10, price: 100, filled_at: '2026-10-05T14:00:00+00:00' }], tokB: [] };
const HOLD = { tokA: [{ symbol: 'NVDA', market: 'US', quantity: 10, avg_price: 100, last_price: 150 }], tokB: [] };
let down = false;
function answer(q) {
  const a = q.get('action'), t = q.get('token') || '';
  if (a === 'login') { const tok = q.get('username') === 'owner_a' ? 'tokA' : 'tokB'; return { ok: true, token: tok, user: USERS[tok], broker: null }; }
  if (a === 'logout') return { ok: true };
  if (!USERS[t]) return { ok: false, error: 'login required', needLogin: true };
  if (a === 'me') return { ok: true, user: USERS[t], broker: t === 'tokA' ? { status: 'linked', account_label: '시험' } : null };
  if (a === 'myTrades') return { ok: true, trades: TRADES[t], split_mismatch: [] };
  if (a === 'myHoldings') return { ok: true, holdings: HOLD[t] };
  if (a === 'userDataGet') return { ok: true, rows: q.get('dataType') === 'WATCHLIST' && t === 'tokA' ? [{ ticker: 'AAPL', market: 'US', col: 'short', addedAt: '2026-11-01T00:00:00Z' }] : [] };
  if (a === 'userDataSet') { sets.push([t, q.get('dataType'), q.get('rows')]); return { ok: true }; }
  return { ok: false, error: 'test' };
}
const sets = [];

const left = p => p.evaluate(() => {
  const all = Object.keys(localStorage), txt = k => localStorage.getItem(k) || '';
  return { owner: txt('aq_data_owner'), tok: !!txt('aq_session_token'),
    acct: all.filter(k => !/^aq_stash_/.test(k) && /NVDA|AAPL|"시험 일정/.test(txt(k)) && !/kjp|aq_names|MktCal|theme|version/.test(k)),
    cal: /시험 일정/.test(txt('aq_calendar_events')), stash: all.filter(k => /^aq_stash_/.test(k)) };
});
const screen = p => p.evaluate(() => ({
  login: document.getElementById('aqAuth').classList.contains('open'),
  live: ((document.getElementById('lvFeed') || {}).textContent || '').includes('NVDA') || [...document.querySelectorAll('#lvFeed .feed-item')].some(e => e.dataset.ticker === 'NVDA'),
  held: (() => { try { return ((computeHoldingsState().holdings) || []).map(h => h.ticker).join(); } catch (e) { return '?'; } })(),
  cached: (() => { try { return ((_dashLastComputed && _dashLastComputed.holdings) || []).map(h => h.ticker).join(); } catch (e) { return ''; } })(),
}));
const mylive = async p => { await p.evaluate(() => { document.querySelectorAll('#splashOverlay').forEach(x => x.style.display = 'none'); setMarket('US'); switchMobileTab('board'); setBoardSubtab('live'); }); await wait(3500); };
const ready = async p => { await p.waitForFunction(() => typeof aqAuthBoot === 'function' && document.readyState !== 'loading', null, { timeout: 60000 }); await wait(6000); };
const logout = async p => { await Promise.all([p.waitForNavigation({ timeout: 20000 }), p.evaluate(() => { window.aqConfirm = async () => true; aqAuthLogout(); })]); await ready(p); };
const login = async (p, name) => { await p.evaluate(n => { document.getElementById('aqLoginUser').value = n; document.getElementById('aqLoginPw').value = 'test-password'; aqAuthLogin(); }, name); await wait(4000); await ready(p); };

(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route(/aquamel\.duckdns\.org|script\.google/, r => {
    const u = new (require('url').URL)(r.request().url());
    if (down && u.searchParams.get('action') === 'me') return r.abort();
    r.fulfill({ contentType: 'application/javascript', body: `${u.searchParams.get('callback')}(${JSON.stringify(answer(u.searchParams))})` });
  });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 }); await ready(p);

  // 1) 관리자 계정
  await p.evaluate(() => localStorage.setItem('aq_session_token', 'tokA')); await p.reload({ waitUntil: 'domcontentloaded' }); await ready(p); await mylive(p);
  await p.evaluate(() => localStorage.setItem('aq_calendar_events', JSON.stringify([{ title: '시험 일정 A' }])));
  let s = await screen(p), l = await left(p);
  ok('앞 계정: 보유가 보이고 기기에 저장됨', s.held === 'NVDA' && s.live && l.owner === 'owner_a' && l.acct.length > 0, JSON.stringify({ s, l }));

  // 2) 로그아웃
  await logout(p); s = await screen(p); l = await left(p);
  ok('로그아웃: 로그인 창 · 기기에 계정 값 없음 · 화면이 들고 있던 보유도 없음', s.login && !l.tok && !l.owner && l.acct.length === 0 && !l.cal && !s.held && !s.cached && !s.live, JSON.stringify({ s, l }));
  ok('이 기기에만 있는 것(내 일정)은 그 아이디 몫으로 따로 둠', l.stash.join() === 'aq_stash_owner_a', l.stash.join());

  // 3) 다른 아이디
  await login(p, 'user_b'); await mylive(p); s = await screen(p); l = await left(p);
  ok('다른 아이디: 앞 계정 보유 · 관심 · 일정이 하나도 안 보임', !s.login && l.owner === 'user_b' && l.acct.length === 0 && !l.cal && !s.held && !s.cached && !s.live, JSON.stringify({ s, l }));
  ok('앞 계정 관심 종목이 새 계정 서버로 올라가지 않음', !sets.some(x => x[0] === 'tokB' && /AAPL|NVDA/.test(x[2] || '')), JSON.stringify(sets));

  // 4) 원래 아이디로 돌아오면
  await logout(p); await login(p, 'owner_a'); await mylive(p); s = await screen(p); l = await left(p);
  ok('원래 아이디로 다시: 보유는 서버에서 · 내 일정은 돌려받음', s.held === 'NVDA' && l.cal && l.owner === 'owner_a' && l.stash.length === 0, JSON.stringify({ s, l }));

  // 5) 로그아웃 없이 로그인이 풀림(세션 만료)
  await p.evaluate(() => localStorage.setItem('aq_session_token', 'expired')); await p.reload({ waitUntil: 'domcontentloaded' }); await wait(5000); await ready(p); s = await screen(p); l = await left(p);
  ok('세션이 끝나면: 로그인 창 · 계정 값 없음', s.login && !l.tok && l.acct.length === 0 && !s.held && !s.cached, JSON.stringify({ s, l }));

  // 6) 이번 수정 전에 앞 계정 값이 남아 버린 기기(주인 표시 없음) + 다른 아이디가 로그인된 상태
  await p.evaluate(() => { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('aquamel_vshape_trades', JSON.stringify([{ ticker: 'NVDA', action: '매수', qty: 10, price: 100, date: '2026-10-05' }])); localStorage.setItem('aq_toss_holdings', JSON.stringify({ 'US:NVDA': { qty: 10, avg: 100 } })); localStorage.setItem('aq_calendar_events', JSON.stringify([{ title: '시험 일정 기기' }])); localStorage.setItem('aq_session_token', 'tokB'); });
  await p.reload({ waitUntil: 'domcontentloaded' }); await wait(6000); await ready(p); await mylive(p); s = await screen(p); l = await left(p);
  ok('이미 남아 있던 기기: 새 버전을 열면 앞 계정 값이 지워짐', l.owner === 'user_b' && !l.acct.some(k => /trades|portfolio|toss|watch/.test(k)) && !s.held && !s.cached && !s.live && l.cal, JSON.stringify({ s, l }));

  // 7) 서버 응답이 없을 때는 지우지 않음
  await logout(p); await login(p, 'owner_a'); down = true; await p.reload({ waitUntil: 'domcontentloaded' }); await wait(4000); await ready(p); l = await left(p);
  ok('서버가 응답하지 않으면 로그인 · 값 그대로', l.tok && l.owner === 'owner_a' && l.acct.length > 0, JSON.stringify(l));
  down = false;
  ok('페이지 오류 없음', !errs.length, errs.join(' | ').slice(0, 300));
  console.log(fails ? `실패 ${fails}` : '모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('시험 실패', e.message); process.exit(1); });
