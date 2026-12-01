// AI 예보(v9.82) — 첫 화면(괴리 목록 · 언제 흔들리나) · 상세 창(앱 차트 양식 · 왜 다른가 · AI 셋의 의견 · 가려지는 날) (서버 없이 · 지어낸 값 · 차트 라이브러리만 CDN)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), OUT = path.join(__dirname, 'out');
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css', '.woff2': 'font/woff2' };
const wait = ms => new Promise(r => setTimeout(r, ms));
let n = 0, bad = 0;
const ok = (c, name, got) => { n++; if (!c) { bad++; console.log('✗', name, got === undefined ? '' : JSON.stringify(got)); } };

const day = k => new Date(Date.now() + 9 * 3600e3 + k * 864e5).toISOString().slice(0, 10);
const hist = (m, a, flag) => m.map((v, i) => Object.assign({ day: day(i - m.length + 1), mpos: v, apos: a[i] }, flag === i ? { m53: true } : {}));
const V = (yes, p, pos, conf) => ({ yes, p, pos, conf, react: '소화 중' });
const T = (say, short, long) => ({ say, short: short || '', long: long || '', src: '시험' });
const mk = o => Object.assign({ kind: '상시', stage: '결정일', mile: '12/17 실적 발표', dday: 16, vote: '3:0', pick: 'B', conf: '보통', react: '소화 중', t: '12-01 07:30', f1: '[시험] 한 줄 설명', f2: '[시험] 시장이 보는 것', f3: { short: '[시험] 실제 근거 석 달', long: '[시험] 실제 근거 중장기' }, f4: '[시험] 그날 반응', f5: { '괴리': '[시험] 갈라진 까닭', '대응': '[시험] 대응', '반대 논거': '[시험] 반대', '틀렸다고 볼 신호': '[시험] 신호' } }, o);
const seq = (a, b) => Array.from({ length: 12 }, (_, i) => Math.round(a + (b - a) * i / 11));
const ITEMS = [
  mk({ name: '시험 설비투자', q: '[시험] 늘까?', mpos: 48, apos: 71, hist: hist(seq(58, 48), seq(60, 71)), news_med: 26, mnums: [{ nm: 'SOX', v: 5120.4, c5: -2.4, u: '%' }, { nm: '묶음', v: null, c5: -3.1, u: '%p' }], mnums_day: day(-1), temp: { news: 41, px: { n: 6, x5: -3.1, x21: -4 } },
    votes: { A: V(true, 74, 76, '보통'), B: V(true, 71, 71, '보통'), C: V(false, 41, 68, '낮음') }, texts: { A: T('[시험] A 의견', 'A 석 달', 'A 중장기'), B: T('[시험] B 의견', 'B 석 달', 'B 중장기'), C: T('[시험] C 의견'), none: {} }, my: ['NVDA +', 'MSFT +'] }),
  mk({ name: '시험 금리', mpos: 74, apos: 60, pick: 'B', vote: '2:1', conf: '낮음', hist: hist(seq(88, 74), seq(61, 60), 2),
    votes: { A: V(true, 62, 64, '보통'), B: V(true, 58, 60, '낮음'), C: V(false, 41, 42, '보통') }, texts: { A: null, B: null, C: T('[시험] C 의견', 'C 석 달', ''), none: { A: 'A · B 공통 글', B: 'GPT B 실패 — A · B 공통 글' } } }),
  mk({ name: '시험 유가', mpos: 52, apos: null, pick: null, vote: '보류', conf: '', f5: { '틀렸다고 볼 신호': '[시험] 신호' }, hist: hist(seq(56, 52), [62, 61, 60, null, 58, 57, null, null, 59, null, null, null]), temp: { news: 19, px: { n: 0, x5: -1.9, self: [{ s: 'CL=F', r5: -1.9, r21: 2, last: 70 }] } },
    votes: { A: V(true, 61, 66, '낮음'), B: V(false, 44, 40, '낮음'), C: V(true, 50, 53, '낮음') }, texts: { A: null, B: T('[시험] B 의견', 'B 석 달', ''), C: null, none: { A: '따로 쓴 글 없음(본 결과 글은 Opus B 쪽)', C: '미도착' } } }),
  mk({ name: '시험 전력', mile: '없음', dday: null, mpos: 57, apos: 63, hist: hist([57, 56, 57], [63, 64, 63]), votes: { A: V(true, 70, 66, '높음'), B: V(true, 68, 63, '높음'), C: V(true, 64, 60, '보통') } }),
  mk({ name: '시험 옛 응답', mpos: 50, apos: 55, votes: { A: V(true, 60, 55, '보통') }, pick: 'A', evid: [{ nm: '수주 잔고', v: 2.1, u: '년', prev: 1.9, asof: '2026-09', src: '시험 공시' }], tks: [{ tk: 'ZZZA', sign: '+' }, { tk: 'ZZZB', sign: '−' }] })
];

const CARDS = [
  { name: '시험 고용', day: day(4), dday: 4, cases: [{ k: 'A', t: '[시험] 예상보다 약함', p: 57 }, { k: 'B', t: '[시험] 예상만큼 강함', p: 43 }], help_tks: ['NVDA', 'MSFT'], hurt_tks: ['JPM'], help_case: 'A', hurt_case: 'B' },
  { name: '시험 회의', day: day(9), dday: 9, cases: [{ k: 'A', t: '[시험] 인하', p: 68 }, { k: 'B', t: '[시험] 동결', p: null }], help_tks: [], hurt_tks: ['JPM'] },
  { name: '지난 일', day: day(-3), dday: -3, cases: [] }, { name: '먼 일', day: day(60), dday: 60, cases: [] }
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(process.platform === 'win32' ? { channel: 'msedge' } : {});
  for (const [w, theme] of [[390, 'dark'], [360, 'dark'], [390, 'light']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block', reducedMotion: 'reduce' });
    await ctx.route('**/*', r => {   // 바깥 호출은 차트 라이브러리만 빼고 모두 막음
      const u = new URL(r.request().url());
      if (u.host === 'cdn.jsdelivr.net' && u.pathname.includes('/npm/chart')) return r.continue();
      if (u.host !== 'aq.local') return r.abort();
      const f = path.join(ROOT, decodeURIComponent(u.pathname));
      if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
      r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
    });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://aq.local/index.html', { waitUntil: 'domcontentloaded', timeout: 90000 });
    await p.waitForFunction(() => typeof aqFjOpen === 'function' && typeof Chart === 'function', null, { timeout: 90000 });
    await wait(1500);
    await p.evaluate(([items, theme]) => {
      document.querySelectorAll('#splashOverlay, #aqAuth, #aqAi, #aqAiDock').forEach(x => x.style.display = 'none');
      document.documentElement.setAttribute('data-theme', theme);
      history.back = () => {}; history.go = () => {};
      window._aqHeldUS = () => new Set(['ZZZA']);
      _fc.d = { ok: true, admin: true, j: { doc: '', items } }; _fc.ts = Date.now();
    }, [ITEMS, theme]);
    await p.setViewportSize({ width: w, height: 2600 });
    for (let i = 0; i < ITEMS.length; i++) {
      if (i === 4) await p.evaluate(() => { _fc.d.admin = false; });
      await p.evaluate(i => aqFjOpen(i), i); await wait(500);
      const r = await p.evaluate(() => {
        const s = document.getElementById('brSheet'), f = s.querySelector('.fjd');
        const cv = f.querySelector('#fj3Canvas'), ch = cv && cv._aqChart;
        return { text: f.innerText, all: f.textContent, over: s.scrollWidth - s.clientWidth, chart: ch ? { type: ch.config.type, h: cv.getBoundingClientRect().height, w: cv.getBoundingClientRect().width, d: ch.data.datasets.map(d => [d.label, d.borderColor, d.borderWidth]) } : null,
          cut: [...f.querySelectorAll('span, p, b, small, i, strong, button')].filter(e => e.clientWidth && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent),
          small: [...f.querySelectorAll('button')].filter(e => e.offsetHeight < 44).length, bottom: f.getBoundingClientRect().bottom + 24, svg: !!f.querySelector('svg.f3-ch') };
      });
      const tag = `${w} ${theme} #${i}`;
      ok(r.over <= 0, tag + ' 가로 넘침 없음', r.over);
      ok(!r.svg, tag + ' 직접 그린 차트 없음');
      if (i < 4) { ok(r.chart && r.chart.type === 'line' && r.chart.h > 280 && r.chart.w > 280, tag + ' 앱 차트(Chart.js) 그려짐', r.chart); ok(r.chart && r.chart.d.some(d => d[0] === '시장' && d[2] === 2.5), tag + ' 흰 굵은 선', r.chart); }
      ok(!r.cut.length, tag + ' 잘린 글 없음', r.cut);
      ok(!r.small, tag + ' 버튼 44 이상', r.small);
      const has = s => ok(r.text.includes(s), tag + ' 「' + s + '」', r.text.slice(0, 200));
      const no = s => ok(!r.text.includes(s), tag + ' 「' + s + '」 없어야 함');
      if (i === 0) { ['벌어지는 중', 'AI 셋의 의견', '[시험] A 의견', '[시험] B 의견', '[시험] C 의견', '아니다 59%', '실질 값에 쓴 의견', '셋 모두', '평소 26건', '관련 종목 5일', 'SOX 5일', '지금 5,120.4', '누가 맞는지 가려지는 날', 'D-16', '[시험] 대응', 'NVDA +'].forEach(has); no('판단 셋'); }
      if (i === 1) { ['좁혀지는 중', 'A · B가 함께 쓴 글', '[시험] 한 줄 설명', '[시험] C 의견', '의견 갈림 · 확신 낮음'].forEach(has); ok(r.all.split('실제 근거 중장기').length === 2, tag + ' 중장기 글은 한 번'); }
      if (i === 2) { ['판단 보류', '뒤로 실질 값이 없어요', 'WTI 5일', '따로 쓴 글이 없어요', '이번 회차에는 오지 않았어요', '지켜볼 신호', '언제 정해지나', '[시험] 실제 근거 중장기'].forEach(has); no('나스닥 대비'); }
      if (i === 3) { ['기록 3일째', '1주가 쌓이면 흐름을 말해요', 'AI 셋의 의견', '무엇이 나오면 뒤집히나', '정해진 날이 없어요'].forEach(has); no('1주 · 시장'); }
      if (i === 4) { ['흐름 기록 없음', 'AI 하나의 의견', '수주 잔고 · 시험 공시', '2.1년', '직전 1.9년', 'ZZZA +'].forEach(has); no('ZZZB'); ok(!r.chart, tag + ' 기록 없으면 차트 없음'); }
      if (w === 390) await p.screenshot({ path: path.join(OUT, `fcdetail_${theme}_${i}.png`), clip: { x: 0, y: 0, width: w, height: Math.min(2600, r.bottom) } });
      if (i === 0 && w === 390) {
        const btn = p.locator('#brSheet .f3-ex[aria-expanded]').first();
        await btn.click(); ok(await p.locator('#brSheet .f3-more').first().isVisible(), tag + ' 누르면 펼침'); ok((await btn.innerText()).includes('접기'), tag + ' 접기 글');
        await btn.click(); ok(!(await p.locator('#brSheet .f3-more').first().isVisible()), tag + ' 다시 접힘');
        await p.locator('#fj3Canvas').scrollIntoViewIfNeeded();
        const pt = await p.evaluate(() => { const c = document.getElementById('fj3Canvas'), r = c.getBoundingClientRect(), m = c._aqChart.getDatasetMeta(1).data[0]; return { x: r.left + m.x + 1, y: r.top + m.y }; });
        await p.mouse.move(pt.x, pt.y); await wait(300);
        const tip = await p.evaluate(() => { const t = document.getElementById('fj3Canvas')._aqChart.tooltip; return { body: (t.body || []).map(b => b.lines.join()).join('|'), foot: (t.footer || []).join(), n: t.getActiveElements().length }; });
        ok(tip.n > 0 && /시장: 58/.test(tip.body) && /실질: 60/.test(tip.body) && tip.foot === '괴리 2', tag + ' 짚으면 말풍선', tip);
        await p.screenshot({ path: path.join(OUT, 'fcdetail_tip.png'), clip: { x: 0, y: Math.max(0, pt.y - 260), width: w, height: 420 } });
        await p.mouse.move(2, 2);
      }
      await p.evaluate(() => document.getElementById('brSheet').remove()); await wait(200);
    }
    // 첫 화면
    await p.setViewportSize({ width: w, height: 844 });
    await p.evaluate(([items, cards]) => {
      const D = { ok: true, admin: true, score: null, cards, cal: [], j: { doc: '', at: '2026-12-01 07:30', close: { res: { verdict: '다지기', p: { 오름: 34, 내림: 24, 다지기: 42 } } }, items } };
      window.apiCall = async a => a === 'forecastGet' ? D : { ok: false };
      _aqAuth.user = { username: 'demo', role: 'admin' }; document.body.setAttribute('data-role', 'admin');
      _fc.d = D; _fc.ts = Date.now(); _fj.more = false; _fj.sel = null;
      setMarket('US'); switchMobileTab('ai'); setAiSubtab('fc');
    }, [ITEMS.concat(ITEMS.map((x, i) => Object.assign({}, x, { name: x.name + ' ' + (i + 6), mpos: 50, apos: 50 + i })), [Object.assign({}, ITEMS[0], { name: '숨길 애드혹', kind: '애드혹', mpos: 0, apos: 100 }), Object.assign({}, ITEMS[0], { name: '숨길 사건', kind: '사건', mpos: 0, apos: 100 })]), CARDS]);
    await wait(1500); await p.evaluate(() => _fjDraw()); await wait(900);
    const first = () => p.evaluate(() => { const b = document.getElementById('fcBox'); return { text: b.innerText, over: document.documentElement.scrollWidth - innerWidth, cards: b.querySelectorAll('.f4-card').length, rows: b.querySelectorAll('.f4-row').length, ev: b.querySelectorAll('.f4-ev').length, open: (b.querySelector('.f4-card .f4-nm span') || {}).textContent, small: [...b.querySelectorAll('.f4-row, .f4-more, .f4-card button')].filter(e => e.offsetHeight < 44).map(e => e.textContent) }; });
    let f = await first(); const t1 = w + ' ' + theme + ' 첫 화면';
    ok(f.over <= 0, t1 + ' 가로 넘침 없음', f.over);
    ['다지기 42%', '오름 34', '12/1 아침', '상시 주제', '괴리 큰 순', '명목 · 시장 반응', '실질 · 근거로 본 값', '갈라진 까닭', '시장이 과하게 비관', '언제 흔들리나', '시험 고용', '57%', '덕 보는 내 종목', '지난 예보', '개 더'].forEach(k => ok(f.text.includes(k), t1 + ' 「' + k + '」', f.text.slice(0, 300)));
    ok(f.cards === 1 && f.rows === 5 && f.open === '시험 설비투자', t1 + ' 6개 · 첫 주제만 펼침', [f.cards, f.rows, f.open]);
    ['지켜보는 일', '숨길', '애드혹', '사건'].forEach(k => ok(!f.text.includes(k), t1 + ' 「' + k + '」 없어야 함'));
    ok(await p.evaluate(() => { const i = _fc.d.j.items.findIndex(x => x.kind !== '상시'); aqFjOpen(i); return i >= 0 && !document.getElementById('brSheet'); }), t1 + ' 상시가 아닌 항목은 상세도 안 열림');
    ok(f.ev === 2, t1 + ' 일정 2건(지난 것 · 20거래일 밖 제외)', f.ev);
    ok(!f.small.length, t1 + ' 누르는 곳 44 이상', f.small);
    if (w === 390) { await p.setViewportSize({ width: w, height: 2200 }); await wait(500); await p.screenshot({ path: path.join(OUT, 'fcfirst_' + theme + '.png') }); await p.setViewportSize({ width: w, height: 844 }); }
    await p.locator('#fcBox .f4-row').first().click(); await wait(300); f = await first();
    ok(f.cards === 1 && f.open !== '시험 설비투자', t1 + ' 줄을 누르면 그 주제가 펼침', f.open);
    await p.locator('#fcBox .f4-card .fj2-lk').click(); await wait(400);
    ok(await p.evaluate(() => !!document.querySelector('#brSheet .fjd')), t1 + ' 자세히 → 상세 창');
    await p.evaluate(() => document.getElementById('brSheet').remove()); await wait(300);
    await p.locator('#fcBox .f4-more').click(); await wait(300); f = await first();
    ok(f.cards + f.rows === 10, t1 + ' 더 보기', [f.cards, f.rows]);
    ok(!f.text.includes('숨길'), t1 + ' 더 봐도 상시만');
    await p.evaluate(() => { _fc.d.cards = []; _fjDraw(); }); f = await first();
    ok(f.ev > 0 && f.text.includes('그렇다') && f.text.includes('아니다'), t1 + ' 일정 카드가 없으면 이정표로', f.ev);
    ok(!errs.length, w + ' ' + theme + ' 오류 없음', errs);
    await ctx.close();
  }
  await b.close();
  console.log(`${n - bad}/${n}`); process.exit(bad ? 1 : 0);
})();
