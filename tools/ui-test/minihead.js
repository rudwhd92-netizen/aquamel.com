// 종목 페이지 미니 머리(스크롤하면 위에 붙는 이름 · 가격) 시험 — node tools/ui-test/minihead.js
//   장중 가격(자릿수 롤링) 상태에서 차트를 마우스로 훑고 벗어난 뒤에도 $1012345… 가 아니라 값이 나와야 함
//   앱을 먼저 띄운다: python3 -m http.server 8773 &   · CHANNEL=msedge 로 설치된 브라우저를 쓸 수 있다
//   로그인하지 않은 새 브라우저 · 지금 가격은 지어낸 것
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:8773/index.html', TK = 'NVDA';
const wait = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 }); await wait(2500);
  await p.waitForFunction(tk => { try { return !!findTickerSeries(tk); } catch (e) { return false; } }, TK, { timeout: 90000 });
  await p.evaluate(tk => {
    const st = document.createElement('style'); st.textContent = '#aqAuth, #splashOverlay { display: none !important; }'; document.head.appendChild(st);
    window.aqLiveGet = () => ({ p: 123.45, label: '지금', ts: Date.now(), date: null });   // 장중처럼
    openChart(tk);
  }, TK);
  await wait(4500);
  await p.evaluate(() => aqLiveApply()); await wait(600);
  const read = () => p.evaluate(() => { const m = document.getElementById('spMini'), v = document.querySelector('#modalPrice .mp-v');
    return { on: !!m && m.classList.contains('on'), p: m ? m.querySelector('.sm-p').textContent : '', c: m ? m.querySelector('.sm-c').textContent : '', roll: !!(v && v.querySelector('.aq-rl-c')), saved: v ? v._aqRoll != null : null }; });
  const scroll = y => p.evaluate(y => { const mc = document.querySelector('#chartModal .modal-content'); mc.scrollTop = y; mc.dispatchEvent(new Event('scroll')); }, y);
  const money = s => /^\$[\d,]+\.\d{2}$/.test(s), pct = s => /^[+\-−]?\d+(\.\d+)?%$/.test(s);
  const past = await p.evaluate(() => { const m = document.getElementById('modalPrice'); return m.offsetTop + m.offsetHeight + 40; });

  await scroll(past); await wait(500);
  let s = await read();
  ok('장중 · 스크롤: 미니 머리에 지금 가격', s.on && s.p === '$123.45' && pct(s.c) && s.roll, JSON.stringify(s));

  await scroll(0); await wait(500);
  const box = await p.locator('#chartCanvas').boundingBox();
  await p.mouse.move(box.x + box.width * .4, box.y + Math.min(box.height * .5, 60)); await wait(200);
  await p.mouse.move(box.x + box.width * .6, box.y + Math.min(box.height * .5, 60)); await wait(300);
  await scroll(past); await wait(400);
  s = await read();
  ok('차트 위: 그 날 가격', money(s.p) && !s.roll, JSON.stringify(s));

  await p.mouse.move(5, 5); await wait(300);
  await scroll(past + 30); await wait(400);
  s = await read();
  ok('차트를 벗어난 뒤: 지금 가격 그대로($1012345… 아님)', s.p === '$123.45' && pct(s.c), JSON.stringify(s));
  if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/minihead.png` });

  await p.evaluate(() => aqLiveApply()); await scroll(past + 60); await wait(400);
  s = await read();
  ok('다음 갱신 뒤에도 정상', s.p === '$123.45' && pct(s.c), JSON.stringify(s));
  ok('페이지 오류 없음', !errs.length, errs.join(' | '));
  console.log(fails ? `실패 ${fails}` : '모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('시험 실패', e.message); process.exit(1); });
