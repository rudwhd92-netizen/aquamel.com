// 실제 앱 화면 시안 찍기 — node tools/design-demo/capture.js  (앱을 먼저 띄워 둔다: python3 -m http.server 8773 &)
//   앱을 그대로 가짜 서버(fixtures.js)로 돌려서 AI 메뉴의 실제 화면을 캡처한다. 종목 · 숫자는 모두 가짜.
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs'); const F = require('./fixtures');
const OUT = process.env.OUT || path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const URL = process.env.URL || 'http://localhost:8773/index.html';
async function open(b, role, kind) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block', colorScheme: 'dark' }); await ctx.route('https://aquamel.duckdns.org/**', r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => { if (!/discoverMotionView/.test(e.message)) errs.push(e.message); });
  await p.goto(URL, { timeout: 60000, waitUntil: 'domcontentloaded' }); await p.waitForTimeout(3000);
  const data = { today: F.mgToday({ force: kind.force }), stock: F.mgStock('AAAA'), track: F.mgTrack(), sf: F.supplyFoot({ press: kind.press, judge: kind.judge }), fc: F.forecast(), reg: kind.proposal ? F.regime(true) : F.regime2(), goal: kind.proposal ? { ok: true, approved: null, drafts: [], past: [], miss: [] } : F.goal1(), gap: F.gap1() };
  await p.evaluate(({ role, data }) => {
    document.querySelectorAll('#aqAuth, #splashOverlay').forEach(x => x.style.display = 'none'); if (role === 'admin') document.body.setAttribute('data-role', 'admin');
    try { localStorage.setItem('aq_ai_intro', '1'); } catch (e) {}
    window.apiCall = async (a, q) => { const J = x => JSON.parse(JSON.stringify(x)); if (a === 'supplyFoot') return J(data.sf); if (a === 'forecastGet') return J(data.fc); if (a === 'regimeGet') return J(data.reg); if (a === 'goalGet') return J(data.goal); if (a === 'goalGap') return J(data.gap); if (a === 'managerToday') return J(data.today); if (a === 'managerStock') return J(data.stock); if (a === 'managerTrack') return J(data.track); return { ok: true }; };
    if (role === 'admin') { _mg.mk = 'US'; _mg.ts = Date.now(); _mg.pxTs = Date.now(); _mg.d = JSON.parse(JSON.stringify(data.today)); _mg.tr = JSON.parse(JSON.stringify(data.track)); }
  }, { role, data });
  return { p, ctx, errs };
}
const shot = async (p, name, opt = {}) => {
  await p.waitForTimeout(opt.wait || 700);
  if (opt.full === false) { await p.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 86 }); console.log('shot', name); return; }
  // 탭 화면: 맨 아래 메뉴 · 떠 있는 단추는 가리고 AI 메뉴 영역(알약 탭 ~ 마지막 카드)만 길게 찍는다
  const box = await p.evaluate(() => {
    document.querySelectorAll('*').forEach(e => { const c = getComputedStyle(e); if (c.position === 'fixed' && !e.closest('#brSheet, .ops-sheet, #mg3Fl, #mg3Sh, #mcSheet, .tgt-ed')) e.style.visibility = 'hidden'; });
    window.scrollTo(0, 0); const vis = [...document.querySelectorAll('section.card[data-atab]')].filter(e => getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 4);
    const first = document.getElementById('aiSubtabs') && getComputedStyle(document.getElementById('aiSubtabs')).display !== 'none' ? document.getElementById('aiSubtabs') : vis[0];
    const top = first.getBoundingClientRect().top + scrollY, bot = Math.max(...vis.map(e => e.getBoundingClientRect().bottom + scrollY));
    return { y: Math.max(0, top - 14), h: Math.ceil(bot - top + 40) };
  });
  await p.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 86, fullPage: true, clip: { x: 0, y: box.y, width: 390, height: box.h } }); console.log('shot', name, box.h);
};
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  // ── 관리자 · 큰손 신호 켜진 밤 ──
  let { p, ctx, errs } = await open(b, 'admin', { press: true, judge: true, force: true });
  await p.evaluate(() => { switchMobileTab('ai'); setAiSubtab('manager'); }); await p.waitForTimeout(1500);
  await shot(p, 'today_1결정'); await p.evaluate(() => aqCh('t', 'acct')); await shot(p, 'today_2계좌'); await p.evaluate(() => aqCh('t', 'rec')); await shot(p, 'today_3성적');
  await p.evaluate(() => { aqCh('t', 'dec'); window.scrollTo(0, 0); aqMgr3Flow(); }); await shot(p, 'flow_하나씩결정', { full: false });
  await p.evaluate(() => { aqMgr3Reject(1); }); await shot(p, 'flow_거부이유', { full: false });
  await p.evaluate(() => { document.getElementById('mg3Sh')?.remove(); aqMgrAsk(1); }); await shot(p, 'flow_승인확인', { full: false });
  await p.evaluate(() => { try { aqMcSheetClose(); } catch (e) {} document.getElementById('mg3Sh')?.remove(); document.getElementById('mg3Fl')?.remove(); document.getElementById('mg3Bt')?.remove(); document.getElementById('mg3Ud')?.remove(); aqMgr3Trust(); }); await p.waitForTimeout(1200); await shot(p, 'today_신뢰기록', { full: false });
  await p.evaluate(() => { document.getElementById('brSheet')?.remove(); document.getElementById('mg3Fl')?.remove(); }); 
  await p.evaluate(() => { aqMgr3Close && aqMgr3Close(); document.getElementById('mg3Fl')?.remove(); aqMgrStock('AAAA'); }); await p.waitForTimeout(1500);
  await p.evaluate(() => { const b = document.getElementById('brSheetBody'); if (b) b.scrollTop = 0; }); await shot(p, 'report_1', { full: false });
  for (const [i, y] of [[2, 900], [3, 1800], [4, 2700], [5, 3600]]) { await p.evaluate(y => { const b = document.getElementById('brSheetBody'); if (b) b.scrollTop = y; }, y); await shot(p, 'report_' + i, { full: false, wait: 400 }); }
  await p.evaluate(() => { document.getElementById('brSheet')?.remove(); setAiSubtab('market'); }); await p.waitForTimeout(2200);
  for (const [k, n] of [['now', '1지금'], ['why', '2이유'], ['prep', '3대비'], ['ahead', '4앞날'], ['mine', '5종목'], ['proof', '6성적']]) { await p.evaluate(k => aqCh('m', k), k); await shot(p, 'market_' + n, { wait: 900 }); }
  await p.evaluate(() => setAiSubtab('goal')); await p.waitForTimeout(1800);
  for (const [k, n] of [['reg', '1형세'], ['goal', '2목표'], ['dist', '3거리']]) { await p.evaluate(k => aqCh('g', k), k); await shot(p, 'goal_' + n, { wait: 700 }); }
  console.log('오류', JSON.stringify(errs.slice(0, 5))); await ctx.close();
  // ── 관리자 · 새 형세 제안 ──
  ({ p, ctx, errs } = await open(b, 'admin', { proposal: true, press: true, judge: false }));
  await p.evaluate(() => { switchMobileTab('ai'); setAiSubtab('goal'); }); await p.waitForTimeout(1800); await shot(p, 'goal_제안_1형세');
  await ctx.close();
  // ── 가족 ──
  ({ p, ctx, errs } = await open(b, 'family', { press: true, judge: true }));
  await p.evaluate(() => { switchMobileTab('ai'); }); await p.waitForTimeout(2200); await shot(p, 'family_market_1지금'); await p.evaluate(() => aqCh('m', 'why')); await shot(p, 'family_market_2이유');
  console.log('오류', JSON.stringify(errs.slice(0, 5))); await ctx.close();
  await b.close();
})();
