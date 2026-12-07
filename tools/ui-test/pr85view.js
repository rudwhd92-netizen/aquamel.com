// 서버 PR #85가 새로 준 칸을 앱이 읽는지 (v10.06) — node tools/ui-test/pr85view.js
//   cap25(25% 상한) · market.proxy / etf.proxy(대신 봄) · goalGet.draft_state · 주문 응답 session · 예보 tks / tks_on · 값이 없으면 아무것도 안 그림
const { chromium } = require('playwright');
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
const URL = process.env.URL || 'http://localhost:8773/index.html';
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await ctx.route('https://aquamel.duckdns.org/**', r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => { if (!/discoverMotionView/.test(e.message)) errs.push(e.message); });
  await p.goto(URL, { timeout: 60000, waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500);
  await p.evaluate(() => { document.querySelectorAll('#aqAuth, #splashOverlay').forEach(x => x.style.display = 'none'); });
  const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  // ── cap25 ──
  const cap = await p.evaluate(() => {
    const mk = c => ({ id: 7, rank: 1, status: 'proposed', mode: 'live', legs: [{ tk: 'AAAA', side: 'BUY', qty: 10, price: 100 }], why: {}, cap25: c });
    const out = {};
    out.right_held = _mgRight(mk({ held: true, limit: 25 })); out.right_ok = _mgRight(mk({ held: false, limit: 25 })); out.right_none = _mgRight({ id: 7, status: 'proposed', legs: [] });
    const sheet = c => { _mg.d = { items: [mk(c)], run: { cash: 5000, v3: false } }; _mg.px = {}; try { aqMgrAsk(7); } catch (e) { return 'ERR ' + e.message; } const t = (document.querySelector('.mg-sh') || {}).innerText || ''; try { aqMcSheetClose(); } catch (e) {} return t.replace(/\s+/g, ' '); };
    out.sheet_held = sheet({ held: true, limit: 25, tk: 'AAAA', now_pct: 20, after_pct: 28.5, order_pct: 8.5, basis: 'night', why: null });
    out.sheet_ok = sheet({ held: false, limit: 25, tk: 'AAAA', now_pct: 5, after_pct: 9, order_pct: 4, basis: 'night', why: null });
    out.sheet_miss = sheet({ held: null, limit: 25, tk: 'AAAA', now_pct: null, after_pct: null, order_pct: null, basis: 'night', why: '평가액 모름 — 밤 판 현금 기록 없음' });
    return out;
  });
  ok('25% 상한을 넘는 제안: 카드에 「25% 초과」 · 승인 시트에 지금 → 이 주문 후 · 한 주문 · 서버가 거절할 수 있다는 안내', /25% 초과/.test(cap.right_held) && /25% 상한.*AAAA 20% → 28\.5% · 한 주문 8\.5% · 넘어요/.test(cap.sheet_held) && /거절할 수 있어요/.test(cap.sheet_held), cap.sheet_held.slice(0, 200));
  ok('넘지 않는 제안: 카드 표시 없음 · 시트에는 비중만(넘어요 · 거절 안내 없음)', !/초과/.test(cap.right_ok) && /AAAA 5% → 9% · 한 주문 4%/.test(cap.sheet_ok) && !/넘어요|거절/.test(cap.sheet_ok), cap.sheet_ok.slice(0, 160));
  ok('값 모름: 지어내지 않고 「값 없음 · 이유」 · 칸이 없는 제안은 그대로', /25% 상한.*값 없음 · 평가액 모름 — 밤 판 현금 기록 없음/.test(cap.sheet_miss) && !/상한|초과/.test(cap.right_none), cap.sheet_miss.slice(0, 200));
  // ── 대신 봄 ──
  const px = await p.evaluate(() => { const strip0 = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); return ({ e: strip0(_sfProxy({ proxy: { of: 'XLK', by: 'SMH 좌수', weak: true, sig: 'S10', plain: '이 값으로는 신호를 켜지 않아요' } })), n: _sfProxy({ label: 'x' }), m: strip0(_sfMarketSig({ names: { S1: 'A' }, plain: {} }, { S1: { st: 'quiet' } }, { on: [], proxy: { by: 'QQQ 좌수', plain: '이 값으로는 신호를 켜지 않아요' } }, c => c)) }); });
  ok('업종 줄: 「대신 봄 · 이유 · 이 값으로는 신호를 켜지 않아요」', /대신 봄 · SMH 좌수 \(약함\) · 이 값으로는 신호를 켜지 않아요/.test(px.e), px.e);
  ok('proxy 칸이 없으면 아무것도 안 그림 · 시장에 proxy가 있으면 한 줄', px.n === '' && /대신 본 값이 있어요/.test(px.m) && /QQQ 좌수/.test(px.m), px.m.slice(0, 160));
  // ── draft_state ──
  const ds = await p.evaluate(() => { const f = s => _tgtDraftState({ draft_state: s }).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); return { w: f({ st: 'writing', wait_until: '2026-12-08T10:30:00+09:00', day: '2026-12-08', label: 'down' }), r: f({ st: 'ready', day: '2026-12-08', label: 'down' }), fb: f({ st: 'fallback', why: 'AI 초안 실패', day: '2026-12-08', label: 'down' }), f: f({ st: 'failed', why: '시간 초과' }), n: f({ st: 'none' }), u: _tgtDraftState({}) }; });
  ok('AI 초안 상태: 쓰는 중(몇 시까지) · 도착 · 계좌 기준으로 대신함(이유) · 못 받음(이유)', /쓰는 중이에요 · .*까지 기다려요/.test(ds.w) && /도착했어요/.test(ds.r) && /계좌 기준 초안으로 대신했어요 · AI 초안 실패/.test(ds.fb) && /못 받았어요 · 시간 초과/.test(ds.f), JSON.stringify(ds).slice(0, 300));
  ok('none · 칸 없음은 아무것도 안 그림', ds.n === '' && ds.u === '');
  // ── 주문 시트 session ──
  const od = await p.evaluate(() => { const tk = (document.querySelector('#buyPointsScroll .buy-point-item') || {}).dataset; _state.openTicker = (tk && tk.ticker) || 'AAPL'; aqOrderOpen('BUY'); const r = q => { _ord.q = q; _ordRender(); return (_ord.el.innerText || '').replace(/\s+/g, ' '); };
    const base = { ok: true, now: 100, cash: 1000, sellable: 0, open: false, limits: { per_order: 500, per_day: 1000 }, warns: [], used: 0 };
    const a = r(Object.assign({}, base, { session: '프리장', session_src: 'toss', warns: ['지금은 프리장 시간이에요 · 거래가 적어 지정가에 체결되지 않을 수 있어요'] })), c = r(Object.assign({}, base, { session: '애프터장', session_src: 'calendar' })), n = r(Object.assign({}, base, { session: null, session_src: null })); aqOrderClose(); return { a, c, n }; });
  ok('주문 시트: 「지금 장 프리장」 + 서버 안내 그대로 · 거래소 달력이면 그 표시 · session이 null이면 줄 없음', /지금 장 프리장/.test(od.a) && /거래가 적어 지정가에 체결되지 않을 수 있어요/.test(od.a) && /지금 장 애프터장 거래소 달력/.test(od.c) && !/지금 장/.test(od.n), od.a.slice(0, 120));
  // ── 예보 tks ──
  const tk = await p.evaluate(() => { const x = { kind: '상시', name: '시험 주제', f1: '한 줄', tks_on: '금리가 내릴 때', tks: [{ tk: 'DHI', sign: '+' }, { tk: 'LEN', sign: '+' }, { tk: 'SCHW', sign: '−' }], evid: [], votes: {}, f2: '', f3: {}, f5: {} };
    _fc.d = { j: { items: [x], at: '2026-12-07T07:30' }, admin: false }; try { aqFjOpen(0); } catch (e) { return 'ERR ' + e.message; } const t = (document.querySelector('.fjd') || {}).innerText || ''; return t.replace(/\s+/g, ' '); });
  ok('예보 상세: 「이 주제가 닿는 종목 · 금리가 내릴 때 · 좋게 DHI LEN · 나쁘게 SCHW」', /이 주제가 닿는 종목/.test(tk) && /금리가 내릴 때 · 대표 종목이에요/.test(tk) && /좋게 .*(DHI|디알호튼).*(LEN|레나)/.test(tk) && /나쁘게 .*(SCHW|슈왑)/.test(tk), tk.slice(0, 300));
  ok('오류 없음', errs.length === 0, errs.join(' | ').slice(0, 300));
  console.log(fails ? '\n실패 ' + fails + '건' : '\n모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})();
