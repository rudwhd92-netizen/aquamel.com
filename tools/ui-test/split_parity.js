// 액면분할 공식이 서버와 같은지 — 브라우저 없이: node tools/ui-test/split_parity.js
//   PARITY 표는 서버 aquamel-server tests/test_splitguard.py의 PARITY와 같은 값(바꾸면 둘 다 바꿀 것)
const fs = require('fs'); const src = fs.readFileSync(require("path").join(__dirname, "../../index.html"), 'utf8');
const grab = name => { const i = src.indexOf('function ' + name + '('); let d = 0, j = src.indexOf('{', i); for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) return src.slice(i, k + 1); } } };
let SERIES = null, SPL = {};
const findTickerSeries = () => SERIES; const _aqSplBuild = () => SPL;
eval(grab('aqSplitDoubleFix')); eval(grab('aqSplitSince'));
const PARITY = [[450, 3, 150, false], [151, 3, 150, true], [486, 3, 150, false], [2, 0.1, 20, false], [19.5, 0.1, 20, true], [300, 2, 250, true], [105, 1.5, 100, true], [150, 1.5, 100, false]];
const par = PARITY.map(([px, f, c, a]) => { SERIES = { rows: [{ Date: '2026-05-01', Close: c }] }; return (aqSplitDoubleFix({ ticker: 'Z', _splitF: f, _rawQty: 1, _rawPrice: px }, '2026-05-01') !== null) === a; });
SPL = { ZZQ: [['2026-06-01', 2], ['2026-09-01', 3]] };
const since = [['2026-05-31', 6], ['2026-06-01', 3], ['2026-08-31', 3], ['2026-09-01', 1]].map(([d, f]) => aqSplitSince('ZZQ', d) === f);
console.log(JSON.stringify({ par, since })); process.exit(par.every(Boolean) && since.every(Boolean) ? 0 : 1);
