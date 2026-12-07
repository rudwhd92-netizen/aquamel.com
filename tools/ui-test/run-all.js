// 화면 시험을 한 번에 하나씩 차례로 돌린다 (메모리 아끼기) — node tools/ui-test/run-all.js [시험이름 …]
//   시험마다 인터넷 창(브라우저)을 따로 띄워서 한꺼번에 돌리면 컴퓨터 메모리가 바닥난다 → 여기서는 끝난 뒤에 다음 것을 띄운다.
//   앱을 먼저 띄운다: python3 -m http.server 8773 &  ·  CHANNEL=msedge  ·  이름을 안 주면 이 폴더의 시험을 전부(오래 걸림)
//   예) node tools/ui-test/run-all.js goal altjudge vsigadm      · 목표 화면은 URL=http://localhost:8773/index.html?chall=1 로
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const dir = __dirname, want = process.argv.slice(2).map(x => x.replace(/\.js$/, ''));
const all = fs.readdirSync(dir).filter(f => f.endsWith('.js') && f !== 'run-all.js' && !f.startsWith('_')).map(f => f.slice(0, -3)).sort();
const list = want.length ? want : all, missing = list.filter(n => !all.includes(n));
if (missing.length) { console.log('없는 시험: ' + missing.join(', ')); process.exit(2); }
const out = [];
for (const name of list) {
  const t0 = Date.now(), r = spawnSync(process.execPath, [path.join(dir, name + '.js')], { env: process.env, encoding: 'utf8', timeout: 8 * 60e3, maxBuffer: 64 * 1024 * 1024 });   // 하나가 끝나야 다음을 시작
  const txt = (r.stdout || '') + (r.stderr || ''), bad = (txt.match(/^FAIL /gm) || []).length, pass = (txt.match(/^PASS /gm) || []).length;
  const state = r.status === 0 && !bad ? 'OK' : 'FAIL';
  out.push([name, state, pass, bad, Math.round((Date.now() - t0) / 1000)]);
  console.log(`${state.padEnd(4)} ${name}  통과 ${pass} · 실패 ${bad} · ${Math.round((Date.now() - t0) / 1000)}초`);
  if (state === 'FAIL') console.log(txt.split('\n').filter(l => /^FAIL /.test(l)).slice(0, 6).map(l => '     ' + l.slice(0, 200)).join('\n') || '     ' + txt.trim().split('\n').slice(-3).join(' | ').slice(0, 300));
}
const nf = out.filter(x => x[1] !== 'OK').length;
console.log(`\n${out.length}개 중 실패 ${nf}개` + (nf ? ': ' + out.filter(x => x[1] !== 'OK').map(x => x[0]).join(', ') : ''));
process.exit(nf ? 1 : 0);
