// 종목 정보 › 해자 근거 (v9.80) — node tools/ui-test/moat.js
//   파일은 이 저장소에서 바로 읽어 준다(웹 서버를 띄우지 않음) · 해자 근거 값은 시험용 가짜
//   서버 stockMapGet = {moat: {at, items: {지켜짐: [{종류, 문장, 인용, 출처:{type, q, date}, 검수}], …}} 또는 null, moat_st: 'done'|'review'|'working'|'none'} (#61)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const URL_ = 'http://aq.local/index.html';
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const IGN = /Failed to load resource|net::ERR|CORS|discoverMotionView|fetching the script|아카이브|favicon|manifest|fonts\.g|ServiceWorker/;
const src = { id: 'C1', type: '실적 콜', q: 'Q2', date: '2026-08-05' };
const item = (extra, v) => ({ ...extra, 인용: 'synthetic quote only for test', 출처: src, 검수: v || '맞음' });
const MOAT = { at: '2026-11-28T03:10', basis: '콜+10-K', items: {
  지켜짐: [item({ 종류: '전환 비용', 문장: '시험 문장 하나예요' }), item({ 종류: '인증', 문장: '시험 문장 둘' }, '과장'), item({ 종류: '특허', 문장: '빠져야 하는 문장' }, '다름')],
  반복됨: [item({ 종류: '세대 재채택', 문장: '시험 문장 셋' }, '확인 못 함')], 확장됨: [],
  반증: [item({ 대상: '시험사', 종류: '마진 하락', 문장: '시험 반증 문장' })],
  '부문 숫자': [item({ 항목: '시험 부문', 숫자: '12', 단위: '억 달러', 분기: 'Q2', 누가: '회사' })], '지도 밖': [], 모름: [] } };
const cell = (k, rows) => ({ k, v: rows, src: '', ls: rows.map(() => ({ s: '시험 자료' })) });
const MAP = { asof: '2026-11-16', cells: [cell('경쟁사', ['경쟁 문장'])] };

(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  const run = async (w, h, moat, st) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', serviceWorkers: 'block' });
    await ctx.route('http://aq.local/**', r => { const f = path.join(ROOT, decodeURIComponent(new URL(r.request().url()).pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => { if (!IGN.test(e.message)) errs.push(e.message); });
    await p.goto(URL_, { timeout: 90000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => document.querySelectorAll('#buyPointsScroll .buy-point-item').length > 0, null, { timeout: 90000 });
    await p.evaluate(a => {
      document.querySelectorAll('#aqAuth, #splashOverlay').forEach(x => x.style.display = 'none');
      const real = window.apiCall;
      window.apiCall = async (x, q) => {
        if (x === 'stockMapGet') { const r = { ok: true, ticker: q.ticker, map: a.map, callcmp: null, admin: false, can: false }; if (a.moat !== 'absent') { r.moat = a.moat; r.moat_st = a.st; } return r; }
        if (x === 'leadGet') return { ok: true, edges: [], factors: [], rev: [], lead: [], warn: [] };
        return real(x, q);
      };
    }, { map: MAP, moat, st: st || (moat ? 'done' : 'none') });
    const tk = await p.evaluate(() => document.querySelector('#buyPointsScroll .buy-point-item').dataset.ticker);
    await p.evaluate(t => openChart(t), tk); await p.waitForTimeout(2500);
    await p.click('#modalViewTabs [data-view="map"]'); await p.waitForTimeout(2000);
    return { p, ctx, errs };
  };
  const rows = p => p.evaluate(() => [...document.querySelectorAll('#moatSec .sm2-rw')].map(x => x.querySelector('span').textContent + ' ' + x.querySelector('small').textContent));

  for (const [w, h] of [[390, 844], [1280, 800]]) {
    const { p, ctx, errs } = await run(w, h, MOAT);
    const r = await rows(p);
    ok(`${w}: 갈래 줄과 건수 · '다름'은 세지 않음 · 빈 갈래는 안 그림`, r.join('|') === '지켜짐 2건|반복됨 1건|반증 1건|부문 숫자 1건', r.join('|'));
    await p.evaluate(() => document.getElementById('moatSec').scrollIntoView({ block: 'center' })); await p.waitForTimeout(600);
    await p.click('#moatSec .sm2-rw[data-mo="0"]'); await p.waitForTimeout(500);
    const o = await p.evaluate(() => { const d = document.querySelector('#moatSec .sm2-open'), m = document.getElementById('mapPanel').getBoundingClientRect(), a = d && d.getBoundingClientRect(); return d && { text: d.textContent, ck: [...d.querySelectorAll('.sm-ck')].map(x => x.textContent).join(), fit: a.right <= m.right + 1 && a.left >= m.left - 1, h: Math.min(...[...document.querySelectorAll('#moatSec .sm2-rw')].map(x => x.getBoundingClientRect().height)), ex: document.querySelector('#moatSec .sm2-rw[data-mo="0"]').getAttribute('aria-expanded') }; });
    ok(`${w}: 펼치면 문장 · 인용 · 출처 · 과장 딱지 · 틀 안 · 줄 44px 이상`, !!o && /시험 문장 하나예요/.test(o.text) && /synthetic quote/.test(o.text) && /실적 콜 · Q2 · 2026-08-05/.test(o.text) && !/빠져야/.test(o.text) && o.ck === '과장' && o.fit && o.h >= 44 && o.ex === 'true', JSON.stringify(o && { ...o, text: o.text.slice(0, 60) }));
    if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/moat-${w}.png` });
    await p.click('#moatSec .sm2-rw[data-mo="0"]'); await p.waitForTimeout(1800);
    ok(`${w}: 다시 누르면 접힘`, !(await p.$('#moatSec .sm2-open')) && (await p.getAttribute('#moatSec .sm2-rw[data-mo="0"]', 'aria-expanded')) === 'false');
    ok(`${w}: 오류 없음`, !errs.length, errs.join(' | ').slice(0, 200)); await ctx.close();
  }
  for (const [name, moat, st, want] of [['서버가 칸을 안 주면 구역 없음', 'absent', '', null], ['none이면 구역 없음', null, 'none', null], ['검수 중이면 문장 없이 한 줄', null, 'review', '검수 중이에요'], ['만드는 중이면 한 줄', null, 'working', '만드는 중이에요']]) {
    const { p, ctx, errs } = await run(390, 844, moat, st);
    const t = await p.evaluate(() => { const e = document.getElementById('moatSec'); return e ? e.textContent : null; });
    const other = await p.evaluate(() => document.getElementById('mapPanel').textContent.length);
    ok(name, (want === null ? t === null : !!t && t.includes(want) && !/시험 문장/.test(t)) && other > 0 && !errs.length, String(t));
    await ctx.close();
  }
  console.log(fails ? `실패 ${fails}` : '모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('시험 실패', e.message); process.exit(1); });
