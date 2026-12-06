// AI › AI세력분석 — 신호 3상태 · 큰손 판단(서버 #82: sig · known · plain · late · judge · pick/why) 시험 (v9.94) — node tools/ui-test/forcejudge.js
//   앱을 먼저 띄운다: python3 -m http.server 8773 & · CHANNEL=msedge · 서버 응답은 모두 가짜(가상 종목 · 가짜 수치) · 서버가 안 주는 날의 「곧 열려요」도 함께
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const OUT = process.env.OUT || path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const URL = process.env.URL || 'http://localhost:8773/index.html';
let fails = 0; const ok = (n, c, x) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? '  · ' + x : '')); if (!c) fails++; };
const NAMES = { S1: '대량 하락', S2: '고점 윗꼬리', S3: '선 대량 이탈', S4: '급락 뒤 대량 양봉', S5: '장외 공매도 급증', S6: '풋 쏠림', S7: '공포 급등', S8: '기간 구조 역전', S9: '운용사 순매수 감소', S10: 'ETF 좌수' };
const PLAIN = { S1: '큰손이 한꺼번에 팔 때 나타나요', S5: '눈에 안 띄는 곳에서 주가를 누르려 빌려 판 양이 늘었어요', S6: '내려갈 쪽에 거는 사람이 더 많아요', S7: '시장이 갑자기 불안해졌어요' };
const days = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-07'];
const SPY = days.map((d, i) => ({ Date: d, Close: 600 - i * 3 }));
const sgOn = (on, quiet, miss) => { const o = {}; on.forEach(c => o[c] = { st: 'on' }); quiet.forEach(c => o[c] = { st: 'quiet' }); Object.entries(miss).forEach(([c, w]) => o[c] = { st: 'miss', why: w }); return o; };
const FOOT = (o = {}) => Object.assign({ ok: true, d: '2026-12-07', at: '2026-12-08T07:12:00+09:00', names: NAMES, plain: PLAIN,
  market: { on: [], vals: {}, state: '판정 없음', streak: 0, known: false, sig: sgOn([], ['S1', 'S2', 'S3', 'S4', 'S5'], { S6: 'late', S7: 'first_day', S8: 'no_source', S9: 'first_day', S10: 'first_day' }) },
  etf: { SMH: { label: '반도체', on: [], vals: {}, state: '판정 없음', sig: sgOn([], ['S1', 'S2', 'S3'], {}) }, XLF: { label: '금융', on: [], vals: {}, state: '판정 없음', sig: sgOn([], ['S1'], { S9: 'first_day', S10: 'no_source' }) }, QQQ: { label: '나스닥 100', on: [], vals: {}, state: '판정 없음' } },
  stk: { AAA: { on: [], vals: {}, days: days.map((d, i) => ({ d, on: i === 4 ? [] : null })), sig: sgOn([], ['S1', 'S2'], { S6: 'late' }) }, ZZZ: null },
  cal: [{ date: '2026-12-09', end: '2026-12-10', kind: 'fomc', title: 'FOMC', sort: '방향', scope: '시장', status: '공식' }, { date: '2026-12-19', end: '2026-12-19', kind: 'opex', title: '옵션 만기일', sort: '분위기', scope: '시장', status: '규칙', pick: true, why: '지금 눌림 분위기에서는 흔들림이 커지기 쉬워요' }],
  hist: days.map(d => ({ d, market: '판정 없음', etf: {} })), miss: [] }, o);
const JUDGE = () => ({ d: '2026-12-08', made_at: '2026-12-08T23:40:00+09:00', verdict: 'wait',
  ahead: [{ excuse: "연준 회의 전 '금리 인하가 늦어진다'", when: '2026-12-16 연준', dir: '누르기', why: '물가 지표가 12/10에 나와요', confirm: '2년물 금리 4.3% 위', prep: '기술 업종 비중을 줄이는 쪽', until: '2026-12-18' }, { excuse: '옵션 만기 뒤 연말 정리 매물', when: null, dir: '올리기', why: '만기 뒤 자금이 돌아와요', confirm: null, prep: null, until: null }],
  ai: { phase: '누르는 중', days: 3, conf: '보통', plain: '주가를 일부러 눌러서 싸게 모으는 때로 보여요. 지금은 사기보다 기다리는 쪽이 맞아요.' }, rule: { phase: '누르기 시작', days: 1 },
  votes: { A: { phase: '누르는 중', conf: '높음', say: '공매도가 평소의 1.6배인데 악재 기사는 없어요.' }, B: { phase: '누르는 중', conf: '보통', say: '풋이 쏠렸고 업종 두 곳에서 같이 켜졌어요.' }, C: { phase: '누르기 시작', conf: '낮음', say: '켜진 지 3일뿐이라 아직 이르다고 봐요.' } }, agree: '2:1',
  excuse: { text: '관세가 다시 올라간대요', state: 'pretext', checks: [{ label: '수입품 물가', before: '2.1%', now: '2.1%', changed: false, before_d: '2026-11-28', now_d: '2026-12-08' }, { label: '관세 공시 건수', before: null, now: null, changed: null, why: '원천 없음' }] },
  next: { to: '털기 끝', triggers: [{ label: '공매도가 평소 수준으로 돌아와요', now: '1.6배', goal: '1.0배 아래', met: false }, { label: '풋콜이 1.0 밑으로 내려가요', now: '1.34', goal: '1.0 아래', met: false }, { label: '대량 하락이 이틀 연속 사라져요', now: null, goal: '이틀', met: null }] },
  wrong: { until: '2027-01-07', conds: [{ label: '10년 금리가 4.5%를 넘기면', now: '4.17%', limit: '4.5%', until: '2026-12-24', met: false }, { label: '공매도가 평소의 1.3배 위에 머물면', now: '1.6배', limit: '1.3배', until: '2027-01-07', met: false }, { label: '풋콜이 1.5를 넘기면', now: null, limit: '1.5', until: '2026-12-31', met: null }] } });
async function open(b, w, reply, admin) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 }, serviceWorkers: 'block', colorScheme: 'dark', deviceScaleFactor: 2 }); await ctx.route('https://aquamel.duckdns.org/**', r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => { if (!/discoverMotionView/.test(e.message)) errs.push(e.message); });
  await p.goto(URL, { timeout: 60000, waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500);
  await p.evaluate(({ reply, SPY, admin }) => { document.querySelectorAll('#aqAuth, #splashOverlay').forEach(x => x.style.display = 'none'); if (admin) { document.body.setAttribute('data-role', 'admin'); window.__calls = []; window.aqMgrRender = async () => { window.__calls.push('aqMgrRender'); _mg.mk = 'US'; _mg.d = { ok: true, codes: [['price', '가격'], ['timing', '시점'], ['size', '수량'], ['thesis', '논지'], ['done', '처리함'], ['cash', '현금'], ['unseen', '못 봄'], ['hold', '보류'], ['other', '기타']].map(([key, label]) => ({ key, label })), reasons: [], stocks: { SMH: { name: 'SMH 반도체', held: true, qty: 100, avg: 200, now: 230 } }, items: window.__ITEMS }; }; window.aqMgrAsk = id => { window.__asked = id; }; } else document.body.removeAttribute('data-role');
    const real = window.apiCall; window.apiCall = async (a, q) => a === 'supplyFoot' ? JSON.parse(JSON.stringify(reply)) : (real ? real(a, q) : { ok: false }); window.fetchAdhocOhlcv = async () => SPY;
    switchMobileTab('ai'); setAiSubtab('force'); }, { reply, SPY, admin: !!admin });
  await p.waitForTimeout(2200); return { p, ctx, errs };
}
const T = p => p.evaluate(() => document.getElementById('forceBox').innerText.replace(/\s+/g, ' '));
const shot = async (p, name) => { const hh = await p.evaluate(() => Math.ceil(document.querySelector('#forceCard').getBoundingClientRect().bottom + scrollY + 120)); await p.setViewportSize({ width: 390, height: Math.min(hh + 140, 5200) }); await p.waitForTimeout(600); await p.screenshot({ path: path.join(OUT, name + '.png') }); };
(async () => {
  const b = await chromium.launch({ channel: process.env.CHANNEL || undefined });
  // 1) 신호 3상태만(judge는 아직 없음 — 12/8 전)
  let { p, ctx, errs } = await open(b, 390, FOOT()); let t = await T(p);
  ok('자료 상태: 신호 10개 중 5개 봤어요 · 못 본 칸 5개 · 켜짐 0 · 조용 5 · 못 봄 5', /신호 10개 중 5개 봤어요 못 본 칸 5개/.test(t) && /켜짐 0/.test(t) && /봤는데 조용 5/.test(t) && /못 봄 5/.test(t), t.slice(0, 220));
  ok('판정 없음 + known=false → 「조용해서가 아니에요」', /조용해서가 아니에요\. 못 본 신호가 5개 있어서 아직 판정하지 못해요/.test(t));
  ok('judge가 없으면 한눈에 · 핑계 · 틀린 조건은 안 그리고 「곧 열려요」에 날짜(12/8 · 12/10)', !/한눈에|지금 도는 핑계|이 판단이 틀렸다고/.test(t) && /곧 열려요/.test(t) && /큰손 판단 · 핑계 확인/.test(t) && /12\/8\(화\) 밤부터/.test(t) && /오늘 할 일\(대응 제안\)/.test(t) && /12\/10\(목\) 밤부터/.test(t) && /시험을 통과해야/.test(t));
  ok('시장 신호: 켜진 게 없으면 「켜진 신호가 없어요」 + 「조용한 신호 5개 · 못 본 신호 5개」(접힘)', /켜진 신호가 없어요/.test(t) && /조용한 신호 5개 · 못 본 신호 5개/.test(t) && !/봤어요 · 조용해요/.test(t));
  await p.evaluate(() => aqSfTg('offAll')); t = await T(p);
  ok('펼치면 조용한 5개(봤어요 · 조용해요) + 못 본 5개는 이유별 문장(late · 첫 수집 · 원천 없음)', (t.match(/봤어요 · 조용해요/g) || []).length === 5 && /풋 쏠림 값 없음 — 그날 값이 아직 안 들어왔어요/.test(t) && /공포 급등 값 없음 — 첫 수집 — 변화량은 내일부터/.test(t) && /기간 구조 역전 값 없음 — 공식 원천 미확인/.test(t));
  ok('쉬운 한 줄(plain): 「쉽게: …」가 신호 이름 아래에', /대량 하락[^풋]*쉽게: 큰손이 한꺼번에 팔 때 나타나요/.test(t) && /풋 쏠림[^쉽]*쉽게: 내려갈 쪽에 거는 사람이 더 많아요/.test(t));
  ok('못 본 칸은 점선 점 · 조용한 칸은 빈 점', await p.evaluate(() => document.querySelectorAll('#forceBox .sf-dot.nul').length >= 5 && document.querySelectorAll('#forceBox .sf-dot.off').length >= 5));
  ok('업종: 조용한 줄은 「봤는데 조용해요」 · 못 본 칸이 있으면 이유까지 · 서버가 sig를 안 준 줄은 예전 문구', /반도체 봤는데 조용해요/.test(t) && /금융 못 본 칸 2개 · 첫 수집 — 변화량은 내일부터 · 조용 1개/.test(t) && /나스닥 100 켜진 신호 없음/.test(t));
  await p.evaluate(() => aqSfTg('stkAll')); t = await T(p);
  ok('종목: sig가 있으면 「못 본 칸 1개 · 그날 값이 아직 안 들어왔어요 · 조용 2개」', /못 본 칸 1개 · 그날 값이 아직 안 들어왔어요 · 조용 2개/.test(t));
  await shot(p, 'fj_sig'); ok('오류 없음', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();
  // known=true
  ({ p, ctx, errs } = await open(b, 390, FOOT({ market: { on: [], vals: {}, state: '판정 없음', streak: 0, known: true, sig: sgOn([], Object.keys(NAMES), {}) } }))); t = await T(p);
  ok('known=true: 「조용해요. 신호를 다 봤는데 켜진 게 없어요」 · 못 본 칸 딱지 없음', /조용해요\. 신호를 다 봤는데 켜진 게 없어요/.test(t) && /신호 10개 중 10개 봤어요/.test(t) && !/못 본 칸 \d+개 켜짐/.test(t)); await ctx.close();
  // 2) judge가 오는 날
  ({ p, ctx, errs } = await open(b, 390, FOOT({ judge: JUDGE() }))); t = await T(p);
  ok('한눈에: AI 판단 큰 글자 · 3일째 · 규칙 줄(누르기 시작) + 「다름」 · 기다림 · 확신 보통 · 12월 8일 밤 판단', /한눈에/.test(t) && /누르는 중 3일째/.test(t) && /규칙 누르기 시작 · 1일째 · 숫자 10개를 기계가 그대로 읽은 것이에요 다름/.test(t) && /기다림 확신 보통 12월 8일 밤 판단/.test(t) && /지금은 사기보다 기다리는 쪽이 맞아요/.test(t), t.slice(0, 260));
  ok('5단계 띠에 AI(파란 칸)와 규칙(테두리 칸)이 따로 찍힘 + 범례', await p.evaluate(() => { const i = [...document.querySelectorAll('#forceBox .sf-steps')][0].children; return i[2].classList.contains('now') && i[1].classList.contains('rule') && !!document.querySelector('.sf-lg2'); }));
  ok('핑계: 「구실에 가까움」 · 3단 중 구실 · 전 → 지금 값에 날짜(11월 28일 → 12월 8일 · 바뀐 것 없음)', /구실에 가까움/.test(t) && /“?관세가 다시 올라간대요”?/.test(t) && /수입품 물가 2\.1% → 2\.1% 11월 28일 → 12월 8일 · 바뀐 것 없음/.test(t));
  ok('핑계 숫자가 없으면 「값 없음 — 이유」', /관세 공시 건수 값 없음 — 원천 없음/.test(t));
  ok('틀렸다고 볼 때: 조건 3개 · 닿은 것 0 · 못 본 것 1 · 가장 늦은 기한 1월 7일', /조건 3개 닿은 것 0 못 본 것 1 가장 늦은 기한 1월 7일/.test(t));
  ok('조건마다 지금 값 · 기준선 · 기한 · 닿았는지(닿지 않음 · 닿지 않음 · 아직 못 봄)', /10년 금리가 4\.5%를 넘기면 지금 4\.17% · 기준선 4\.5% · 12월 24일까지 닿지 않음/.test(t) && /공매도가 평소의 1\.3배 위에 머물면 지금 1\.6배 · 기준선 1\.3배 · 1월 7일까지 닿지 않음/.test(t) && /풋콜이 1\.5를 넘기면 값 없음 · 기준선 1\.5 · 12월 31일까지 아직 못 봄/.test(t));
  ok('AI 셋의 의견: 셋 중 둘이 같아요 · 의견 갈림 · A · B · C 한 줄', /셋 중 둘이 같아요 의견 갈림/.test(t) && /A 누르는 중 · 확신 높음/.test(t) && /C 누르기 시작 · 확신 낮음/.test(t) && /켜진 지 3일뿐이라/.test(t));
  ok('넘어가는 신호: 누르는 중 → 털기 끝 · 지금 → 목표 · 켜짐 / 아직 / 못 봄', /넘어가는 신호 누르는 중 → 털기 끝/.test(t) && /공매도가 평소 수준으로 돌아와요 지금 1\.6배 → 1\.0배 아래 아직/.test(t) && /대량 하락이 이틀 연속 사라져요 값 없음 → 이틀 못 봄/.test(t));
  ok('달력: AI가 꼽은 일정에 ★ + 이유 한 줄 · 안 꼽은 일정은 예전 그대로', /★ 옵션 만기일 지금 눌림 분위기에서는 흔들림이 커지기 쉬워요/.test(t) && /FOMC/.test(t) && !/★ FOMC/.test(t));
  ok('judge가 오면 「곧 열려요」에서 큰손 판단 줄은 빠지고 대응 제안(12/10)만 남음', !/큰손 판단 · 핑계 확인/.test(t) && !/12\/8\(화\) 밤부터/.test(t) && /오늘 할 일\(대응 제안\)/.test(t) && /12\/10\(목\) 밤부터/.test(t));
  const order = await p.evaluate(() => { const hs = [...document.querySelectorAll('#forceBox .sf-h b')].map(x => x.textContent); return hs; });
  ok('순서(v10.02 시안 가지: 장으로 나눔): 이유 장[한눈에 → 핑계 → AI 셋] · 대비 장[앞으로 쓸 핑계 → 넘어가는 신호 → 틀린 조건] · 지금 장[시장 → 자료 상태] · 앞날 장[수급 달력]', order.indexOf('한눈에') < order.indexOf('지금 도는 핑계') && order.indexOf('지금 도는 핑계') < order.indexOf('AI 셋의 의견') && order.indexOf('앞으로 쓸 것 같은 핑계') < order.indexOf('넘어가는 신호') && order.indexOf('넘어가는 신호') < order.indexOf('이 판단이 틀렸다고 볼 때') && order.indexOf('시장') < order.indexOf('자료 상태') && order.indexOf('자료 상태') < order.indexOf('수급 달력'), order.join(' > '));
  await shot(p, 'fj_judge'); ok('오류 없음', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();
  // 3) judge가 왔지만 비어 있는 날
  ok('앞으로 쓸 것 같은 핑계: 예상 핑계 2개 · 방향 · 기한 · 연결 일정 · 쓰이기 시작했다고 볼 신호 · 대비 방향 · 없는 칸은 값 없음 · 일정 없음', /앞으로 쓸 것 같은 핑계/.test(t) && /연준 회의 전 '금리 인하가 늦어진다'/.test(t) && /누르기/.test(t) && /2년물 금리 4\.3% 위/.test(t) && /기술 업종 비중을 줄이는 쪽/.test(t) && /일정 없음/.test(t) && /쓰이기 시작했다고 볼 신호 값 없음/.test(t), t.slice(t.indexOf('앞으로'), t.indexOf('앞으로') + 220));
  const J2 = JUDGE(); J2.ahead = null; J2.excuse = null; J2.wrong = null; J2.votes = {}; J2.rule = null; J2.next = null; J2.verdict = null;
  ({ p, ctx, errs } = await open(b, 390, FOOT({ judge: J2 }))); t = await T(p);
  ok('예상 핑계 칸이 없는 날: 「곧 열려요 · 12/8(화) 밤」 · 값 없음(만들지 않음)', /앞으로 쓸 것 같은 핑계 2~4주 안 · 지나간 것보다 중요해요 곧 열려요 · 12\/8\(화\) 밤 값 없음/.test(t), t.slice(t.indexOf('앞으로'), t.indexOf('앞으로') + 160));
  ok('핑계가 없는 날: 카드를 숨기지 않고 「오늘은 도는 핑계가 없어요 · 값 없음」', /오늘은 도는 핑계가 없어요 값 없음/.test(t));
  ok('틀린 조건이 없는 날: 「정해진 조건이 없어요 · 값 없음」', /정해진 조건이 없어요 값 없음/.test(t));
  ok('규칙 · AI 셋이 없으면 그 줄만 빠지고 나머지는 그대로', !/규칙 .*기계가/.test(t) && !/AI 셋의 의견/.test(t) && /누르는 중 3일째/.test(t));
  ok('오류 없음', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();
  // 4) 서버가 안 주는 날(예전 응답) — 곧 열려요만 늘어남
  ({ p, ctx, errs } = await open(b, 390, FOOT({ plain: undefined, names: NAMES, market: { on: [], vals: {}, state: '판정 없음', streak: 0 }, etf: {}, stk: {}, cal: [], hist: [] }))); t = await T(p);
  ok('sig가 없으면 자료 상태 줄 없이 예전 화면 그대로(서버가 안 줄 때 새 칸을 만들지 않음)', !/자료 상태/.test(t) && /켜진 신호가 없어요/.test(t) && /곧 열려요/.test(t));
  ok('오류 없음', errs.length === 0, errs.join(' | ').slice(0, 300)); await shot(p, 'fj_soon'); await ctx.close();
  // 5) 12/10(목) 밤부터: 오늘 할 일(대응 제안) · 성적표 — 관리자
  const ITEM = { id: 7, rank: 1, status: 'proposed', kind: 'force', mode: 'live', phase: '누르는 중', dir: '줄이기', plain: '누르는 중이라 앞으로 더 눌릴 수 있어요. 반만 줄이고, 털기 끝 신호가 나오면 다시 늘리자는 제안이에요.', next_back: '털기 끝 신호가 켜지면', legs: [{ tk: 'SMH', side: 'SELL', qty: 12, price: 230 }], why: {} };
  const SCORE = { judge: { since: '2026-12-08', n: 8, hit: 5, days: [true, true, false, true, true, true, false, null].map((ok, i) => ({ d: '2026-12-' + String(8 + i).padStart(2, '0'), ok })) }, act: { since: '2026-12-10', diff_pp: 1.4, series: [100, 99.6, 99.1, 98.3, 97.9, 97.2].map((v, i) => ({ d: '2026-12-1' + i, held: v, followed: 100 - (100 - v) * 0.4 })) } };
  ({ p, ctx, errs } = await open(b, 390, FOOT({ judge: JUDGE(), score: SCORE }), true)); await p.evaluate(() => { window.__ITEMS = [{ id: 7, rank: 1, status: 'proposed', kind: 'force', mode: 'live', phase: '누르는 중', dir: '줄이기', plain: '누르는 중이라 앞으로 더 눌릴 수 있어요. 반만 줄이고, 털기 끝 신호가 나오면 다시 늘리자는 제안이에요.', next_back: '털기 끝 신호가 켜지면', legs: [{ tk: 'SMH', side: 'SELL', qty: 12, price: 230 }], why: {} }, { id: 8, rank: 2, status: 'proposed', kind: 'trade', legs: [{ tk: 'ZZZZ', side: 'BUY', qty: 1, price: 1 }], why: {} }]; aqForceRender(true); }); await p.waitForTimeout(1800); t = await T(p);
  await p.evaluate(() => { _mg.d = { items: window.__ITEMS }; _sfDraw(); }); t = await T(p);
  ok('관리자(v9.98): 대응은 요약 한 줄 + 「오늘에서 결정하기」 · 대응 제안 1건이 와 있어요 · 승인 · 거부 단추는 시장에 없음', /대응 결정은 오늘에서/.test(t) && /대응 제안 1건이 와 있어요/.test(t) && /오늘에서 결정하기/.test(t) && !(await p.evaluate(() => document.querySelectorAll('#forceBox .tgt-act button').length)), t.slice(t.indexOf('대응'), t.indexOf('대응') + 160));
  await p.evaluate(() => { [...document.querySelectorAll('#forceBox .m4-cta')].find(b => /오늘에서 결정/.test(b.textContent)).click(); });
  ok('「오늘에서 결정하기」 → 오늘 탭(승인 · 거부는 한 곳)', await p.evaluate(() => document.body.dataset.atab === 'manager'));
  await p.evaluate(() => setAiSubtab('market')); await p.waitForTimeout(600); t = await T(p);
  t = await T(p);
  ok('성적표: 12/8부터 · 8번 중 5번 맞음 · 맞음/틀림/기다림 띠 8칸', /지난 판단 성적표 12월 8일부터/.test(t) && /큰손 판단이 맞았나 8번 중 5번 맞음/.test(t) && await p.evaluate(() => { const i = document.querySelectorAll('#forceBox .sf-band')[0].children; return i.length === 8 && document.querySelectorAll('#forceBox .sf-band i.b').length === 5 && document.querySelectorAll('#forceBox .sf-band i.x').length === 2 && document.querySelectorAll('#forceBox .sf-band i.p').length === 1; }));
  ok('대응 성적표: 제안대로 vs 그냥 들고 있기 · 차이 +1.4%p · 선 그래프(흰 선 · 파란 선)', /제안대로 했을 때 vs 그냥 들고 있을 때/.test(t) && /제안대로 하기가 \+1\.4%p 나았어요/.test(t) && await p.evaluate(() => { const c = Chart.getChart(document.getElementById('sfScoreCv')); return !!c && c.data.datasets.length === 2 && c.data.datasets[0].borderColor === '#fff' && c.data.datasets[1].borderColor === '#569cd6'; }));
  await p.evaluate(() => document.getElementById('mg3Sh')?.remove()); await shot(p, 'fj_act');
  ok('오류 없음', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();
  // 6) 일반 계정: 방향만
  ({ p, ctx, errs } = await open(b, 390, FOOT({ judge: JUDGE(), act: { dir: '비중 줄이기', phase: '누르는 중', plain: '누르는 중이라 앞으로 더 눌릴 수 있어요. 털기 끝 신호가 나오면 다시 늘리자는 방향이에요.' } }), false)); t = await T(p);
  ok('일반 계정: 대응 방향만(금액 · 승인 · 거부 없음) + 안내', /대응 방향 · 누르는 중/.test(t) && /비중 줄이기/.test(t) && /관리자 계정에서만 나와요/.test(t) && !(await p.evaluate(() => document.querySelectorAll('#forceBox .tgt-act button').length)));
  ok('일반 계정은 매니저를 부르지 않음', !(await p.evaluate(() => (window.__calls || []).length)));
  ok('오류 없음', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();
  // 7) 점수 값이 비어 있는 날
  ({ p, ctx, errs } = await open(b, 390, FOOT({ judge: JUDGE(), score: { judge: { since: '2026-12-08', days: [] }, act: { since: '2026-12-10', series: [{ d: '2026-12-10', held: 100, followed: null }, { d: '2026-12-11', held: 99, followed: null }] } } }), false)); t = await T(p);
  ok('대응 선 값이 비면 그래프 대신 「값 없음 — 서버가 일부 날의 값을 보내지 않았어요」 · 판단 띠는 칸이 없으면 안 그림', /값 없음 — 서버가 일부 날의 값을 보내지 않았어요/.test(t) && !/큰손 판단이 맞았나/.test(t));
  ok('오류 없음', errs.length === 0, errs.join(' | ').slice(0, 300)); await ctx.close();
  await b.close(); console.log(fails ? '\n실패 ' + fails + '건' : '\n모두 통과'); process.exit(fails ? 1 : 0);
})();
