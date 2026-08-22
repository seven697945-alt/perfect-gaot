// 测试：同一休赛期（同一年）不能重复出征国家队，避免重复发奖牌 / 重复刷 OVR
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
global.alert = function (m) { global._lastAlert = m; };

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
(0, eval)(ntJs.replace(/window\.(showNationalTeam|enterNationalTeamFromTraining)/g, 'global.$1'));

var baseAttrs = { threePT: 88, MID: 88, FIN: 88, DNK: 78, HAN: 88, PAS: 88, PDEF: 88, IDEF: 88, BLK: 78, REB: 88, ATH: 88, STR: 88, CLU: 88 };
global.STATE = {
  mode: 'current', position: 'PG', finalOVR: 88, attrs: baseAttrs,
  career: { seasons: [{year:2025}], currentTeam: 'LAL', honors: [] },
  _teamsVisited: [], _lineupCache: {}, season: { isPlayoffs: false, isUserStarter: true }
};

console.log('===== 同一届重复进入防护测试 =====');
// 第一次进入并完整打完（半决赛 -> 决赛 -> 结算）
global.enterNationalTeamFromTraining();
STATE.nt.selectedLegends = [0, 1];
document.getElementById('nt-confirm-legends').onclick();
document.getElementById('nt-start').onclick();
setTimeout(function () {
  if (STATE.nt.phase === 'sfresult') {
    document.getElementById('nt-tofinal').onclick();
    setTimeout(afterFinal, 1200);
  } else {
    afterFinal();
  }
}, 1200);

function afterFinal() {
  var boost1 = STATE.nt.careerBoost;
  var events1 = STATE.nt.events.length;
  console.log('  第一次打完: careerBoost=' + boost1 + ', events=' + events1 + ', phase=' + STATE.nt.phase);

  // 第二次尝试进入同一届（应被拦截）
  global._lastAlert = null;
  global.enterNationalTeamFromTraining();
  var blocked = !!global._lastAlert;
  var boost2 = STATE.nt.careerBoost;
  var events2 = STATE.nt.events.length;
  console.log('  二次进入 alert =', JSON.stringify(global._lastAlert));
  console.log('  二次进入后 careerBoost =', boost2, boost2 === boost1 ? '✓ 未重复加' : '✗ 重复加了!');
  console.log('  二次进入后 events =', events2, events2 === events1 ? '✓ 未重复记录' : '✗ 重复记录!');

  if (blocked && boost2 === boost1 && events2 === events1) {
    console.log('\n>> 防护通过：同一休赛期不能重复出征国家队');
    process.exit(0);
  } else {
    console.log('\n>> 防护失败');
    process.exit(1);
  }
}
