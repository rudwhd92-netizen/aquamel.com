// 검색에서 목록에 없는 종목 · ETF 열기 (v9.65) — node tools/ui-test/etfsearch.js
//   앱을 먼저 띄운다: python3 -m http.server 8773 &   · CHANNEL=msedge 로 설치된 브라우저를 쓸 수 있다
//   시세(getOhlcv)는 지어낸 것 · 로그인하지 않음
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:8773/index.html';
const wait = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const asked = [];
  await ctx.route(/aquamel\.duckdns\.org|script\.google/, r => {
    const u = new (require('url').URL)(r.request().url()), a = u.searchParams.get('action'), tk = u.searchParams.get('ticker') || '';
    if (a !== 'getOhlcv') return r.continue();   // 로그인 토큰이 없는 새 브라우저라 공개 자료는 그대로 받음
    let out = { ok: false, error: 'test' };
    if (a === 'getOhlcv') { asked.push(tk); if (tk === 'ZZQQ') { const rows = []; for (let i = 120; i >= 0; i--) { const d = new Date(Date.UTC(2026, 10, 27) - i * 864e5); if (d.getUTCDay() % 6 === 0) continue; const c = 50 + (120 - i) * 0.1; rows.push({ Ticker: tk, Date: d.toISOString().slice(0, 10), Open: c, High: c + 1, Low: c - 1, Close: c, Volume: 1000 }); } out = { ok: true, rows, ticker: tk }; } }
    r.fulfill({ contentType: 'application/javascript', body: `${u.searchParams.get('callback')}(${JSON.stringify(out)})` });
  });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForFunction(() => { try { return _aqGetAllSearchables().length > 100; } catch (e) { return false; } }, null, { timeout: 90000 });
  await p.evaluate(() => { const st = document.createElement('style'); st.textContent = '#aqAuth, #splashOverlay { display: none !important; }'; document.head.appendChild(st); openSearchModal(); });
  await wait(500);
  const type = async v => { await p.fill('#aqSearchInput', v); await wait(300); return p.evaluate(() => ({ rows: [...document.querySelectorAll('#aqSearchResults .sr-row')].map(r => r.querySelector('.sr-nm').textContent), direct: [...document.querySelectorAll('#aqSearchResults .sr-direct .sr-nm')].map(x => x.textContent), text: document.getElementById('aqSearchResults').textContent.slice(0, 120) })); };
  let s = await type('NVDA'); ok('목록에 있는 종목은 그대로 · 직접 열기 줄 없음', s.rows[0].includes('US') && s.direct.length === 0, s.rows.slice(0, 2).join(' | '));
  s = await type('zzqq'); ok('목록에 없는 티커 → 「시세를 받아 열어요」 줄이 맨 위', s.direct.join() === 'ZZQQUS' && s.rows[0] === 'ZZQQUS', JSON.stringify(s.rows.slice(0, 3)));
  s = await type('0999Z0'); ok('한국 6자리 코드도 열 수 있음', s.direct.join() === '0999Z0KR', JSON.stringify(s));
  s = await type('없는이름'); ok('코드 모양이 아니면 안내만', s.direct.length === 0 && /티커|6자리/.test(s.text), s.text);
  await type('ZZQQ'); await p.press('#aqSearchInput', 'Enter'); await wait(3500);
  const o = await p.evaluate(() => ({ open: document.getElementById('chartModal').classList.contains('active'), tk: _state.openTicker, price: (document.getElementById('modalPrice') || {}).textContent || '', chart: !!Chart.getChart(document.getElementById('chartCanvas')) }));
  ok('엔터 → 받은 시세로 종목 페이지(차트 · 가격)', o.open && o.tk === 'ZZQQ' && o.chart && o.price.includes('$') && asked.includes('ZZQQ'), JSON.stringify(o));
  if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/etf.png` });
  await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await p.waitForFunction(() => { try { return _aqGetAllSearchables().length > 100; } catch (e) { return false; } }, null, { timeout: 90000 });
  await p.evaluate(() => { const st = document.createElement('style'); st.textContent = '#aqAuth, #splashOverlay { display: none !important; }'; document.head.appendChild(st); openSearchModal(); }); await wait(400); await type('QXQX'); await p.press('#aqSearchInput', 'Enter'); await wait(2500);
  const f = await p.evaluate(() => ({ open: document.getElementById('chartModal').classList.contains('active'), toast: document.body.textContent.includes('QXQX 시세를 찾지 못했어요') }));
  ok('시세가 없는 코드 → 창을 열지 않고 알림', !f.open && f.toast, JSON.stringify(f));
  ok('페이지 오류 없음', !errs.length, errs.join(' | ').slice(0, 300));
  console.log(fails ? `실패 ${fails}` : '모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('시험 실패', e.message); process.exit(1); });
