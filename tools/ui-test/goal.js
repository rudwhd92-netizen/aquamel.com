// AI › 목표 시험 (v9.94 · 서버 #80 · v10.13 장 구조 맞춤) — node tools/ui-test/goal.js   (?chall 없이 그대로 돌림)
//   앱을 먼저 띄운다: python3 -m http.server 8773 & · CHANNEL=msedge · 서버 응답은 모두 가짜(가상 종목 · 가짜 수치) · 관리자 계정으로 시험
//   v10.02부터 목표 화면은 장 3개(형세 · 목표 · 거리)로 나뉘고 처음엔 「형세」 장만 보임 → 이 시험은 세 장을 모두 펼친 채(data-chg=all) 내용을 확인한다.
//   장 넘김(한 번에 한 장 · 「다음」)은 tools/ui-test/chapters.js가 본다.
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const OUT = process.env.OUT || path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const URL = process.env.URL || 'http://localhost:8773/index.html';
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
const miss = k => [{ key: k, why: '기록 없음' }];
const REG0 = () => ({ ok: true, approved: null, today: null, open: null, proposals: [], days: [], history: [], miss: [].concat(miss('approved'), miss('today'), miss('open')) });
const GOAL0 = () => ({ ok: true, approved: null, drafts: [], past: [], miss: miss('approved') });
const DRAFT = () => ({ ok: true, regime: { label: 'down', at: '2026-12-08T01:20:00+00:00', basis: ['직접 전환'] }, wrong_if: [], miss: [],
  items: [{ tk: 'AAAA', name: 'AAAA 회사', bag: 'long', view: 'core', group: '오래 모은다', current: 40, target: 40, src: 'owner' }, { tk: 'BBBB', name: 'BBBB 회사', bag: 'short', view: 'trend', group: '흐름을 탄다', current: 30, target: 30, src: 'owner' },
    { tk: 'CCCC', name: 'CCCC 회사', bag: null, view: 'auto', group: '맡긴다', current: 5, target: 0, src: 'owner' }, { tk: 'DDDD', name: 'DDDD 회사', bag: 'long', view: 'core', group: '오래 모은다', current: 0, target: 0, src: 'owner' },
    { tk: 'EEEE', name: 'EEEE 회사', bag: null, view: null, group: '', current: 0, target: 0, src: 'owner' }, { tk: '$CASH', name: '현금', bag: 'cash', view: null, group: '계좌를 지킨다', current: 25, target: 25, src: 'owner' }] });
async function open(b, w, h, S, admin) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', colorScheme: 'dark' }); await ctx.route('https://aquamel.duckdns.org/**', r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => { if (!/discoverMotionView/.test(e.message)) errs.push(e.message); });
  await p.goto(URL, { timeout: 60000, waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500);
  await p.evaluate(({ S, admin }) => {
    document.querySelectorAll('#aqAuth, #splashOverlay').forEach(x => x.style.display = 'none'); if (admin !== false) document.body.setAttribute('data-role', 'admin'); else document.body.removeAttribute('data-role');
    window.__S = S; window.__calls = []; window.__toast = []; window.aqToast = m => window.__toast.push(m);
    const real = window.apiCall;
    window.apiCall = async (a, q) => {
      const st = window.__S; window.__calls.push([a, JSON.parse(JSON.stringify(q || {}))]);
      if (a === 'regimeGet') return JSON.parse(JSON.stringify(st.reg)); if (a === 'goalGet') return JSON.parse(JSON.stringify(st.goal)); if (a === 'goalGap') return JSON.parse(JSON.stringify(st.gap || { ok: true, distance: null, miss: [] }));
      if (a === 'goalDraft') return JSON.parse(JSON.stringify(st.draft)); if (st.on && st.on[a]) { const f = typeof st.on[a] === 'string' ? eval('(' + st.on[a] + ')') : st.on[a]; return await f(q || {}, st); }
      if (/^(goal|regime)/.test(a)) return { ok: true, undo: 'tok-' + a, id: (q || {}).id || 'x' };
      return real ? real(a, q) : { ok: false };
    };
    document.body.setAttribute('data-chg', 'all');   // 형세 · 목표 · 거리 세 장을 모두 펼침(확인할 「목표」 · 「거리」 장이 접혀 있으면 글자를 못 찾음)
    switchMobileTab('ai'); setAiSubtab('goal');
  }, { S, admin });
  await p.waitForTimeout(1200); return { p, ctx, errs };
}
const T = p => p.evaluate(() => document.getElementById('goalBox').innerText.replace(/\s+/g, ' '));
const calls = (p, n) => p.evaluate(n => window.__calls.filter(c => c[0] === n), n);
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  // 1) 아무 기록이 없는 날(12/7 밤 전)
  let { p, ctx, errs } = await open(b, 390, 844, { reg: REG0(), goal: GOAL0() });
  let t = await T(p);
  ok('기록 없음: 형세 「값 없음 · 기록 없음」 + 첫 판정 12/7 밤 안내 · 직접 바꾸기 단추는 열려 있음', /승인한 형세가 아직 없어요/.test(t) && /12월 7일\(월\) 밤/.test(t) && /오늘 나스닥 판정이 없어요/.test(t) && /값 없음 — 기록 없음/.test(t) && /직접 형세 바꾸기/.test(t), t.slice(0, 160));
  ok('기록 없음: 목표 초안 단추는 잠김 + 「형세를 먼저 승인」 · 남은 거리는 「값 없음」 · goalGap은 안 부름', /형세를 먼저 승인하면/.test(t) && await p.evaluate(() => [...document.querySelectorAll('.tgt-act.one button.g')].every(x => x.disabled)) && /승인한 목표가 없어요/.test(t) && (await calls(p, 'goalGap')).length === 0);
  ok('AI 메뉴 탭 줄에 「목표」가 있고 눌려 있음', await p.evaluate(() => { const x = document.querySelector('#aiSubRow [data-atab="goal"]'); return !!x && x.classList.contains('active') && document.body.dataset.atab === 'goal'; }));
  await p.screenshot({ path: path.join(OUT, 'goal_none.png'), fullPage: false });
  // 직접 형세 바꾸기
  await p.evaluate(() => aqTgtRegSetAsk()); await p.waitForTimeout(400);
  ok('직접 바꾸기 시트: 상승·횡보·하락 + 사유 필수 — 둘 다 있어야 켜짐', await p.evaluate(() => document.querySelectorAll('#tgtLb button').length === 3 && document.getElementById('tgtGo').disabled));
  await p.evaluate(() => document.querySelector('#tgtLb button[data-k="flat"]').click()); ok('형세만 고르면 아직 잠김', await p.evaluate(() => document.getElementById('tgtGo').disabled));
  await p.locator('#tgtTx').fill('  200일선   근처에서   횡보  '); await p.waitForTimeout(100); ok('사유까지 쓰면 켜짐', await p.evaluate(() => !document.getElementById('tgtGo').disabled));
  await p.screenshot({ path: path.join(OUT, 'goal_set.png') });
  await p.locator('#tgtGo').click(); await p.waitForTimeout(600); let c = (await calls(p, 'regimeSet'))[0];
  ok('regimeSet {label:flat, text} · 공백 한 칸으로', !!c && JSON.stringify(c[1]) === JSON.stringify({ label: 'flat', text: '200일선 근처에서 횡보' }), JSON.stringify(c));
  ok('성공: 시트 닫힘 · 되돌리기 20초 알림 · 다시 불러옴(regimeGet 2번 이상)', await p.evaluate(() => !document.getElementById('mg3Sh') && !!document.getElementById('tgtUd') && +document.querySelector('#tgtUd .n').textContent >= 19) && (await calls(p, 'regimeGet')).length >= 2);
  await p.locator('#tgtUd button').click(); await p.waitForTimeout(500); c = (await calls(p, 'goalUndo'))[0];
  ok('되돌리기: goalUndo {id: 서버가 준 undo 값}', !!c && c[1].id === 'tok-regimeSet', JSON.stringify(c));
  ok('오류 없음', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();

  // 2) 서버 제안이 열려 있는 날
  const REG1 = { ok: true, approved: { id: 'r1', label: 'up', at: '2026-11-20T02:00:00+00:00', by: 1, text: '직접 전환', action: 'regimeSet' }, today: { day: '2026-12-07', session: '2026-12-07', label: 'down', close: 18420.5, ma50: 18900.25, ma200: 19100, count: 10 }, open: { id: 3, day: '2026-12-07', label: 'down', status: 'open' }, proposals: [], days: [{ day: '2026-12-07' }], history: [{ id: 'r1', label: 'up', at: '2026-11-20T02:00:00+00:00', by: 1, text: '직접 전환', action: 'regimeSet' }], miss: [] };
  ({ p, ctx, errs } = await open(b, 390, 844, { reg: REG1, goal: GOAL0() })); t = await T(p);
  ok('서버 제안 카드: 오름철 → 내림철 · 10거래일째 · 승인 / 거절(v9.98 이름)', /오름철 → 내림철/.test(t) && /내림철 쪽이 10거래일째/.test(t) && await p.evaluate(() => /거절/.test(document.querySelector('.tgt-prop .tgt-act').innerText) && /승인/.test(document.getElementById('tgtRegOk').innerText)), t.slice(0, 200));
  ok('오늘 나스닥: 종가 · 50일선 · 200일선 숫자 + 규칙 설명 + 「시험 전 초안」', /종가와 50일선이 모두 200일선 아래/.test(t) && /18,420\.5/.test(t) && /19,100/.test(t) && /시험 전 초안/.test(t));
  await p.screenshot({ path: path.join(OUT, 'goal_regime.png'), fullPage: false });
  await p.locator('#tgtRegOk').click(); await p.waitForTimeout(600); c = (await calls(p, 'regimeApprove'))[0];
  ok('승인: regimeApprove {id:3} · 되돌리기 알림', !!c && JSON.stringify(c[1]) === JSON.stringify({ id: 3 }) && await p.evaluate(() => !!document.getElementById('tgtUd')));
  await p.evaluate(() => { document.getElementById('tgtUd')?.remove(); });
  await p.evaluate(() => aqTgtRegNoAsk(3)); await p.waitForTimeout(300);
  ok('미승인 시트: 사유는 선택(비어도 켜짐)', await p.evaluate(() => !document.getElementById('tgtGo').disabled && /선택/.test(document.getElementById('tgtTxL').textContent)));
  await p.locator('#tgtTx').fill('아직 이르다'); await p.locator('#tgtGo').click(); await p.waitForTimeout(500); c = (await calls(p, 'regimeReject'))[0];
  ok('미승인: regimeReject {id:3, text}', !!c && JSON.stringify(c[1]) === JSON.stringify({ id: 3, text: '아직 이르다' }), JSON.stringify(c));
  await p.evaluate(() => { window.__S.on = { regimeApprove: async () => ({ ok: false, error: '열린 제안 없음' }) }; });
  await p.locator('#tgtRegOk').click(); await p.waitForTimeout(500);
  ok('서버 오류: 서버 글을 알림으로 · 단추 다시 켜짐', await p.evaluate(() => window.__toast.some(x => /열린 제안 없음/.test(x)) && !document.getElementById('tgtRegOk').disabled));
  ok('오류 없음', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();

  // 3) 승인한 형세 + 초안 고치기
  const REG2 = { ok: true, approved: { id: 'r2', label: 'down', at: '2026-12-08T01:20:00+00:00', by: 1, text: '직접 전환', action: 'regimeSet' }, today: null, open: null, proposals: [], days: [], history: [], miss: [] };
  const S3 = { reg: REG2, goal: GOAL0(), draft: DRAFT(), on: {} };
  S3.on.goalSave = "async q => { window.__saved = JSON.parse(q.goal); return { ok: true, undo: 'tok-save', id: 'g1' }; }";
  S3.on.goalApprove = "async q => ({ ok: true, undo: 'tok-ap', id: q.id })";
  ({ p, ctx, errs } = await open(b, 390, 844, S3));
  ok('승인한 형세가 있으면 초안 단추가 켜짐', await p.evaluate(() => [...document.querySelectorAll('.tgt-act.one button.g')].some(x => !x.disabled && /초안/.test(x.textContent))));
  await p.locator('.tgt-act.one button.g').first().click(); await p.waitForTimeout(900);
  ok('goalDraft 호출 · 편집 화면이 뜸(내림철 형세)', (await calls(p, 'goalDraft')).length === 1 && await p.evaluate(() => !!document.getElementById('tgtEd') && /내림철 형세/.test(document.querySelector('#tgtEd .tgt-top').innerText)));
  const sm = () => p.evaluate(() => document.getElementById('tgtSm').innerText.replace(/\s+/g, ' '));
  ok('처음 합계 95%(주머니 없는 종목 5%는 못 넣음) → 저장 잠김 · 「남은 5.00%를 현금에」', /합계 95\.00%/.test(await sm()) && /남은 5\.00%를 현금에/.test(await sm()) && await p.evaluate(() => document.getElementById('tgtAp').disabled && document.getElementById('tgtSv').disabled));
  ok('주머니 없는 종목(맡긴다 · 운영 사상 없음)은 0%로 잠겨 이유가 보임', await p.evaluate(() => { const r = [...document.querySelectorAll('#tgtEd .tgt-it.lk')].map(x => x.innerText.replace(/\s+/g, ' ')); return r.length === 2 && /맡긴다/.test(r.join()) && /운영 사상이 없어서/.test(r.join()); }));
  ok('관심 종목(DDDD)은 0%에서 시작', await p.evaluate(() => document.querySelector('.tgt-it[data-tk="DDDD"] input').value === '0'));
  await p.screenshot({ path: path.join(OUT, 'goal_editor.png') });
  await p.locator('.tgt-it[data-tk="AAAA"] input').fill('35'); await p.locator('.tgt-it[data-tk="DDDD"] input').fill('5'); await p.waitForTimeout(150);
  ok('고치면 합계 · 차이가 바로 바뀜(AAAA −5.0%p · DDDD +5.0%p) · 합계 95 그대로', await p.evaluate(() => /−5\.0%p/.test(document.querySelector('[data-df="AAAA"]').textContent) && /\+5\.0%p/.test(document.querySelector('[data-df="DDDD"]').textContent)) && /합계 95\.00%/.test(await sm()));
  await p.locator('.tgt-fix').click(); await p.waitForTimeout(150);
  ok('「현금에」를 누르면 합계 100% · 저장 켜짐', /합계 100\.00%/.test(await sm()) && await p.evaluate(() => !document.getElementById('tgtAp').disabled && document.querySelector('.tgt-it[data-tk="$CASH"] input').value === '30'));
  await p.locator('.tgt-add').click(); await p.locator('#tgtWr input').first().fill('나스닥이 200일선 위로 올라오면'); await p.waitForTimeout(100);
  await p.evaluate(() => { window.__S.on.goalSave = async q => { window.__saved = JSON.parse(q.goal); return { ok: false, error: '3배 인버스 합 10% 초과' }; }; });
  await p.locator('#tgtAp').click(); await p.waitForTimeout(500);
  ok('서버가 저장을 거절하면 편집 화면이 그대로 · 서버 글이 보임 · 승인은 안 부름', await p.evaluate(() => !!document.getElementById('tgtEd') && /3배 인버스 합 10% 초과/.test(document.getElementById('tgtEr').textContent) && !document.getElementById('tgtAp').disabled) && (await calls(p, 'goalApprove')).length === 0);
  await p.evaluate(() => { window.__S.on.goalSave = async q => { window.__saved = JSON.parse(q.goal); return { ok: true, undo: 'tok-save', id: 'g1' }; }; });
  await p.locator('#tgtAp').click(); await p.waitForTimeout(700);
  const sv = await p.evaluate(() => window.__saved);
  ok('goalSave: 서버가 준 형세 그대로 · 주머니별 합 · 목표 0%인 종목은 뺌 · 고친 것만 owner', JSON.stringify(sv.regime) === JSON.stringify(DRAFT().regime) && JSON.stringify(sv.mix) === JSON.stringify({ long: 40, short: 30, future: 0, defense: 30 }) && sv.items.length === 4 && sv.items.every(i => i.target > 0 && i.bag) && !sv.items.some(i => ['CCCC', 'EEEE'].includes(i.tk)), JSON.stringify(sv).slice(0, 260));
  ok('goalSave: 틀렸다고 볼 조건 {text} · 빈 줄은 안 보냄', JSON.stringify(sv.wrong_if) === JSON.stringify([{ text: '나스닥이 200일선 위로 올라오면' }]));
  c = (await calls(p, 'goalApprove'))[0];
  ok('이어서 goalApprove {id: 저장이 준 id} · 편집 화면 닫힘 · 되돌리기 알림', !!c && c[1].id === 'g1' && await p.evaluate(() => !document.getElementById('tgtEd') && !!document.getElementById('tgtUd') && document.body.style.overflow === ''));
  ok('오류 없음', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();

  // 4) 승인한 목표 + 남은 거리(같은 형세 아래 — 바꿀 수 없음)
  const GOAL1 = { ok: true, approved: { id: 'g1', no: 1, status: 'approved', regime_id: 'r2', regime: { label: 'down', at: '2026-12-08T01:20:00+00:00', basis: [] }, approved_at: '2026-12-08T03:00:00+00:00', made_at: '2026-12-08T02:50:00+00:00', mix: { long: 40, short: 30, cash: 30 }, wrong_if: [{ text: '나스닥이 200일선 위로 올라오면' }],
    items: [{ tk: 'AAAA', name: 'AAAA 회사', bag: 'long', view: 'core', target: 35, src: 'owner' }, { tk: 'DDDD', name: 'DDDD 회사', bag: 'long', view: 'core', target: 5, src: 'ai' }, { tk: 'BBBB', name: 'BBBB 회사', bag: 'short', view: 'trend', target: 30, src: 'owner' }, { tk: '$CASH', name: '현금', bag: 'cash', target: 30, src: 'owner' }] }, drafts: [], past: [{ id: 'g0', status: 'ended', regime: { label: 'up' }, approved_at: '2026-11-21T00:00:00+00:00', mix: { long: 50, short: 30, cash: 20 } }], miss: [] };
  const GAP1 = { ok: true, day: '2026-12-08', goal_id: 'g1', distance: 8.2, miss: [], bags: { long: { current: 40, target: 40, diff: 0 }, short: { current: 38, target: 30, diff: -8 }, cash: { current: 22, target: 30, diff: 8 } },
    items: [{ tk: 'AAAA', bag: 'long', current: 40, target: 35, diff: -5 }, { tk: 'DDDD', bag: 'long', current: 0, target: 5, diff: 5 }, { tk: 'BBBB', bag: 'short', current: 38, target: 30, diff: -8 }, { tk: '$CASH', bag: 'cash', current: 22, target: 30, diff: 8 }] };
  ({ p, ctx, errs } = await open(b, 390, 844, { reg: REG2, goal: GOAL1, gap: GAP1 })); t = await T(p);
  ok('같은 형세 아래에서도 본부장 계정은 다시 승인할 수 있음(서버방 12/6): 잠금 문구 없음 · 새 목표 초안 단추 있음', !/이 형세에서는 목표를 바꿀 수 없어요/.test(t) && /새 목표 초안 만들기/.test(t));
  ok('승인한 목표: 주머니 합 · 종목 줄(AAAA 35% · DDDD 5% AI 초안) · 틀렸다고 볼 조건', /장기 40\.0%/.test(t) && /AAAA 회사/.test(t) && /AI 초안/.test(t) && /나스닥이 200일선 위로 올라오면/.test(t));
  ok('남은 거리: 8.2% · 기준 12/8 · 주머니별 지금 → 목표 · 차이', /계좌에서 옮겨야 하는 몫 8\.2%/.test(t) && /기준 12\/8/.test(t) && /단기 38\.0% → 30\.0%/.test(t) && /−8\.0%p/.test(t));
  ok('오늘의 한 걸음: 가장 먼 종목 1개(BBBB 줄이기 −8.0%p) + 그다음 순서', /오늘의 한 걸음/.test(t) && /BBBB 회사 줄이기/.test(t) && /현금 늘리기/.test(t) && /주문은 안 나가요/.test(t));
  ok('지난 목표 접힘 → 누르면 1건', /지난 목표 1건/.test(t) && !/끝난 목표/.test(t));
  await p.screenshot({ path: path.join(OUT, 'goal_gap.png'), fullPage: false });
  const hh = await p.evaluate(() => Math.ceil(document.querySelector('#goalCard').getBoundingClientRect().bottom + scrollY + 120)); await p.setViewportSize({ width: 390, height: Math.min(hh + 140, 3600) }); await p.waitForTimeout(500); await p.screenshot({ path: path.join(OUT, 'goal_full.png') });
  ok('오류 없음', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();

  // 5) 남은 거리 값 없음 · 저장한 초안 · 일반 계정
  const GOAL2 = JSON.parse(JSON.stringify(GOAL1)); GOAL2.drafts = [{ id: 'd9', no: 2, status: 'draft', regime: { label: 'down' }, made_at: '2026-12-09T01:00:00+00:00', mix: { long: 45, short: 25, cash: 30 }, items: [], wrong_if: [] }]; GOAL2.approved.regime_id = 'old';
  ({ p, ctx, errs } = await open(b, 390, 844, { reg: REG2, goal: GOAL2, gap: { ok: true, distance: null, miss: [{ key: 'AAAA', why: '보유 평가액 없음' }, { key: '$CASH', why: '현금 없음' }] } })); t = await T(p);
  ok('거리 값 없음: 숫자를 지어내지 않고 이유 그대로(보유 평가액 없음 · 현금 없음)', /남은 거리 값 없음/.test(t) && /AAAA — 보유 평가액 없음/.test(t) && /\$CASH — 현금 없음/.test(t));
  ok('형세가 바뀐 뒤: 「새 목표 초안 만들기」 켜짐 · 저장해 둔 초안 #2에 승인 / 거절', /새 목표 초안 만들기/.test(t) && /저장해 둔 초안 #2/.test(t) && await p.evaluate(() => /거절/.test(document.querySelector('[id^="tgtDo_"]').parentElement.innerText)));
  await p.locator('[id^="tgtDo_"]').click(); await p.waitForTimeout(500); c = (await calls(p, 'goalApprove'))[0];
  ok('저장해 둔 초안 승인: goalApprove {id:d9}', !!c && c[1].id === 'd9');
  await p.evaluate(() => aqTgtGoalNoAsk('d9')); await p.waitForTimeout(300); await p.locator('#tgtTx').fill('비중이 과해요'); await p.locator('#tgtGo').click(); await p.waitForTimeout(500); c = (await calls(p, 'goalReject'))[0];
  ok('초안 미승인: goalReject {id:d9, text}', !!c && JSON.stringify(c[1]) === JSON.stringify({ id: 'd9', text: '비중이 과해요' }), JSON.stringify(c));
  await ctx.close();
  ({ p, ctx, errs } = await open(b, 390, 844, { reg: REG0(), goal: GOAL0() }, false));
  ok('일반 계정: 탭 줄에 「목표」가 없고 눌러도 AI예보로 감 · 서버를 부르지 않음', await p.evaluate(() => !document.querySelector('#aiSubRow [data-atab="goal"]') && document.body.dataset.atab !== 'goal' && !window.__calls.some(c => /^(goal|regime)/.test(c[0]))));
  await p.evaluate(() => { window.aqToast = () => {}; const c = document.getElementById('goalCard'); c.style.display = 'block'; aqGoalRender(); }); await p.waitForTimeout(300);
  ok('일반 계정이 직접 열어도 「관리자 계정에서만」 · 서버를 안 부름', await p.evaluate(() => /관리자 계정에서만/.test(document.getElementById('goalBox').innerText) && !window.__calls.some(c => /^(goal|regime)/.test(c[0]))));
  await ctx.close();

  // 5-2) v10.05 서버 #83: 새 모양(주머니 4개 · basis) + 비중 기준 단추
  const GOAL4 = JSON.parse(JSON.stringify(GOAL1)); GOAL4.approved.mix = { long: 40, short: 20, future: 10, defense: 30 }; GOAL4.approved.mix_basis = 'mv';
  GOAL4.approved.items = [{ tk: 'AAAA', name: 'AAAA 회사', bag: 'long', view: 'core', target: 40, src: 'owner' }, { tk: 'BBBB', name: 'BBBB 회사', bag: 'short', view: 'trend', target: 20, src: 'owner' }, { tk: 'FFFF', name: 'FFFF 회사', bag: 'future', view: 'trend', target: 10, src: 'owner' }, { tk: '$CASH', name: '현금', bag: 'defense', target: 30, src: 'owner' }];
  const GAP4 = { ok: true, day: '2026-12-08', goal_id: 'g1', basis: 'mv', distance: 6, miss: [], bags: { long: { current: 40, target: 40, diff: 0 }, short: { current: 26, target: 20, diff: -6 }, future: { current: 4, target: 10, diff: 6 }, defense: { current: 30, target: 30, diff: 0 } },
    items: [{ tk: 'AAAA', bag: 'long', current: 40, target: 40, diff: 0 }, { tk: 'BBBB', bag: 'short', current: 26, target: 20, diff: -6 }, { tk: 'FFFF', bag: 'future', current: 4, target: 10, diff: 6 }, { tk: '$CASH', bag: 'defense', current: 30, target: 30, diff: 0 }] };
  ({ p, ctx, errs } = await open(b, 390, 844, { reg: REG2, goal: GOAL4, gap: GAP4 })); t = await T(p);
  await p.evaluate(() => { document.getElementById('goalBox').scrollIntoView(); }); await p.screenshot({ path: path.join(OUT, 'goal_4bags.png') });
  ok('주머니 4개(서버 새 모양): 승인한 목표에 장기 · 단기 · 미래 · 방어 · 현금이 각각 보임', /장기 40\.0%/.test(t) && /단기 20\.0%/.test(t) && /미래 10\.0%/.test(t) && /방어 · 현금 30\.0%/.test(t) && /FFFF 회사/.test(t), t.slice(0, 260));
  ok('남은 거리 주머니별: 미래 4.0% → 10.0% · +6.0%p, 방어 · 현금 줄도', /미래/.test(t) && /4\.0% → 10\.0%/.test(t) && /\+6\.0%p/.test(t) && /방어 · 현금/.test(t));
  ok('비중 기준 단추: 평가금(눌림) · 원금 · goalGap에 basis:mv', await p.evaluate(() => [...document.querySelectorAll('.pv-seg button')].map(x => x.textContent + (x.classList.contains('on') ? '*' : '')).join('|').includes('평가금 기준*|원금 기준')) && (await calls(p, 'goalGap')).every(c => c[1].basis === 'mv'));
  await p.evaluate(() => { window.__S.gap = Object.assign(JSON.parse(JSON.stringify(window.__S.gap)), { basis: 'cost', miss: [{ key: 'FFFF', why: '원금 없음' }] }); aqTgtBasis('cost'); }); await p.waitForTimeout(600);
  t = await T(p); c = (await calls(p, 'goalGap')).pop();
  ok('원금 기준을 누르면 goalGap {basis:cost} · 기기에 저장 · 값 없음은 이유 그대로(FFFF 원금 없음)', !!c && c[1].basis === 'cost' && await p.evaluate(() => localStorage.getItem('aq_tgt_basis') === 'cost') && /FFFF \(원금 없음\)/.test(t), JSON.stringify(c));
  await p.evaluate(() => { const e = [...document.querySelectorAll('#goalBox .pv-seg')].find(x => /평가금/.test(x.textContent)); e && e.scrollIntoView({ block: 'start' }); window.scrollBy(0, -80); }); await p.waitForTimeout(300); await p.screenshot({ path: path.join(OUT, 'goal_basis.png') });
  await p.evaluate(() => { aqTgtDraftOpen(); }); await p.waitForTimeout(500);
  ok('초안을 열면 goalDraft에도 같은 기준(basis:cost)', (await calls(p, 'goalDraft')).some(x => x[1].basis === 'cost'));
  ok('오류 없음(주머니 4개)', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();

  // 6) 작은 화면(360×640)
  ({ p, ctx, errs } = await open(b, 360, 640, { reg: REG2, goal: GOAL0(), draft: DRAFT(), on: { goalSave: "async () => ({ ok: true, id: 'g1' })" } }));
  await p.evaluate(() => aqTgtDraftOpen()); await p.waitForTimeout(800);
  const g = await p.evaluate(() => { const ov = document.getElementById('tgtEd'), foot = document.querySelector('.tgt-foot').getBoundingClientRect(), bt = document.getElementById('tgtAp').getBoundingClientRect(); return { sw: document.querySelector('#tgtEd .tgt-body').scrollWidth, cw: document.querySelector('#tgtEd .tgt-body').clientWidth, fb: foot.bottom, vh: innerHeight, bh: bt.height, bb: bt.bottom, minIn: Math.min(...[...document.querySelectorAll('#tgtEd .tgt-in')].map(x => x.getBoundingClientRect().height)) }; });
  ok('작은 화면: 편집 화면 가로 넘침 없음 · 아래 바가 화면 안 · 단추 52 · 입력 칸 44 이상', g.sw <= g.cw + 1 && g.fb <= g.vh + 1 && g.bb <= g.vh + 1 && g.bh >= 50 && g.minIn >= 44, JSON.stringify(g));
  await p.screenshot({ path: path.join(OUT, 'goal_small.png') });
  await p.evaluate(() => aqTgtEdClose());
  ok('닫으면 스크롤 잠금 풀림', await p.evaluate(() => document.body.style.overflow === '' && !document.getElementById('tgtEd')));
  ok('오류 없음', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();
  await b.close(); console.log(fails ? '\n실패 ' + fails + '건' : '\n모두 통과'); process.exit(fails ? 1 : 0);
})();
