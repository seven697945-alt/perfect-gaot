// Headless test for CBA season flow - extract sim functions from main HTML and test full flow
const fs = require('fs');
const path = require('path');

const repoRoot = 'C:\\Users\\seven\\WorkBuddy\\2026-08-22-12-02-37';
const html = fs.readFileSync(path.join(repoRoot, 'nba-perfect-player.html'), 'utf8');
const cbaJs = fs.readFileSync(path.join(repoRoot, 'assets/js/cba-season.js'), 'utf8');
const script01 = fs.readFileSync(path.join(repoRoot, 'assets/js/hupu/script-01-2678-5hu3djrc-upload-1783494754597-12.js'), 'utf8');
const script05 = fs.readFileSync(path.join(repoRoot, 'assets/js/hupu/script-05-2678-qlg35lrc-upload-1783494754597-24.js'), 'utf8');

// Extract SIM_CONFIG
const simCfgMatch = script05.match(/const SIM_CONFIG = \{[\s\S]+?\n\};/);
if (!simCfgMatch) { console.error('SIM_CONFIG not found'); process.exit(1); }
const simCfgCode = simCfgMatch[0];

// Extract NBA2K_DATA (truncated to 200 lines because file is huge)
const dataMatch = script01.match(/const NBA2K_DATA = \{[\s\S]+?\n\};/);
if (!dataMatch) { console.error('NBA2K_DATA not found'); process.exit(1); }
const dataCode = dataMatch[0];

// Mock browser env
global.window = {};
global.document = {
  getElementById: function (id) { return { innerHTML: '', textContent: '' }; },
  querySelectorAll: function () { return []; },
  createElement: function () { return { style: {}, classList: { add: function(){}, remove: function(){}, toggle: function(){} }, onclick: null, setAttribute: function(){}, appendChild: function(){} }; },
  body: { appendChild: function(){} }
};
global.showScreen = function () {};

// Eval SIM_CONFIG and NBA2K_DATA (replace const with var to make them accessible in this scope)
(0, eval)(simCfgCode.replace(/^const SIM_CONFIG/m, 'var SIM_CONFIG'));
(0, eval)(dataCode.replace(/^const NBA2K_DATA/m, 'var NBA2K_DATA'));
console.log('NBA2K_TEAMS count:', Object.keys(NBA2K_DATA).length);
console.log('First team:', Object.keys(NBA2K_DATA)[0], 'roster size:', NBA2K_DATA[Object.keys(NBA2K_DATA)[0]] && NBA2K_DATA[Object.keys(NBA2K_DATA)[0]].length);

// Set up STATE
global.STATE = {
  mode: 'current',
  position: 'PG',
  finalOVR: 80,
  attrs: { threePT: 80, MID: 78, FIN: 80, DNK: 70, HAN: 82, PAS: 80, PDEF: 78, IDEF: 70, BLK: 60, REB: 65, ATH: 82, STR: 70, CLU: 80 },
  career: { seasonCount: 0, currentAge: 18, flags: {}, honors: [] },
  _teamsVisited: [],
  _lineupCache: {},
  season: { isPlayoffs: false, isUserStarter: true }
};

// Mock functions the sim engine needs
global.getHupuDisplayName = function () { return '测试球员'; };
global.getHupuAvatarUrl = function () { return ''; };
global.getTeamName = function (t) { return t; };
global.getTeamLogo = function () { return ''; };
global.getCurrentSeasonLabel = function () { return '2025-26'; };
global.getNextSeasonMods = function () { return { injuryRiskBonus: 0, formVariance: 0, teamChemistry: 0, moraleBonus: 0, mediaPressure: 0, staminaLoad: 0 }; };
global.getCareerProfileEffects = function () { return { lineupBonus: 0, gameOffenseBonus: 0, gameDefenseBonus: 0, gameVarianceBonus: 0 }; };
global.attrCN = function (k) { return k; };

// Set up sim functions extracted from main HTML
function extractFn(src, name) {
  const re = new RegExp('function\\s+' + name + '\\s*\\([\\s\\S]*?\\n  \\}', 'm');
  const m = src.match(re);
  return m ? m[0] : null;
}
function extractFn2(src, name) {
  // Try wider pattern
  const idx = src.indexOf('function ' + name + '(');
  if (idx < 0) return null;
  // Find matching closing brace
  let depth = 0, end = idx, started = false;
  for (let i = idx; i < src.length; i++) {
    const c = src[i];
    if (c === '{') { depth++; started = true; }
    else if (c === '}') { depth--; if (started && depth === 0) { end = i + 1; break; } }
  }
  return src.substring(idx, end);
}

const fns = ['simGaussian', 'splitRegulationScore', 'simulate82StyleMatchup', 'calcTeamLineup', 'calcTeamPowerWithPlayer', 'getCareerTeamGameModifiers', 'getSimulationPowerBaseline', 'allocateIntegerTotal', 'simSkill01', 'getSimPrimaryPosition', 'generateBoxScore', 'canPlayPosition', 'getPlayerPositions', 'getPositionDisplay'];
const extracted = {};
fns.forEach(name => {
  const code = extractFn2(html, name);
  if (code) {
    // Convert "function NAME(...)" to "global.NAME = function (...)"
    const asgn = code.replace(/^function\s+/, 'global.' + name + ' = function ');
    try { (0, eval)(asgn); extracted[name] = true; } catch(e) { console.log('eval fail', name, e.message); }
  } else { console.log('NOT FOUND:', name); }
});
console.log('Extracted:', Object.keys(extracted).join(', '));

// Set NBA2K_TEAMS
global.NBA2K_TEAMS = Object.keys(NBA2K_DATA);

// Now load cba-season.js
console.log('--- Loading cba-season.js ---');
try {
  // cba-season.js attaches to window; replace window.showXXX with global var
  (0, eval)(cbaJs.replace(/window\.(showCBASeason|_cbaPlayRegular|_cbaPlayPlayoff|_cbaFinish)/g, 'global.$1'));
  console.log('CBA module loaded OK');
  console.log('showCBASeason exists:', typeof showCBASeason === 'function');
} catch (e) {
  console.error('FAIL loading cba-season.js:', e.message);
  process.exit(1);
}

// Verify initState via showCBASeason
console.log('--- Calling showCBASeason ---');
try {
  showCBASeason();
  console.log('showCBASeason OK');
  console.log('STATE.cba exists:', !!STATE.cba);
  console.log('STATE.cba.wins:', STATE.cba.wins);
  console.log('STATE.cba.losses:', STATE.cba.losses);
  console.log('STATE.cba.schedule length:', STATE.cba.schedule && STATE.cba.schedule.length);
  console.log('STATE.cba.phase:', STATE.cba.phase);
} catch (e) {
  console.error('FAIL showCBASeason:', e.message);
  console.error(e.stack);
  process.exit(1);
}

// Test playRegularSeason
console.log('--- Calling playRegularSeason ---');
try {
  _cbaPlayRegular();
  console.log('After playRegularSeason:');
  console.log('  wins:', STATE.cba.wins, '(should be a number)');
  console.log('  losses:', STATE.cba.losses, '(should be a number)');
  console.log('  currentGame:', STATE.cba.currentGame);
  console.log('  phase:', STATE.cba.phase, '(should be playoff or done)');
  console.log('  results count:', STATE.cba.results.length);
  console.log('  games:', STATE.cba.stats.games);
  console.log('  points:', STATE.cba.stats.pts);
  if (isNaN(STATE.cba.wins) || isNaN(STATE.cba.losses)) {
    console.error('BUG: wins/losses is NaN!');
    process.exit(1);
  }
  if (STATE.cba.phase === 'regular') {
    console.error('BUG: phase still regular after running all 20 games!');
    process.exit(1);
  }
  console.log('OK: wins/losses numeric, phase advanced');
} catch (e) {
  console.error('FAIL playRegularSeason:', e.message);
  console.error(e.stack);
  process.exit(1);
}

// Test playPlayoffs
console.log('--- Calling playPlayoffs ---');
try {
  _cbaPlayPlayoff();
  console.log('After playPlayoffs:');
  console.log('  phase:', STATE.cba.phase, '(should be done)');
  console.log('  playoffResult:', STATE.cba.playoffResult);
  console.log('  champion:', STATE.cba.champion);
  console.log('  draftStockBonus:', STATE.cba.draftStockBonus);
  if (STATE.cba.phase !== 'done') {
    console.error('BUG: phase not done after playoffs!');
    process.exit(1);
  }
  console.log('OK: season complete');
} catch (e) {
  console.error('FAIL playPlayoffs:', e.message);
  console.error(e.stack);
  process.exit(1);
}

// Test finishCBA
console.log('--- Calling finishCBA ---');
try {
  _cbaFinish();
  console.log('After finishCBA:');
  console.log('  career.flags.cbaDone:', STATE.career.flags.cbaDone);
  console.log('  career.flags.cbaChampion:', STATE.career.flags.cbaChampion);
  console.log('  career.currentAge:', STATE.career.currentAge, '(should be 19)');
  console.log('  career.honors:', STATE.career.honors);
  console.log('  draftPending:', STATE._draftPending);
  if (STATE.career.currentAge !== 19) {
    console.error('BUG: currentAge should be 19');
    process.exit(1);
  }
  if (!STATE.career.flags.cbaDone) {
    console.error('BUG: cbaDone flag not set');
    process.exit(1);
  }
  console.log('OK: finishCBA clean transition to draft');
} catch (e) {
  console.error('FAIL finishCBA:', e.message);
  console.error(e.stack);
  process.exit(1);
}

console.log('=== ALL TESTS PASSED ===');
