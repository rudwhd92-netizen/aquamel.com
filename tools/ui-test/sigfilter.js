// 설정 › V시그널 필터 (v10.01) 시험 — node tools/ui-test/sigfilter.js
//   앱을 먼저 띄운다: python3 -m http.server 8773 &  · CHANNEL=msedge · 서버 응답은 모두 가짜(가상 종목)
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:8773/index.html';
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
const SIGS = ['V_Main', 'V_Panic', 'V_Vol', 'T', 'T_KJP_Sharp', 'T_KJP_Wide', 'T_Claude_Sharp', 'T_Claude_Wide', 'A', 'RSI_Panic'];
const SRV = ['V_Main', 'V_Panic', 'T_KJP_Sharp', 'T_KJP_Wide', 'T_Claude_Sharp', 'T_Claude_Wide', 'A', 'RSI_Panic'];
async function open(b, role) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await ctx.route('https://aquamel.duckdns.org/**', r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => { if (!/discoverMotionView/.test(e.message)) errs.push(e.message); });
  await p.goto(URL, { timeout: 60000, waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500);
  await p.evaluate(({ role, SRV }) => {
    document.querySelectorAll('#aqAuth, #splashOverlay').forEach(x => x.style.display = 'none'); if (role === 'admin') document.body.setAttribute('data-role', 'admin'); else document.body.removeAttribute('data-role');
    window.__calls = []; const real = window.apiCall; const on = { V_Main: false, A: true };
    window.apiCall = async (a, q) => { window.__calls.push([a, q || {}]); if (a === 'autoLinkGet') return { ok: true, on: Object.assign({}, on), signals: SRV, state: {} }; if (a === 'autoLinkSet') { Object.assign(on, JSON.parse(q.on)); return { ok: true, on: Object.assign({}, on), signals: SRV, state: {} }; } return real ? real(a, q) : { ok: false }; };
    try { localStorage.removeItem('aq_sig_hide'); } catch (e) {}
  }, { role, SRV });
  return { p, ctx, errs };
}
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  let { p, ctx, errs } = await open(b, 'admin');
  await p.evaluate(() => { switchMobileTab('board'); aqSettingsRender(); }); await p.waitForTimeout(500);
  const rows = await p.evaluate(() => [...document.querySelectorAll('.set-grp .set-row .sr-l')].map(e => e.textContent.trim()));
  const ia = rows.indexOf('ATR 기준'), ib = rows.indexOf('V시그널 필터');
  ok('설정: 「V시그널 필터」가 「ATR 기준」 바로 밑에 있음', ia >= 0 && ib === ia + 1, JSON.stringify(rows.slice(Math.max(0, ia - 1), ia + 3)));
  ok('설정 값 글자: 처음엔 「숨김 없음」', await p.evaluate(() => document.getElementById('setSigVal').textContent === '숨김 없음'));
  await p.evaluate(() => aqSigFilterOpen()); await p.waitForTimeout(900);
  const sheet = await p.evaluate(() => ({ open: document.getElementById('setSigSheet').classList.contains('open'), names: [...document.querySelectorAll('#setSigBody > .set-row > div:first-child .sr-l')].map(e => e.textContent.trim()), hideN: document.querySelectorAll('#setSigBody input[onchange^="aqSigHideToggle"]').length, autoN: document.querySelectorAll('#setSigBody input[onchange^="aqLinkToggle"]').length, calls: window.__calls.map(c => c[0]), autoOn: [...document.querySelectorAll('#setSigBody input[onchange^="aqLinkToggle"]')].map(i => i.checked) }));
  ok('시트가 열리고 시그널 10개 · 줄마다 「발견에서 숨기기」', sheet.open && JSON.stringify(sheet.names) === JSON.stringify(SIGS) && sheet.hideN === 10, JSON.stringify(sheet.names));
  ok('관리자: 「AI 보고서 자동 작성」은 서버가 허용한 8개에만 · 서버의 켜짐 값(A)을 그대로 보여 줌', sheet.autoN === 8 && sheet.calls.includes('autoLinkGet') && sheet.autoOn.filter(Boolean).length === 1, JSON.stringify({ n: sheet.autoN, on: sheet.autoOn }));
  await p.evaluate(() => { document.querySelector('#setSigBody input[onchange^="aqLinkToggle(\'V_Panic\'"]').click(); }); await p.waitForTimeout(600);
  const set = await p.evaluate(() => window.__calls.filter(c => c[0] === 'autoLinkSet').map(c => c[1].on));
  ok('자동 작성 스위치 → 서버 autoLinkSet {V_Panic: true} (신호 자동 연계와 같은 값)', set.length === 1 && JSON.parse(set[0]).V_Panic === true, JSON.stringify(set));
  // 발견 거름
  await p.evaluate(() => {
    _aqInsiderLoaded = true; window.__tk = ['AAAA', 'BBBB', 'CCCC'];
    const d = (_state.latestDate = '2026-12-04'); _state.tickerSectorMap = _state.tickerSectorMap || {};
    _state.archivesV1 = { US: [{ Ticker: 'AAAA', Date: d, Signal_Type: 'V_Panic' }, { Ticker: 'BBBB', Date: d, Signal_Type: 'V_Main+V_Panic' }, { Ticker: 'CCCC', Date: d, Signal_Type: 'V_Main' }] };
    setMarket('US');
  });
  const feed = () => p.evaluate(() => { const r = aqDiscoverItems(); return r && r.items ? r.items.filter(i => window.__tk.includes(i.ticker)).map(i => i.ticker + ':' + i.types.join('+')).sort() : null; });
  const f0 = await feed(); ok('숨김 없음: 세 종목 모두 발견에 있음', f0 && f0.length === 3, JSON.stringify(f0));
  await p.evaluate(() => document.querySelector('#setSigBody input[onchange^="aqSigHideToggle(\'V_Panic\'"]').click()); await p.waitForTimeout(400);
  const f1 = await feed();
  ok('V_Panic 숨김: V_Panic만 붙은 종목(AAAA)은 빠지고 · 다른 시그널이 같이 있는 종목(BBBB)은 V_Main만 남아서 · V_Main만인 종목(CCCC)은 그대로', JSON.stringify(f1) === JSON.stringify(['BBBB:V_Main', 'CCCC:V_Main']), JSON.stringify(f1));
  ok('계정에 저장 목록 · 설정 값 글자 「1개 숨김」', await p.evaluate(() => JSON.stringify(aqSigHide()) === '["V_Panic"]' && document.getElementById('setSigVal').textContent === '1개 숨김'));
  await p.evaluate(() => document.querySelector('#setSigBody input[onchange^="aqSigHideToggle(\'V_Main\'"]').click()); await p.waitForTimeout(300);
  ok('V_Main도 숨김: 남은 둘도 빠짐', JSON.stringify(await feed()) === '[]', JSON.stringify(await feed()));
  await p.evaluate(() => { document.querySelector('#setSigBody input[onchange^="aqSigHideToggle(\'V_Panic\'"]').click(); document.querySelector('#setSigBody input[onchange^="aqSigHideToggle(\'V_Main\'"]').click(); }); await p.waitForTimeout(400);
  ok('다시 켜면 세 종목 모두 돌아옴 · 「숨김 없음」', (await feed()).length === 3 && await p.evaluate(() => document.getElementById('setSigVal').textContent === '숨김 없음'));
  ok('내 것 맞춤(계정 저장)에 실림', await p.evaluate(() => _AQ_MINE.includes('aq_sig_hide')));
  ok('관리자: 화면 오류 없음', !errs.length, errs.join(' | ').slice(0, 300)); await ctx.close();
  // 가족: 숨기기만
  ({ p, ctx, errs } = await open(b, 'family'));
  await p.evaluate(() => { switchMobileTab('board'); aqSettingsRender(); aqSigFilterOpen(); }); await p.waitForTimeout(900);
  const fam = await p.evaluate(() => ({ hideN: document.querySelectorAll('#setSigBody input[onchange^="aqSigHideToggle"]').length, autoN: document.querySelectorAll('#setSigBody input[onchange^="aqLinkToggle"]').length, calls: window.__calls.map(c => c[0]), note: document.getElementById('setSigNote').textContent }));
  ok('가족: 「발견에서 숨기기」만 · 자동 작성 스위치 없음 · 관리자용 서버 호출 없음', fam.hideN === 10 && fam.autoN === 0 && !fam.calls.includes('autoLinkGet') && !/신호 자동 연계/.test(fam.note), JSON.stringify(fam).slice(0, 200));
  ok('가족: 화면 오류 없음', !errs.length, errs.join(' | ').slice(0, 300)); await ctx.close();
  await b.close(); console.log(fails ? `FAIL ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
