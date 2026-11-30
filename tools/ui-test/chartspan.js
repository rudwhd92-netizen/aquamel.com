// 종목 페이지 › 시그널 · 내부자 줄을 누르면 차트에 구간 표시 (v9.62) — node tools/ui-test/chartspan.js
//   앱을 먼저 띄운다: python3 -m http.server 8773 &   · CHANNEL=msedge 로 설치된 브라우저를 쓸 수 있다
//   로그인하지 않은 새 브라우저 · 시그널과 내부자 거래는 지어낸 것 (날짜 · 가격은 그 종목 시세 줄에서 골라 맞춤)
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:8773/index.html', TK = 'NVDA';
const wait = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };

async function open(b, w, h) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', serviceWorkers: 'block' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 }); await wait(2500);
  await p.waitForFunction(tk => { try { return !!findTickerSeries(tk) && _state.archive.length > 0; } catch (e) { return false; } }, TK, { timeout: 90000 });
  await wait(9000);   // 앱이 시그널 자료를 한 번 더 받아 갈아끼운 뒤에 지어낸 값을 넣음
  const D = await p.evaluate(tk => {
    const st = document.createElement('style'); st.textContent = '#aqAuth, #splashOverlay { display: none !important; }'; document.head.appendChild(st);
    const R = findTickerSeries(tk).rows, n = R.length, at = k => ({ d: String(R[n - 1 - k].Date).slice(0, 10), c: Number(R[n - 1 - k].Close) });
    const near = at(20), near2 = at(35), mid = at(100), old = at(Math.min(n - 1, 330));
    const sig = [at(8), near, near2, at(45), at(50), at(55), mid];
    _state.archive = _state.archive.filter(r => r.Ticker !== tk).concat(sig.map(s => ({ Ticker: tk, Date: s.d, Signal_Type: 'V_Panic', Close_Price: s.c, Sector: '' })));
    _state.signalFilter.add('V_Panic');
    const trade = s => ({ transDate: s.d, price: s.c, shares: 1200, sharesAfter: 50000, ownerName: 'TEST PERSON', relationship: 'Director', security: 'Common Stock' });
    _aqInsiderSells[tk] = [trade(near), trade(near2)]; _aqInsiderTrades[tk] = [];
    openChart(tk);
    const d5 = s => { const i = R.findIndex(r => String(r.Date).slice(0, 10) === s.d); return String(R[Math.min(i + 5, n - 1)].Date).slice(0, 10); };
    return { near: near.d, nearTo: d5(near), near2: near2.d, mid: mid.d, midTo: d5(mid), old: old.d, n };
  }, TK);
  await wait(3500);
  return { p, errs, ctx, D };
}
const state = p => p.evaluate(() => {
  const cv = document.getElementById('chartCanvas'), ch = Chart.getChart(cv), chip = document.getElementById('aqSpanChip'), mc = document.querySelector('#chartModal .modal-content'), cw = document.querySelector('#chartModal .chart-wrap').getBoundingClientRect();
  return { span: (ch && ch.$aqSpan) || [], tf: _state.chartTimeframe.modal, chip: chip && !chip.hidden ? chip.querySelector('span').textContent : '', on: [...document.querySelectorAll('#chartModal .aq-span-on')].length,
    rows: document.querySelectorAll('#tickerHistoryArea .th-row').length, top: Math.round(cw.top), bottom: Math.round(cw.bottom), vh: innerHeight, scroll: Math.round(mc.scrollTop) };
});
const tap = async (p, sel) => { await p.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'center' }), sel); await wait(700); await p.click(sel); await wait(1600); };

(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  for (const [w, h] of [[390, 844], [884, 1000], [1280, 800]]) {
    const { p, errs, ctx, D } = await open(b, w, h), W = w + ': ';
    await p.evaluate(() => AQ_SP.setTab('sig')); await wait(900);
    const row = d => `#tickerHistoryArea .th-row[data-d="${d}"]`;
    await tap(p, row(D.near)); let s = await state(p);
    ok(W + '시그널 줄 → 차트에 신호일~5거래일 칠함 · 줄 표시 · 아래 한 줄', s.span.length === 1 && s.span[0].from === D.near && s.span[0].to === D.nearTo && s.span[0].x1 - s.span[0].x0 > 6 && s.on === 1 && /V_Panic/.test(s.chip) && s.tf === '3M', JSON.stringify({ span: s.span, chip: s.chip, on: s.on }));
    ok(W + '차트가 화면 안에 보임', s.top >= 0 && s.top < s.vh * .5 && s.bottom <= s.vh + 2, `${s.top}~${s.bottom} / ${s.vh}`);
    if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/span-sig-${w}.png` });
    await p.click('#aqSpanChip [data-back]'); await wait(1200);
    ok(W + '「목록으로」: 누른 줄이 다시 보임', await p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight; }, row(D.near)));
    await tap(p, row(D.near)); s = await state(p);
    ok(W + '같은 줄 다시 누르면 꺼짐', s.span.length === 0 && !s.chip && s.on === 0, JSON.stringify({ span: s.span.length, on: s.on }));
    await p.click('#tickerHistoryArea .th-more'); await wait(800);
    const before = (await state(p)).rows;
    await tap(p, row(D.mid)); s = await state(p);
    ok(W + '3M 밖 시그널 → 6M로 넓혀 칠함 · 펼쳐 둔 줄 수 유지', s.tf === '6M' && s.span.length === 1 && s.span[0].from >= D.mid && s.span[0].from <= D.midTo && s.rows === before && s.on === 1, JSON.stringify({ tf: s.tf, span: s.span, mid: D.mid, rows: [before, s.rows] }));
    await p.evaluate(() => setChartTimeframe('modal', '3M')); await wait(1500); s = await state(p);
    ok(W + '기간을 3M로 줄여 구간이 사라지면 표시도 꺼짐', !s.chip && s.span.length === 0 && s.on === 0, JSON.stringify({ chip: s.chip, on: s.on }));
    await p.evaluate(() => AQ_SP.setTab('ins')); await wait(900);
    await tap(p, '#insiderSellHistoryArea .sp-ph');
    await tap(p, `#insiderSellHistoryArea .sp-tx[data-d="${D.near}"]`); s = await state(p);
    ok(W + '내부자 거래 줄 → 그 날 칠함', s.span.length === 1 && s.span[0].from === D.near && s.span[0].to === D.near && /^매도 .*1,200주.*TEST PERSON/.test(s.chip) && s.on === 1, JSON.stringify({ span: s.span, chip: s.chip }));
    if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/span-ins-${w}.png` });
    await tap(p, '#insiderSellHistoryArea .sp-all'); s = await state(p);
    ok(W + '「모두 표시」 → 거래한 날마다 칠함', s.span.length === 2 && s.span.map(x => x.from).sort().join() === [D.near2, D.near].sort().join() && s.on === 1, JSON.stringify({ span: s.span.map(x => x.from), chip: s.chip }));
    await p.click('#aqSpanChip [data-x]'); await wait(500); s = await state(p);
    ok(W + '× 로 끔', !s.chip && s.span.length === 0 && s.on === 0);
    await tap(p, '#insiderSellHistoryArea .sp-all'); await p.evaluate(() => closeModal()); await wait(600); await p.evaluate(tk => openChart(tk), TK); await wait(2500); s = await state(p);
    ok(W + '창을 닫았다 열면 표시 없음', !s.chip && s.span.length === 0, JSON.stringify({ chip: s.chip }));
    ok(W + '페이지 오류 없음', !errs.length, errs.join(' | ').slice(0, 300));
    await ctx.close();
  }
  console.log(fails ? `실패 ${fails}` : '모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('시험 실패', e.message); process.exit(1); });
