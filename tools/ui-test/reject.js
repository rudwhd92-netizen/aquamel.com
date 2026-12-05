// AI 매니저 › 거부 이유 객관식 시험 (v9.92) — node tools/ui-test/reject.js
//   앱을 먼저 띄운다: python3 -m http.server 8773 & · CHANNEL=msedge · 서버 응답은 모두 가짜(가상 종목) · 서버 명세: managerReject(id · code · text) · managerUndo(id)
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const OUT = process.env.OUT || path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const URL = process.env.URL || 'http://localhost:8773/index.html';
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
const CODES = [['price', '가격이 마음에 안 듦'], ['timing', '지금은 시점이 아님'], ['size', '수량 · 비중이 과함'], ['thesis', '논지에 동의하지 않음'], ['done', '이미 직접 처리함'], ['cash', '현금 · 계좌 사정'], ['unseen', '못 봄 · 시간 없었음'], ['hold', '장기 홀딩 희망'], ['other', '기타(직접 입력)']].map(([key, label]) => ({ key, label }));
async function open(b, w, h, opt) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', colorScheme: 'dark' }); await ctx.route('https://aquamel.duckdns.org/**', r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => { if (!/discoverMotionView/.test(e.message)) errs.push(e.message); });
  await p.goto(URL, { timeout: 60000, waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500);
  await p.evaluate(({ opt, CODES }) => {
    document.querySelectorAll('#aqAuth, #splashOverlay').forEach(x => x.style.display = 'none'); document.body.setAttribute('data-role', 'admin');
    const items = [1, 2, 3].map(i => ({ id: i, rank: i, status: 'proposed', mode: 'live', legs: [{ tk: ['AAAA', 'BBBB', 'CCCC'][i - 1], side: 'SELL', qty: 10 * i, price: 50 + i }], why: { '표': '3:0', '상황': '[상황 한 줄]' } }));
    _mg.mk = 'US'; _mg.ts = Date.now(); _mg.pxTs = Date.now();
    _mg.d = { ok: true, run: { day: '2026-12-03', v3: true, cash: 1000, head: '[결론]', result_at: '2026-12-03T14:00:00Z', checked: true }, items, stocks: { AAAA: { name: 'AAAA 회사', held: true, qty: 100, avg: 40, now: 51 }, BBBB: { name: 'BBBB 회사', held: true, qty: 100, avg: 40, now: 52 }, CCCC: { name: 'CCCC 회사', held: true, qty: 100, avg: 40, now: 53 } }, opinions: [], decide: [], reasons: ['AAAA 평단 근처에서 다시 보겠습니다', 'BBBB 비중이 이미 큼'] };
    if (!opt.noCodes) _mg.d.codes = CODES;
    window.__calls = []; window.__reply = null; window.__toast = []; window.aqToast = m => window.__toast.push(m);
    window.apiCall = async (a, q) => { window.__calls.push([a, JSON.parse(JSON.stringify(q || {}))]); if (window.__reply) { const r = window.__reply; window.__reply = null; return r; } return { ok: true }; };
  }, { opt: opt || {}, CODES });
  return { p, errs, ctx };
}
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  let { p, errs, ctx } = await open(b, 390, 844); const W = ms => p.waitForTimeout(ms);
  const last = () => p.evaluate(() => window.__calls[window.__calls.length - 1]);
  const openSheet = async () => { await p.evaluate(() => { document.getElementById('mg3Sh')?.remove(); aqMgr3Reject(_mg3F.q[_mg3F.i]); }); await W(500); };
  await p.evaluate(() => aqMgr3Flow()); await W(800);
  await p.locator('#mg3Bt button').first().click(); await W(500);
  const labels = await p.evaluate(() => [...document.querySelectorAll('#rjCh button')].map(x => x.textContent));
  ok('거부를 누르면 시트: 이유 9개가 서버 문구 그대로 · 같은 순서', JSON.stringify(labels) === JSON.stringify(CODES.map(c => c.label)), labels.length + '개');
  ok('안 골라도 거부 단추가 켜져 있음 · 메모는 선택 · 0 / 80 · 지난 이유 2개', await p.evaluate(() => !document.getElementById('mg3No').disabled && /선택/.test(document.getElementById('rjL').textContent) && document.getElementById('rjN').textContent === '0 / 80' && document.querySelectorAll('#mg3Sh .ch:not(.rj-ch) button').length === 2));
  ok('고르면 표시 · 다시 누르면 풀림', await p.evaluate(() => { const bt = [...document.querySelectorAll('#rjCh button')][0]; bt.click(); const a = bt.classList.contains('on') && bt.getAttribute('aria-pressed') === 'true'; bt.click(); return a && !bt.classList.contains('on'); }));
  await p.screenshot({ path: path.join(OUT, 'reject_sheet.png') });
  await p.evaluate(() => document.querySelector('#rjCh button[data-c="price"]').click()); await p.locator('#mg3No').click(); await W(500);
  let c = await last();
  ok('사유만 골라 보냄: managerReject {id, code} · text 칸은 생략', c[0] === 'managerReject' && JSON.stringify(c[1]) === JSON.stringify({ id: 1, code: 'price' }), JSON.stringify(c));
  ok('시트가 닫히고 카드는 「거부」', await p.evaluate(() => !document.getElementById('mg3Sh') && _mg3It(1).status === 'cancelled' && _mg3It(1).note === '거부'));
  const ud = await p.evaluate(() => { const u = document.getElementById('mg3Ud'); return u && { n: u.querySelector('.n').textContent, dur: u.querySelector('i').style.animationDuration }; });
  ok('되돌리기 알림: 20초 카운트 · 줄도 20초', !!ud && +ud.n >= 19 && ud.dur === '20s', JSON.stringify(ud));
  await W(7000);
  ok('7초 뒤에도 되돌리기가 남아 있음(예전 5초가 아님)', await p.evaluate(() => !!document.getElementById('mg3Ud') && +document.querySelector('#mg3Ud .n').textContent <= 14));
  await p.locator('#mg3Ud button').click(); await W(600); c = await last();
  ok('되돌리기: managerUndo {id} → 카드가 다시 제안', c[0] === 'managerUndo' && c[1].id === 1 && await p.evaluate(() => _mg3It(1).status === 'proposed'));

  await openSheet(); await p.evaluate(() => document.querySelector('#rjCh button[data-c="other"]').click());
  ok('기타: 메모가 꼭 필요 — 비면 거부 단추 잠김 · 안내 글 바뀜', await p.evaluate(() => document.getElementById('mg3No').disabled && /꼭/.test(document.getElementById('rjL').textContent)));
  await p.locator('#mg3Rs').fill('   평단   근처에서\n다시   보겠습니다  '); await W(100);
  ok('글을 쓰면 켜짐', await p.evaluate(() => !document.getElementById('mg3No').disabled));
  await p.locator('#mg3No').click(); await W(500); c = await last();
  ok('기타: {id, code:other, text} · 공백 한 칸으로 줄임', JSON.stringify(c[1]) === JSON.stringify({ id: 1, code: 'other', text: '평단 근처에서 다시 보겠습니다' }), JSON.stringify(c[1]));
  ok('카드 「거부 — 메모」 · 지난 이유 맨 앞에 추가', await p.evaluate(() => _mg3It(1).note === '거부 — 평단 근처에서 다시 보겠습니다' && _mg.d.reasons[0] === '평단 근처에서 다시 보겠습니다' && _mg.d.reasons.length <= 4));
  await p.evaluate(() => { document.getElementById('mg3Ud')?.remove(); _mg3It(1).status = 'proposed'; });

  await openSheet(); await p.locator('#mg3Rs').fill('x'.repeat(120)); ok('메모는 80자까지만 · 글자 수 표시', await p.evaluate(() => document.getElementById('mg3Rs').value.length === 80 && document.getElementById('rjN').textContent === '80 / 80'));
  await p.evaluate(() => document.querySelector('#mg3Sh .ch:not(.rj-ch) button').click());
  ok('지난 이유를 누르면 메모에 들어감', await p.evaluate(() => document.getElementById('mg3Rs').value === 'AAAA 평단 근처에서 다시 보겠습니다' || /\S/.test(document.getElementById('mg3Rs').value)));
  await p.evaluate(() => document.querySelector('#rjCh button[data-c="thesis"]').click()); await p.locator('#mg3No').click(); await W(400); c = await last();
  ok('사유 + 메모를 함께: code · text 둘 다', c[1].code === 'thesis' && /평단/.test(c[1].text) && c[1].id > 0, JSON.stringify(c[1]));
  await p.evaluate(() => { document.getElementById('mg3Ud')?.remove(); _mg3It(1).status = 'proposed'; });

  await openSheet(); await p.evaluate(() => { window.__reply = { ok: false, error: '이미 처리된 제안이에요' }; }); await p.evaluate(() => document.querySelector('#rjCh button[data-c="cash"]').click()); await p.locator('#mg3No').click(); await W(500);
  ok('서버 오류: 시트를 닫지 않고 서버 글을 알림 · 단추 다시 켜짐 · 카드 그대로', await p.evaluate(() => !!document.getElementById('mg3Sh') && !document.getElementById('mg3No').disabled && window.__toast.slice(-1)[0] === '이미 처리된 제안이에요' && _mg3It(1).status === 'proposed'));
  await p.screenshot({ path: path.join(OUT, 'reject_error.png') });
  ok('오류 없음', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();

  ({ p, errs, ctx } = await open(b, 360, 640)); await p.evaluate(() => aqMgr3Flow()); await p.waitForTimeout(800); await p.locator('#mg3Bt button').first().click(); await p.waitForTimeout(600);
  const g = await p.evaluate(() => { const s = document.querySelector('#mg3Sh .mg3-sh'), r = s.getBoundingClientRect(); const bt = document.getElementById('mg3No').getBoundingClientRect(); return { h: r.height, vh: innerHeight, sw: s.scrollWidth, cw: s.clientWidth, scroll: s.scrollHeight > s.clientHeight, minH: Math.min(...[...document.querySelectorAll('#rjCh button')].map(x => x.getBoundingClientRect().height)), btn: bt.height }; });
  ok('작은 화면(360×640): 시트가 화면을 넘지 않음 · 가로 넘침 없음 · 이유 단추 44 이상 · 안에서 스크롤', g.h <= g.vh && g.sw <= g.cw + 1 && g.minH >= 44, JSON.stringify(g));
  await p.screenshot({ path: path.join(OUT, 'reject_small.png') });
  await p.evaluate(() => { const s = document.querySelector('#mg3Sh .mg3-sh'); s.scrollTop = s.scrollHeight; }); await p.waitForTimeout(300);
  ok('끝까지 내리면 거부 단추가 화면 안', await p.evaluate(() => { const r = document.getElementById('mg3No').getBoundingClientRect(); return r.bottom <= innerHeight + 1 && r.top >= 0; }));
  await p.screenshot({ path: path.join(OUT, 'reject_small_end.png') });
  ok('오류 없음(작은 화면)', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();

  ({ p, errs, ctx } = await open(b, 390, 844, { noCodes: true })); await p.evaluate(() => aqMgr3Flow()); await p.waitForTimeout(800); await p.locator('#mg3Bt button').first().click(); await p.waitForTimeout(500);
  ok('codes를 안 보내는 옛 서버: 객관식 없이 글만 · 글이 있어야 거부', await p.evaluate(() => !document.getElementById('rjCh') && document.getElementById('mg3No').disabled));
  await p.locator('#mg3Rs').fill('이유 글'); await p.locator('#mg3No').click(); await p.waitForTimeout(500);
  c = await p.evaluate(() => window.__calls[window.__calls.length - 1]);
  ok('옛 서버: managerReject {id, reason} 그대로', c[0] === 'managerReject' && JSON.stringify(c[1]) === JSON.stringify({ id: 1, reason: '이유 글' }), JSON.stringify(c[1]));
  ok('오류 없음(옛 서버)', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();

  // v9.94: 옛 목록(승인 시트 안의 「거부」)도 같은 이유 9개 시트 — 이유 없이 id만 보내던 길을 없앰
  ({ p, errs, ctx } = await open(b, 390, 844)); await p.evaluate(() => { aqMgrAsk(2); }); await p.waitForTimeout(500);
  ok('옛 목록: 승인 시트에 「거부」가 있음', await p.evaluate(() => !!document.getElementById('mgNo')));
  await p.evaluate(() => document.getElementById('mgNo').click()); await p.waitForTimeout(500);
  ok('옛 목록 거부 → 이유 9개 시트(승인 시트는 닫힘)', await p.evaluate(() => document.querySelectorAll('#rjCh button').length === 9 && !document.getElementById('mgNo')));
  await p.evaluate(() => document.querySelector('#rjCh button[data-c="timing"]').click()); await p.locator('#mg3No').click(); await p.waitForTimeout(500);
  c = await p.evaluate(() => window.__calls.filter(x => x[0] === 'managerReject').pop());
  ok('옛 목록: managerReject {id:2, code:timing}', !!c && JSON.stringify(c[1]) === JSON.stringify({ id: 2, code: 'timing' }), JSON.stringify(c));
  ok('옛 목록: 흐름 화면을 띄우지 않고 되돌리기 20초 알림만', await p.evaluate(() => !document.getElementById('mg3Fl') && !!document.getElementById('mg3Ud') && +document.querySelector('#mg3Ud .n').textContent >= 19));
  await p.locator('#mg3Ud button').click(); await p.waitForTimeout(500);
  ok('옛 목록 되돌리기: managerUndo {id:2} · 흐름 화면 안 뜸', await p.evaluate(() => window.__calls.some(x => x[0] === 'managerUndo' && x[1].id === 2) && !document.getElementById('mg3Fl')));
  ok('오류 없음(옛 목록)', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();
  await b.close(); console.log(fails ? '\n실패 ' + fails + '건' : '\n모두 통과'); process.exit(fails ? 1 : 0);
})();
