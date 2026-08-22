// 测试：国家队"一队一队"分步模拟 —— 半决赛胜 -> sfresult -> 进入决赛 -> result
const fs = require('fs');
const path = require('path');
const repoRoot = 'C:\\Users\\seven\\WorkBuddy\\2026-08-22-12-02-37';
const html = fs.readFileSync(path.join(repoRoot, 'nba-perfect-player.html'), 'utf8');
const cbaJs = fs.readFileSync(path.join(repoRoot, 'assets/js/cba-season.js'), 'utf8');
const ntJs = fs.readFileSync(path.join(repoRoot, 'assets/js/national-team.js'), 'utf8');
const script01 = fs.readFileSync(path.join(repoRoot, 'assets/js/hupu/script-01-2678-5hu3djrc-upload-1783494754597-12.js'), 'utf8');
const script05 = fs.readFileSync(path.join(repoRoot, 'assets/js/hupu/script-05-2678-qlg35lrc-upload-1783494754597-24.js'), 'utf8');

const simCfgMatch = script05.match(/const SIM_CONFIG = \{[\s\S]+?\n\};/);
const dataMatch = script01.match(/const NBA2K_DATA = \{[\s\S]+?\n\};/);
(0, eval)(simCfgMatch[0].replace(/^const SIM_CONFIG/m, 'var SIM_CONFIG'));
(0, eval)(dataMatch[0].replace(/^const NBA2K_DATA/m, 'var NBA2K_DATA'));

const _els = {};
let _sfWin = true, _fWin = true; // 强制半决赛/决赛胜负
global.simulate82StyleMatchup = function (teamA, teamB, opts) {
  var won = (teamA === 'NT_CHN') ? _sfWin : _fWin;
  // 半决赛 vs pool[0]、决赛 vs pool[1]，统一让中国赢/输由开关控制
  if (teamB === (STATE.nt && STATE.nt.tournament && STATE.nt.tournament.pool[0])) won = _sfWin;
  if (teamB === (STATE.nt && STATE.nt.tournament && STATE.nt.tournament.pool[1])) won = _fWin;
  return {
    won: won, scoreA: won ? 99 : 90, scoreB: won ? 90 : 99,
    boxScore: opts && opts.includeBoxScore === false ? null : { NT_CHN: [{ isUser: true, pts: 25, reb: 6, ast: 5, stl: 1, blk: 0, tov: 2, fgm: 9, fga: 18, threeM: 3, threeA: 7, mins: 36 }] }
  };
};

global.window = {};
global.document = {
  getElementById: function (id) { if (!_els[id]) _els[id] = { id: id, innerHTML: '', textContent: '', onclick: null, addEventListener: function(){} }; return _els[id]; },
  querySelectorAll: function () { return []; },
  createElement: function () { return { style: {}, classList: { add: function(){}, remove: function(){}, toggle: function(){} }, onclick: null, setAttribute: function(){}, appendChild: function(){} }; },
  body: { appendChild: function(){} }
};
global.showScreen = function () {};
global.showMyCard = function () {};
global.renderTrainingCamp = function () {};
global.getHupuDisplayName = function () { return '测试'; };
global.getNextSeasonMods = function () { return { injuryRiskBonus: 0, formVariance: 0, teamChemistry: 0, moraleBonus: 0, mediaPressure: 0, staminaLoad: 0 }; };
global.getCareerProfileEffects = function () { return { lineupBonus: 0, gameOffenseBonus: 0, gameDefenseBonus: 0, gameVarianceBonus: 0 }; };
global.attrCN = function (k) { return k; };
global.addProfileDelta = function () {};
global.alert = function () {};

(0, eval)(cbaJs.replace(/window\.(showCBASeason|_cbaPlayRegular|_cbaPlayPlayoff|_cbaFinish)/g, 'global.$1'));
(0, eval)(ntJs.replace(/window\.(showNationalTeam|enterNationalTeamFromTraining)/g, 'global.$1'));

var baseAttrs = { threePT: 88, MID: 88, FIN: 88, DNK: 78, HAN: 88, PAS: 88, PDEF: 88, IDEF: 88, BLK: 78, REB: 88, ATH: 88, STR: 88, CLU: 88 };
global.STATE = {
  mode: 'current', position: 'PG', finalOVR: 88, attrs: baseAttrs,
  careerTeam: 'LAL',
  career: { seasons: [{year:2025}], currentTeam: 'LAL', honors: [] },
  _teamsVisited: [], _lineupCache: {}, season: { isPlayoffs: false, isUserStarter: true }
};

console.log('===== 国家队"一队一队"分步模拟测试 =====');
_sfWin = true; _fWin = true;
global.enterNationalTeamFromTraining();
STATE.nt.selectedLegends = [0, 1];
document.getElementById('nt-confirm-legends').onclick();
document.getElementById('nt-start').onclick();
setTimeout(function () {
  var ok1 = STATE.nt.phase === 'sfresult';
  console.log('  半决赛胜后阶段 =', STATE.nt.phase, ok1 ? '✓ (进入 sfresult, 等待用户点"进入决赛")' : '✗');
  if (!ok1) { console.log('>> 失败'); process.exit(1); }
  // 点"进入决赛"
  var toFinal = document.getElementById('nt-tofinal');
  if (!toFinal || !toFinal.onclick) { console.log('  ✗ nt-tofinal 按钮未就绪'); process.exit(1); }
  toFinal.onclick();
  setTimeout(function () {
    var ok2 = STATE.nt.phase === 'result' && STATE.nt.medal === 'gold';
    console.log('  决赛后阶段 =', STATE.nt.phase, '/ 奖牌 =', STATE.nt.medal, ok2 ? '✓ (gold, 分步打通)' : '✗');
    if (ok2) { console.log('\n>> 通过：国家队一队一队分步模拟（SF胜→进入决赛→夺冠）'); process.exit(0); }
    else { console.log('\n>> 失败'); process.exit(1); }
  }, 1200);
}, 1200);
