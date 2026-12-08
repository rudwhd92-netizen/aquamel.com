// v10.48 액면분할 — 그때 가격을 지금 단위로 · 이중 보정 되돌림 — node tools/ui-test/splitadj.js
//   앱을 먼저 띄운다: python3 -m http.server 8773 &   · 로그인하지 않은 새 브라우저 · 값은 지어낸 것
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:8773/index.html';
const wait = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 }); await wait(2500);
  await p.waitForFunction(() => { try { return typeof aqSplitSince === 'function' && typeof _aqValidity === 'function'; } catch (e) { return false; } }, null, { timeout: 90000 });
  const r = await p.evaluate(() => {
    localStorage.setItem('aq_splits_v1', JSON.stringify([{ Ticker: 'ZZS', Date: '2026-11-05', Ratio: 3 }]));
    lsSet(lsKeyTrades('US'), [{ _id: 'x', ticker: 'ZZN', action: '매수', qty: 20, price: 50, date: '2026-05-01', _splitF: 2, _rawQty: 10, _rawPrice: 100, _splitNotes: ['2026-06-01 2:1'] }]);
    const o = {};
    o.a = aqSplitSince('ZZS', '2026-11-04'); o.b = aqSplitSince('zzs', '2026-11-05'); o.c = aqSplitSince('ZZS', ''); o.d = aqSplitPx('ZZS', '2026-10-01', 450);
    o.e = aqSplitSince('ZZN', '2026-05-01');   // 내 체결 분할 메모에서
    const V = _aqValidity({ op: '매수', mk: 'US', tk: 'ZZS', P0: 450, stop: 400, z1: [420, 440], asof: '2026-10-01' });
    o.v = V && { P0: V.P0, lo: V.lo, zone: V.zone, title: V.title };
    const orig = window.findTickerSeries;
    window.findTickerSeries = tk => ({ rows: [{ Date: '2026-04-30', Close: 100 }, { Date: '2026-05-01', Close: 101 }] });
    o.f1 = aqSplitDoubleFix({ ticker: 'ZZN', _splitF: 2, _rawQty: 10, _rawPrice: 100 }, '2026-05-01');   // 원래 가격이 그날 조정 종가와 같음 → 이미 분할 뒤 → 원래 값
    window.findTickerSeries = tk => ({ rows: [{ Date: '2026-05-01', Close: 50 }] });
    o.f2 = aqSplitDoubleFix({ ticker: 'ZZN', _splitF: 2, _rawQty: 10, _rawPrice: 100 }, '2026-05-01');   // 원래 가격이 종가의 2배 → 분할 전 단위 → 서버 값 그대로
    window.findTickerSeries = orig;
    return o;
  });
  ok('분할 전날 → 비율 3', r.a === 3); ok('분할 당일 값은 이미 분할 뒤(1)', r.b === 1); ok('날짜 모르면 1', r.c === 1); ok('그때 450 → 지금 150', r.d === 150);
  ok('내 체결 분할 메모에서도 비율을 읽음(2)', r.e === 2, String(r.e));
  ok('매수심사: 심사 뒤 분할이면 기준가 · 손절선 · 가격대를 지금 단위로', r.v && r.v.P0 === 150 && Math.abs(r.v.lo - 400 / 3) < 1e-9 && Math.abs(r.v.zone[0] - 140) < 1e-9 && !/손절선/.test(r.v.title), JSON.stringify(r.v));
  ok('이중 보정: 이미 분할 뒤 단위면 원래 수량 · 가격', r.f1 && r.f1.qty === 10 && r.f1.price === 100, JSON.stringify(r.f1));
  ok('이중 보정: 분할 전 단위면 서버 값 그대로', r.f2 === null, JSON.stringify(r.f2));
  const errs2 = errs.filter(m => !/Chart is not defined/.test(m));   // 차트 라이브러리(CDN)를 못 받는 시험 환경 몫은 뺌
  ok('페이지 오류 없음', !errs2.length, errs2.join(' | '));
  console.log(fails ? `실패 ${fails}` : '모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('시험 실패', e.message); process.exit(1); });
