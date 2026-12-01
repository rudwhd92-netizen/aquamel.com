// AI 예보 상세 창(v9.81) — 괴리 흐름 · 왜 다른가 · AI 셋의 의견 · 가려지는 날 (서버 없이 · 지어낸 값)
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
  mk({ name: '시험 금리', kind: '사건', mpos: 74, apos: 60, pick: 'B', vote: '2:1', conf: '낮음', hist: hist(seq(88, 74), seq(61, 60), 2),
    votes: { A: V(true, 62, 64, '보통'), B: V(true, 58, 60, '낮음'), C: V(false, 41, 42, '보통') }, texts: { A: null, B: null, C: T('[시험] C 의견', 'C 석 달', ''), none: { A: 'A · B 공통 글', B: 'GPT B 실패 — A · B 공통 글' } } }),
  mk({ name: '시험 유가', mpos: 52, apos: null, pick: null, vote: '보류', conf: '', f5: { '틀렸다고 볼 신호': '[시험] 신호' }, hist: hist(seq(56, 52), [62, 61, 60, null, 58, 57, null, null, 59, null, null, null]), temp: { news: 19, px: { n: 0, x5: -1.9, self: [{ s: 'CL=F', r5: -1.9, r21: 2, last: 70 }] } },
    votes: { A: V(true, 61, 66, '낮음'), B: V(false, 44, 40, '낮음'), C: V(true, 50, 53, '낮음') }, texts: { A: null, B: T('[시험] B 의견', 'B 석 달', ''), C: null, none: { A: '따로 쓴 글 없음(본 결과 글은 Opus B 쪽)', C: '미도착' } } }),
  mk({ name: '시험 전력', kind: '애드혹', mile: '없음', dday: null, mpos: 57, apos: 63, hist: hist([57, 56, 57], [63, 64, 63]), votes: { A: V(true, 70, 66, '높음'), B: V(true, 68, 63, '높음'), C: V(true, 64, 60, '보통') } }),
  mk({ name: '시험 옛 응답', mpos: 50, apos: 55, votes: { A: V(true, 60, 55, '보통') }, pick: 'A', evid: [{ nm: '수주 잔고', v: 2.1, u: '년', prev: 1.9, asof: '2026-09', src: '시험 공시' }], tks: [{ tk: 'ZZZA', sign: '+' }, { tk: 'ZZZB', sign: '−' }] })
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch(process.platform === 'win32' ? { channel: 'msedge' } : {});
  for (const [w, theme] of [[390, 'dark'], [360, 'dark'], [390, 'light']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block', reducedMotion: 'reduce' });
    await ctx.route('**/*', r => {   // 바깥 호출은 모두 막음
      const u = new URL(r.request().url());
      if (u.host !== 'aq.local') return r.abort();
      const f = path.join(ROOT, decodeURIComponent(u.pathname));
      if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
      r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
    });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://aq.local/index.html', { waitUntil: 'domcontentloaded', timeout: 90000 });
    await p.waitForFunction(() => typeof aqFjOpen === 'function', null, { timeout: 90000 });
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
        const T = [...f.querySelectorAll('svg text')].map(e => [e.textContent, e.getBoundingClientRect()]), hit = [];
        T.forEach((a, k) => T.slice(k + 1).forEach(c => { if (a[1].left < c[1].right && c[1].left < a[1].right && a[1].top < c[1].bottom - 2 && c[1].top < a[1].bottom - 2) hit.push(a[0] + '|' + c[0]); }));
        const sv = f.querySelector('svg.f3-ch'), sr = sv && sv.getBoundingClientRect();
        const real = hit.filter(h => !/^(시장|실질)\|(\d+|—)$/.test(h));   // 이름과 바로 아래 값은 붙여 놓은 것
        return { text: f.innerText, all: f.textContent, over: s.scrollWidth - s.clientWidth, hit: real, out: sr ? T.filter(a => a[1].right > sr.right + 1 || a[1].left < sr.left - 1).map(a => a[0]) : [],
          cut: [...f.querySelectorAll('span, p, b, small, i, strong, button')].filter(e => e.clientWidth && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent),
          small: [...f.querySelectorAll('button')].filter(e => e.offsetHeight < 44).length, bottom: f.getBoundingClientRect().bottom + 24, svg: !!sv };
      });
      const tag = `${w} ${theme} #${i}`;
      ok(r.over <= 0, tag + ' 가로 넘침 없음', r.over);
      ok(!r.hit.length, tag + ' 차트 글자 겹침 없음', r.hit);
      ok(!r.out.length, tag + ' 차트 글자가 칸 안', r.out);
      ok(!r.cut.length, tag + ' 잘린 글 없음', r.cut);
      ok(!r.small, tag + ' 버튼 44 이상', r.small);
      const has = s => ok(r.text.includes(s), tag + ' 「' + s + '」', r.text.slice(0, 200));
      const no = s => ok(!r.text.includes(s), tag + ' 「' + s + '」 없어야 함');
      if (i === 0) { ['벌어지는 중', 'AI 셋의 의견', '[시험] A 의견', '[시험] B 의견', '[시험] C 의견', '아니다 59%', '실질 값에 쓴 의견', '셋 모두', '평소 26건', '관련 종목 5일', 'SOX 5일', '지금 5,120.4', '누가 맞는지 가려지는 날', 'D-16', '[시험] 대응', 'NVDA +'].forEach(has); no('판단 셋'); }
      if (i === 1) { ['좁혀지는 중', 'A · B가 함께 쓴 글', '[시험] 한 줄 설명', '[시험] C 의견', '의견 갈림 · 확신 낮음'].forEach(has); ok(r.all.split('실제 근거 중장기').length === 2, tag + ' 중장기 글은 한 번'); }
      if (i === 2) { ['판단 보류', '뒤로 실질 값이 없어요', 'WTI 5일', '따로 쓴 글이 없어요', '이번 회차에는 오지 않았어요', '지켜볼 신호', '언제 정해지나', '[시험] 실제 근거 중장기'].forEach(has); no('나스닥 대비'); }
      if (i === 3) { ['기록 3일째', '1주가 쌓이면 흐름을 말해요', 'AI 셋의 의견', '무엇이 나오면 뒤집히나', '정해진 날이 없어요'].forEach(has); no('1주 · 시장'); }
      if (i === 4) { ['흐름 기록 없음', 'AI 하나의 의견', '수주 잔고 · 시험 공시', '2.1년', '직전 1.9년', 'ZZZA +'].forEach(has); no('ZZZB'); ok(!r.svg, tag + ' 기록 없으면 선 없음'); }
      if (w === 390) await p.screenshot({ path: path.join(OUT, `fcdetail_${theme}_${i}.png`), clip: { x: 0, y: 0, width: w, height: Math.min(2600, r.bottom) } });
      if (i === 0 && w === 390) {
        const btn = p.locator('#brSheet .f3-ex[aria-expanded]').first();
        await btn.click(); ok(await p.locator('#brSheet .f3-more').first().isVisible(), tag + ' 누르면 펼침'); ok((await btn.innerText()).includes('접기'), tag + ' 접기 글');
        await btn.click(); ok(!(await p.locator('#brSheet .f3-more').first().isVisible()), tag + ' 다시 접힘');
        const home = await p.locator('#brSheet .f3-why').innerText(), box = await p.locator('#brSheet .f3-ch').boundingBox();
        await p.mouse.move(box.x + 4, box.y + box.height / 2); await p.mouse.down();
        const read = await p.locator('#brSheet .f3-why').innerText(); ok(/시장 58 · 실질 60 · 괴리 2/.test(read), tag + ' 짚으면 그날 값', read);
        await p.mouse.up(); await p.mouse.move(2, 2); ok(await p.locator('#brSheet .f3-why').innerText() === home, tag + ' 떼면 원래 글');
      }
      await p.evaluate(() => document.getElementById('brSheet').remove()); await wait(200);
    }
    const mine = errs.filter(e => !/Chart is not defined/.test(e));   // 바깥 차트 라이브러리는 막아 둠
    ok(!mine.length, `${w} ${theme} 오류 없음`, mine);
    await ctx.close();
  }
  await b.close();
  console.log(`${n - bad}/${n}`); process.exit(bad ? 1 : 0);
})();
