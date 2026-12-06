// AI 메뉴 = 오늘 · 시장 · 목표 (v9.98) 시험 — node tools/ui-test/aimenu.js
//   앱을 먼저 띄운다: python3 -m http.server 8773 &  · CHANNEL=msedge · 서버 응답은 모두 가짜(가상 값)
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:8773/index.html';
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
const REG = { ok: true, approved: { id: 1, label: 'flat', at: '2026-12-01T00:00:00+00:00', action: 'regimeApprove' }, open: { id: 3, label: 'down', day: '2026-12-07' }, today: { label: 'down', count: 1 }, proposals: [], days: [], history: [], miss: [] };
const SF = { ok: true, d: '2026-12-08', at: '2026-12-08T09:30:00+00:00', names: {}, market: { on: [], vals: {}, state: '누르는 중', streak: 2 }, etf: {}, stk: {}, cal: [], hist: [], miss: [] };
const FC = { ok: true, j: { at: '2026-12-08 07:30', items: [], close: { res: { verdict: '내림', p: { 내림: 48, 오름: 24 } } } }, score: {} };
async function open(b, role) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await ctx.route('https://aquamel.duckdns.org/**', r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => { if (!/discoverMotionView/.test(e.message)) errs.push(e.message); });
  await p.goto(URL, { timeout: 60000, waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500);
  await p.evaluate(({ role, REG, SF, FC }) => {
    document.querySelectorAll('#aqAuth, #splashOverlay').forEach(x => x.style.display = 'none'); if (role === 'admin') document.body.setAttribute('data-role', 'admin'); else document.body.removeAttribute('data-role');
    window.__calls = []; const real = window.apiCall;
    window.apiCall = async (a, q) => { window.__calls.push(a); if (a === 'supplyFoot') return JSON.parse(JSON.stringify(SF)); if (a === 'forecastGet') return JSON.parse(JSON.stringify(FC)); if (a === 'regimeGet') return JSON.parse(JSON.stringify(REG)); if (a === 'goalGet') return { ok: true, approved: null, drafts: [], past: [], miss: [] }; if (a === 'managerToday') return { ok: true, items: [], run: null }; return real ? real(a, q) : { ok: false }; };
    try { localStorage.removeItem('aq_ai_intro'); } catch (e) {}
  }, { role, REG, SF, FC });
  return { p, ctx, errs };
}
const labels = p => p.evaluate(() => [...document.querySelectorAll('#aiSubRow .xtab-btn')].map(b => b.textContent.replace(/\s+/g, ' ').trim()));
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  // 관리자
  let { p, ctx, errs } = await open(b, 'admin');
  await p.evaluate(() => switchMobileTab('ai')); await p.waitForTimeout(1500);
  ok('관리자: 탭 줄 = 오늘 · 시장 · 목표', JSON.stringify(await labels(p)) === JSON.stringify(['오늘', '시장', '목표']), JSON.stringify(await labels(p)));
  await p.evaluate(() => setAiSubtab('market')); await p.waitForTimeout(1500);
  const m = await p.evaluate(() => { const vis = id => getComputedStyle(document.getElementById(id)).display !== 'none'; const ids = ['mktTopCard', 'forceCard', 'fcCard']; const order = ids.map(i => [...document.querySelectorAll('section.card')].indexOf(document.getElementById(i))); return { atab: document.body.dataset.atab, vis: ids.map(vis), order, mgr: vis('managerCard'), goal: vis('goalCard'), calls: window.__calls.slice() }; });
  ok('시장: 한 줄 결론 · 세력분석 · 예보가 한 화면에 보임 · 오늘 · 목표 카드는 숨김', m.atab === 'market' && m.vis.every(Boolean) && !m.mgr && !m.goal, JSON.stringify({ vis: m.vis, mgr: m.mgr, goal: m.goal }));
  ok('시장: 순서 = 한 줄 결론 → 예보 → 세력분석(v10.02 시안 가지: 장마다 앞날은 예보 주제가 먼저)', m.order[0] < m.order[2] && m.order[2] < m.order[1], JSON.stringify(m.order));
  ok('시장: supplyFoot + forecastGet을 함께 부름', m.calls.includes('supplyFoot') && m.calls.includes('forecastGet'), JSON.stringify(m.calls));
  const top = await p.evaluate(() => document.getElementById('mktTop').innerText.replace(/\s+/g, ' '));
  ok('한 줄 결론: 서버 값만 — 예보 내림 48% · 큰손 「누르는 중」', /내림 쪽/.test(top) && /48%/.test(top) && /누르는 중/.test(top), top);
  await p.evaluate(() => { window.__calls.length = 0; _fc.d = null; _sf.d = null; }); await p.evaluate(() => { setAiSubtab('manager'); setAiSubtab('market'); }); await p.waitForTimeout(800);
  // 옛 링크
  const old = await p.evaluate(() => { const r = {}; ['fc', 'force'].forEach(k => { setAiSubtab(k); r[k] = document.body.dataset.atab; }); return r; });
  ok('옛 링크 fc · force → 시장', old.fc === 'market' && old.force === 'market', JSON.stringify(old));
  // 점
  await p.evaluate(() => { _mg.d = { items: [{ id: 1, status: 'proposed' }] }; _tgt.reg = { ok: true, open: { id: 3, label: 'down' } }; setAiSubtab('market'); _aqAiDotsPaint(); });
  const dots = await p.evaluate(() => [...document.querySelectorAll('#aiSubRow .xtab-btn')].map(b => b.textContent.trim() + ':' + !!b.querySelector('.aq-dt')));
  ok('탭 점: 오늘(결정 대기) · 목표(형세 제안)에만 · 시장은 없음', JSON.stringify(dots) === JSON.stringify(['오늘:true', '시장:false', '목표:true']), JSON.stringify(dots));
  await p.evaluate(() => { _mg.d = { items: [] }; _tgt.reg = { ok: true, open: null }; _aqAiDotsPaint(); });
  ok('결정이 끝나면 점이 사라짐', await p.evaluate(() => !document.querySelector('#aiSubRow .aq-dt')));
  // 기본 탭
  const def = await p.evaluate(() => { _mg.d = { items: [{ status: 'proposed' }] }; const a = _aqAgrpDef('ai'); _mg.d = { items: [] }; return [a, _aqAgrpDef('ai')]; });
  ok('들어올 때 기본 탭: 결정 대기가 있으면 오늘 · 없으면 시장', def[0] === 'manager' && def[1] === 'market', JSON.stringify(def));
  // 오늘 맨 위 형세 제안 한 장
  await p.evaluate(() => { setAiSubtab('manager'); }); await p.waitForTimeout(1200);
  await p.evaluate(async () => { if (!document.getElementById('mgReg')) { const d = document.createElement('div'); d.id = 'mgReg'; document.getElementById('mgBox') ? document.getElementById('mgBox').prepend(d) : document.body.appendChild(d); } _tgt.regAt = 0; await _mgRegPeek(); });
  const reg = await p.evaluate(() => document.getElementById('mgReg').innerText.replace(/\s+/g, ' '));
  ok('오늘 맨 위: 서버의 형세 제안이 있으면 한 장 · 목표에서 보기', /새 형세 제안/.test(reg) && /내림|하락/.test(reg) && /목표에서 보기/.test(reg), reg);
  // 큰손 대응 제안(kind:force) 카드 — 오늘 탭 · 같은 승인 길
  const fcard = await p.evaluate(() => { _mg.d = { items: [{ id: 5, kind: 'force', status: 'proposed', legs: [] }, { id: 6, kind: 'x', status: 'proposed', legs: [] }] }; const a = _mgForceCard().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); _mg.d = { items: [{ id: 6, kind: 'x', status: 'proposed', legs: [] }] }; return [a, _mgForceCard()]; });
  ok('오늘: kind:force 제안이 있으면 「큰손 대응 제안」 카드(1건) · 없으면 안 그림', /큰손 대응 제안/.test(fcard[0]) && /1건 있어요/.test(fcard[0]) && fcard[1] === '', fcard[0]);
  // 처음 안내
  await p.evaluate(() => { try { localStorage.removeItem('aq_ai_intro'); } catch (e) {} setAiSubtab('market'); }); await p.waitForTimeout(500);
  ok('처음 안내 한 줄이 뜸', await p.evaluate(() => !!document.getElementById('aiIntro') && /오늘/.test(document.getElementById('aiIntro').innerText)));
  await p.evaluate(() => aqAiIntroOk()); await p.waitForTimeout(300);
  ok('「알겠어요」 뒤엔 사라지고 다시 안 뜸', await p.evaluate(() => { const a = !document.getElementById('aiIntro'); setAiSubtab('manager'); setAiSubtab('market'); return a && !document.getElementById('aiIntro') && localStorage.getItem('aq_ai_intro') === '1'; }));
  ok('안내는 계정 맞춤(내 것)에 실려 다른 기기에서도 안 뜸', await p.evaluate(() => _AQ_MINE.includes('aq_ai_intro')));
  await p.evaluate(() => setAiSubtab('goal')); await p.waitForTimeout(1200);
  ok('목표 탭은 그대로 열림', await p.evaluate(() => document.body.dataset.atab === 'goal' && getComputedStyle(document.getElementById('goalCard')).display !== 'none'));
  // AI 1호 초안(서버 goalGet.draft · src ai) — 형세가 안 맞으면 승인 못 함 · 맞으면 승인 / 거절
  const dr = async (draftLabel) => { await p.evaluate(({ REG, draftLabel }) => { const real = window.apiCall; window.apiCall = async (a, q) => { if (a === 'goalGet') return { ok: true, approved: null, past: [], miss: [], draft: { id: 'd1', src: 'ai', made_at: '2026-12-08T01:20:00+00:00', regime: { label: draftLabel }, mix: { long: 40, short: 30, cash: 30 }, items: [], wrong_if: [] } }; if (a === 'regimeGet') return JSON.parse(JSON.stringify(Object.assign({}, REG, { open: null, approved: { id: 1, label: 'down', at: '2026-12-08T00:00:00+00:00', action: 'regimeApprove' } }))); return real(a, q); }; setAiSubtab('manager'); setAiSubtab('goal'); }, { REG, draftLabel }); await p.waitForTimeout(1500); return p.evaluate(() => document.getElementById('goalBox').innerText.replace(/\s+/g, ' ')); };
  let g1 = await dr('down'); ok('AI 1호 초안(내림철)이 형세와 맞으면: 「AI 1호 초안」 · 승인 / 거절', /AI 1호 초안/.test(g1) && /아직 목표 없음/.test(g1) && await p.evaluate(() => /승인/.test(document.querySelector('[id^="tgtDo_"]').innerText)), g1.slice(0, 160));
  g1 = await dr('up'); ok('형세가 바뀐 뒤 옛 형세의 초안: 「형세가 바뀌어 다시 만들어야 해요」 · 승인 단추 없음', /형세가 바뀌어 다시 만들어야 해요/.test(g1) && await p.evaluate(() => !document.querySelector('[id^="tgtDo_"]')), g1.slice(0, 200));
  ok('관리자: 화면 오류 없음', !errs.length, errs.join(' | ').slice(0, 300)); await ctx.close();
  // 가족
  ({ p, ctx, errs } = await open(b, 'family'));
  await p.evaluate(() => switchMobileTab('ai')); await p.waitForTimeout(1500);
  const fam = await p.evaluate(() => ({ atab: document.body.dataset.atab, row: getComputedStyle(document.getElementById('aiSubtabs')).display, labels: [...document.querySelectorAll('#aiSubRow .xtab-btn')].map(b => b.textContent.trim()), mgr: getComputedStyle(document.getElementById('managerCard')).display, goal: getComputedStyle(document.getElementById('goalCard')).display, mkt: getComputedStyle(document.getElementById('forceCard')).display }));
  ok('가족: 시장 하나 · 탭 줄 없음 · 오늘 · 목표 안 보임', fam.atab === 'market' && fam.row === 'none' && fam.labels.join() === '시장' && fam.mgr === 'none' && fam.goal === 'none' && fam.mkt !== 'none', JSON.stringify(fam));
  const fl = await p.evaluate(() => { setAiSubtab('manager'); const a = document.body.dataset.atab; setAiSubtab('goal'); return [a, document.body.dataset.atab]; });
  ok('가족이 오늘 · 목표 링크로 와도 시장', fl[0] === 'market' && fl[1] === 'market', JSON.stringify(fl));
  ok('가족: 오늘 · 목표용 서버 호출 없음(regimeGet · goal*)', await p.evaluate(() => !window.__calls.some(c => /^(regime|goal|managerToday)/.test(c))), await p.evaluate(() => JSON.stringify(window.__calls)));
  ok('가족: 화면 오류 없음', !errs.length, errs.join(' | ').slice(0, 300)); await ctx.close();
  await b.close(); console.log(fails ? `FAIL ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
