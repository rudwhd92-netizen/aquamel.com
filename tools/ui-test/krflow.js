// 한국 종목 이력 칸 「시그널 | 수급현황」(v9.55) 시험 — node tools/ui-test/krflow.js
//   앱을 먼저 띄운다: python3 -m http.server 8773 &   · CHANNEL=msedge · 저장소의 data 폴더(공개 시세)가 같이 서빙돼야 그려진다
//   로그인하지 않은 새 브라우저 · 폭 700(카드 폭 600 이상)
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:8773/index.html';
const wait = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  const ctx = await b.newContext({ viewport: { width: 700, height: 900 }, serviceWorkers: 'block' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 }); await wait(2500);
  await p.waitForFunction(() => _state.archive && _state.archive.length > 100, null, { timeout: 60000 }).catch(() => {});
  await p.evaluate(() => { const st = document.createElement('style'); st.textContent = '#aqAuth, #splashOverlay { display: none !important; }'; document.head.appendChild(st); });

  const feed = async mkt => {
    await p.evaluate(m => { if (getCurrentMarket() !== m) setMarket(m); }, mkt);
    await p.waitForFunction(m => getCurrentMarket() === m, mkt, { timeout: 20000 }).catch(() => {});
    await wait(3000);
    await p.evaluate(() => switchMobileTab('discover')).catch(() => {});
    await p.waitForSelector('#feedScroll .feed-item', { timeout: 30000 }).catch(() => {});
    for (let i = 0; i < 4; i++) { await p.evaluate(i => { const it = document.querySelectorAll('#feedScroll .feed-item')[i]; if (it) it.scrollIntoView({ block: 'center' }); }, i); await wait(900); }
  };
  const probe = () => p.evaluate(() => [...document.querySelectorAll('#feedScroll .feed-item')].map(it => {
    const s = it.querySelector('.feed-side'); if (!s || !s.querySelector('.fs-tabs') || getComputedStyle(s).display === 'none') return null;
    const tabs = [...s.querySelectorAll('.fs-tabs .xtab-btn')];
    return { tk: it.dataset.ticker, tabs: tabs.map(x => x.textContent.trim()).join('|'), two: tabs[1].dataset.fst, dis: tabs[1].disabled, h: Math.round(s.getBoundingClientRect().height), sh: s.scrollHeight, ch: s.clientHeight };
  }).filter(Boolean));

  await feed('KR');
  let r = await probe();
  ok(`한국: 카드 ${r.length}장 — 두 번째 알약이 「수급현황」`, r.length >= 2 && r.every(x => /^시그널 \d+\|수급현황$/.test(x.tabs) && x.two === 'flow'), JSON.stringify(r.slice(0, 3)));
  const cand = (r.find(x => !x.dis) || {}).tk;
  ok('수급 자료가 있는 종목이 있음', !!cand, String(cand));
  if (cand) {
    const sel = `#feedScroll .feed-item[data-ticker="${cand}"]`;
    await p.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'center' }), sel); await wait(600);
    await p.click(sel + ' .fs-tabs [data-fst="flow"]'); await wait(900);
    const f = await p.evaluate(({ sel, tk }) => {
      const s = document.querySelector(sel + ' .feed-side'), q = x => [...s.querySelectorAll(x)];
      const rows = q('.kfs-r:not(.kfs-hd):not(.kfs-sum)'), sum = s.querySelector('.kfs-sum');
      // 값을 시세에서 직접 계산해 맞춤
      const a = _krFlowStats(tk).rows.slice(-10), vol = a.reduce((t, x) => t + (+x.Volume || 0), 0);
      const want = ['Foreign', 'Inst', 'Retail'].map(k => a.reduce((t, x) => t + (+x[k] || 0), 0) / vol * 100);
      const got = sum ? [...sum.children].slice(1).map(x => parseFloat(x.textContent.replace('−', '-'))) : [];
      const cut = q('.kfs-r span').filter(x => x.scrollWidth > x.clientWidth + 1).length;
      const btn = s.querySelector('.kfs-ft button');
      return { head: s.querySelector('.kfs-hd').textContent, n: rows.length, first: rows[0] && rows[0].children[0].textContent, last: a[a.length - 1].Date,
        sumLbl: sum && sum.children[0].textContent, okSum: want.every((w, i) => Math.abs(w - got[i]) <= 0.051), got, meta: s.querySelector('.fs-meta').textContent,
        h: Math.round(s.getBoundingClientRect().height), sh: s.scrollHeight, ch: s.clientHeight, cut, foot: s.querySelector('.fs-foot').textContent, btnR: Math.round(btn.getBoundingClientRect().right), sideR: Math.round(s.getBoundingClientRect().right) };
    }, { sel, tk: cand });
    ok('표: 머리 외국인 · 기관 · 개인 + 10일 합계 + 날짜 10줄(최신이 위)', f.head === '외국인기관개인' && f.n === 10 && f.sumLbl === '10일' && f.first === String(f.last).slice(5, 10).replace('-', '/'), JSON.stringify(f));
    ok('10일 합계 = 시세에서 직접 계산한 값', f.okSum, JSON.stringify(f.got));
    ok('오른쪽 위 「10거래일」 · 아래 「거래량 대비 순매수 비중」 · 「수급 전체」', f.meta === '10거래일' && /거래량 대비 순매수 비중\(%\).*수급 전체/.test(f.foot) && f.btnR <= f.sideR + 1, f.foot);
    ok('칸에 다 들어감(안쪽 스크롤 없음 · 380~420) · 잘린 숫자 없음', f.sh <= f.ch + 1 && f.h >= 380 && f.h <= 420 && !f.cut, `${f.h} ${f.sh}/${f.ch} cut ${f.cut}`);
    if (process.env.OUT) await p.locator(sel).screenshot({ path: `${process.env.OUT}/krflow.png` });
    // 줄 맞춤: 열마다 부호의 왼쪽 · 숫자의 오른쪽 끝이 모든 줄에서 같은 자리, 머리글은 숫자 자리 가운데
    const al = await p.evaluate(sel => {
      const s = document.querySelector(sel + ' .feed-side'), hd = [...s.querySelector('.kfs-hd').children].slice(1), mid = r => (r.left + r.right) / 2;
      return hd.map((h, i) => { const cells = [...s.querySelectorAll('.kfs-r:not(.kfs-hd)')].map(r => r.children[i + 1].querySelector('.kf-n').getBoundingClientRect()); const sp = k => Math.max(...cells.map(c => c[k])) - Math.min(...cells.map(c => c[k])); const rg = document.createRange(); rg.selectNodeContents(h); return { L: +sp('left').toFixed(1), R: +sp('right').toFixed(1), mid: +Math.abs(mid(rg.getBoundingClientRect()) - mid(cells[0])).toFixed(1), pct: /%/.test([...s.querySelectorAll('.kf-n')].map(x => x.textContent).join('')) }; });
    }, sel);
    ok('줄 맞춤: 부호 · 숫자 끝이 열마다 같은 자리 · 머리글 가운데 · 칸에 % 없음', al.every(x => x.L <= 0.5 && x.R <= 0.5 && x.mid <= 1 && !x.pct), JSON.stringify(al));
    // 기간을 바꿔도 수급현황 그대로 · 시그널로 돌아가면 개월 표시
    await p.evaluate(t => aqFeedSetTf(t, '6M'), cand); await wait(900);
    const keep = await p.evaluate(s => ({ act: document.querySelector(s + ' .fs-tabs .active').dataset.fst, meta: document.querySelector(s + ' .fs-meta').textContent }), sel);
    ok('기간을 바꿔도 「수급현황」 기억', keep.act === 'flow' && keep.meta === '10거래일', JSON.stringify(keep));
    const sigOn = await p.evaluate(s => !document.querySelector(s + ' .fs-tabs [data-fst="sig"]').disabled, sel);
    if (sigOn) {
      await p.click(sel + ' .fs-tabs [data-fst="sig"]'); await wait(700);
      const back = await p.evaluate(s => ({ meta: document.querySelector(s + ' .fs-meta').textContent, kfs: document.querySelectorAll(s + ' .kfs-r').length, rows: document.querySelectorAll(s + ' .fs-row[data-sig]').length }), sel);
      ok('「시그널」로 돌아가면 예전 목록 · 6개월', back.meta === '6개월' && !back.kfs && back.rows >= 1, JSON.stringify(back));
      await p.click(sel + ' .fs-tabs [data-fst="flow"]'); await wait(500);
    }
    // 수급 전체 → 종목 페이지 수급 칸
    await p.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'center' }), sel); await wait(400);
    await p.click(sel + ' .kfs-ft button'); await wait(4500);
    const go = await p.evaluate(() => { const w = document.getElementById('krFlowWrap'), bar = document.getElementById('spBar'), mc = document.querySelector('#chartModal .modal-content');
      return { open: document.getElementById('chartModal').classList.contains('active'), tab: (document.querySelector('#spTabs .active') || {}).textContent, shown: !!w && w.getBoundingClientRect().height > 40, top: bar ? Math.round(bar.getBoundingClientRect().top - mc.getBoundingClientRect().top) : null }; });
    ok('「수급 전체 ›」: 종목 페이지가 열리고 「수급」 칸이 골라져 위로 올라옴', go.open && go.tab === '수급' && go.shown && go.top >= 30 && go.top <= 80, JSON.stringify(go));
    const pg = await p.evaluate(() => { const A = document.getElementById('krFlowArea'), c = [...A.querySelectorAll('.kf-n')]; return { n: c.length, w: [...new Set(c.map(x => Math.round(x.getBoundingClientRect().width)))], pct: /%/.test(c.map(x => x.textContent).join('')), note: (A.querySelector('.th-note') || {}).textContent, over: [...A.querySelectorAll('.kf-n')].filter(x => x.scrollWidth > x.clientWidth + 1).length }; });
    ok('종목 페이지 「수급」 표도 같은 줄 맞춤 · 아래 설명에 (%)', pg.n === 39 && pg.w.length === 1 && !pg.pct && /비중\(%\)/.test(pg.note) && !pg.over, JSON.stringify(pg));
    if (process.env.OUT) await p.locator('#krFlowArea').screenshot({ path: `${process.env.OUT}/krpage.png` });
    await p.evaluate(() => closeModal()); await wait(800);
  }

  // 관심 › 비교분석 「수급 비교」도 같은 줄 맞춤
  await p.evaluate(() => switchMobileTab('interest')); await wait(900);
  await p.locator('button:visible', { hasText: '비교분석' }).first().click(); await wait(900);
  const tks = await p.evaluate(() => { const t = [...new Set((_state.archive || []).map(r => r.Ticker))].filter(x => _krFlowStats(x)).slice(0, 3); t.forEach(x => { document.getElementById('cmpInput').value = x; cmpAddTicker(); }); return t; });
  await wait(1200);
  const c = await p.evaluate(() => { const F = document.querySelector('#cmpHexWrap .cmp-flow'); if (!F) return null; const rows = [...F.querySelectorAll('.kf-row:not(.kf-h)')], hd = [...F.querySelector('.kf-h').children].slice(1), mid = r => (r.left + r.right) / 2;
    const cols = hd.map((h, i) => { const cells = rows.map(r => r.children[i + 1].querySelector('.kf-n').getBoundingClientRect()); const sp = k => Math.max(...cells.map(x => x[k])) - Math.min(...cells.map(x => x[k])); const rg = document.createRange(); rg.selectNodeContents(h); return { L: +sp('left').toFixed(1), R: +sp('right').toFixed(1), mid: +Math.abs(mid(rg.getBoundingClientRect()) - mid(cells[0])).toFixed(1) }; });
    return { n: rows.length, cols, pct: /%/.test([...F.querySelectorAll('.kf-n')].map(x => x.textContent).join('')), title: [...document.querySelectorAll('#cmpResult .cmp-section-label')][1].textContent, shown: F.getBoundingClientRect().height > 40 }; });
  ok('비교분석 수급 비교: 부호 · 숫자 끝이 열마다 같은 자리 · 머리글 가운데 · 칸에 % 없음 · 제목에 %', !!c && c.shown && c.n === tks.length && c.n >= 2 && !c.pct && /거래량 대비 %/.test(c.title) && c.cols.every(x => x.L <= 0.5 && x.R <= 0.5 && x.mid <= 1), JSON.stringify(c));
  if (process.env.OUT) await p.locator('#cmpHexWrap').screenshot({ path: `${process.env.OUT}/krcmp.png` });
  await p.setViewportSize({ width: 360, height: 800 }); await wait(900);
  const narrow = await p.evaluate(() => [...document.querySelectorAll('#cmpHexWrap .kf-c')].filter(x => x.scrollWidth > x.clientWidth + 1).length);
  ok('폭 360에서도 숫자가 잘리지 않음', narrow === 0, String(narrow));
  await p.setViewportSize({ width: 700, height: 900 }); await wait(600);
  await p.evaluate(() => switchMobileTab('discover')); await wait(600);

  await feed('US');
  r = await probe();
  ok(`미국: 카드 ${r.length}장 — 예전처럼 「시그널 | 내부자」`, r.length >= 2 && r.every(x => /^시그널 \d+\|내부자 \d+$/.test(x.tabs) && x.two === 'ins'), JSON.stringify(r.slice(0, 3)));
  const us = await p.evaluate(() => { for (const it of document.querySelectorAll('#feedScroll .feed-item')) { const x = it.querySelector('.fs-tabs [data-fst="ins"]'); if (x && !x.disabled) { it.scrollIntoView({ block: 'center' }); return it.dataset.ticker; } } return null; });
  if (us) {
    const sel = `#feedScroll .feed-item[data-ticker="${us}"]`; await wait(600);
    await p.click(sel + ' .fs-tabs [data-fst="ins"]'); await wait(500); await p.click(sel + ' .fs-all'); await wait(4500);
    const g = await p.evaluate(() => ({ tab: (document.querySelector('#spTabs .active') || {}).textContent, h: Math.max(...['insiderHistoryWrap', 'insiderSellHistoryWrap'].map(id => { const w = document.getElementById(id); return w ? Math.round(w.getBoundingClientRect().height) : 0; })) }));
    ok('미국 「내부자 N건 전체 ›」: 종목 페이지의 「내부자」 칸이 골라져 보임', g.tab === '내부자' && g.h > 40, JSON.stringify(g));
    await p.evaluate(() => closeModal()); await wait(800);
  }
  ok('페이지 오류 없음', !errs.length, errs.join(' | '));
  console.log(fails ? `실패 ${fails}` : '모두 통과'); await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('시험 실패', e.message); process.exit(1); });
