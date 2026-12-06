// AI 메뉴 장(v10.02 시안 가지) 시험 — node tools/ui-test/chapters.js   (?chall 없이 · 실제 모양 그대로)
//   앱을 먼저 띄운다: python3 -m http.server 8773 &  · CHANNEL=msedge · 서버 응답은 모두 가짜
const { chromium } = require('playwright');
const URL = (process.env.URL || 'http://localhost:8773/index.html').split('?')[0];
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
const REG = { ok: true, approved: { id: 1, label: 'flat', at: '2026-12-01T00:00:00+00:00', action: 'regimeApprove' }, open: { id: 3, label: 'down', day: '2026-12-07' }, today: { label: 'down', count: 1 }, proposals: [], days: [], history: [], miss: [] };
const SF = { ok: true, d: '2026-12-08', at: '2026-12-08T09:30:00+00:00', names: { S1: '풋 쏠림' }, market: { on: ['S1'], vals: {}, state: '누르는 중', streak: 2 }, etf: { XLK: { label: '기술', on: ['S1'], state: '누르는 중' } }, stk: {}, cal: [{ date: '2026-12-10', title: '소비자물가', sort: '방향', scope: '시장' }], hist: [], miss: [] };
const FC = { ok: true, j: { at: '2026-12-08 07:30', items: [], close: { res: { verdict: '내림', p: { 내림: 48, 오름: 24 } } } }, score: {} };
async function open(b, role) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await ctx.route('https://aquamel.duckdns.org/**', r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => { if (!/discoverMotionView/.test(e.message)) errs.push(e.message); });
  await p.goto(URL, { timeout: 60000, waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500);
  await p.evaluate(({ role, REG, SF, FC }) => { document.querySelectorAll('#aqAuth, #splashOverlay').forEach(x => x.style.display = 'none'); if (role === 'admin') document.body.setAttribute('data-role', 'admin'); const real = window.apiCall; window.apiCall = async (a, q) => { if (a === 'supplyFoot') return JSON.parse(JSON.stringify(SF)); if (a === 'forecastGet') return JSON.parse(JSON.stringify(FC)); if (a === 'regimeGet') return JSON.parse(JSON.stringify(REG)); if (a === 'goalGet') return { ok: true, approved: null, drafts: [], past: [], miss: [] }; if (a === 'managerToday') return { ok: true, items: [], run: null }; return real ? real(a, q) : { ok: false }; }; }, { role, REG, SF, FC });
  return { p, ctx, errs };
}
const shown = p => p.evaluate(() => [...document.querySelectorAll('.mch')].filter(e => e.offsetParent !== null && e.getBoundingClientRect().height > 0).map(e => e.dataset.ch));
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  const { p, ctx, errs } = await open(b, 'admin');
  await p.evaluate(() => { switchMobileTab('ai'); setAiSubtab('market'); }); await p.waitForTimeout(1500);
  let v = await shown(p); ok('시장: 처음엔 「지금」 장만 보임', v.length > 0 && v.every(x => x === 'now'), JSON.stringify(v));
  ok('시장: 장 탭 6개(지금 · 이유 · 앞날 · 종목 · 성적) · 질문 제목 「지금 어때?」 1 / 5', await p.evaluate(() => [...document.querySelectorAll('.chb[data-k="m"] button')].map(b => b.textContent).join() === '지금,이유,대비,앞날,종목,성적' && /지금 어때\?/.test(document.querySelector('.chq[data-k="m"]').innerText) && /1 \/ 6/.test(document.querySelector('.chq[data-k="m"]').innerText)));
  await p.evaluate(() => document.querySelector('.chb[data-k="m"] button[data-c="ahead"]').click()); await p.waitForTimeout(300); v = await shown(p);
  ok('「앞날」을 누르면 그 장만 보임(주제 · 언제 흔들리나 · 수급 달력)', v.length > 0 && v.every(x => x === 'ahead'), JSON.stringify(v));
  ok('질문 제목이 「앞으로는?」 3 / 5로 바뀜 · 장 줄의 켜진 칸이 「앞날」', await p.evaluate(() => /앞으로는\?/.test(document.querySelector('.chq[data-k="m"]').innerText) && /4 \/ 6/.test(document.querySelector('.chq[data-k="m"]').innerText) && document.querySelector('.chb[data-k="m"] button.on').dataset.c === 'ahead'));
  ok('장 끝 「다음 · …」: 다음 장(종목)으로', await p.evaluate(() => { const n = [...document.querySelectorAll('.chnx[data-k="m"]')].find(e => e.offsetParent !== null); return !!n && /다음 · 내 종목은\?/.test(n.textContent); }));
  await p.evaluate(() => [...document.querySelectorAll('.chnx[data-k="m"]')].find(e => e.offsetParent !== null).click()); await p.waitForTimeout(200);
  ok('「다음」을 누르면 종목 장이 열림', await p.evaluate(() => document.body.getAttribute('data-chm') === 'mine'));
  ok('마지막 장(성적)에는 「다음」이 없음', await p.evaluate(() => { aqCh('m', 'proof'); return [...document.querySelectorAll('.chnx[data-k="m"]')].every(e => e.style.display === 'none' || e.offsetParent === null); }));
  ok('위계: 장 탭은 배경 없는 밑줄(2px) — 위 알약 탭과 모양이 다름', await p.evaluate(() => { const t = document.querySelector('#aiSubRow .xtab-btn.active'), c = document.querySelector('.chb[data-k="m"] button.on'); const tb = getComputedStyle(t).backgroundColor, cb = getComputedStyle(c).backgroundColor, ca = getComputedStyle(c, '::after'); return cb === 'rgba(0, 0, 0, 0)' && ca.height === '2px' && !!tb; }));
  // 오늘
  await p.evaluate(() => { _mg.d = { items: [{ id: 1, status: 'proposed', rank: 1, legs: [{ tk: 'AAAA', side: 'SELL', qty: 1, price: 1 }] }], run: { day: '2026-12-08', v3: true, head: '시험', result_at: '2026-12-08T14:00:00+00:00' } }; setAiSubtab('manager'); }); await p.waitForTimeout(1200);
  ok('오늘: 장 탭 3개(결정 · 계좌 · 성적) · 처음엔 「결정」', await p.evaluate(() => [...document.querySelectorAll('.chb[data-k="t"] button')].map(b => b.textContent).join() === '결정,계좌,성적' && document.body.getAttribute('data-cht') === 'dec'));
  await p.evaluate(() => aqCh('t', 'rec')); await p.waitForTimeout(200); v = await shown(p);
  ok('오늘 › 성적: 신뢰 기록이 링크 없이 장 안에 바로 펼쳐짐(누른 버튼별 · 거부 노트)', v.every(x => x === 'rec') && await p.evaluate(() => { const t = document.querySelector('.mch[data-ch="rec"]').innerText; return /누른 버튼별/.test(t) && /거부 노트/.test(t) && !/성적 한 장/.test(t); }), JSON.stringify(v));
  // 목표
  await p.evaluate(() => { _aqChUser.g = false; document.body.removeAttribute('data-chg'); setAiSubtab('goal'); }); await p.waitForTimeout(1500);
  ok('목표: 승인 기다리는 형세 제안이 있으면 「형세」 장이 먼저 열림', await p.evaluate(() => document.body.getAttribute('data-chg') === 'reg'), await p.evaluate(() => document.body.getAttribute('data-chg')));
  ok('목표: 장 탭 3개(형세 · 목표 · 거리)', await p.evaluate(() => [...document.querySelectorAll('.chb[data-k="g"] button')].map(b => b.textContent).join() === '형세,목표,거리'));
  ok('화면 오류 없음', !errs.length, errs.join(' | ').slice(0, 300)); await ctx.close();
  await b.close(); console.log(fails ? `FAIL ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
