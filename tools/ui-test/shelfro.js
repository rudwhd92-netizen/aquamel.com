// 책장 · 모든 계정 + 지금 값 시험 (v9.92) — node tools/ui-test/shelfro.js
//   앱을 먼저 띄운다: python3 -m http.server 8773 & · CHANNEL=msedge · 서버 응답은 모두 가짜(지어낸 값) · 일반(비관리자) 계정이 기본
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const OUT = process.env.OUT || path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const URL = process.env.URL || 'http://localhost:8773/index.html';
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
const book = (id, name, probe) => ({ id, group: '공시·수급', name, desc: name, makers: [{ how: '내부 계산', source: '내부 계산', when: '밤' }], stores: ['foot.json'], readers: ['AI세력분석'], paths_now: 1, paths_goal: 1, plan: '유지', normal: '기준일 확인', verified: false, probe, status: { color: '회색', why: '확인 전' } });
const FOOT = { ok: true, d: '2026-12-03', at: '2026-12-04T00:20:00+09:00', names: { S1: '대량 하락', S5: '장외 공매도 급증' },
  market: { on: ['S1', 'S5'], vals: {}, state: '누르는 중', streak: 2 }, etf: { SMH: { label: '반도체', on: [], vals: {}, state: '판정 없음', streak: 0 }, QQQ: { label: '나스닥', on: ['S1'], vals: {}, state: '누르기 시작', streak: 1 } },
  stk: { NVDA: { on: ['S1'], vals: {}, days: [] }, AAPL: null }, hist: [{ d: '2026-12-02' }, { d: '2026-12-03' }],
  cal: [{ date: '2026-12-09', end: '2026-12-09', kind: 'fomc', title: '연준 회의 결정', sort: '방향', scope: '시장', status: '공식' }, { date: '2026-12-10', end: '2026-12-10', kind: 'earnings', title: 'NVDA 실적 발표', sort: '분위기', scope: 'NVDA', status: '추정' }],
  miss: [{ key: 'streak:market', file: 'foot_hist.json', why: 'first_day' }, { key: 'etfshares.json:QQQ', file: 'etfshares.json', why: 'no_source' }, { key: 'AAPL', file: 'foot.json', why: 'failed' }] };
async function open(b, w, h, admin, opt) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', colorScheme: 'dark' });
  await ctx.route('https://aquamel.duckdns.org/**', r => r.abort());
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => { if (!/discoverMotionView/.test(e.message)) errs.push(e.message); });
  await p.goto(URL, { timeout: 60000, waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500);
  await p.evaluate(({ admin, opt, FOOT, B1, B2 }) => {
    localStorage.removeItem('aqShelfDraft1'); localStorage.removeItem('aqShelfPending1');
    document.querySelectorAll('#aqAuth, #splashOverlay').forEach(x => x.style.display = 'none');
    if (admin) document.body.setAttribute('data-role', 'admin'); else document.body.removeAttribute('data-role');
    const items = [B1, B2, { id: 'P1', group: '가격', name: '시세 시험', desc: '', makers: [], stores: [], readers: [], paths_now: 1, paths_goal: 1, plan: '유지', normal: '', verified: true, status: { color: '초록', why: '정상' } }];
    const roster = { rev: 3, sectors: { US: [{ name: '반도체', code: 'S1', mega: '기술', def: '칩을 만든다' }], KR: [] }, rows: [{ market: 'US', ticker: 'NVDA', name: '엔비디아', sector: '반도체', grade: '주전', brief: '칩 설계', detail: '상세 글', reason: '' }], fill: { 대기: 0 }, markets: [{ market: 'US', target: 5 }, { market: 'KR', target: 5 }] };
    window.__calls = []; _sf.failAt = 0; _sf.d = null; _sf.ts = 0;
    window.apiCall = async (a, q) => { window.__calls.push([a, q && q.part]);
      if (a === 'supplyFoot') return opt.foot === 'err' ? { ok: false, error: '종목 코드가 이상해요' } : opt.foot === 'none' ? null : JSON.parse(JSON.stringify(FOOT));
      if (a === 'shelf' && q.part === 'library') return { ok: true, items };
      if (a === 'shelf' && q.part === 'roster') return opt.noRoster ? { ok: false, error: '명부는 관리자만 볼 수 있어요' } : { ok: true, roster };
      return { ok: false }; };
  }, { admin, opt: opt || {}, FOOT, B1: book('S15', '수급 발자국 판', 'foot'), B2: book('S16', '수급 달력', 'cal') });
  return { p, errs, ctx };
}
const sh = p => ({ txt: () => p.evaluate(() => document.querySelector('.shelf-host').shadowRoot.textContent), has: s => p.evaluate(s => !!document.querySelector('.shelf-host').shadowRoot.querySelector(s), s), n: s => p.evaluate(s => document.querySelector('.shelf-host').shadowRoot.querySelectorAll(s).length, s), click: async s => { await p.evaluate(s => document.querySelector('.shelf-host').shadowRoot.querySelector(s).click(), s); await p.waitForTimeout(900); } });
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  let { p, errs, ctx } = await open(b, 390, 844, false);
  ok('메뉴: 일반 계정에도 책장이 보임(서랍 · 와이드 탭)', await p.evaluate(() => { const d = [...document.querySelectorAll('.mo-drawer-item')].find(x => /책장/.test(x.textContent)); const t = document.querySelector('.mtab-btn[data-mtab="shelf"]'); return !!d && getComputedStyle(d).display !== 'none' && !!t && !t.hasAttribute('data-role-admin-tab'); }));
  await p.evaluate(() => shelfOpen()); await p.waitForTimeout(1800); const S = sh(p);
  ok('열림 · 서가 3권', await p.evaluate(() => document.getElementById('shelfFull').classList.contains('open')) && await S.n('.book') === 3);
  await S.click('.book[data-id="S15"]'); await p.waitForTimeout(900);
  const t15 = await S.txt();
  ok('수급 발자국 판 · 지금 값: 기준일 · 계산 시각 원문', /지금 값 · 서버 원문 그대로/.test(t15) && /2026-12-03/.test(t15) && /2026-12-04T00:20:00\+09:00/.test(t15));
  ok('시장 국면 · 최소 N일째(streak:market 결측) · 켜진 신호 한글', /누르는 중 · 최소 2일째/.test(t15) && /S1 대량 하락 · S5 장외 공매도 급증/.test(t15));
  ok('업종 ETF 2개 · 내 종목 1 계산 · 1 값 없음 · 기록 2일', /업종 ETF\s*2개/.test(t15) && /1종목 계산 · 1종목 값 없음/.test(t15) && /2일/.test(t15));
  ok('값 없는 칸: 이유 코드 그대로(first_day · no_source · failed) + 키 · 파일', /first_day 1 · no_source 1 · failed 1건/.test(t15) && /etfshares\.json:QQQ · etfshares\.json · no_source/.test(t15));
  await p.evaluate(() => { const s = document.querySelector('.shelf-host').shadowRoot.querySelector('#sheetScroll'); s.scrollTop = s.scrollHeight; }); await p.waitForTimeout(900); await p.screenshot({ path: path.join(OUT, 'shelfro_foot.png') });
  ok('시트 가로 넘침 없음', await p.evaluate(() => { const s = document.querySelector('.shelf-host').shadowRoot.querySelector('#sheetScroll'); return s.scrollWidth <= s.clientWidth + 1; }));
  await S.click('#close'); await p.waitForTimeout(500); await S.click('.book[data-id="S16"]');
  const t16 = await S.txt();
  ok('수급 달력 · 지금 값: 2건 · 내 종목 1건 · 기간 · 줄 원문', /2건 · 내 종목 1건/.test(t16) && /12\/9 ~ 12\/10/.test(t16) && /연준 회의 결정/.test(t16) && /fomc · 방향 · 시장 · 공식/.test(t16) && /earnings · 분위기 · NVDA · 추정/.test(t16));
  await p.evaluate(() => { const s = document.querySelector('.shelf-host').shadowRoot.querySelector('#sheetScroll'); s.scrollTop = s.scrollHeight; }); await p.waitForTimeout(900); await p.screenshot({ path: path.join(OUT, 'shelfro_cal.png') });
  await S.click('#close'); await p.waitForTimeout(500); await S.click('.book[data-id="P1"]');
  ok('다른 책에는 지금 값 칸 없음', !(await S.has('#nowVals')));
  await S.click('#close');
  await S.click('#tabs button:nth-of-type(2)'); await p.waitForTimeout(500);
  ok('명부 읽기 전용: 「＋ 종목」 · 바꾼 기록 · 여러 개 고르기 없음 · 보기 전용 안내', !(await S.has('[data-add]')) && !(await S.has('[data-view="log"]')) && !(await S.has('[data-multi]')) && /보기 전용/.test(await S.txt()));
  await S.click('.co[data-co="NVDA"]');
  const tc = await S.txt();
  ok('종목을 누르면 값만 보이는 시트(담기 · 빼기 단추 없음)', /엔비디아/.test(tc) && /칩 설계/.test(tc) && !(await S.has('[data-save]')) && !(await S.has('[data-remove]')) && !(await S.has('input[data-k]')));
  await S.click('#close'); await S.click('[data-view="sec"]');
  ok('섹터: 「＋ 새 섹터」 없음 · 누르면 정의만 보임', !(await S.has('[data-newsec]'))); await S.click('.srow'); ok('섹터 시트: 값만', /칩을 만든다/.test(await S.txt()) && !(await S.has('[data-savesec]')) && !(await S.has('[data-delsec]')));
  ok('일반 계정이 쓰기(POST)나 roster_log를 부르지 않음', await p.evaluate(() => !window.__calls.some(c => c[1] === 'roster_log' || /save|undo/.test(String(c[1])))));
  ok('오류 없음', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();

  ({ p, errs, ctx } = await open(b, 390, 844, false, { noRoster: true })); const S2 = sh(p);
  await p.evaluate(() => shelfOpen()); await p.waitForTimeout(1800);
  ok('명부를 못 받아도 서가는 열림 · 명부 칸에 이유(값 없음)', await S2.n('.book') === 3 && (await S2.click('#tabs button:nth-of-type(2)'), /값 없음/.test(await S2.txt()) && /관리자만 볼 수 있어요/.test(await S2.txt())));
  ok('명부 빈자리 · 설명 대기 숫자는 안 지어냄', !/명부 빈자리/.test(await p.evaluate(() => document.querySelector('.shelf-host').shadowRoot.querySelector('#health').textContent)));
  ok('오류 없음(명부 없음)', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();

  for (const [k, re] of [['err', /종목 코드가 이상해요/], ['none', /값 없음 · 서버가 supplyFoot 응답을 보내지 않았어요/]]) {
    ({ p, errs, ctx } = await open(b, 390, 844, false, { foot: k })); const S3 = sh(p);
    await p.evaluate(() => shelfOpen()); await p.waitForTimeout(1800); await S3.click('.book[data-id="S15"]'); await p.waitForTimeout(600);
    ok('지금 값 · 서버 ' + (k === 'err' ? '거절' : '무응답') + ' → 값 없음 · 이유', re.test(await S3.txt()) && !/계산 시각/.test(await S3.txt())); ok('오류 없음(' + k + ')', errs.length === 0, errs.join(' | ').slice(0, 200)); await ctx.close();
  }

  ({ p, errs, ctx } = await open(b, 390, 844, true)); const S4 = sh(p);
  await p.evaluate(() => shelfOpen()); await p.waitForTimeout(1800); await S4.click('#tabs button:nth-of-type(2)');
  ok('관리자: 명부 고치기 그대로(＋ 종목 · 바꾼 기록 · 여러 개 고르기)', await S4.has('[data-add]') && await S4.has('[data-view="log"]') && await S4.has('[data-multi]') && !/보기 전용/.test(await S4.txt()));
  await S4.click('.co[data-co="NVDA"]'); ok('관리자: 종목 시트는 고치기 칸', await S4.has('input[data-k]') && await S4.has('[data-save]'));
  ok('오류 없음(관리자)', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();
  await b.close(); console.log(fails ? '\n실패 ' + fails + '건' : '\n모두 통과'); process.exit(fails ? 1 : 0);
})();
