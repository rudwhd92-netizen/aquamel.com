// AI 비서 확인 표시가 기기 사이에 남는지 (v9.76) — node tools/ui-test/airead.js
//   파일은 이 저장소에서 바로 읽어 준다(웹 서버를 띄우지 않음) · 계정 · 뉴스 · 저장 칸은 모두 가짜(진짜 서버에는 계정 호출이 안 감)
//   두 기기 = 저장 공간이 따로인 두 창. 가짜 서버의 userData 한 칸을 같이 씀.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css', '.woff2': 'font/woff2' };
const wait = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };

(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  const server = { AI_READ: [], down: false, sets: 0, maxUrl: 0 };
  let urlVer = 1;   // 같은 기사의 주소가 바뀌는 경우
  const device = async (w, h) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
    await ctx.route('http://aq.local/**', r => { const f = path.join(ROOT, decodeURIComponent(new (require('url').URL)(r.request().url()).pathname)); if (!f.startsWith(ROOT) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); });
    await ctx.route(/aquamel\.duckdns\.org|script\.google/, r => {
      const req = r.request(), u = new (require('url').URL)(req.url()), a = u.searchParams.get('action');
      if (['getOneSheet', 'getBuyList', 'listSheetNames', 'dataStamps', 'getNames'].includes(a)) return r.continue({ url: req.url().replace(/([?&])token=[^&]*/, '$1x=') });
      if (req.method() !== 'GET') return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: '{"ok":false}' });
      const dt = u.searchParams.get('dataType');
      let o = { ok: false, error: 'test' };
      if (a === 'me') o = { ok: true, user: { username: 'demo', role: 'admin' }, broker: { status: 'linked', account_label: '예시' } };
      else if (a === 'userDataGet') o = dt === 'AI_READ' ? (server.down ? { ok: false } : { ok: true, rows: server.AI_READ }) : { ok: true, rows: [] };
      else if (a === 'userDataSet') { if (dt === 'AI_READ') { server.AI_READ = JSON.parse(u.searchParams.get('rows')); server.sets++; server.maxUrl = Math.max(server.maxUrl, req.url().length); } o = { ok: true }; }
      else if (a === 'stanceGet') o = { ok: true, meta: {}, held: {}, rows: {}, cards: [] };
      else if (a === 'managerToday') o = { ok: true, run: {}, items: [], stocks: { NVDA: { held: true }, ORCL: { held: true }, AMD: { held: true } } };
      else if (a === 'leadGet' && u.searchParams.get('mode') === 'newsDay') {
        const d = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
        const n = (tk, h) => ({ tk, d, t: '09:00', h, s: '[요약]', fx: '중립 — [영향]', u: `https://example.com/${tk}?v=${urlVer}` });
        o = { ok: true, items: u.searchParams.get('mk') === 'US' ? [n('NVDA', '[첫 번째 종목의 새 뉴스 제목]'), n('ORCL', '[두 번째 종목의 새 뉴스 제목]'), n('AMD', '[세 번째 종목의 새 뉴스 제목]')] : [] };
      }
      else if (a === 'myTrades') o = { ok: true, trades: [], split_mismatch: [] };
      else if (a === 'myHoldings') o = { ok: true, holdings: [] };
      r.fulfill({ contentType: 'application/javascript', body: `${u.searchParams.get('callback')}(${JSON.stringify(o)})` });
    });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    ctx.on('page', x => { if (x !== p) x.close().catch(() => {}); });   // 「원문」이 여는 새 창
    const start = async () => {
      await p.waitForFunction(() => window.AQ_AI && window.AQ_AI.panel && document.querySelectorAll('#buyPointsScroll .buy-point-item').length > 0, null, { timeout: 90000 });
      await p.evaluate(() => { document.querySelectorAll('#splashOverlay, #aqAuth').forEach(x => x.style.display = 'none'); });
      await wait(4000);
    };
    await p.goto('http://aq.local/index.html', { waitUntil: 'domcontentloaded', timeout: 90000 });
    await p.evaluate(() => localStorage.setItem('aq_session_token', 'demo-token'));
    await p.reload({ waitUntil: 'domcontentloaded' }); await start();
    return { p, ctx, errs, reload: async () => { await p.reload({ waitUntil: 'domcontentloaded' }); await start(); } };
  };
  const badge = p => p.evaluate(() => { const e = document.getElementById('aqAiN'); return e && e.getClientRects().length ? e.textContent : '0'; });
  const openAI = async p => { await p.evaluate(() => AQ_AI.panel.open()); await wait(1800); };
  const closeAI = async p => { await p.evaluate(() => AQ_AI.panel.close()); await wait(1500); };
  const card = p => p.evaluate(() => (document.querySelector('#aqAiDock .aid-h') || {}).textContent || '');

  const A = await device(390, 844);
  ok('기기 A: 새 뉴스 3장', await badge(A.p) === '3', await badge(A.p));
  await openAI(A.p);
  const first = await card(A.p);
  await A.p.click('#aqAiDock [data-ok]'); await wait(2000);
  ok('A: ✓ → 그 카드가 빠지고 계정에 저장', await card(A.p) !== first && server.sets >= 1 && JSON.stringify(server.AI_READ).length > 20, JSON.stringify([server.sets, server.AI_READ.length]));
  const second = await card(A.p);
  await A.p.click('#aqAiDock [data-more]'); await wait(1200); await closeAI(A.p);
  ok('A: 「더 보기」만 누른 것은 남음 → 남은 2', await badge(A.p) === '2', await badge(A.p));
  await openAI(A.p); await A.p.click('#aqAiDock [data-ok]'); await wait(2000); await closeAI(A.p);
  ok('A: ✓를 누르면 빠짐 → 남은 1', await badge(A.p) === '1', await badge(A.p));

  const B = await device(1280, 800);   // 저장 공간이 빈 다른 기기
  ok('기기 B: A에서 확인한 것은 안 뜸 → 남은 1', await badge(B.p) === '1', await badge(B.p));
  await openAI(B.p);
  const third = await card(B.p);
  ok('B: 남은 카드는 확인하지 않은 것', !!third && third !== first && third !== second, third);
  await B.p.click('#aqAiDock a.aid-btn'); await wait(1500); await closeAI(B.p);
  ok('B: 「원문」만 누른 것은 남음', await badge(B.p) === '1', await badge(B.p));
  await openAI(B.p); await B.p.click('#aqAiDock [data-ok]'); await wait(2000); await closeAI(B.p);
  ok('B: ✓를 누르면 빠짐', await badge(B.p) === '0', await badge(B.p));
  await openAI(A.p); await wait(800);
  ok('A: 다시 열면 B에서 확인한 것도 빠짐', await badge(A.p) === '0' && /새 소식이 없어요/.test(await A.p.evaluate(() => document.querySelector('#aqAiDock .aid-cards').textContent)), await badge(A.p));
  await closeAI(A.p);

  await A.p.evaluate(() => { localStorage.removeItem('aqAiRead1'); }); urlVer = 2; await A.reload();
  ok('기기 사본이 지워지고(계정 전환) 기사 주소가 바뀌어도 안 뜸', await badge(A.p) === '0', await badge(A.p));

  server.down = true; const kept = JSON.stringify(server.AI_READ), sets = server.sets;
  const C = await device(390, 844);
  await openAI(C.p); await C.p.click('#aqAiDock [data-ok]'); await wait(1800); await closeAI(C.p);
  ok('계정 것을 못 읽을 때: 기기에서는 빠지고, 덮어쓰지 않음', await badge(C.p) === '2' && server.sets === sets && JSON.stringify(server.AI_READ) === kept, `${await badge(C.p)} · ${server.sets - sets}`);
  server.down = false; await openAI(C.p); await wait(1200); await closeAI(C.p);
  ok('다시 읽히면 그때 올림', server.sets > sets, String(server.sets - sets));

  // 많이 쌓여도 주소 길이가 넘치지 않는지
  const now = Math.floor(Date.now() / 864e5);
  server.AI_READ = [{ d: now, k: Array.from({ length: 900 }, (_, i) => (1e9 + i).toString(36).padStart(7, '0').slice(-7)).join('') }];
  await openAI(C.p); await wait(1500); await closeAI(C.p);
  await C.p.evaluate(() => { const o = JSON.parse(localStorage.getItem('aqAiRead1')); o.zzzzzzz = Date.now(); localStorage.setItem('aqAiRead1', JSON.stringify(o)); });
  await openAI(C.p); await wait(1500); await closeAI(C.p);
  ok('900개가 있어도 600개로 줄여 올림 · 주소 7KB 아래', server.AI_READ.reduce((a, r) => a + r.k.length / 7, 0) <= 600 && server.maxUrl < 7000, `${server.AI_READ.reduce((a, r) => a + r.k.length / 7, 0)}개 · ${server.maxUrl}`);

  const errs = A.errs.concat(B.errs, C.errs);
  ok('오류 없음', !errs.length, errs.join(' | ').slice(0, 250));
  console.log(fails ? `실패 ${fails}` : '모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('시험 실패', e.message); process.exit(1); });
