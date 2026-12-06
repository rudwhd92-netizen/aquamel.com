// 발견 ATR 기준이 계정에 저장되는지 (v9.96) — node tools/ui-test/atr.js
//   앱을 먼저 띄운다: python3 -m http.server 8773 &   · CHANNEL=msedge 로 설치된 브라우저를 쓸 수 있다
//   서버는 전부 가짜(진짜 서버로 가는 요청은 모두 가로챔) · 계정은 지어낸 것
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:8773/index.html';
const wait = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
const USERS = { tokA: { username: 'owner_a', role: 'admin' }, tokB: { username: 'user_b', role: 'user' } };
const DB = { tokA: {}, tokB: {} };   // 계정별 userData
function answer(q) {
  const a = q.get('action'), t = q.get('token') || '';
  if (a === 'login') { const tok = q.get('username') === 'owner_a' ? 'tokA' : 'tokB'; return { ok: true, token: tok, user: USERS[tok], broker: null }; }
  if (a === 'logout') return { ok: true };
  if (!USERS[t]) return { ok: false, error: 'login required', needLogin: true };
  if (a === 'me') return { ok: true, user: USERS[t], broker: null };
  if (a === 'myTrades') return { ok: true, trades: [], split_mismatch: [] };
  if (a === 'myHoldings') return { ok: true, holdings: [] };
  if (a === 'userDataGet') return { ok: true, rows: DB[t][q.get('dataType')] || [] };
  if (a === 'userDataSet') { DB[t][q.get('dataType')] = JSON.parse(q.get('rows')); return { ok: true }; }
  return { ok: false, error: 'test' };
}
const ready = async p => { await p.waitForFunction(() => typeof aqAuthBoot === 'function' && document.readyState !== 'loading', null, { timeout: 60000 }); await wait(6000); };
const atr = p => p.evaluate(() => ({ v: aqDiscAtr(), raw: localStorage.getItem('aq_disc_atr') }));
async function device(b, tok) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route(/aquamel\.duckdns\.org|script\.google/, r => { const u = new (require('url').URL)(r.request().url()); r.fulfill({ contentType: 'application/javascript', body: `${u.searchParams.get('callback')}(${JSON.stringify(answer(u.searchParams))})` }); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(t => { try { if (!localStorage.getItem('aq_session_token')) localStorage.setItem('aq_session_token', t); } catch (e) {} }, tok);
  await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 }); await ready(p); return { p, ctx, errs };
}
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  // 1) 기기 1: 관리자 계정 — 기본은 8, 12로 바꾸면 계정에 올라감
  const d1 = await device(b, 'tokA');
  let r = await atr(d1.p); ok('처음엔 기본 8%', r.v === 8, JSON.stringify(r));
  await d1.p.evaluate(() => aqSetAtrPick(12)); await wait(4000);
  r = await atr(d1.p); ok('12%로 바꾸면 이 기기에 12', r.v === 12, JSON.stringify(r));
  const head = (DB.tokA.MY_ITEMS || [])[0]; ok('계정(MY_ITEMS)에 s:atr가 올라감', !!head && (head.items || []).some(p => p[0] === 's:atr' && JSON.parse(p[1]) === 12), JSON.stringify(head && head.items));
  // 2) 기기 2: 같은 계정 · 빈 기기 — 로그인하면 계정 값을 받음
  const d2 = await device(b, 'tokA'); await wait(3000);
  r = await atr(d2.p); ok('다른 기기(빈 기기)에서도 12', r.v === 12, JSON.stringify(r));
  // 3) 기기 2에서 시장 연동(-1)으로 바꾸면 기기 1도 받음
  await d2.p.evaluate(() => aqSetAtrPick(-1)); await wait(3500);
  await d1.p.evaluate(() => aqMineSync()); await wait(3500);
  r = await atr(d1.p); ok('다른 기기에서 바꾼 값(시장 연동)을 받음', r.v === -1, JSON.stringify(r));
  // 4) 계정이 바뀌었다 돌아와도 유지(계정 바뀔 때 기기 값을 비우는 길)
  await d1.p.evaluate(() => aqAccountReset('user_b')); r = await atr(d1.p); ok('다른 계정으로 바뀌면 그 계정 몫(기본 8)', r.v === 8, JSON.stringify(r));
  await d1.p.evaluate(() => aqAccountReset('owner_a')); r = await atr(d1.p); ok('원래 계정으로 돌아오면 그대로(-1)', r.v === -1, JSON.stringify(r));
  // 5) 로그아웃으로 다 비워져도 다시 로그인하면 계정에서 되돌림
  await d1.p.evaluate(() => { localStorage.removeItem('aq_disc_atr'); localStorage.removeItem('aqMineBase1'); aqMineSync(); }); await wait(4000);
  r = await atr(d1.p); ok('기기 값이 사라져도 로그인하면 계정 값(-1)을 되돌림 · 계정 값을 기본으로 덮지 않음', r.v === -1 && /^(.*)$/.test(r.raw || ''), JSON.stringify(r));
  const h2 = (DB.tokA.MY_ITEMS || [])[0]; ok('계정에 남은 값도 그대로', (h2.items || []).some(p => p[0] === 's:atr' && JSON.parse(p[1]) === -1));
  // V시그널 필터(v10.01)도 같은 길로 계정에 저장 — 다른 기기에서도 같게
  await d1.p.evaluate(() => aqSigHideToggle('V_Vol', true)); await wait(4000);
  const hh = (DB.tokA.MY_ITEMS || [])[0]; ok('V시그널 필터: 계정(MY_ITEMS)에 s:sigh가 올라감', !!hh && (hh.items || []).some(p => p[0] === 's:sigh' && JSON.parse(p[1]).includes('V_Vol')), JSON.stringify(hh && hh.items));
  const d3 = await device(b, 'tokA'); await wait(3000); ok('V시그널 필터: 다른 기기(빈 기기)에서도 숨김 목록이 같음', await d3.p.evaluate(() => JSON.stringify(aqSigHide()) === '["V_Vol"]'), await d3.p.evaluate(() => localStorage.getItem('aq_sig_hide')));
  ok('화면 오류 없음', !d1.errs.length && !d2.errs.length, (d1.errs.concat(d2.errs)).join(' | ').slice(0, 200));
  await b.close(); console.log(fails ? `FAIL ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
