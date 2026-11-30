// AI 비서 「결정할 것」 › 종목마다 운영 사상 (v9.73) — node tools/ui-test/aistance.js
//   파일은 이 저장소에서 바로 읽어 준다(웹 서버를 띄우지 않음) · 계정 · 보유 · 운영 값은 모두 가짜(진짜 서버에는 아무것도 안 감)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css', '.woff2': 'font/woff2' };
const wait = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
const META = { views: { grow: { name: '시험 성장', group: '시험 묶음', desc: '', ai: '시험', no: '시험' }, collect: { name: '평생 수집', group: '시험 묶음', desc: '' } }, groups: ['시험 묶음'], stages: { keep: '지키는 중' }, convs: {}, conv_rule: {}, earn: {} };
const stance = () => ({ ok: true, meta: META, cards: [], map: { groups: {}, warn: [], conc: [] }, settings: {}, targets: {},
  held: { AAPL: { usd: 1000, market: 'US' }, NVDA: { usd: 3000, market: 'US' }, MSFT: { usd: 2000, market: 'US' } },
  rows: { MSFT: { confirmed: true, view: 'grow', stage: 'keep' }, AAPL: { confirmed: false, draft: { view: 'grow', stage: 'keep' } } } });

(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  for (const [role, w, h] of [['admin', 390, 844], ['user', 390, 844], ['user', 1280, 800]]) {
    const who = `${role === 'admin' ? '관리자' : '일반 계정'} ${w}`;
    const calls = [];
    const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
    await ctx.route('http://aq.local/**', r => { const f = path.join(ROOT, decodeURIComponent(new (require('url').URL)(r.request().url()).pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
    await ctx.route(/aquamel\.duckdns\.org|script\.google/, r => {
      const req = r.request(), u = new (require('url').URL)(req.url()), a = u.searchParams.get('action');
      if (['getOneSheet', 'getBuyList', 'listSheetNames', 'dataStamps', 'getNames'].includes(a)) return r.continue({ url: req.url().replace(/([?&])token=[^&]*/, '$1x=') });
      if (req.method() !== 'GET') return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: '{"ok":false}' });
      calls.push(a);
      let o = { ok: false, error: 'test' };
      if (a === 'me') o = { ok: true, user: { username: 'demo', role }, broker: { status: 'linked', account_label: '예시' } };
      else if (a === 'stanceGet') o = stance();
      else if (a === 'managerToday') o = { ok: true, run: {}, items: [], stocks: {} };
      else if (a === 'leadGet') o = { ok: true, items: [] };
      else if (a === 'myTrades') o = { ok: true, trades: [], split_mismatch: [] };
      else if (a === 'myHoldings') o = { ok: true, holdings: [] };
      else if (a === 'userDataGet') o = { ok: true, rows: [] };
      r.fulfill({ contentType: 'application/javascript', body: `${u.searchParams.get('callback')}(${JSON.stringify(o)})` });
    });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://aq.local/index.html', { waitUntil: 'domcontentloaded', timeout: 90000 });
    await p.evaluate(() => localStorage.setItem('aq_session_token', 'demo-token'));
    await p.reload({ waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => document.querySelectorAll('#buyPointsScroll .buy-point-item').length > 0, null, { timeout: 90000 });
    await p.evaluate(() => { document.querySelectorAll('#splashOverlay, #aqAuth').forEach(x => x.style.display = 'none'); });
    await wait(3500);
    const bubble = await p.evaluate(() => (document.querySelector('#aqAiDock .aid-msg:not([hidden])') || {}).textContent || '');
    await p.evaluate(() => window.AQ_AI.onOpen()); await wait(1800);
    const card = () => p.evaluate(() => { const c = document.querySelector('#aqAiDock .aid-c'); if (!c) return null; const r = c.getBoundingClientRect(); return { tag: (c.querySelector('.aid-tag') || {}).textContent, h: (c.querySelector('.aid-h') || {}).textContent, p: (c.querySelector('.aid-p') || {}).textContent || '', btn: [...c.querySelectorAll('.aid-act .aid-btn')].map(x => x.textContent).join(), dots: document.querySelectorAll('#aqAiDock .aid-dots button').length, news: !document.querySelector('#aqAiDock .aid-pills [data-k="news"]').hidden, fit: r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 }; });
    let c = await card();
    ok(`${who}: 사상을 안 정한 종목이 「결정할 것」 · 금액 큰 순 · 정한 종목은 빠짐`, !!c && c.tag === '결정할 것' && /(NVDA|엔비디아).*운영 사상을 정해 주세요/.test(c.h) && c.dots === 2 && c.btn === '정하기,종목 보기' && c.fit, JSON.stringify(c) + ' / ' + bubble);
    ok(`${who}: 「뉴스」 알약은 관리자만`, !!c && c.news === (role === 'admin'), String(c && c.news));
    if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/aistance-${role}-${w}.png` });
    await p.click('#aqAiDock .aid-dots button[data-p="1"]'); await wait(900); c = await card();
    ok(`${who}: 다음 장 = 다음 종목 · 초안 보임`, !!c && /(AAPL|애플).*운영 사상/.test(c.h) && c.p === '초안: 시험 성장 · 지키는 중', JSON.stringify(c));
    await p.click('#aqAiDock .aid-btn[data-go="st"]'); await wait(2200);
    const sheet = await p.evaluate(() => { const bt = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '맞아요' && x.getBoundingClientRect().width); if (!bt) return 'no'; const r = bt.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); const box = bt.closest('[id]'); return (t === bt || bt.contains(t) ? 'front ' : 'hidden ') + (/AAPL|애플/.test(box.textContent) ? 'AAPL' : box.id); });
    ok(`${who}: 「정하기」를 누르면 그 종목의 운영 화면(맞아요 · 바꾸기)`, sheet === 'front AAPL', sheet);
    if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/aistance-sheet-${role}-${w}.png` });
    if (role !== 'admin') ok(`${who}: 매니저 · 뉴스 자료는 부르지 않음`, !calls.includes('managerToday'), calls.filter(x => x === 'managerToday').length + '');
    ok(`${who}: 오류 없음`, !errs.length, errs.join(' | ').slice(0, 250));
    await ctx.close();
  }
  console.log(fails ? `실패 ${fails}` : '모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('시험 실패', e.message); process.exit(1); });
