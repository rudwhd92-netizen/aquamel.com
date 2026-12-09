// AI 비서 채팅(v10.75) 시험 — node tools/ui-test/aichat.js
//   앱을 먼저 띄운다: python -m http.server 8773 · 서버 호출은 가짜(aiChat ask → poll 두 번째에 답)
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:8773/index.html';
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (c || !x ? '' : '  · ' + x)); if (!c) fails++; };
const wait = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const b = await chromium.launch(process.env.CHANNEL ? { channel: process.env.CHANNEL } : {});
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => { if (!/Chart is not defined|JSONP|fetching the script/.test(e.message)) errs.push(e.message); });
  await p.goto(URL, { timeout: 60000, waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.AQ_AI && window.AQ_AI.panel && window.AQ_CHAT && window.apiCall, null, { timeout: 30000 });
  await p.evaluate(() => {
    window.__calls = []; let polls = 0;
    window.apiCall = async (a, q) => {
      q = q || {}; window.__calls.push([a, q]);
      if (a === 'aiChat' && q.part === 'ask') return { ok: true, id: 'a'.repeat(20) };
      if (a === 'aiChat' && q.part === 'poll') return ++polls % 2 ? { ok: true, state: 'run', step: '웹에서 찾는 중' } : { ok: true, state: 'done', say: '일정 화면을 열었어요.', acts: [{ id: 'tab', arg: 'schedule' }] };
      if (a === 'aiChat' && q.part === 'moveCfgGet') return { ok: true, cfg: { on: true, p1: 5, p1on: true, p2: 8, p2on: true, atr: 2, atron: true, held: true, watch: true, ext: true, kr: true }, opts: { p: [3, 5, 8, 10], atr: [1.5, 2, 3] }, recent: [{ id: 3, nm: '엔비디아', chg: 8.2, at: '2026-12-09T23:40:00', ses: '정규장', reason: '[원인 한 줄]' }], sub: { set: true, tail: 'AAAA' } };
      if (a === 'aiChat' && q.part === 'moveCfgSet') { const c = JSON.parse(q.cfg); return { ok: true, cfg: Object.assign({ on: true, p1: 5, p1on: true, p2: 8, p2on: true, atr: 2, atron: true, held: true, watch: true, ext: true, kr: true }, c) }; }
      if (a === 'aiChat' && q.part === 'moveList') return { ok: true, items: [{ id: 7, nm: 'NVDA', chg: -6.1, at: '2026-12-09T23:40:00', ses: '정규장', reason: '[푸시 원인]' }] };
      if (a === 'subKeyState') return { ok: true, set: true, tail: 'AAAA' };
      return { ok: false };
    };
    localStorage.removeItem('aq_session_token');
    const st = document.createElement('style'); st.textContent = '#aqAuth, #splashOverlay { display: none !important; }'; document.head.appendChild(st);
    document.body.setAttribute('data-role', 'admin'); try { _aqAuth.user = { role: 'admin', username: 't' }; } catch (e) {}
  });
  await p.waitForFunction(() => window.AQ_AI.state.shown, null, { timeout: 20000 }); await wait(1200);

  // ② 구슬 → 대화부터
  await p.click('#aqAi'); await wait(900);
  let m = await p.evaluate(() => ({ act: (document.querySelector('#aqAiDock .aid-pills .active') || {}).textContent, chat: !!document.querySelector('#aqAiDock .aid-cards .aqc'), sug: document.querySelectorAll('#aqAiDock .aqc-sug button').length,
    ta: !!document.querySelector('#aqAiDock .aqc textarea'), w: Math.round(document.querySelector('#aqAiDock .aqc').getBoundingClientRect().width), right: Math.round(document.querySelector('#aqAiDock .aqc').getBoundingClientRect().right) }));
  ok('구슬을 누르면 대화 · 입력칸 · 추천 질문 3개 · 화면 안', m.act === '대화' && m.chat && m.ta && m.sug === 3 && m.right <= 390, JSON.stringify(m));
  await p.fill('#aqAiDock .aqc textarea', '일정 열어줘'); await p.press('#aqAiDock .aqc textarea', 'Enter');
  await wait(600);
  m = await p.evaluate(() => ({ th: (document.querySelector('#aqAiDock .aqc .aq-think') || {}).textContent || '', u: (document.querySelector('#aqAiDock .aqc-m.u') || {}).textContent }));
  ok('보내면 내 말 · 기다림 표시', m.u === '일정 열어줘' && /중/.test(m.th), JSON.stringify(m));
  await wait(3800);
  m = await p.evaluate(() => { const ask = window.__calls.find(c => c[0] === 'aiChat' && c[1].part === 'ask'); return { tab: document.body.getAttribute('data-mtab'), mode: AQ_AI.panel.mode, acts: ask && JSON.parse(ask[1].acts).map(a => a.id).join(','), scope: ask && ask[1].scope, ans: [...AQ_CHAT.app.el.querySelectorAll('.aqc-m.a')].map(x => x.textContent).join('|') }; });
  ok('답 → 일정 화면 열림 · 독 접힘 · 조작 목록에 주문 없음', m.tab === 'schedule' && m.mode === 'rest' && /열었어요/.test(m.ans) && !/order|buy|sell/i.test(m.acts) && m.scope === 'app', JSON.stringify(m));
  await p.click('#aqAi'); await wait(900);
  m = await p.evaluate(() => document.querySelectorAll('#aqAiDock .aqc-m').length);
  ok('다시 열면 주고받은 글 그대로', m === 2, String(m));
  await p.click('#aqAi'); await wait(700);

  // ④ 종목 페이지 맨 아래 닫기 위
  m = await p.evaluate(() => { AQ_CHAT.stock.setTicker('NVDA'); const s = document.getElementById('aqStockChat'); return { has: !!s, before: s && s.nextElementSibling && s.nextElementSibling.classList.contains('modal-bottom-close'), hidden: s && s.hidden, ph: s && s.querySelector('textarea').placeholder }; });
  ok('종목 채팅이 「닫기」 바로 위', m.has && m.before && !m.hidden && /이 종목/.test(m.ph), JSON.stringify(m));
  m = await p.evaluate(async () => { await AQ_CHAT.stock.alertFor('NVDA', '7'); return [...document.querySelectorAll('#aqStockChat .aqc-m')].map(x => x.textContent).join('|'); });
  ok('푸시로 들어오면 알림 원인이 첫 줄', /급등락 알림/.test(m) && /\[푸시 원인\]/.test(m), m);

  // ① 설정 › 급등락 AI 알림
  m = await p.evaluate(async () => { switchMobileTab('settings'); await new Promise(r => setTimeout(r, 300)); aqMoveOpen(); await new Promise(r => setTimeout(r, 700)); return { rows: document.querySelectorAll('#setMoveBody [data-k]').length, chips: document.querySelectorAll('#setMoveBody .aqmv-g button').length, recent: (document.querySelector('#setMoveBody .aqmv-r') || {}).textContent }; });
  ok('설정 페이지: 켜고 끄기 8줄 · 기준 칩 · 최근 알림', m.rows === 8 && m.chips === 11 && /엔비디아/.test(m.recent), JSON.stringify(m));
  m = await p.evaluate(async () => { document.querySelector('#setMoveBody .aqmv-g[data-g="p1"] button[data-v="3"]').click(); await new Promise(r => setTimeout(r, 300)); const c = window.__calls.filter(x => x[1].part === 'moveCfgSet').pop(); return { sent: c && c[1].cfg, on: (document.querySelector('#setMoveBody .aqmv-g[data-g="p1"] .on') || {}).textContent }; });
  ok('칩을 누르면 저장 · 표시 바뀜', m.sent === '{"p1":3}' && m.on === '3%', JSON.stringify(m));
  ok('화면 오류 없음', !errs.length, errs.join(' | '));
  await b.close(); console.log(fails ? `실패 ${fails}` : '모두 통과'); process.exit(fails ? 1 : 0);
})();
