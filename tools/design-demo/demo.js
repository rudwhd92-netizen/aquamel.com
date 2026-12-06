/* 동작 시안용 가짜 서버 — 앱(index.html) 맨 아래에 끼워 넣어서 앱을 그대로 돌린다.
   서버로 가는 모든 요청(apiCall)을 이 파일이 대신 받아 가짜 값으로 답한다. 승인 · 거부 · 되돌리기 · 형세 승인 · 목표 승인은 상태가 실제로 바뀐다.
   종목 · 숫자는 모두 지어낸 것이다. 부모 화면(index.html 맞춤 줄)이 window.__demo.set('force' 같은 이름)으로 상황을 바꾼다. */
(function () {
  const D = window.DEMO_DATA, clone = x => JSON.parse(JSON.stringify(x)), sleep = ms => new Promise(r => setTimeout(r, ms));
  const S = { sc: 'force', role: 'admin', items: [], run: null, stocks: null, sf: null, reg: null, goal: null, saved: null };
  const now = () => new Date().toISOString();
  function load(sc) {
    S.sc = sc; S.role = sc === 'family' ? 'user' : 'admin';
    const T = clone(sc === 'night' || sc === 'mon' || sc === 'morning' || sc === 'quiet' ? D.today_night : D.today_force);
    S.run = T.run; S.stocks = T.stocks; S.items = T.items;
    S.sf = clone(sc === 'force' || sc === 'family' ? D.sf_press : D.sf_quiet);
    S.reg = clone(sc === 'mon' ? D.reg_open : D.reg_ok);
    S.goal = clone(sc === 'mon' ? { ok: true, approved: null, drafts: [], past: [], miss: [] } : D.goal1);
    if (sc === 'morning') { const st = ['done', 'expired', 'working']; S.items.forEach((it, i) => { it.status = st[i]; if (i === 0) it.fill = 181.9; }); S.items.push({ id: 9, rank: 4, status: 'cancelled', note: '거부 — 가격이 마음에 안 듦', mode: 'live', legs: [{ tk: 'BBBB', side: 'SELL', qty: 10, price: 97.8 }], why: {} }); S.run.checked = true; S.run.head = '간밤에 체결 1건 · 미체결 1건 · 주문 중 1건'; }
    if (sc === 'quiet') { S.items = []; S.run.head = '오늘은 할 일이 없어요'; }
    if (sc === 'night' || sc === 'mon') { S.run.head = '오늘 제안이에요'; }
    if (S.role === 'user') { S.sf.stk = {}; S.sf.act = { dir: '비중 줄이기', phase: '누르는 중', plain: '누르는 중이라 앞으로 더 눌릴 수 있어요. 털기 끝 신호가 나오면 다시 늘리자는 방향이에요.' }; }
  }
  const find = id => S.items.find(i => String(i.id) === String(id));
  const approved = () => S.goal && S.goal.approved;
  window.apiCall = async function (a, q) {
    q = q || {}; await sleep(140); const admin = S.role === 'admin';
    if (/^(manager|regime|goal|autoLink|score)/.test(a) && !admin) return { ok: false, error: 'admin only' };
    switch (a) {
      case 'managerToday': return clone({ ok: true, run: S.run, items: S.items, stocks: S.stocks, opinions: [], decide: [], codes: D.codes, reasons: [] });
      case 'managerApprove': { const it = find(q.id); if (it) { it.status = 'approved'; it.mode = q.mode === 'paper' ? 'paper' : 'live'; } return { ok: true, queued: true, mode: it && it.mode }; }
      case 'managerReject': { const it = find(q.id); if (it) { it.status = 'cancelled'; it.note = q.text ? '거부 — ' + q.text : '거부'; } return { ok: true }; }
      case 'managerUndo': { const it = find(q.id); if (it) { it.status = 'proposed'; it.note = ''; } return { ok: true }; }
      case 'managerCancel': { const it = find(q.id); if (it) { it.status = 'cancelled'; it.note = '취소'; } return { ok: true }; }
      case 'managerStock': return clone(D.mgStock[q.ticker] || D.mgStock.AAAA);
      case 'managerTrack': return clone(D.track);
      case 'managerScore': return q.mode === 'live' ? { ok: true, approved: 14, filled: 12, total: 820, since: '2026-11-10', asof: '2026-12-05', grades: { A: { 정답: 7, 애매: 2, 오답: 3 } } } : { ok: true, approved: 6, filled: 5, total: 140, since: '2026-11-18', asof: '2026-12-05', grades: { A: { 정답: 3, 애매: 1, 오답: 1 } } };
      case 'supplyFoot': return clone(S.sf);
      case 'forecastGet': return clone(D.fc);
      case 'regimeGet': return clone(S.reg);
      case 'regimeApprove': { if (S.reg.open) { S.reg.approved = { id: 'r9', label: S.reg.open.label, at: now(), action: 'regimeApprove' }; S.reg.history = (S.reg.history || []).concat([S.reg.approved]); S.reg.open = null; } return { ok: true, undo: 'u-reg' }; }
      case 'regimeReject': S.reg.open = null; return { ok: true, undo: 'u-reg' };
      case 'regimeSet': S.reg.approved = { id: 'r8', label: q.label, at: now(), action: 'regimeSet', text: q.text }; S.reg.open = null; S.reg.history = (S.reg.history || []).concat([S.reg.approved]); return { ok: true, undo: 'u-reg' };
      case 'goalGet': return clone(S.goal);
      case 'goalGap': return approved() ? clone(D.gap1) : { ok: true, distance: null, miss: [] };
      case 'goalDraft': { const d = clone(D.draft); d.regime = { label: S.reg.approved.label, at: S.reg.approved.at, basis: [S.reg.approved.text || '직접 전환'] }; return d; }
      case 'goalSave': { try { S.saved = JSON.parse(q.goal); } catch (e) { S.saved = null; } return { ok: true, id: 'd1', no: 1 }; }
      case 'goalApprove': { const g = S.saved || { mix: { long: 40, short: 30, cash: 30 }, items: [], wrong_if: [] }; S.goal.approved = { id: 'g9', no: 2, status: 'approved', regime_id: 'r9', regime: g.regime || { label: S.reg.approved.label }, approved_at: now(), made_at: now(), mix: g.mix, wrong_if: g.wrong_if || [], items: (g.items || []).map(i => Object.assign({ name: D.names[i.tk] || i.tk }, i)) }; return { ok: true, undo: 'u-goal' }; }
      case 'goalReject': case 'goalUndo': return { ok: true };
      case 'autoLinkGet': return { ok: true, on: { A: true }, signals: ['V_Main', 'V_Panic', 'T_KJP_Sharp', 'T_KJP_Wide', 'T_Claude_Sharp', 'T_Claude_Wide', 'A', 'RSI_Panic'], state: {} };
      case 'autoLinkSet': return { ok: true, on: JSON.parse(q.on || '{}'), signals: [], state: {} };
      case 'me': return { ok: true, user: { username: 'demo', role: S.role }, broker: { status: 'linked' } };
      default: return { ok: true };
    }
  };
  function paint() {
    try { _aqAuth.user = { username: 'demo', role: S.role }; } catch (e) {}
    document.body.setAttribute('data-role', S.role);
    try { _mg.d = null; _mg.tr = null; _sf.d = null; _sf.ts = 0; _fc.d = null; _fc.ts = 0; _tgt.reg = null; _tgt.goal = null; _tgt.gap = null; _aqChUser.g = false; ['data-chm', 'data-cht', 'data-chg'].forEach(k => document.body.removeAttribute(k)); } catch (e) {}
    try { document.querySelectorAll('#mg3Fl, #mg3Sh, #mg3Bt, #mg3Ud, #brSheet, #tgtEd, #mcSheet').forEach(x => x.remove()); document.body.style.overflow = ''; } catch (e) {}
    try { const t = S.role === 'admin' ? (S.sc === 'mon' ? 'goal' : (S.sc === 'quiet' || S.sc === 'morning') ? 'manager' : 'manager') : 'market'; switchMobileTab('ai'); setAiSubtab(t); } catch (e) { console.warn(e); }
  }
  function ready() {
    document.querySelectorAll('#aqAuth, #splashOverlay, #splashError').forEach(x => { x.style.display = 'none'; x.remove && x.remove(); });
    try { localStorage.setItem('aq_ai_intro', '1'); localStorage.setItem('aq_session_token', 'demo'); } catch (e) {}
    load(S.sc); paint();
  }
  window.__demo = { set(sc) { load(sc); paint(); }, get: () => S.sc, state: S };
  // 앱이 스스로 로딩 · 로그인 화면을 띄워도 계속 걷어 낸다(처음 몇 초)
  let n = 0; const iv = setInterval(() => { document.querySelectorAll('#aqAuth, #splashOverlay').forEach(x => { x.style.display = 'none'; }); if (++n > 40) clearInterval(iv); }, 250);
  if (document.readyState === 'complete') setTimeout(ready, 800); else window.addEventListener('load', () => setTimeout(ready, 1200));
})();
