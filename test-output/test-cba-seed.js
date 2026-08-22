// 测试：CBA #1 种子不应被黑八（验证已修复"自己打自己" + 胜场写反 + 种子加权）
const fs = require('fs');
const path = require('path');
const repoRoot = 'C:\\Users\\seven\\WorkBuddy\\2026-08-22-12-02-37';
const html = fs.readFileSync(path.join(repoRoot, 'nba-perfect-player.html'), 'utf8');
const cbaJs = fs.readFileSync(path.join(repoRoot, 'assets/js/cba-season.js'), 'utf8');
const script01 = fs.readFileSync(path.join(repoRoot, 'assets/js/hupu/script-01-2678-5hu3djrc-upload-1783494754597-12.js'), 'utf8');
const script05 = fs.readFileSync(path.join(repoRoot, 'assets/js/hupu/script-05-2678-qlg35lrc-upload-1783494754597-24.js'), 'utf8');

const simCfgMatch = script05.match(/const SIM_CONFIG = \{[\s\S]+?\n\};/);
const dataMatch = script01.match(/const NBA2K_DATA = \{[\s\S]+?\n\};/);
(0, eval)(simCfgMatch[0].replace(/^const SIM_CONFIG/m, 'var SIM_CONFIG'));
(0, eval)(dataMatch[0].replace(/^const NBA2K_DATA/m, 'var NBA2K_DATA'));

const _els = {};
global.window = {};
global.document = {
  getElementById: function (id) { if (!_els[id]) _els[id] = { id: id, innerHTML: '', textContent: '', onclick: null, addEventListener: function(){}, appendChild: function(){} }; return _els[id]; },
  querySelectorAll: function () { return []; },
  createElement: function () { return { style: {}, classList: { add: function(){}, remove: function(){}, toggle: function(){} }, onclick: null, setAttribute: function(){}, appendChild: function(){} }; },
  body: { appendChild: function(){} }
};
global.showScreen = function () {};
global.alert = function () {};
global.getHupuDisplayName = function () { return '测试'; };
global.getNextSeasonMods = function () { return { injuryRiskBonus: 0, formVariance: 0, teamChemistry: 0, moraleBonus: 0, mediaPressure: 0, staminaLoad: 0 }; };
global.getCareerProfileEffects = function () { return { lineupBonus: 0, gameOffenseBonus: 0, gameDefenseBonus: 0, gameVarianceBonus: 0 }; };
global.attrCN = function (k) { return k; };
global.getTeamLogo = function () { return ''; };
global.getTeamName = function (t) { return t; };
global.addProfileDelta = function () {};

function extractFn2(src, name) {
  const idx = src.indexOf('function ' + name + '(');
  let depth = 0, end = idx, started = false;
  for (let i = idx; i < src.length; i++) {
    const c = src[i];
    if (c === '{') { depth++; started = true; }
    else if (c === '}') { depth--; if (started && depth === 0) { end = i + 1; break; } }
  }
  return src.substring(idx, end);
}
const fns = ['simGaussian', 'splitRegulationScore', 'simulate82StyleMatchup', 'calcTeamLineup', 'calcTeamPowerWithPlayer', 'getCareerTeamGameModifiers', 'getSimulationPowerBaseline', 'allocateIntegerTotal', 'simSkill01', 'getSimPrimaryPosition', 'generateBoxScore', 'canPlayPosition', 'getPlayerPositions', 'getPositionDisplay'];
fns.forEach(name => { const code = extractFn2(html, name); if (code) (0, eval)(code.replace(/^function\s+/, 'global.' + name + ' = function ')); });
global.NBA2K_TEAMS = Object.keys(NBA2K_DATA);
(0, eval)(cbaJs.replace(/window\.(showCBASeason|_cbaPlayRegular|_cbaPlayPlayoff|_cbaFinish)/g, 'global.$1'));

var baseAttrs = { threePT: 88, MID: 88, FIN: 88, DNK: 78, HAN: 88, PAS: 88, PDEF: 88, IDEF: 88, BLK: 78, REB: 88, ATH: 88, STR: 88, CLU: 88 };
global.STATE = {
  mode: 'current', position: 'PG', finalOVR: 88, attrs: baseAttrs,
  career: { currentAge: 18, seasonCount: 0, honors: [] },
  cba: null, _lineupCache: {}
};

// 初始化 CBA 状态（注入球队 + initState）
global.showCBASeason();
var OPPONENTS = ['CBA_LN','CBA_XJ','CBA_ZJ','CBA_SZ','CBA_BJ','CBA_SH','CBA_SD','CBA_GX','CBA_JL','CBA_FJ','CBA_TJ'];

var N = 300;
var blackEight = 0, qfinal = 0, semifinal = 0, finalist = 0, champion = 0;
var notTopSeed = 0;
for (var iter = 0; iter < N; iter++) {
  // 构造常规赛 20 胜 0 负 -> 广东必为 #1
  var results = [];
  for (var g = 0; g < 20; g++) {
    results.push({ opp: OPPONENTS[g % OPPONENTS.length], oppCn: OPPONENTS[g % OPPONENTS.length], home: true, won: true, scoreA: 100, scoreB: 90, userStats: null, keyEvents: [] });
  }
  STATE.cba.results = results;
  STATE.cba.currentGame = 20;
  STATE.cba.phase = 'regular';
  STATE.cba.wins = 20; STATE.cba.losses = 0;
  // 跑季后赛（内部会重新计算排名 + 对阵 + 模拟）
  global._cbaPlayPlayoff();
  var seed = STATE.cba.playoffBracket ? STATE.cba.playoffBracket.gdSeed : null;
  if (seed !== 1) { notTopSeed++; continue; }
  var r = STATE.cba.playoffResult;
  if (r === 'qfinal') { qfinal++; blackEight++; }
  else if (r === 'semifinal') semifinal++;
  else if (r === 'finalist') finalist++;
  else if (r === 'champion') champion++;
}

console.log('===== CBA #1 种子黑八测试 (' + N + ' 次, 仅统计广东 #1 的) =====');
console.log('  广东 #1 次数 =', N - notTopSeed);
console.log('  总决赛冠军 =', champion);
console.log('  总决赛亚军 =', finalist);
console.log('  半决赛 =', semifinal);
console.log('  八强(被黑八) =', qfinal, qfinal === 0 ? '✓ 零黑八' : '✗ 仍被黑八');
console.log('  (非 #1 次数=' + notTopSeed + ', 应为 0)');

if (blackEight === 0 && notTopSeed === 0) {
  console.log('\n>> 通过：#1 种子不会被黑八（已修"自己打自己"+胜场写反+种子加权）');
  process.exit(0);
} else {
  console.log('\n>> 失败');
  process.exit(1);
}
