// National team test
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

global.window = {};
global.document = {
  getElementById: function () { return { innerHTML: '', textContent: '', addEventListener: function(){} }; },
  querySelectorAll: function () { return []; },
  createElement: function () { return { style: {}, classList: { add: function(){}, remove: function(){}, toggle: function(){} }, onclick: null, setAttribute: function(){}, appendChild: function(){} }; },
  body: { appendChild: function(){} }
};
global.showScreen = function () {};
global.showMyCard = function () { console.log('  [showMyCard called]'); };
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
  if (!weights) { var sum = 0, n = 0; var kf = ['threePT', 'MID', 'FIN', 'DNK', 'HAN', 'PAS', 'PDEF', 'IDEF', 'BLK', 'REB', 'ATH', 'STR', 'CLU']; kf.forEach(function (k) { if (typeof attrs[k] === 'number') { sum += attrs[k]; n++; } }); return n > 0 ? Math.round(sum / n) : 50; }
  var total = 0;
  Object.keys(weights).forEach(function (k) { total += (attrs[k] || 50) * weights[k]; });
  return Math.round(total);
};
global.addProfileDelta = function (key, amount) { console.log('  [addProfileDelta]', key, amount); };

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
(0, eval)(ntJs.replace(/window\.(showNationalTeam)/g, 'global.$1'));

function runOne(ovr, year) {
  console.log('\n========== 国家队测试 (OVR=' + ovr + ', year=' + year + ') ==========');
  var baseAttrs = { threePT: ovr, MID: ovr, FIN: ovr, DNK: ovr - 10, HAN: ovr, PAS: ovr, PDEF: ovr, IDEF: ovr, BLK: ovr - 10, REB: ovr, ATH: ovr, STR: ovr, CLU: ovr };
  global.STATE = {
    mode: 'current', position: 'PG', finalOVR: ovr, attrs: baseAttrs,
    career: { seasonCount: 1, currentAge: 20, flags: {}, honors: [], seasons: [{year:2025}], currentTeam: 'LAL' },
    _teamsVisited: [], _lineupCache: {}, season: { isPlayoffs: false, isUserStarter: true }
  };
  showNationalTeam(year);
  console.log('  初始 phase:', STATE.nt.phase, '/ 赛事:', STATE.nt.tournament.name);
  // 选 3 个名宿
  STATE.nt.selectedLegends = [0, 1, 4];  // 姚明/易建联/胡卫东
  // 调试：构造并打印 NT_CHN roster
  var debugRoster = NBA2K_DATA['NT_CHN'];
  console.log('  NT_CHN roster size:', debugRoster ? debugRoster.length : 'undefined');
  if (debugRoster) debugRoster.forEach(function (p) { console.log('    -', p.cname, p.pos, 'OVR', p.ovr, p._isUser ? '(USER)' : ''); });
  // 完整流程：手动构造 NT_CHN（用 LEGENDS） + 模拟
  var t = STATE.nt.tournament;
  // 用 buildChinaTeam 的逻辑手动构造（暴露出来太麻烦，直接 inline）
  var CHINA_LEGENDS_LIST = [
    { name: '姚明', pos: 'C',  ovr: 94, attrs: { threePT: 30, MID: 55, FIN: 92, DNK: 88, HAN: 72, PAS: 60, PDEF: 48, IDEF: 96, BLK: 95, REB: 97, ATH: 52, STR: 95, CLU: 75 } },
    { name: '易建联', pos: 'PF', ovr: 88, attrs: { threePT: 65, MID: 75, FIN: 85, DNK: 82, HAN: 65, PAS: 58, PDEF: 70, IDEF: 85, BLK: 78, REB: 88, ATH: 78, STR: 82, CLU: 75 } },
    { name: '胡卫东', pos: 'SG', ovr: 86, attrs: { threePT: 88, MID: 82, FIN: 85, DNK: 85, HAN: 82, PAS: 78, PDEF: 70, IDEF: 50, BLK: 45, REB: 65, ATH: 88, STR: 75, CLU: 82 } }
  ];
  var team = [{
    name: '测试球员', cname: '测试球员', pos: 'PG', ovr: ovr, _lineupOvr: ovr,
    threePT: ovr, MID: ovr, FIN: ovr, DNK: ovr - 10, HAN: ovr, PAS: ovr, PDEF: ovr, IDEF: ovr, BLK: ovr - 10, REB: ovr, ATH: ovr, STR: ovr, CLU: ovr,
    _isUser: true
  }];
  CHINA_LEGENDS_LIST.forEach(function (l) {
    team.push({ name: l.name, cname: l.name, pos: l.pos, ovr: l.ovr, _lineupOvr: l.ovr,
      threePT: l.attrs.threePT, MID: l.attrs.MID, FIN: l.attrs.FIN, DNK: l.attrs.DNK,
      HAN: l.attrs.HAN, PAS: l.attrs.PAS, PDEF: l.attrs.PDEF, IDEF: l.attrs.IDEF,
      BLK: l.attrs.BLK, REB: l.attrs.REB, ATH: l.attrs.ATH, STR: l.attrs.STR, CLU: l.attrs.CLU
    });
  });
  while (team.length < 11) {
    var pos = ['PG','SG','SF','PF','C'][(team.length - 1) % 5];
    team.push({ name: '替补' + team.length, cname: '替补' + team.length, pos: pos, ovr: 65, _lineupOvr: 65,
      threePT: 60, MID: 60, FIN: 60, DNK: 60, HAN: 60, PAS: 60, PDEF: 60, IDEF: 60, BLK: 60, REB: 60, ATH: 60, STR: 60, CLU: 60 });
  }
  NBA2K_DATA['NT_CHN'] = team;
  STATE.careerTeam = 'NT_CHN';
  STATE._lineupCache = {};
  console.log('  NT_CHN roster size:', team.length);
  team.forEach(function (p) { console.log('    -', p.cname, p.pos, 'OVR', p.ovr, p._isUser ? '(USER)' : ''); });

  var t1 = simulate82StyleMatchup('NT_CHN', t.pool[0], { includeBoxScore: false });
  console.log('  半决赛 vs', t.pool[0], '（基础 OVR=' + STATE.finalOVR + '）:', t1.won ? '胜' : '负', t1.scoreA + '-' + t1.scoreB);
  if (t1.won) {
    var t2 = simulate82StyleMatchup('NT_CHN', t.pool[1], { includeBoxScore: false });
    console.log('  决赛 vs', t.pool[1], ':', t2.won ? '胜' : '负', t2.scoreA + '-' + t2.scoreB);
  }
}

runOne(80, 2028);
runOne(95, 2027);
runOne(60, 2026);
