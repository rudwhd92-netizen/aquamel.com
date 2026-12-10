// V시그널 새 이름 · 색 시험 — node tools/ui-test/vsignames.js   (v11.06 · 본부장 12/10 승인)
//   서버 없이 file:// 로 연다 · CHANNEL=msedge 로 설치된 브라우저 · CDN_DIR=<chart.js 등을 둔 폴더>면 CDN 대신 그 파일 사용 · 종목 · 시세는 지어낸 값
//   본다: 이름 (코드명) 글자 · 5개 색 · 나머지 수수한 색(빨강 · 초록 없음) · 모양 모두 동그라미 · 신호 코드(서버 키)는 그대로 · 필터 버튼 · 배지 · 피드 차트 툴팁 이름 · 설정 V시그널 필터 · 자동 연계 목록
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
const URL = process.env.URL || 'file:///' + path.resolve(__dirname, '../../index.html').replace(/\\/g, '/');
const WANT = { T_KJP_Sharp: ['저격 (T_KJP_Sharp)', '#FFD43B'], V_Main: ['눌림목 (V_Main)', '#4DABF7'], T: ['저점 안착 (T)', '#B197FC'], V_Panic: ['종목 급락 (V_Panic)', '#FF922B'], RSI_Panic: ['시장 투매 (RSI_Panic)', '#F783AC'] };
const REST = ['V_Vol', 'T_KJP_Wide', 'T_Claude_Sharp', 'T_Claude_Wide', 'A'];
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  if (process.env.CDN_DIR) await p.route(/cdn\.jsdelivr\.net\/npm\/(chart\.js|chartjs-plugin-annotation)/, r => { const u = r.request().url(); const f = /annotation/.test(u) ? 'chartjs-plugin-annotation.min.js' : 'chart.umd.js'; r.fulfill({ path: path.join(process.env.CDN_DIR, f), contentType: 'application/javascript' }); });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL, { timeout: 60000, waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500);
  const r = await p.evaluate(({ WANT, REST }) => {
    const o = {}; const hex = c => { const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c); return m ? '#' + [1, 2, 3].map(i => (+m[i]).toString(16).padStart(2, '0')).join('').toUpperCase() : c; };
    o.names = Object.keys(WANT).map(k => [k, aqSigName(k)]); o.combo = aqSigName('V_Main+A'); o.rest = REST.map(k => aqSigName(k));
    const US = { types: SIGNAL_TYPES_V1, col: SIGNAL_COLORS_V1, shp: SIGNAL_SHAPE_V1 }, KR = { col: KR_SIGNAL_COLORS, shp: KR_SIGNAL_SHAPE };
    o.col = Object.keys(WANT).map(k => [k, String((k === 'T' ? KR.col : US.col)[k] || '').toUpperCase()]);
    o.restCol = REST.map(k => US.col[k]);
    o.shapes = [...new Set([...Object.values(US.shp), ...Object.values(KR.shp), ...Object.values(SIGNAL_SHAPE)])];
    o.codes = US.types.join(',');
    // 필터 버튼
    const box = document.createElement('div'); document.body.appendChild(box); renderSignalFilterInto(box);
    o.btns = [...box.querySelectorAll('.sig-btn')].map(x => [x.dataset.sig, x.textContent.trim(), hex(getComputedStyle(x.querySelector('.dot')).backgroundColor)]);
    o.groupR = [...box.querySelectorAll('.sfg-rowlabel .long')].map(x => x.textContent);
    // 배지(목록 칸 색)
    o.badges = Object.keys(WANT).concat(REST).map(k => { const s = document.createElement('span'); s.className = 'sig-badge ' + k; s.textContent = aqSigName(k); document.body.appendChild(s); return [k, hex(getComputedStyle(s).color)]; });
    // 설정 › V시그널 필터(관리자 화면)
    try { document.body.setAttribute('data-role', 'admin'); _vsf.hide = []; const sb = document.getElementById('setSigBody'); aqSigFilterRender(); o.setSig = [...sb.querySelectorAll('.sr-l')].map(x => x.textContent); } catch (e) { o.setSig = 'ERR ' + e.message; }
    // 자동 연계 목록(설정 › 자동)
    try { const ab = document.getElementById('autoSigList') || Object.assign(document.body.appendChild(document.createElement('div')), { id: 'autoSigList' }); aqAutoRender(); o.auto = [...ab.querySelectorAll('.auto-name')].map(x => x.firstChild.textContent); } catch (e) { o.auto = 'ERR ' + e.message; }
    // 발견 피드 차트 — 시그널 점의 이름(툴팁에 쓰는 label)
    try {
      const TK = 'ZZSIG', rows = []; const t0 = Date.UTC(2026, 5, 1);
      for (let i = 0; i < 120; i++) { const d = new Date(t0 + i * 864e5).toISOString().slice(0, 10); rows.push({ Date: d, Open: 100, High: 101, Low: 99, Close: 100 + (i % 7), Volume: 1000 }); }
      const ks = Object.keys(WANT).filter(k => k !== 'T');
      _state.archive = (_state.archive || []).concat(ks.map((k, i) => ({ Ticker: TK, Date: rows[100 + i * 3].Date, Signal_Type: k, Close_Price: rows[100 + i * 3].Close, Pred_5d: 1 })));
      _state.signalFilter = new Set(getSignalTypes());
      const orig = window.findTickerSeries; window.findTickerSeries = tk => tk === TK ? { rows } : orig(tk);
      const el = document.createElement('div'); el.innerHTML = '<div class="feed-item" data-ticker="' + TK + '"><div class="feed-chart-wrap"><canvas class="feed-canvas" style="width:340px;height:200px"></canvas></div></div>'; document.body.appendChild(el);
      aqRenderFeedChart(el.firstChild, TK, '3M'); const ch = el.querySelector('canvas')._aqChart;
      o.feed = ch ? ch.data.datasets.filter(d => d._sig).map(d => [d.label, String(d.backgroundColor).toUpperCase(), d.pointStyle]) : 'no chart';
      o.side = (aqFeedSideHtml(TK, '3M').match(/class="fs-n">([^<]+)</g) || []).map(x => x.replace(/.*>/, '').replace(/<$/, ''));
    } catch (e) { o.feed = 'ERR ' + e.message; }
    o.ver = window.AQ_PWA_VERSION; return o;
  }, { WANT, REST });
  console.log(JSON.stringify(r, null, 1));
  ok('판 번호', r.ver === process.env.WANT_VER || !process.env.WANT_VER, r.ver);
  for (const [k, n] of r.names) ok('이름 ' + k, n === WANT[k][0], n);
  ok('겹친 신호', r.combo === '눌림목 (V_Main) + A', r.combo);
  ok('나머지는 코드 그대로', r.rest.join() === REST.join(), r.rest.join());
  for (const [k, c] of r.col) ok('마커 색 ' + k, c === WANT[k][1], c);
  const redGreen = c => { const h = c.replace('#', ''); const R = parseInt(h.slice(0, 2), 16), G = parseInt(h.slice(2, 4), 16), B = parseInt(h.slice(4, 6), 16); return (R > 150 && G < 110 && B < 110) || (G > 150 && R < 140 && B < 140); };
  ok('나머지 색에 빨강 · 초록 없음', r.restCol.every(c => !redGreen(c)), r.restCol.join(' '));
  ok('모양 모두 동그라미', r.shapes.length === 1 && r.shapes[0] === 'circle', r.shapes.join());
  ok('서버 신호 코드 그대로', r.codes === 'V_Main,V_Panic,V_Vol,T_KJP_Sharp,T_KJP_Wide,T_Claude_Sharp,T_Claude_Wide,A,RSI_Panic', r.codes);
  for (const k of Object.keys(WANT).filter(k => k !== 'T')) { const x = r.btns.find(b => b[0] === k); ok('필터 버튼 ' + k, x && x[1] === WANT[k][0] && x[2] === WANT[k][1], x && x.join(' ')); }
  ok('필터 줄 이름 시장 투매', r.groupR.includes('시장 투매'), r.groupR.join(','));
  for (const [k, c] of r.badges) if (WANT[k]) ok('배지 색 ' + k, c === WANT[k][1], c);
  ok('설정 V시그널 필터 이름', Array.isArray(r.setSig) && ['V_Main', 'V_Panic', 'T', 'T_KJP_Sharp', 'RSI_Panic'].every(k => r.setSig.includes(WANT[k][0])), JSON.stringify(r.setSig));
  ok('자동 연계 목록 이름', Array.isArray(r.auto) && ['V_Main', 'V_Panic', 'T_KJP_Sharp', 'RSI_Panic'].every(k => r.auto.includes(WANT[k][0])), JSON.stringify(r.auto));
  ok('피드 차트 점 이름 · 색 · 동그라미', Array.isArray(r.feed) && r.feed.length === 4 && r.feed.every(([l, c, s]) => Object.values(WANT).some(w => w[0] === l && w[1] === c) && s === 'circle'), JSON.stringify(r.feed));
  ok('피드 이력 칸 이름', Array.isArray(r.side) && r.side.length && r.side.every(x => Object.values(WANT).some(w => w[0] === x)), JSON.stringify(r.side));
  ok('페이지 오류 없음', !errs.length, errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? `\n실패 ${fails}건` : '\n모두 통과'); process.exit(fails ? 1 : 0);
})();
