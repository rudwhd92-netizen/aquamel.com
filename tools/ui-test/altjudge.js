// 대체 판결 표시 시험 (v10.05 · 서버 #56) — node tools/ui-test/altjudge.js
//   서버가 글 앞의 「Opus 대체 판결 ·」을 빼고 judge_by(opus · servercc)로 옮겼다 — 대체 판결일 때만 앱이 표시, 보통 판결이면 아무것도 안 붙음
const { chromium } = require('playwright');
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
const URL = process.env.URL || 'http://localhost:8773/index.html';
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await ctx.route('https://aquamel.duckdns.org/**', r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => { if (!/discoverMotionView/.test(e.message)) errs.push(e.message); });
  await p.goto(URL, { timeout: 60000, waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500);
  const r = await p.evaluate(() => {
    const out = {}, strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const pre = jb => ({ '한 줄': '오늘은 위쪽이 열려 있어요', '결론': '오름', p: { 오름: 39 }, judge_by: jb });
    const orig = window._mg3G; 
    [['opus', 'o'], ['servercc', 's'], [undefined, 'n']].forEach(([jb, k]) => { window._mg3G = () => ({ premise: pre(jb) }); out['pre4_' + k] = strip(_mg4Pre()); out['pre3_' + k] = strip(_mg3Pre()); });
    const J = jb => ({ close: { res: { verdict: '오름', p: { 오름: 39, 내림: 34 }, judge_by: jb } }, at: '2026-12-07T07:30' });
    out.top_o = strip(_fj4Top(J('opus'))); out.top_s = strip(_fj4Top(J('servercc'))); out.top_n = strip(_fj4Top(J(undefined)));
    return out;
  });
  ok('매니저 전제(한 줄): 대체 판결이면 「대체 판결 · Opus」/「· 서버 Claude」', /39% · 대체 판결 · Opus/.test(r.pre4_o) && /대체 판결 · 서버 Claude/.test(r.pre4_s), r.pre4_o + ' | ' + r.pre4_s);
  ok('매니저 전제(카드): 같은 표시', /대체 판결 · Opus/.test(r.pre3_o) && /대체 판결 · 서버 Claude/.test(r.pre3_s), r.pre3_o);
  ok('보통 판결(judge_by 없음)은 아무것도 안 붙음', !/대체/.test(r.pre4_n + r.pre3_n + r.top_n), r.pre4_n + ' | ' + r.top_n);
  ok('AI예보 위 줄: 대체 판결 표시 · 확률 칩은 그대로', /오름 39/.test(r.top_o) && /대체 판결 · Opus/.test(r.top_o) && /대체 판결 · 서버 Claude/.test(r.top_s), r.top_o);
  ok('오류 없음', errs.length === 0, errs.join(' | ').slice(0, 300));
  console.log(fails ? '\n실패 ' + fails + '건' : '\n모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})();
