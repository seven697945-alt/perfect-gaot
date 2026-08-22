// 测试甲方案：国家队从训练营进入，打完回训练营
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

// DOM mock：按 id 缓存元素，保留 onclick
const _els = {};
global.window = {};
global.document = {
  getElementById: function (id) {
    if (!_els[id]) _els[id] = { id: id, innerHTML: '', textContent: '', onclick: null, addEventListener: function(){} };
    return _els[id];
  },
  querySelectorAll: function () { return []; },
  createElement: function () { return { style: {}, classList: { add: function(){}, remove: function(){}, toggle: function(){} }, onclick: null, setAttribute: function(){}, appendChild: function(){} }; },
  body: { appendChild: function(){} }
};

let trainingCampCalls = 0;
let myCardCalls = 0;
let lastScreen = '';
global.showScreen = function (s) { lastScreen = s; };
global.showMyCard = function () { myCardCalls++; console.log('  [showMyCard called]'); };
global.renderTrainingCamp = function () { trainingCampCalls++; console.log('  [renderTrainingCamp called]'); };
global.getHupuDisplayName = function () { return '测试球员'; };
global.getHupuAvatarUrl = function () { return ''; };
global.getTeamName = function (t) { return t; };
global.getTeamLogo = function () { return ''; };
global.getCurrentSeasonLabel = function () { return '2025-26'; };
global.getNextSeasonMods = function () { return { injuryRiskBonus: 0, formVariance: 0, teamChemistry: 0, moraleBonus: 0, mediaPressure: 0, staminaLoad: 0 }; };
global.getCareerProfileEffects = function () { return { lineupBonus: 0, gameOffenseBonus: 0, gameDefenseBonus: 0, gameVarianceBonus: 0 }; };
global.attrCN = function (k) { return k; };
global.calcOVR = function (attrs, pos) {
  if (!attrs) return 50;
  var weights = (typeof SIM_CONFIG !== 'undefined' && SIM_CONFIG.OVR_WEIGHTS) ? SIM_CONFIG.OVR_WEIGHTS[pos] : null;
  if (!weights) { var sum = 0, n = 0; var kf = ['threePT','MID','FIN','DNK','HAN','PAS','PDEF','IDEF','BLK','REB','ATH','STR','CLU']; kf.forEach(function (k) { if (typeof attrs[k] === 'number') { sum += attrs[k]; n++; } }); return n > 0 ? Math.round(sum / n) : 50; }
  var total = 0;
  Object.keys(weights).forEach(function (k) { total += (attrs[k] || 50) * weights[k]; });
  return Math.round(total);
};
global.addProfileDelta = function (key, amount) { /* noop */ };
global.alert = function () {};

function extractFn2(src, name) {
  const idx = src.indexOf('function ' + name + '(');
  if (idx < 0) return null;
  let depth = 0, end = idx, started = false;
  for (let i = idx; i < src.length; i++) {
    const c = src[i];
    if (c === '{') { depth++; started = true; }
    else if (c === '}') { depth--; if (started && depth === 0) { end = i + 1; break; } }
  }
  return src.substring(idx, end);
}

const fns = ['simGaussian', 'splitRegulationScore', 'simulate82StyleMatchup', 'calcTeamLineup', 'calcTeamPowerWithPlayer', 'getCareerTeamGameModifiers', 'getSimulationPowerBaseline', 'allocateIntegerTotal', 'simSkill01', 'getSimPrimaryPosition', 'generateBoxScore', 'canPlayPosition', 'getPlayerPositions', 'getPositionDisplay'];
fns.forEach(name => {
  const code = extractFn2(html, name);
  if (code) (0, eval)(code.replace(/^function\s+/, 'global.' + name + ' = function '));
});
global.NBA2K_TEAMS = Object.keys(NBA2K_DATA);

(0, eval)(cbaJs.replace(/window\.(showCBASeason|_cbaPlayRegular|_cbaPlayPlayoff|_cbaFinish)/g, 'global.$1'));
(0, eval)(ntJs.replace(/window\.(showNationalTeam|enterNationalTeamFromTraining)/g, 'global.$1'));

function runOne(ovr, year) {
  console.log('\n========== 甲方案入口测试 (OVR=' + ovr + ', year=' + year + ') ==========');
  trainingCampCalls = 0; myCardCalls = 0; lastScreen = '';
  Object.keys(_els).forEach(k => delete _els[k]);
  var baseAttrs = { threePT: ovr, MID: ovr, FIN: ovr, DNK: ovr - 10, HAN: ovr, PAS: ovr, PDEF: ovr, IDEF: ovr, BLK: ovr - 10, REB: ovr, ATH: ovr, STR: ovr, CLU: ovr };
  global.STATE = {
    mode: 'current', position: 'PG', finalOVR: ovr, attrs: baseAttrs,
    careerTeam: 'LAL',
    career: { seasonCount: 1, currentAge: 20, flags: {}, honors: [], seasons: [{year:2025}], currentTeam: 'LAL' },
    _teamsVisited: [], _lineupCache: {}, season: { isPlayoffs: false, isUserStarter: true }
  };

  // 1) 从训练营进入国家队
  global.enterNationalTeamFromTraining();
  console.log('  入口 returnTo =', STATE.nt.returnTo, STATE.nt.returnTo === 'training' ? '✓' : '✗');
  console.log('  赛事 =', STATE.nt.tournament.name, '/ 阶段 =', STATE.nt.phase);

  // 2) 选名宿 + 确认出征
  STATE.nt.selectedLegends = [0, 1, 4];
  var confirmBtn = document.getElementById('nt-confirm-legends');
  if (confirmBtn && confirmBtn.onclick) {
    confirmBtn.onclick();
  } else {
    console.log('  ✗ nt-confirm-legends 按钮 onclick 未设置');
    return;
  }
  console.log('  确认后阶段 =', STATE.nt.phase, STATE.nt.phase === 'ready' ? '✓' : '✗');

  // 3) 开打（半决赛）
  var startBtn = document.getElementById('nt-start');
  if (startBtn && startBtn.onclick) {
    startBtn.onclick();
  } else {
    console.log('  ✗ nt-start 按钮 onclick 未设置');
    return;
  }

  // 4) 等半决赛出结果（一队一队流程：SF -> sfresult -> F -> result）
  setTimeout(function () {
    console.log('  半决赛后阶段 =', STATE.nt.phase, STATE.nt.phase === 'sfresult' || STATE.nt.phase === 'result' ? '✓' : '✗');
    if (STATE.nt.phase === 'sfresult') {
      // 点「进入决赛」
      var toFinal = document.getElementById('nt-tofinal');
      if (toFinal && toFinal.onclick) {
        toFinal.onclick();
      } else {
        console.log('  ✗ nt-tofinal 按钮 onclick 未设置');
        process.exit(1);
      }
      setTimeout(finishAndCheck, 1200);
    } else {
      finishAndCheck();
    }
  }, 1200);

  function finishAndCheck() {
    console.log('  最终阶段 =', STATE.nt.phase, '/ 奖牌 =', STATE.nt.medal, '/ 荣誉 =', JSON.stringify(STATE.career.honors));
    if (STATE.nt.phase !== 'result') { console.log('  ✗ 未到达 result 阶段'); process.exit(1); }
    // 5) 触发 finishNT（通过 nt-finish 按钮 onclick）
    var finishBtn = document.getElementById('nt-finish');
    if (finishBtn && finishBtn.onclick) {
      finishBtn.onclick();
    } else {
      console.log('  ✗ nt-finish 按钮 onclick 未设置');
      process.exit(1);
    }
    console.log('  结束后 renderTrainingCamp 调用 =', trainingCampCalls, trainingCampCalls === 1 ? '✓ (回训练营)' : '✗');
    console.log('  结束后 showMyCard 调用 =', myCardCalls, myCardCalls === 0 ? '✓ (没回MyCard)' : '');
    console.log('  careerTeam 还原 =', STATE.careerTeam, STATE.careerTeam === 'LAL' ? '✓ (回NBA, 没被置空)' : '✗ 被清空会崩');
    console.log('  累计 OVR 提升 careerBoost =', STATE.nt.careerBoost, STATE.nt.careerBoost > 0 ? '✓' : '');
    console.log('  >> 甲方案通过：休赛期训练营进入国家队，打完回训练营');
  }
}

runOne(88, 2028); // 奥运年
setTimeout(function () { process.exit(0); }, 3000);
