// 실제 앱 화면 시안용 가짜 서버 값 — 종목 · 숫자 · 글 모두 지어낸 것(실제 보유 · 금액 아님). 앱 화면 그리는 함수가 받는 모양 그대로.
//   쓰는 곳: tools/design-demo/capture.js (앱을 가짜 서버로 돌려 실제 화면을 찍음)
const N = { AAAA: 'AAAA 회사', BBBB: 'BBBB 회사', CCCC: 'CCCC 회사', DDDD: 'DDDD 회사', EEEE: 'EEEE 회사' };
const CODES = [['price', '가격이 마음에 안 듦'], ['timing', '지금은 시점이 아님'], ['size', '수량 · 비중이 과함'], ['thesis', '논지에 동의하지 않음'], ['done', '이미 직접 처리함'], ['cash', '현금 · 계좌 사정'], ['unseen', '못 봄 · 시간 없었음'], ['hold', '장기 홀딩 희망'], ['other', '기타(직접 입력)']].map(([key, label]) => ({ key, label }));

// ── AI 매니저(오늘) ──
const mgItems = (force) => [
  { id: 1, rank: 1, status: 'proposed', mode: 'live', legs: [{ tk: 'AAAA', side: 'SELL', qty: 12, price: 182.4 }], why: { '표': '3:0', '상황': '큰손 눌림에 대비해 비중을 줄여요', '어제와 같음': 1 } },
  { id: 2, rank: 2, status: 'proposed', mode: 'live', legs: [{ tk: 'CCCC', side: 'SELL', qty: 20, price: 41.25 }], why: { '표': '2:1', '상황': '에너지 업종 신호가 약해졌어요', '어제와 같음': 1 } },
  { id: 3, rank: 3, status: 'proposed', mode: 'live', legs: [{ tk: 'DDDD', side: 'BUY', qty: 8, price: 64.1 }], why: { '표': '3:0', '상황': '임상 결과 일정 전에 조금 늘려요' } }
].concat(force ? [{ id: 4, rank: 4, status: 'proposed', mode: 'live', kind: 'force', phase: '누르는 중', dir: '줄이기', plain: '큰손이 누르는 중이라 앞으로 더 눌릴 수 있어요. 반만 줄이고, 털기 끝 신호가 나오면 다시 늘리자는 제안이에요.', next_back: '털기 끝 신호가 켜지면', legs: [{ tk: 'BBBB', side: 'SELL', qty: 10, price: 97.8 }], why: { '표': '3:0' } }] : []);
const mgToday = (opt = {}) => ({
  ok: true, run: { day: '2026-12-08', v3: true, cash: 12000, head: opt.head || '오늘은 줄이는 제안이 많아요 · 큰손 눌림에 대비', result_at: '2026-12-08T14:02:00Z', checked: false, groups: [{ k: '반도체', tks: ['AAAA'] }, { k: '에너지', tks: ['CCCC'] }, { k: '그 밖', tks: ['BBBB', 'DDDD', 'EEEE'] }] },
  items: opt.items || mgItems(opt.force),
  stocks: { AAAA: { name: N.AAAA, held: true, qty: 120, avg: 150, now: 182.4 }, BBBB: { name: N.BBBB, held: true, qty: 60, avg: 88, now: 97.8 }, CCCC: { name: N.CCCC, held: true, qty: 200, avg: 38, now: 41.25 }, DDDD: { name: N.DDDD, held: false, qty: 0, avg: 0, now: 64.1 }, EEEE: { name: N.EEEE, held: true, qty: 50, avg: 110, now: 120 } },
  opinions: [], decide: [], codes: CODES, reasons: []
});
// 보고서(판단 근거 전체) — _mgStockHtml3가 읽는 모양
const mgStock = (tk) => ({
  ok: true, opinion: '매도', requested_at: '2026-12-08T13:40:00Z',
  data: { ticker: tk, name: N[tk], now: 182.4, pos: { qty: 120, avg: 150 }, quant: { close: 182.4 } },
  ai: {
    '표': '3:0', '따른 판단': 'A', '한 마디': '큰손이 누르는 중이라 비중을 줄여요. 실적 발표(12/15) 전에 한 번 덜어 두는 판단이에요.', '결론': '12주 매도', '상태': '',
    '설득': '이 종목은 최근 4일 연속 올랐고 큰손 신호가 켜졌어요. 같은 자료로 세 번 따로 판단했는데 모두 줄이는 쪽이었어요. 실적 발표 전이라 한 번에 크게 내릴 수 있는 위험이 있어서, 이익을 일부 확정해 두자는 결론이에요.',
    '고민': [{ q: '큰손 눌림이 이 종목에도 오는가?', side: 'd', a: '업종 ETF에서 자금이 나가고 있고 이 종목의 풋 쏠림이 켜졌어요.', src: '수급 발자국 판' }, { q: '실적 전에 줄일 이유가 있는가?', side: 'd', a: '실적 직후 변동이 평소의 2배였던 적이 두 번 있었어요.', src: '과거 실적일 기록' }, { q: '지금 팔면 아까운가?', side: 'u', a: '추세는 아직 위예요. 반만 줄이면 오르는 몫은 남아요.', src: '가격 추세' }],
    '쪽': { '오늘 움직임': 'd', '성격': 'n', '산 이유': 'u', '가격 수준': 'd', '가치사슬 신호': 'n', '일정': 'd', '내 위치': 'd', '계좌 전체': 'd', '팔 때 비용': 'n', '대안': 'n', '거시': 'd', '정책': 'n', '원자재 · 업황': 'n', '과거와 겹침': 'd', '추세와 지지': 'u', '매물대': 'd', '과열 · 침체': 'd', '수급': 'd' },
    '18': { '오늘 움직임': '4일 연속 올랐고 오늘은 거래량이 평소의 1.4배였어요.', '성격': '실적 전후로 변동이 큰 종목이에요.', '산 이유': '반도체 사이클 회복을 보고 담았어요.', '가격 수준': '5년 중 상위 15% 가격이에요.', '가치사슬 신호': '납품 업체 주문은 아직 이어지고 있어요.', '일정': '12/15 실적 발표.', '내 위치': '내 계좌에서 7.9%, 반도체 묶음에서 가장 커요.', '계좌 전체': '줄이고 나면 6.2%가 돼요.', '팔 때 비용': '수수료와 세금은 작아요.', '대안': '다른 반도체로 옮길 만큼 좋은 후보는 없어요.', '거시': '금리 인하 기대가 약해져서 기술주에 불리해요.', '정책': '새로 나온 규제는 없어요.', '원자재 · 업황': '업황은 완만히 회복 중이에요.', '과거와 겹침': '비슷한 국면에서 실적 직전 하락이 잦았어요.', '추세와 지지': '20일선 위라 추세는 살아 있어요.', '매물대': '190 근처에 매물이 많아요.', '과열 · 침체': 'RSI 71로 과열 쪽이에요.', '수급': '큰손 신호 2개가 켜졌어요.' },
    '셋': { A: { op: '매도', tilt: '줄이기', why: '실적 전 위험이 커요.' }, B: { op: '매도', tilt: '줄이기', why: '큰손 눌림이 이 종목에도 와요.' }, C: { op: '매도', tilt: '반만', why: '추세는 살아 있어서 반만 줄여요.' } },
    '검수': { c: 'ok', why: '근거가 원문과 맞아요', chk: '핵심 숫자 6개를 원문과 대조했어요.', opp2: [{ t: '최근 4일 연속 오른 것은 매수세가 아직 강하다는 뜻일 수 있어요.', s: '가격 기록', ans: '그래서 전부가 아니라 반만 줄여요.' }] },
    '점검': ['실적일 12/15 확인', '큰손 신호 3개 아래로 내려가면 다시 판단'], '계좌 종합': { '처리': '그대로 진행', '이유': '줄여도 계좌 전체 위험은 안전 범위예요.' },
    '근거': { '조사': [{ t: '업종 ETF 자금 유출 3일째', s: '수급 발자국 판', c: 'ok' }, { t: '실적 발표 12/15', s: '회사 공시' }] }
  },
  plan: { '방향': '줄이기', '지금 단계': '1 / 2', '도착': '비중 7.9% → 6.2% → 실적 뒤 다시 판단', '단계': [{ n: 1, '무엇': '12주 매도', '상태': '안 함' }, { n: 2, '무엇': '실적 뒤 남은 몫 다시 판단', '상태': '안 함' }], '뜻': '이익 일부를 확정해 실적 위험을 줄여요.', '그만': '큰손 신호가 모두 꺼지면 그만둬요.' }
});
const mgTrack = () => ({ ok: true, rows: [{ d: '2026-11-24', tk: 'AAAA', op: '매도', votes: '3:0', btn: '거부', reason: '가격이 마음에 안 듦', res: { n: 12, ret: 2.1, pnl: 420 }, item: 1 }, { d: '2026-12-02', tk: 'AAAA', op: '매도', votes: '2:1', btn: '승인', res: { n: 6, ret: -0.8 }, item: 2 }], by_btn: { 승인: { n: 14, '금액 채점': 12, '손익 금액': 820, '채점': 12, '가격 맞음': 8, '나스닥 맞음': 9 }, 모의: { n: 6, '금액 채점': 5, '손익 금액': 140, '채점': 5, '가격 맞음': 3, '나스닥 맞음': 3 }, 거부: { n: 9, '금액 채점': 8, '손익 금액': -260, '채점': 8, '가격 맞음': 5, '나스닥 맞음': 5 } }, by_case: { '어제와 같음': { 승인: { n: 8 }, 거부: { n: 2 } }, '새 제안': { 승인: { n: 6 }, 모의: { n: 6 }, 거부: { n: 7 } } } });

// ── 시장 ──
const NAMES = { S1: '대량 하락', S2: '고점 윗꼬리', S3: '선 대량 이탈', S4: '급락 뒤 대량 양봉', S5: '장외 공매도 급증', S6: '풋 쏠림', S7: '공포 급등', S8: '기간 구조 역전', S9: '운용사 순매수 감소', S10: 'ETF 좌수' };   // 서버 supplyfoot.py의 이름 그대로
const sg = (on) => Object.fromEntries(Object.keys(NAMES).map(c => [c, on.includes(c) ? { st: 'on' } : c === 'S9' ? { st: 'miss', why: 'late' } : c === 'S10' ? { st: 'miss', why: 'first_day' } : { st: 'quiet' }]));
const supplyFoot = (opt = {}) => ({
  ok: true, d: '2026-12-07', at: '2026-12-08T07:12:00+00:00', names: NAMES,
  market: { on: opt.press ? ['S1', 'S3', 'S5', 'S6'] : [], vals: { by: { SPY: { on: ['S1', 'S3'], vals: { vol_mult: 1.6, change: -0.012, breaks: [20] } }, QQQ: { on: ['S1'], vals: { vol_mult: 1.8, change: -0.018 } } }, spike: true, short_mult: 1.4, pc: 1.18 }, state: opt.press ? '누르는 중' : '판정 없음', streak: opt.press ? 2 : 0, known: true, sig: sg(opt.press ? ['S1', 'S3', 'S5', 'S6'] : []) },
  plain: { S1: '거래량이 평소보다 크게 실리면서 내렸어요', S2: '고점 근처에서 윗꼬리를 달고 거래가 몰렸어요', S3: '지지선을 큰 거래량으로 깼어요', S4: '급락 뒤에 큰 거래량으로 되돌렸어요', S5: '장 밖 공매도가 평소보다 크게 늘었어요', S6: '풋옵션이 평소보다 많이 쌓였어요', S7: '공포지수가 높거나 갑자기 뛰었어요', S8: '공포지수의 단기가 장기보다 높아졌어요', S9: '운용사의 선물 순매수가 줄었어요', S10: 'ETF에 돈이 들어오는지 봐요' },
  etf: { XLK: { label: '기술', on: opt.press ? ['S1', 'S3'] : [], state: opt.press ? '누르는 중' : '판정 없음', sig: sg(opt.press ? ['S1', 'S3'] : []) }, XLF: { label: '금융', on: opt.press ? ['S1'] : [], state: opt.press ? '누르기 시작' : '판정 없음', sig: sg(opt.press ? ['S1'] : []) }, XLE: { label: '에너지', on: [], state: '판정 없음', sig: sg([]) }, XLV: { label: '헬스케어', on: [], state: '판정 없음', sig: sg([]) } },
  stk: { AAAA: { on: opt.press ? ['S1', 'S3'] : [], vals: { off_exchange: 0.421, off_mult: 1.3, mexp: '12월', cwall: 190, pwall: 175, mpain: 182 }, days: [{ d: '2026-12-01', on: [] }, { d: '2026-12-02', on: ['S1'] }, { d: '2026-12-03', on: ['S1'] }, { d: '2026-12-04', on: [] }, { d: '2026-12-07', on: ['S1', 'S3'] }], sig: sg(['S1', 'S3']) }, BBBB: { on: [], vals: {}, days: [], sig: sg([]) }, DDDD: null },
  cal: [{ date: '2026-12-10', title: '미국 소비자물가 발표', sort: '방향', scope: '시장', status: '예정', pick: true, why: '금리 기대를 바꾸는 날이에요' }, { date: '2026-12-16', title: '미국 금리 결정', sort: '방향', scope: '시장', status: '예정', pick: true, why: '핑계가 가장 잘 먹히는 날이에요' }, { date: '2026-12-11', end: '2026-12-18', title: '자사주 매입 금지 기간', sort: '분위기', scope: 'BBBB', status: '진행' }, { date: '2026-12-12', title: '월간 옵션 만기', sort: '분위기', scope: '시장', status: '예정' }, { date: '2026-12-19', title: '분기 옵션 만기(네 마녀)', sort: '방향', scope: '시장', status: '예정' }],
  hist: ['2026-11-24', '2026-11-25', '2026-11-26', '2026-11-28', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-07'].map((d, i) => ({ d, market: i < 2 ? '판정 없음' : i < 4 ? '누르기 시작' : '누르는 중' })), miss: [{ key: 'stk.DDDD', file: 'foot.json', why: 'no_source' }],
  judge: opt.judge ? {
    d: '2026-12-08', made_at: '2026-12-08T23:40:00+09:00', verdict: 'caution', agree: '2:1',
    ai: { phase: '누르는 중', days: 4, conf: '높음', plain: '큰손이 일부러 가격을 눌러 싸게 모으는 때로 보여요. 신호 4개가 켜져 있어요.' }, rule: { phase: '누르기 시작', days: 2 },
    votes: { A: { phase: '누르는 중', conf: '높음', say: '신호 4개가 한꺼번에 켜졌어요.' }, B: { phase: '누르는 중', conf: '중간', say: '자금 유출이 3일째예요.' }, C: { phase: '누르기 시작', conf: '중간', say: '아직 규칙은 2개째라고 봐요.' } },
    excuse: { text: '금리가 올라서 내린다', state: 'pretext', checks: [{ label: '10년 금리', before: '4.10', now: '4.12', changed: false, before_d: '2026-12-01', now_d: '2026-12-08' }] },
    ahead: [{ excuse: "연준 회의(12/16) 전 '금리 인하가 늦어진다'", when: '2026-12-16 연준', dir: '누르기', why: '물가 지표가 12/10에 나와요', confirm: '2년물 금리 4.3% 위', prep: '기술 업종 비중을 줄이는 쪽', until: '2026-12-18' }, { excuse: "소비자물가(12/10) 뒤 '물가가 다시 오른다'", when: '2026-12-10 지표', dir: '누르기', why: '지표가 예상보다 높으면 금리 말이 바로 따라와요', confirm: '물가가 예상보다 0.2%p 높게 나옴', prep: '지수 ETF 비중을 줄이는 쪽', until: '2026-12-14' }],
    next: { to: '털기 끝', triggers: [{ label: '공매도 잔고가 3% 아래로', now: '4.1%', goal: '3%', met: false }, { label: '풋콜 비율이 1.0 아래로', now: '1.18', goal: '1.0', met: false }] },
    wrong: { until: '2026-12-15', conds: [{ label: '10년 금리가 4.30 위로', now: '4.12', limit: '4.30', until: '2026-12-12', met: false }, { label: '나스닥이 200일선 위로', now: '17,820', limit: '18,010', until: '2026-12-15', met: false }, { label: '큰손 신호가 3개 아래로', now: null, limit: '3개', until: '2026-12-10', met: null }] }
  } : undefined,
  score: opt.judge ? { judge: { since: '2026-11-24', n: 12, hit: 9, days: [true, true, false, true, true, true, false, true, null, true, true, false].map((ok, i) => ({ d: '2026-12-' + String(i + 1).padStart(2, '0'), ok })) } } : undefined
});
const forecast = () => ({ ok: true, j: { at: '2026-12-08 07:30', stale: false, close: { res: { verdict: '내림', p: { 내림: 48, 오름: 24, 보합: 28 } } }, items: [
  { name: '금리 인하 시점', kind: '상시', mpos: 62, apos: 41, vote: '찬성', mile: '12/10 소비자물가', dday: 2, f2: '금리 인하 기대가 선물에 선반영됐어요', f3: { short: '실제 물가 둔화가 느려요' }, f5: { 괴리: 21 }, hist: [] },
  { name: '관세 협상', kind: '상시', mpos: 35, apos: 52, vote: '찬성', mile: '12/12 협상 시한', dday: 4, f2: '협상이 깨질 거라고 봐요', f3: { short: '양쪽이 시한을 늦출 가능성이 커요' }, f5: { 괴리: 17 }, hist: [] },
  { name: 'AI 투자 사이클', kind: '상시', mpos: 70, apos: 66, vote: '찬성', mile: '12/15 실적', dday: 7, f2: '투자가 계속 늘어난다고 봐요', f3: { short: '주문 증가세가 조금 둔해졌어요' }, f5: { 괴리: 4 }, hist: [] }
] }, score: { n: 41, hit: 28, items: [] }, cards: [] });

// ── 목표 ──
const regime = (open) => ({ ok: true, approved: { id: 1, label: 'flat', at: '2026-12-01T00:00:00+00:00', action: 'regimeSet', text: '200일선 근처에서 횡보' }, open: open ? { id: 3, label: 'down', day: '2026-12-07' } : null, today: { label: 'down', count: 10, close: 17820, ma50: 17940, ma200: 18010 }, proposals: [], days: [{ d: '2026-12-07', label: 'down' }], history: [{ at: '2026-11-12T00:00:00+00:00', label: 'up', action: 'regimeApprove' }, { at: '2026-12-01T00:00:00+00:00', label: 'flat', action: 'regimeSet', text: '200일선 근처에서 횡보' }], miss: [] });

const regime2 = () => ({ ok: true, approved: { id: 'r2', label: 'down', at: '2026-12-08T01:20:00+00:00', by: 1, text: '직접 전환', action: 'regimeSet' }, today: { day: '2026-12-08', label: 'down', close: 17820, ma50: 17940, ma200: 18010, count: 10 }, open: null, proposals: [], days: [], history: [{ id: 'r1', label: 'flat', at: '2026-12-01T00:00:00+00:00', action: 'regimeSet', text: '200일선 근처에서 횡보' }], miss: [] });
const goal1 = () => ({ ok: true, approved: { id: 'g1', no: 1, status: 'approved', regime_id: 'r2', regime: { label: 'down', at: '2026-12-08T01:20:00+00:00', basis: [] }, approved_at: '2026-12-08T03:00:00+00:00', made_at: '2026-12-08T02:50:00+00:00', mix: { long: 40, short: 30, cash: 30 }, wrong_if: [{ text: '나스닥이 200일선 위로 올라오면' }], items: [{ tk: 'AAAA', name: N.AAAA, bag: 'long', view: 'core', target: 35, src: 'owner' }, { tk: 'DDDD', name: N.DDDD, bag: 'long', view: 'core', target: 5, src: 'ai' }, { tk: 'BBBB', name: N.BBBB, bag: 'short', view: 'trend', target: 30, src: 'owner' }, { tk: '$CASH', name: '현금', bag: 'cash', target: 30, src: 'owner' }] }, drafts: [], past: [{ id: 'g0', status: 'ended', regime: { label: 'up' }, approved_at: '2026-11-21T00:00:00+00:00', mix: { long: 50, short: 30, cash: 20 } }], miss: [] });
const gap1 = () => ({ ok: true, day: '2026-12-08', goal_id: 'g1', distance: 8.2, miss: [], bags: { long: { current: 40, target: 40, diff: 0 }, short: { current: 38, target: 30, diff: -8 }, cash: { current: 22, target: 30, diff: 8 } }, items: [{ tk: 'AAAA', bag: 'long', current: 40, target: 35, diff: -5 }, { tk: 'DDDD', bag: 'long', current: 0, target: 5, diff: 5 }, { tk: 'BBBB', bag: 'short', current: 38, target: 30, diff: -8 }, { tk: '$CASH', bag: 'cash', current: 22, target: 30, diff: 8 }] });
module.exports = { N, CODES, mgToday, mgStock, mgTrack, supplyFoot, forecast, regime, regime2, goal1, gap1 };

