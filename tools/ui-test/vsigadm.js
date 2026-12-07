// 설정 › V시그널 필터 시험 (v10.07) — node tools/ui-test/vsigadm.js
//   관리자 계정에만 보이고, 관리자가 정한 값은 서버(vsigFilterSet)에 저장돼 모든 계정에 적용 · 앱은 따로 거르지 않음(서버가 자료에서 걸러 내려 보냄)
const { chromium } = require('playwright');
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
const URL = process.env.URL || 'http://localhost:8773/index.html';
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  const open = async (admin, setFail) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await ctx.route('https://aquamel.duckdns.org/**', r => r.abort());
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => { if (!/discoverMotionView/.test(e.message)) errs.push(e.message); });
    await p.goto(URL, { timeout: 60000, waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500);
    await p.evaluate(a => {
      document.querySelectorAll('#aqAuth, #splashOverlay').forEach(x => x.style.display = 'none'); if (a.admin) document.body.setAttribute('data-role', 'admin'); else document.body.removeAttribute('data-role');
      window.__calls = []; window.__toast = []; window.aqToast = m => window.__toast.push(m); window.__srv = { hide: ['V_Vol'], at: '2026-12-06T13:00:00+00:00' }; const real = window.apiCall;
      window.apiCall = async (x, q) => {
        window.__calls.push([x, JSON.parse(JSON.stringify(q || {}))]);
        if (x === 'vsigFilterGet') return { ok: true, hide: window.__srv.hide, at: window.__srv.at, signals: [], admin: a.admin };
        if (x === 'vsigFilterSet') { if (a.setFail) return { ok: false, error: 'admin only' }; window.__srv = { hide: JSON.parse(q.hide), at: '2026-12-07T01:00:00+00:00' }; return { ok: true, hide: window.__srv.hide, at: window.__srv.at, signals: [], admin: true }; }
        if (x === 'autoLinkGet') return { ok: true, signals: [], on: {} };
        return real ? real(x, q) : { ok: false };
      };
      try { aqSettingsRender(); } catch (e) {}
    }, { admin, setFail });
    await p.waitForTimeout(600); return { p, ctx, errs };
  };
  const calls = (p, n) => p.evaluate(n => window.__calls.filter(c => c[0] === n), n);
  let { p, ctx, errs } = await open(true);
  ok('관리자: 설정에 「V시그널 필터」 줄이 보이고 「1개 숨김 · 모든 계정」(서버 값)', await p.evaluate(() => { const r = document.getElementById('setSigRow'); return !!r && getComputedStyle(r).display !== 'none' && /1개 숨김 · 모든 계정/.test(document.getElementById('setSigVal').textContent); }));
  await p.evaluate(() => aqSigFilterOpen()); await p.waitForTimeout(700);
  const st = await p.evaluate(() => [...document.querySelectorAll('#setSigBody input[onchange^="aqSigHideToggle"]')].map(i => i.getAttribute('onchange').match(/'(\w+)'/)[1] + ':' + i.checked).join(','));
  ok('시트: 서버 값대로(V_Vol만 켜짐) · 문구 「모든 계정의 발견에서 숨기기」', /V_Vol:true/.test(st) && /V_Main:false/.test(st) && /모든 계정의 발견에서 숨기기/.test(await p.evaluate(() => document.getElementById('setSigBody').innerText)), st);
  await p.evaluate(() => aqSigHideToggle('V_Panic', true)); await p.waitForTimeout(700);
  const c = (await calls(p, 'vsigFilterSet'))[0];
  ok('스위치를 켜면 서버에 vsigFilterSet {hide:[V_Vol, V_Panic]} 저장 · 서버 값으로 다시 그림 · 알림', !!c && JSON.stringify(JSON.parse(c[1].hide).sort()) === JSON.stringify(['V_Panic', 'V_Vol']) && await p.evaluate(() => _vsf.hide.includes('V_Panic') && /모든 계정의 발견에서 V_Panic/.test(window.__toast.join('|'))), JSON.stringify(c));
  ok('로컬 계정별 설정(aq_sig_hide)은 더 쓰지 않음', await p.evaluate(() => localStorage.getItem('aq_sig_hide') === null));
  ok('오류 없음(관리자)', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();
  ({ p, ctx, errs } = await open(true, true));
  await p.evaluate(() => aqSigFilterOpen()); await p.waitForTimeout(500); await p.evaluate(() => aqSigHideToggle('A', true)); await p.waitForTimeout(500);
  ok('저장이 거절되면(admin only) 바뀌지 않고 알려 줌', await p.evaluate(() => !_vsf.hide.includes('A') && /관리자 계정에서만/.test(window.__toast.join('|'))));
  await ctx.close();
  ({ p, ctx, errs } = await open(false));
  ok('일반 계정: 설정에 「V시그널 필터」 줄이 안 보임', await p.evaluate(() => { const r = document.getElementById('setSigRow'); return !r || getComputedStyle(r).display === 'none'; }));
  await p.evaluate(() => { aqSigFilterOpen(); }); await p.waitForTimeout(400); await p.evaluate(() => aqSigHideToggle('A', true)); await p.waitForTimeout(300);
  ok('일반 계정이 직접 열어도 시트가 안 열림 · 서버에 저장 요청을 안 보냄 · 필터 조회도 안 함', (await calls(p, 'vsigFilterSet')).length === 0 && (await calls(p, 'vsigFilterGet')).length === 0 && await p.evaluate(() => !document.getElementById('setSigSheet').classList.contains('open') || !/숨기기/.test(document.getElementById('setSigBody').innerText)));
  ok('일반 계정: 앱이 따로 거르지 않음(서버가 거른 자료를 그대로 씀) — 예전 로컬 숨김값이 남아 있어도 발견에서 안 빠짐', await p.evaluate(() => { localStorage.setItem('aq_sig_hide', JSON.stringify(['V_Main'])); const s = aqDiscoverItems.toString(); return !/aqSigHideSet/.test(s) && !/aq_sig_hide/.test(s); }));
  ok('오류 없음(일반)', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();
  console.log(fails ? '\n실패 ' + fails + '건' : '\n모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})();
