// Edge case test - weak player and godlike player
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

global.window = {};
global.document = {
  getElementById: function () { return { innerHTML: '', textContent: '' }; },
  querySelectorAll: function () { return []; },
  createElement: function () { return { style: {}, classList: { add: function(){}, remove: function(){} }, onclick: null, setAttribute: function(){}, appendChild: function(){} }; },
  body: { appendChild: function(){} }
};
global.showScreen = function () {};
global.getHupuDisplayName = function () { return '测试球员'; };
global.getHupuAvatarUrl = function () { return ''; };
global.getTeamName = function (t) { return t; };
global.getTeamLogo = function () { return ''; };
global.getCurrentSeasonLabel = function () { return '2025-26'; };
global.getNextSeasonMods = function () { return { injuryRiskBonus: 0, formVariance: 0, teamChemistry: 0, moraleBonus: 0, mediaPressure: 0, staminaLoad: 0 }; };
global.getCareerProfileEffects = function () { return { lineupBonus: 0, gameOffenseBonus: 0, gameDefenseBonus: 0, gameVarianceBonus: 0 }; };
global.attrCN = function (k) { return k; };
// calcOVR mock: 用 SIM_CONFIG.OVR_WEIGHTS 按位置权重算（贴近真实逻辑）
global.calcOVR = function (attrs, pos) {
  if (!attrs) return 50;
  var weights = (typeof SIM_CONFIG !== 'undefined' && SIM_CONFIG.OVR_WEIGHTS) ? SIM_CONFIG.OVR_WEIGHTS[pos] : null;
  if (!weights) {
    // fallback: simple average
    var sum = 0, n = 0;
    var kf = ['threePT', 'MID', 'FIN', 'DNK', 'HAN', 'PAS', 'PDEF', 'IDEF', 'BLK', 'REB', 'ATH', 'STR', 'CLU'];
    kf.forEach(function (k) { if (typeof attrs[k] === 'number') { sum += attrs[k]; n++; } });
    return n > 0 ? Math.round(sum / n) : 50;
  }
  var total = 0;
  Object.keys(weights).forEach(function (k) {
    total += (attrs[k] || 50) * weights[k];
  });
  return Math.round(total);
};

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

function runOne(ovr, label) {
  console.log('\n========== ' + label + ' (OVR=' + ovr + ') ==========');
  var baseAttrs = { threePT: ovr, MID: ovr, FIN: ovr, DNK: ovr - 10, HAN: ovr, PAS: ovr, PDEF: ovr, IDEF: ovr, BLK: ovr - 10, REB: ovr, ATH: ovr, STR: ovr, CLU: ovr };
  global.STATE = {
    mode: 'current',
    position: 'PG',
    finalOVR: ovr,
    attrs: Object.assign({}, baseAttrs),
    career: { seasonCount: 0, currentAge: 18, flags: {}, honors: [] },
    _teamsVisited: [],
    _lineupCache: {},
    season: { isPlayoffs: false, isUserStarter: true }
  };
  showCBASeason();
  _cbaPlayRegular();
  console.log('  战绩:', STATE.cba.wins + '胜' + STATE.cba.losses + '负 (PPG=' + (STATE.cba.stats.pts / 20).toFixed(1) + ')');
  console.log('  排名 #', require_rank(STATE));
  _cbaPlayPlayoff();
  console.log('  季后赛:', STATE.cba.playoffResult);
  console.log('  冠军:', STATE.cba.champion);
  console.log('  draftStockBonus:', STATE.cba.draftStockBonus);
  // 模拟 finishCBA 之前的 OVR
  var beforeOvr = STATE.finalOVR;
  var beforeAttrsSample = Object.assign({}, STATE.attrs);
  // 调用 _cbaFinish 看效果（注意：showDraftStory 是空 mock，但 applyCBAAttributeBonus 会执行）
  try { _cbaFinish(); } catch (e) {}
  var afterOvr = STATE.finalOVR;
  var attrBonus = STATE.cba.attrBonus || 0;
  console.log('  OVR变化:', beforeOvr, '→', afterOvr, '(' + (afterOvr - beforeOvr >= 0 ? '+' : '') + (afterOvr - beforeOvr) + ')');
  console.log('  属性加成 (attrBonus):', attrBonus, STATE.cba.attrBonusLabel || '');
  console.log('  荣誉:', STATE.career.honors);
  // 验证属性确实加了
  var keys = ['threePT', 'MID', 'FIN', 'DNK', 'HAN', 'PAS', 'PDEF', 'IDEF', 'BLK', 'REB', 'ATH', 'STR', 'CLU'];
  var allAdded = keys.every(function (k) { return STATE.attrs[k] === beforeAttrsSample[k] + attrBonus; });
  console.log('  13维属性全部+', attrBonus, ':', allAdded ? '✓' : '✗');
  if (attrBonus === 0 && (STATE.cba.champion || (STATE.cba.playoffResult && STATE.cba.playoffResult !== 'missed'))) {
    console.error('  BUG: 应该给属性加成但没给！');
  }
}

function require_rank(state) {
  // 简单计算广东排名
  const wins = state.cba.wins;
  // 假设其他队平均胜率50%
  return 12 - Math.floor(wins / 2);  // 简略估算
}

runOne(50, '弱 OVR=50');
runOne(60, '弱 OVR=60');
runOne(80, '中 OVR=80');
runOne(95, '强 OVR=95');
