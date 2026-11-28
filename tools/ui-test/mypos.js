// 종목 페이지 › 「내 주식」 탭(v9.53) 시험 — node tools/ui-test/mypos.js
//   토스 연결 상태가 무엇이든 탭을 누르면 칸이 열려야 함 · 점검/장애(error)면 저장해 둔 보유값 + 한 줄 표시
//   앱을 먼저 띄운다: python3 -m http.server 8773 &   · CHANNEL=msedge 로 설치된 브라우저를 쓸 수 있다
//   로그인하지 않은 새 브라우저 · 보유값은 지어낸 것
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:8773/index.html', TK = 'NVDA';
const wait = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 }); await wait(2500);
  await p.waitForFunction(tk => { try { return !!findTickerSeries(tk); } catch (e) { return false; } }, TK, { timeout: 90000 });
  await p.evaluate(() => { const st = document.createElement('style'); st.textContent = '#aqAuth, #splashOverlay { display: none !important; }'; document.head.appendChild(st); });
  const run = async (br, held) => {
    await p.evaluate(({ held, tk }) => {
      localStorage.removeItem('aq_toss_holdings');
      lsSet(lsKeyTrades(), held ? [{ _id: 't1', ticker: tk, action: '매수', qty: 3, price: 100, date: '2026-10-01' }] : []);
      document.getElementById('positionPanel').innerHTML = ''; openChart(tk);
    }, { held, tk: TK });
    await wait(3000);
    await p.evaluate(br => { _aqAuth.broker = br === 'none' ? null : { status: br, last_sync: '2026-11-28T14:40:00Z' }; _aqRenderAccount(); }, br);
    await p.locator('#modalViewTabs .xtab-btn[data-view="position"]').tap(); await wait(900);
    const s = await p.evaluate(() => { const pn = document.getElementById('positionPanel'), r = pn.getBoundingClientRect(), w = pn.querySelector('.pos-wait');
      return { shown: getComputedStyle(pn).display !== 'none' && r.height > 20, tab: (document.querySelector('#modalViewTabs .xtab-btn.active') || {}).textContent,
        wait: w ? w.textContent : '', rows: pn.querySelectorAll('.pos-row').length, need: !!pn.querySelector('.aq-toss-need'), chart: getComputedStyle(document.querySelector('#chartModal .chart-wrap')).display,
        over: document.querySelector('#chartModal .modal-content').scrollWidth - document.querySelector('#chartModal .modal-content').clientWidth }; });
    if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/mypos_${br}_${held ? 1 : 0}.png` });
    await p.evaluate(() => closeModal()); await wait(700);
    return s;
  };
  let s = await run('linked', true);
  ok('연결됨: 칸이 열리고 보유 줄 4개 · 안내 없음', s.shown && s.tab === '내 주식' && s.rows === 4 && !s.wait && !s.need && s.chart === 'none', JSON.stringify(s));
  s = await run('error', true);
  ok('점검 · 장애 + 저장값 있음: 보유 줄 + 「토스 연결이 잠시 안 돼요 · 받은 시각」', s.shown && s.rows === 4 && /잠시 안 돼요 · \d\d-\d\d \d\d:\d\d 받은 값/.test(s.wait) && !s.need && s.over <= 0, JSON.stringify(s));
  s = await run('error', false);
  ok('점검 · 장애 + 저장값 없음: 열리고 「받아오지 못해요」(0주로 속이지 않음)', s.shown && s.rows === 0 && /받아오지 못해요/.test(s.wait) && !s.need, JSON.stringify(s));
  for (const br of ['none', 'pending']) {
    s = await run(br, true);
    ok(`${br}: 열리고 연결 안내가 보임`, s.shown && s.need && s.rows === 0 && s.chart === 'none', JSON.stringify(s));
  }
  s = await run('linked', false);
  ok('다시 연결됨: 정상', s.shown && s.rows === 4 && !s.wait, JSON.stringify(s));
  ok('페이지 오류 없음', !errs.length, errs.join(' | '));
  console.log(fails ? `실패 ${fails}` : '모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('시험 실패', e.message); process.exit(1); });
