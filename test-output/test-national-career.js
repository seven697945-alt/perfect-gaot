// National team full flow + retirement summary test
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
  createElement: function () { return { style: {}, classList: { add: function(){}, remove: function(){} }, onclick: null, setAttribute: function(){}, appendChild: function(){} }; },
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
  if (!weights) { var sum = 0, n = 0; var kf = ['threePT','MID','FIN','DNK','HAN','PAS','PDEF','IDEF','BLK','REB','ATH','STR','CLU']; kf.forEach(function (k) { if (typeof attrs[k] === 'number') { sum += attrs[k]; n++; } }); return n > 0 ? Math.round(sum / n) : 50; }
  var total = 0; Object.keys(weights).forEach(function (k) { total += (attrs[k] || 50) * weights[k]; }); return Math.round(total);
};
global.addProfileDelta = function (key, amount) { console.log('  [addProfileDelta]', key, amount); };
global.STATE = { nt: { careerBoost: 0, events: [] } };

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
const fns = ['simGaussian','splitRegulationScore','simulate82StyleMatchup','calcTeamLineup','calcTeamPowerWithPlayer','getCareerTeamGameModifiers','getSimulationPowerBaseline','allocateIntegerTotal','simSkill01','getSimPrimaryPosition','generateBoxScore','canPlayPosition','getPlayerPositions','getPositionDisplay'];
fns.forEach(name => { const code = extractFn2(html, name); if (code) (0, eval)(code.replace(/^function\s+/, 'global.' + name + ' = function ')); });
global.NBA2K_TEAMS = Object.keys(NBA2K_DATA);

(0, eval)(cbaJs.replace(/window\.(showCBASeason|_cbaPlayRegular|_cbaPlayPlayoff|_cbaFinish)/g, 'global.$1'));
(0, eval)(ntJs.replace(/window\.(showNationalTeam)/g, 'global.$1'));

// 模拟多次国家队赛事（保留累计 boost）
var accState = {
  mode: 'current', position: 'PG', finalOVR: 90, attrs: { threePT: 90, MID: 90, FIN: 90, DNK: 80, HAN: 90, PAS: 90, PDEF: 90, IDEF: 90, BLK: 80, REB: 90, ATH: 90, STR: 90, CLU: 90 },
  career: { seasonCount: 1, currentAge: 21, flags: {}, honors: [], seasons: [{year:2025}], currentTeam: 'LAL' },
  _teamsVisited: [], _lineupCache: {}, season: { isPlayoffs: false, isUserStarter: true },
  nt: { careerBoost: 0, events: [] }
};

function runOneNT(year, result) {
  console.log('\n========== 国家队 year=' + year + ', forced=' + result + ' ==========');
  global.STATE = accState;  // 保留累计 state
  // 选 3 个名宿
  showNationalTeam(year);
  STATE.nt.selectedLegends = [0, 1, 4];  // 姚明/易建联/胡卫东
  STATE.nt.phase = 'ready';
  // 手动模拟
  var t = STATE.nt.tournament;
  // 构造 NT_CHN（带 boost）
  var chnId = 'NT_CHN';
  var team = [];
  var boost = STATE.nt.careerBoost || 0;
  team.push({ name: '测试球员', cname: '测试球员', pos: 'PG', ovr: 90, _lineupOvr: 90, threePT: 90, MID: 90, FIN: 90, DNK: 80, HAN: 90, PAS: 90, PDEF: 90, IDEF: 90, BLK: 80, REB: 90, ATH: 90, STR: 90, CLU: 90, _isUser: true });
  [
    { name: '姚明', pos: 'C', ovr: 94, attrs: { threePT: 30, MID: 55, FIN: 92, DNK: 88, HAN: 72, PAS: 60, PDEF: 48, IDEF: 96, BLK: 95, REB: 97, ATH: 52, STR: 95, CLU: 75 } },
    { name: '易建联', pos: 'PF', ovr: 88, attrs: { threePT: 65, MID: 75, FIN: 85, DNK: 82, HAN: 65, PAS: 58, PDEF: 70, IDEF: 85, BLK: 78, REB: 88, ATH: 78, STR: 82, CLU: 75 } },
    { name: '胡卫东', pos: 'SG', ovr: 86, attrs: { threePT: 88, MID: 82, FIN: 85, DNK: 85, HAN: 82, PAS: 78, PDEF: 70, IDEF: 50, BLK: 45, REB: 65, ATH: 88, STR: 75, CLU: 82 } }
  ].forEach(function (l) {
    var boostedOvr = Math.min(99, l.ovr + boost);
    team.push({ name: l.name, cname: l.name, pos: l.pos, ovr: boostedOvr, _lineupOvr: boostedOvr, threePT: l.attrs.threePT, MID: l.attrs.MID, FIN: l.attrs.FIN, DNK: l.attrs.DNK, HAN: l.attrs.HAN, PAS: l.attrs.PAS, PDEF: l.attrs.PDEF, IDEF: l.attrs.IDEF, BLK: l.attrs.BLK, REB: l.attrs.REB, ATH: l.attrs.ATH, STR: l.attrs.STR, CLU: l.attrs.CLU });
  });
  while (team.length < 11) {
    var pos = ['PG','SG','SF','PF','C'][(team.length - 1) % 5];
    team.push({ name: '替补' + team.length, cname: '替补' + team.length, pos: pos, ovr: 65 + boost, _lineupOvr: 65 + boost, threePT: 60, MID: 60, FIN: 60, DNK: 60, HAN: 60, PAS: 60, PDEF: 60, IDEF: 60, BLK: 60, REB: 60, ATH: 60, STR: 60, CLU: 60 });
  }
  NBA2K_DATA[chnId] = team;
  STATE.careerTeam = chnId;
  STATE._lineupCache = {};
  console.log('  boost=' + boost + ' | 姚明 OVR=' + team[1].ovr + ' | 替补 OVR=' + team[4].ovr);
  var sim1 = simulate82StyleMatchup('NT_CHN', t.pool[0], { includeBoxScore: false });
  console.log('  半决赛 vs', t.pool[0], ':', sim1.won ? '胜' : '负', sim1.scoreA + '-' + sim1.scoreB);
  var medal = result === 'champion' ? 'gold' : (result === 'finalist' ? 'silver' : 'bronze');
  var boostAdd = medal === 'gold' ? 3 : (medal === 'silver' ? 2 : 1);
  STATE.nt.careerBoost = (STATE.nt.careerBoost || 0) + boostAdd;
  STATE.nt.events = STATE.nt.events || [];
  STATE.nt.events.push({ year: year, tournament: t.name, medal: medal, boost: boostAdd });
  console.log('  → medal=' + medal + ', boost+' + boostAdd + ', 累计 careerBoost=' + STATE.nt.careerBoost);
  accState = STATE;  // 同步
}

// 跑 4 次，模拟 4 年职业生涯
runOneNT(2026, 'semifinal');  // 第 1 次 4 强 +1
runOneNT(2027, 'finalist');   // 第 2 次 亚军 +2
runOneNT(2028, 'champion');   // 第 3 次 冠军 +3
runOneNT(2029, 'semifinal');  // 第 4 次 4 强 +1

console.log('\n========== 退役汇总模拟 ==========');
console.log('STATE.nt.events:', JSON.stringify(STATE.nt.events, null, 2));
console.log('STATE.nt.careerBoost:', STATE.nt.careerBoost);
// 模拟退役汇总 body
var ntEvents = STATE.nt.events;
var ntGolds = ntEvents.filter(function (e) { return e.medal === 'gold'; }).length;
var ntSilvers = ntEvents.filter(function (e) { return e.medal === 'silver'; }).length;
var ntBronzes = ntEvents.filter(function (e) { return e.medal === 'bronze'; }).length;
var ntBoost = STATE.nt.careerBoost || 0;
var summary = '🌏 国家队生涯：' + ntEvents.length + '次参赛，' + ntGolds + '金' + ntSilvers + '银' + ntBronzes + '铜，OVR 提升 +' + ntBoost;
console.log('退役 body 追加段:', summary);
