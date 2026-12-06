// 동작 시안 만들기 — node tools/design-demo/build-demo.js <내보낼 폴더>
//   앱(index.html) 전체에 가짜 서버(demo.js + 가짜 값)를 끼워 넣은 app.html + 상황 고르는 index.html 을 만든다.
const fs = require('fs'), path = require('path'); const F = require('./fixtures');
const out = path.resolve(process.argv[2] || path.join(__dirname, 'demo-out')); fs.mkdirSync(out, { recursive: true });
const draft = { ok: true, regime: { label: 'down', at: '2026-12-08T01:20:00+00:00', basis: ['직접 전환'] }, wrong_if: [], miss: [], items: [
  { tk: 'AAAA', name: F.N.AAAA, bag: 'long', view: 'core', group: '오래 모은다', current: 40, target: 40, src: 'owner' },
  { tk: 'DDDD', name: F.N.DDDD, bag: 'long', view: 'core', group: '오래 모은다', current: 0, target: 0, src: 'owner' },
  { tk: 'BBBB', name: F.N.BBBB, bag: 'short', view: 'trend', group: '흐름을 탄다', current: 38, target: 38, src: 'owner' },
  { tk: '$CASH', name: '현금', bag: 'cash', view: null, group: '계좌를 지킨다', current: 22, target: 22, src: 'owner' }] };
const mgStock = {}; ['AAAA', 'BBBB', 'CCCC', 'DDDD', 'EEEE'].forEach(t => { mgStock[t] = F.mgStock(t); });
const data = {
  today_force: F.mgToday({ force: true }), today_night: F.mgToday({}), mgStock, track: F.mgTrack(), codes: F.CODES, names: F.N,
  sf_press: F.supplyFoot({ press: true, judge: true }), sf_quiet: F.supplyFoot({}), fc: F.forecast(),
  reg_open: F.regime(true), reg_ok: F.regime2(), goal1: F.goal1(), gap1: F.gap1(), draft
};
let app = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
const inject = `<script>window.DEMO_DATA = ${JSON.stringify(data).replace(/<\/script/gi, '<\\/script')};</script>\n<script>${fs.readFileSync(path.join(__dirname, 'demo.js'), 'utf8')}</script>\n`;
const i = app.lastIndexOf('</body>'); app = app.slice(0, i) + inject + app.slice(i);
fs.writeFileSync(path.join(out, 'app.html'), app);
const SC = [['force', '큰손 신호 켜진 밤', '제안 4건 + 대응'], ['night', '평일 밤', '제안 3건'], ['morning', '아침', '간밤 결과'], ['quiet', '결정 없는 날', '할 일 없음'], ['mon', '월요일 밤', '새 형세 제안'], ['family', '가족 계정', '시장만']];
const html = `<title>AI 메뉴 동작 시안</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&display=swap">
<style>
:root { --bg: #0d0d0f; --panel: #1b1b1e; --line: #2c2c30; --hi: #fff; --tx: #d4d4d4; --dim: #9d9d9d; --acc: #569cd6; --accs: #22303d; --acct: #8fc0ec; color-scheme: dark; }
* { box-sizing: border-box; } html, body { height: 100%; }
body { margin: 0; background: var(--bg); color: var(--tx); font: 14px/1.6 'Noto Sans KR', system-ui, -apple-system, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif; padding-inline: max(12px, env(safe-area-inset-left, 0px)) max(12px, env(safe-area-inset-right, 0px)); word-break: keep-all; }
.stage { height: 100%; display: flex; gap: 24px; justify-content: center; align-items: center; padding-block: 10px; }
.phone { position: relative; width: 390px; height: min(844px, 100%); border-radius: 36px; border: 1px solid var(--line); overflow: hidden; background: #161618; flex: none; }
.phone iframe { width: 100%; height: 100%; border: 0; display: block; }
.side { width: 300px; display: flex; flex-direction: column; gap: 12px; max-height: 100%; overflow-y: auto; }
.box { background: var(--panel); border-radius: 18px; padding: 14px 16px; } .box h2 { margin: 0 0 8px; font-size: 14px; color: var(--hi); } .box p { margin: 4px 0; font-size: 12.5px; color: var(--dim); }
.sc { display: flex; flex-direction: column; gap: 6px; } .sc button { text-align: left; padding: 9px 12px; border-radius: 12px; border: 0; background: rgba(255,255,255,.05); color: var(--tx); font: inherit; font-size: 13px; cursor: pointer; } .sc button b { display: block; color: var(--hi); font-weight: 600; } .sc button span { font-size: 12px; color: var(--dim); } .sc button.on { background: var(--accs); } .sc button.on b { color: var(--acct); }
button:focus-visible { outline: 2px solid var(--acc); outline-offset: 2px; }
@media (max-width: 820px) { .stage { flex-direction: column-reverse; align-items: stretch; gap: 8px; padding-block: 6px; } .phone { width: 100%; max-width: 430px; margin: 0 auto; border-radius: 22px; flex: 1; min-height: 0; } .side { width: auto; max-height: 150px; } .sc { flex-direction: row; overflow-x: auto; } .sc button { flex: none; } .box.help { display: none; } }
</style>
<div class="stage">
  <div class="phone"><iframe id="app" src="app.html" title="AQUAMEL 앱"></iframe></div>
  <div class="side">
    <div class="box"><h2>상황 고르기</h2><div class="sc" id="sc">${SC.map(([k, t, d], j) => `<button type="button" data-sc="${k}" class="${j === 0 ? 'on' : ''}"><b>${t}</b><span>${d}</span></button>`).join('')}</div></div>
    <div class="box help"><h2>이 시안은</h2><p>앱 코드를 그대로 가짜 서버로 돌려요. <b style="color:var(--hi)">누르면 실제처럼 움직여요.</b> 하나씩 결정 → 승인 · 거부 · 되돌리기, 형세 승인, 목표 고치기가 됩니다.</p><p>종목 · 숫자는 모두 가짜예요. 다른 탭(발견 · 일정 등)은 데이터가 없어 비어 있어요. 이 시안은 AI 메뉴만 봐 주세요.</p></div>
  </div>
</div>
<script>
const fr = document.getElementById('app');
document.getElementById('sc').addEventListener('click', e => { const b = e.target.closest('[data-sc]'); if (!b) return; document.querySelectorAll('#sc button').forEach(x => x.classList.toggle('on', x === b)); try { fr.contentWindow.__demo.set(b.dataset.sc); } catch (err) {} });
</script>
`;
fs.writeFileSync(path.join(out, 'index.html'), html);
console.log('만들었어요:', out, Math.round(fs.statSync(path.join(out, 'app.html')).size / 1024) + 'KB');
