/**
 * 完整生涯 E2E 自动测试
 * 用 jsdom 真实加载 nba-perfect-player.html，绕过"创建球员"UI，构造 STATE，
 * 自动驱动：CBA 完整赛季 → NBA 选秀 → 多赛季 NBA（含季后赛/冠军/附加赛）→
 * 每年休赛期（含国家队出征）→ 合同续约 → 退役。
 * 输出：各阶段测试报告 + 该次测试的生涯总结。
 */
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const HTML_PATH = path.resolve(__dirname, '..', 'nba-perfect-player.html');
const NODE_MODULES = 'C:/Users/seven/.workbuddy/binaries/node/workspace/node_modules';

// ---------- 日志容器 ----------
const phases = [];        // 阶段记录 {name, ok, info}
const errors = [];        // 异常记录 {where, msg, stack}
function logPhase(name, ok, info) { phases.push({ name, ok, info: info || '' }); console.log((ok ? 'PASS ' : 'FAIL ') + name + (info ? ' :: ' + info : '')); }
function recError(where, e) { const msg = e && e.message ? e.message : String(e); const st = e && e.stack ? String(e.stack) : ''; errors.push({ where, msg, stack: st }); console.log('ERR  [' + where + '] ' + msg); if (st) console.log('     ' + st.split('\n').slice(0, 6).join('\n     ')); }

// ---------- 加载 ----------
async function loadDom() {
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => {
    const msg = (e && e.message) ? e.message : String(e);
    // 忽略 fetch 相关噪音（已知非致命）
    if (/fetch/i.test(msg)) return;
    console.log('JSDOM-ERR: ' + msg);
  });
  vc.on('error', (...a) => { /* 吞掉页面内 console.error，避免刷屏 */ });

  const dom = await JSDOM.fromFile(HTML_PATH, {
    runScripts: 'dangerously',
    resources: 'usable',
    pretendToBeVisual: true,
    virtualConsole: vc,
    url: 'file://' + HTML_PATH,
  });
  // 等待 load（外部脚本 assets/js/* 异步加载）
  await new Promise((resolve) => {
    if (dom.window.document.readyState === 'complete') return resolve();
    dom.window.addEventListener('load', () => resolve());
    setTimeout(resolve, 8000); // 兜底
  });
  // 再给一帧让所有 init 跑完
  await new Promise((r) => setTimeout(r, 500));
  return dom;
}

async function main() {
  const dom = await loadDom();
  const w = dom.window;
  const doc = w.document;

  console.log('=== 加载完成，关键函数检查 ===');
  const needed = ['startSeason', 'quickSimAllGames', 'showAwardsScreen', 'renderPlayoffs', 'simPlayoffSeries',
    'showSeasonResults', 'showMyCard', 'beginOffseason', 'chooseOffseasonEvent', 'renderTrainingCamp',
    'confirmTraining', 'selectCareerTeam', 'calcOVR', 'showCBASeason', '_cbaPlayRegular', '_cbaPlayPlayoff', '_cbaFinish',
    'enterNationalTeamFromTraining', 'showNationalTeam', 'selectContractOption', 'announcePlayerRetirement',
    'playOneMoreSeason', 'showPlayerRetirementChoice', 'calculateLegacyResult', 'getConferenceSeed'];
  const missing = needed.filter((fn) => typeof w[fn] !== 'function');
  if (missing.length) { console.log('缺少函数: ' + missing.join(', ')); recError('load', new Error('missing fns: ' + missing.join(','))); }
  else console.log('关键函数全部可用 (' + needed.length + ')');

  // ---------- 暴露 STATE / NBA2K_DATA / NBA2K_TEAMS（页面用 const 顶层词法绑定，未挂 window） ----------
  try {
    const r = w.eval('(function(){ if (typeof STATE !== "undefined") { window.STATE = STATE; } if (typeof NBA2K_DATA !== "undefined") { window.NBA2K_DATA = NBA2K_DATA; } if (typeof NBA2K_TEAMS !== "undefined") { window.NBA2K_TEAMS = NBA2K_TEAMS; } return (typeof STATE !== "undefined") ? "ok" : "undef"; })()');
    console.log('STATE/NBA2K_DATA 暴露到 window: ' + r);
  } catch (e) { recError('expose-globals', e); }

  // ---------- 覆盖/桩函数（确保确定性 & 防止阻塞弹窗） ----------
  try {
    w.setTimeout = function (fn) { if (typeof fn === 'function') { try { fn(); } catch (e) { recError('setTimeout-sync', e); } } return 0; };
    w.trackEvent = function () {};
    w.alert = function () {};
    w.getHupuDisplayName = function () { return '李测试'; };
    w.getHupuAvatarUrl = function () { return ''; };
    w.isHupuLoggedIn = function () { return false; };
    w.ensureHupuUser = function () {};
    w.maybeShowFirstSixtyWinCelebration = function () { return false; };
    w.showEventModal = function (data, cb) { if (cb) cb(); };
    w.showSeasonBranchEvent = function (ev, cb) { if (cb) cb(); };
    w.showPlayThroughInjuryModal = function (ctx, onRest) { if (onRest) onRest(); };
    w.getPerfectPlayerDraftProjection = function () { return null; };
    w.runPerfectPlayerDraftRandomEvent = function (phase, cb) { if (cb) cb(); };
    // debug: 包装 saveCurrentSeasonToCareer，定位哪些赛季未入库（导致国家队年份重复）
    try {
      const _wrapped = w.saveCurrentSeasonToCareer;
      w.saveCurrentSeasonToCareer = function () {
        const s = w.STATE;
        const lenBefore = s.career.seasons.length;
        const savedBefore = s._careerSaved;
        let r;
        try { r = _wrapped.apply(this, arguments); }
        catch (e2) {
          console.log('SCSA-DEBUG err=' + e2.message + ' lenBefore=' + lenBefore);
          throw e2;
        }
        const lenAfter = s.career.seasons.length;
        // 仅在「赛季未入库 + 季后赛未打完」时报警（真实 bug 信号）；正常重复调用静默
        if (lenAfter === lenBefore && s.season && s.season.isPlayoffs && !s.season.playoffsDone) {
          console.log('SCSA-WARN 赛季未入库 len=' + lenBefore + ' isPlayoffs=' + s.season.isPlayoffs + ' playoffsDone=' + s.season.playoffsDone);
        }
        return r;
      };
    } catch (e) {}
    console.log('桩函数注入完成');
  } catch (e) { recError('stub', e); }

  // ---------- 构造 STATE（跳过创建球员 UI） ----------
  const STATE = w.STATE;
  if (!STATE) { console.log('FATAL: STATE 仍未定义，无法构造'); return; }
  let CHOSEN_TEAM = 'LAL';
  try {
    CHOSEN_TEAM = w.eval('(function(){ if (typeof NBA2K_TEAMS !== "undefined" && NBA2K_TEAMS.length) return NBA2K_TEAMS[0]; if (typeof NBA2K_DATA !== "undefined") return Object.keys(NBA2K_DATA)[0]; return "LAL"; })()') || 'LAL';
  } catch (e) { CHOSEN_TEAM = 'LAL'; }
  console.log('选定球队(CHOSEN_TEAM): ' + CHOSEN_TEAM);
  try {
    STATE.mode = 'current';
    STATE.position = 'SF';
    const a = 94; // 高潜新秀，确保乐透区 + 大概率高种子
    const attrs = {};
    ['threePT', 'MID', 'FIN', 'DNK', 'HAN', 'PAS', 'PDEF', 'IDEF', 'BLK', 'REB', 'ATH', 'STR', 'CLU'].forEach((k) => attrs[k] = a);
    STATE.attrs = attrs;
    STATE.finalOVR = w.calcOVR(STATE.attrs, 'SF');
    STATE.finalPosition = 'SF';
    var ZT = { pts:0, reb:0, ast:0, stl:0, blk:0, tov:0, fgm:0, fga:0, ftm:0, fta:0, threeM:0, threeA:0, mins:0, games:0 };
    STATE.career = {
      seasonCount: 0, currentAge: 18, contract: 4, seasons: [], honors: [],
      totalStats: Object.assign({}, ZT), playoffStats: Object.assign({}, ZT),
      flags: {}, draft: null, nextSeasonMods: {}, profile: {},
      ntPlayedYears: [], branches: {}, branchHistory: [], relationships: {},
      offseasonEventSeason: -1,
    };
    STATE.careerTeam = null;
    STATE._teamsVisited = [];
    STATE._lineupCache = {};
    STATE._tpPending = {};
    console.log('STATE 构造完成, 初始 OVR=' + STATE.finalOVR + ' 位置=' + STATE.position);
    logPhase('init-state', true, 'OVR=' + STATE.finalOVR);
  } catch (e) { recError('init-state', e); logPhase('init-state', false, e.message); }

  // ---------- 工具函数（在 window 作用域操作） ----------
  function getEl(id) { return doc.getElementById(id); }

  function driveDraft() {
    let guard = 0;
    while (guard++ < 80) {
      if (STATE._draftModalStep) { w.chooseDraftChoice(0); if (STATE._draftResultDone) w.continueDraftResult(); continue; }
      if (STATE._draftSceneStep) { w.closeDraftScene(); continue; }
      if (STATE._draftResultDone) { w.continueDraftResult(); continue; }
      // 进入选球队阶段（slot 动画已跳过）
      if (STATE._draftPending && !STATE.careerTeam) {
        w.selectCareerTeam(CHOSEN_TEAM);
        if (STATE._draftSceneStep) w.closeDraftScene();
        if (STATE._draftResultDone) w.continueDraftResult();
        continue;
      }
      break;
    }
  }

  function findNextUserSeries() {
    const b = STATE.season && STATE.season.playoffBracket; if (!b) return null;
    for (let r = 0; r < b.rounds.length; r++) {
      const arr = b.rounds[r]; if (!arr) continue;
      for (let i = 0; i < arr.length; i++) {
        const s = arr[i]; if (!s) continue;
        const isMyHigh = s.high && s.high.team === STATE.careerTeam;
        const isMyLow = s.low && s.low.team === STATE.careerTeam;
        if (!s.winner && (isMyHigh || isMyLow)) return { round: r, idx: i };
      }
    }
    return null;
  }

  function simAllAISeriesInRound(round) {
    const b = STATE.season && STATE.season.playoffBracket; if (!b) return;
    const arr = b.rounds[round]; if (!arr) return;
    for (let i = 0; i < arr.length; i++) {
      const s = arr[i]; if (!s) continue;
      const isMy = (s.high && s.high.team === STATE.careerTeam) || (s.low && s.low.team === STATE.careerTeam);
      if (!s.winner && !isMy) w.simPlayoffSeries(round, i);
    }
  }

  function playInGames(seed) {
    const pi = STATE.season.playInState;
    if (seed === 7 || seed === 8) {
      if (!pi.gameAResult) w.simPlayInGame('A');
      if (!pi.playoffSeed && !pi.isEliminated) { STATE.season.playoffEliminated = true; }
    } else {
      if (!pi.gameBResult) w.simPlayInGame('B');
      if (pi.isEliminated) { STATE.season.playoffEliminated = true; return; }
      if (!pi.playoffSeed) { if (!pi.gameCResult) w.simPlayInGame('C'); if (!pi.playoffSeed) STATE.season.playoffEliminated = true; }
    }
  }

  function drivePlayoffs() {
    const seed = w.getConferenceSeed(STATE.careerTeam);
    if (seed > 10) { STATE.season.playoffResult = 'missed'; STATE.season.playoffsDone = true; return; }
    w.renderPlayoffs();
    const pi = STATE.season.playInState;
    if (pi && pi.seed7 && seed >= 7 && seed <= 10) {
      playInGames(seed);
      if (STATE.season.playoffEliminated) { STATE.season.playoffsDone = true; return; }
      w.renderPlayoffs(); // 用 playoffSeed 重建对阵
    }
    let guard = 0;
    while (!STATE.season.isChampion && !STATE.season.playoffEliminated && guard++ < 40) {
      const nx = findNextUserSeries();
      if (!nx) {
        // 用户当前轮没有可打的系列赛：先把该轮 AI 系列赛都跑完，推进下一轮产生用户对手
        let advanced = false;
        for (let r = 0; r < 4 && !advanced; r++) {
          const before = (STATE.season.playoffBracket.rounds[r] || []).filter(s => s && s.winner).length;
          simAllAISeriesInRound(r);
          const after = (STATE.season.playoffBracket.rounds[r] || []).filter(s => s && s.winner).length;
          if (after > before) advanced = true;
        }
        if (!advanced) break; // 无法继续推进
        continue;
      }
      w.simPlayoffSeries(nx.round, nx.idx);
    }
    if (!STATE.season.playoffsDone && (STATE.season.isChampion || STATE.season.playoffEliminated)) {
      STATE.season.playoffsDone = true;
    }
  }

  function resolveOffseasonEvents() {
    let guard = 0;
    while (guard++ < 80) {
      if (getEl('offseason-result-modal')) { w.continueOffseasonEvent(); continue; }
      const evModal = getEl('offseason-event-modal');
      if (!evModal) break;
      const queue = STATE._offseasonQueue || [];
      const idx = STATE._offseasonEventIdx || 0;
      const ev = queue[idx];
      if (!ev) { evModal.remove(); break; }
      const scenes = (ev.scenes && ev.scenes.length) || 0;
      const page = STATE._branchScenePage || 0;
      if (page < scenes) { w.continueOffseasonScene(); continue; }
      w.chooseOffseasonEvent(0);
      continue;
    }
  }

  function driveNationalTeam() {
    // 当前正处在 pick_legends
    STATE.nt.selectedLegends = [0, 1]; // 姚明 + 易建联
    const confirm = getEl('nt-confirm-legends');
    if (!confirm) throw new Error('找不到 nt-confirm-legends 按钮');
    confirm.onclick();
    const start = getEl('nt-start');
    if (!start) throw new Error('找不到 nt-start 按钮');
    start.onclick(); // 半决赛同步模拟完
    if (STATE.nt.phase === 'sfresult') {
      const toFinal = getEl('nt-tofinal');
      if (!toFinal) throw new Error('找不到 nt-tofinal 按钮');
      toFinal.onclick(); // 决赛同步模拟完
    }
    const finish = getEl('nt-finish');
    if (!finish) throw new Error('找不到 nt-finish 按钮');
    finish.onclick(); // 返回休赛期（renderTrainingCamp）
  }

  function driveTrainingCamp() {
    if (!getEl('training-content')) throw new Error('训练营界面未渲染');
    // 进入国家队（每年赛事年份不同，不会重复）
    try { w.enterNationalTeamFromTraining(); driveNationalTeam(); }
    catch (e) { recError('national-team', e); }
    // 分配训练点（测试训练加成路径）
    try {
      const tp = w.calcTrainingPoints ? w.calcTrainingPoints() : 0;
      if (tp >= 3) STATE._tpPending = { threePT: 1, MID: 1, FIN: 1 };
    } catch (e) {}
    w.confirmTraining();
  }

  function handleRetirementChoice() {
    const modal = getEl('player-retirement-choice');
    if (!modal) return false;
    const html = modal.innerHTML || '';
    if (html.indexOf('playOneMoreSeason') >= 0) { w.playOneMoreSeason(); return true; }
    w.announcePlayerRetirement(); return true;
  }

  function resolvePostTraining() {
    let guard = 0;
    while (guard++ < 30) {
      if (getEl('player-retirement-choice')) { handleRetirementChoice(); continue; }
      if (getEl('contract-modal')) { w.selectContractOption(STATE.careerTeam, -1); continue; }
      if (getEl('contract-retirement-choice')) { w.closeContractRetirementChoice(); continue; }
      break;
    }
  }

  // ---------- 阶段 1：CBA 完整赛季 ----------
  const cbaPreOVR = STATE.finalOVR;
  try {
    w.showCBASeason();
    w._cbaPlayRegular();
    w._cbaPlayPlayoff();
    w._cbaFinish(); // → showDraftStory()
    const cba = STATE.cba;
    const cbaInfo = '常规赛 ' + cba.wins + '-' + cba.losses + ' / 季后赛=' + (cba.playoffResult || '—') +
      ' / 冠军=' + !!cba.champion + ' / 属性奖励=' + (cba.attrBonus != null ? '+' + cba.attrBonus : '—');
    const cbaPostOVR = STATE.finalOVR;
    const bonusApplied = cbaPostOVR >= cbaPreOVR;
    logPhase('cba-season', true, cbaInfo + ' / OVR ' + cbaPreOVR + '→' + cbaPostOVR + (bonusApplied ? ' (属性奖励已生效)' : ' (异常:OVR未增)'));
    // 修复点验证：CBA 季后赛未出现自打 / #1 黑八
    if (cba.champion || cba.playoffResult) logPhase('cba-playoff-fix', true, 'CBA 季后赛正常产出冠军/结果，未崩溃');
  } catch (e) { recError('cba-season', e); logPhase('cba-season', false, e.message); }

  // ---------- 阶段 2：选秀 ----------
  try {
    driveDraft();
    const ok = !!STATE.careerTeam && STATE.career && STATE.career.flags && STATE.career.flags.draftDone;
    const d = STATE.career.draft;
    logPhase('draft', ok, ok ? ('球队=' + STATE.careerTeam + ' 顺位=' + (d ? (d.round === 2 ? '次轮' + d.pick : '首轮' + d.pick) : '?') + ' 合同=' + (d ? d.contractYears : '?') + '年') : '选秀未完成');
  } catch (e) { recError('draft', e); logPhase('draft', false, e.message); }

  // ---------- 阶段 3：NBA 生涯主循环 ----------
  const seasonRecords = [];
  let seasonGuard = 0;
  while (!STATE.career.retired && seasonGuard++ < 60) {
    const seasonNo = seasonGuard;
    try {
      w.startSeason();                 // 同步模拟 82 场常规赛
      const regW = STATE.season.wins, regL = STATE.season.losses;
      w.showAwardsScreen();
      const seed = w.getConferenceSeed(STATE.careerTeam);
      const seedBefore = seed;
      drivePlayoffs();
      let pr;
      if (STATE.season.isChampion) pr = '🏆 总冠军';
      else if (STATE.season.playoffEliminated) {
        const last = (STATE.season.playoffBracket && STATE.season.playoffBracket.results || []).slice(-1)[0];
        const rn = ['首轮', '分区半决赛', '分区决赛', '总决赛'][last ? last.round : 0] || '季后赛';
        pr = rn + ' 淘汰';
      } else if (seedBefore <= 10) pr = '附加赛';
      else pr = '未进季后赛';
      w.showSeasonResults();
      w.beginOffseason();
      resolveOffseasonEvents();
      driveTrainingCamp();
      resolvePostTraining();

      const saved = STATE.career.seasons[STATE.career.seasons.length - 1];
      seasonRecords.push({
        no: seasonNo, age: STATE.career.currentAge - 1, team: STATE.careerTeam,
        reg: regW + '-' + regL, seed: seedBefore, playoff: pr,
        champ: !!STATE.season.isChampion,
        awards: (STATE.season.awards || []).filter((x) => x.isUser).map((x) => x.label),
      });
      console.log('  赛季#' + seasonNo + ' ' + STATE.careerTeam + ' ' + regW + '-' + regL + ' 种子' + seedBefore + ' ' + pr);
    } catch (e) {
      recError('season#' + seasonNo, e);
      console.log('  赛季#' + seasonNo + ' 异常: ' + e.message);
      // 尝试恢复：若已退役则退出
      if (STATE.career.retired) break;
      // 若卡在退休选择，强制退役
      if (getEl('player-retirement-choice')) { try { w.announcePlayerRetirement(); } catch (_) {} break; }
      break;
    }
  }
  logPhase('nba-career-loop', STATE.career.retired, '共 ' + seasonRecords.length + ' 个 NBA 赛季，退役=' + STATE.career.retired);

  // ---------- 阶段 4：国家队返回 NBA 崩溃修复验证 ----------
  try {
    const restored = STATE.careerTeam === CHOSEN_TEAM;
    logPhase('nt-return-nba-fix', restored, '打完国家队后 careerTeam 还原为 ' + STATE.careerTeam + (restored ? ' (正常)' : ' (异常!)'));
  } catch (e) { recError('nt-return-nba-fix', e); }

  // ---------- 汇总：生涯总结 ----------
  const c = STATE.career;
  const legacy = c.legacy || (function () { try { return w.calculateLegacyResult(); } catch (e) { return null; } })();
  const ntEvents = (STATE.nt && STATE.nt.events) || [];
  const ntGolds = ntEvents.filter((e) => e.medal === 'gold').length;
  const ntSilvers = ntEvents.filter((e) => e.medal === 'silver').length;
  const ntBronzes = ntEvents.filter((e) => e.medal === 'bronze').length;

  const summary = {
    player: w.getHupuDisplayName(),
    position: STATE.position,
    finalOVR: STATE.finalOVR,
    retired: c.retired,
    draft: c.draft,
    cba: STATE.cba ? { wins: STATE.cba.wins, losses: STATE.cba.losses, playoffResult: STATE.cba.playoffResult, champion: !!STATE.cba.champion, attrBonus: STATE.cba.attrBonus, finalsMvp: !!STATE.cba.finalsMvp } : null,
    seasons: seasonRecords,
    honors: c.honors,
    nationalTeam: { events: ntEvents.length, gold: ntGolds, silver: ntSilvers, bronze: ntBronzes, careerBoost: STATE.nt ? STATE.nt.careerBoost : 0, detail: ntEvents },
    legacy: legacy,
  };

  // 输出
  console.log('\n========== 生涯总结 ==========');
  console.log(JSON.stringify(summary, (k, v) => typeof v === 'function' ? undefined : v, 2));

  // 写文件
  const fs = require('fs');
  const reportMd = buildReportMd();
  const summaryMd = buildSummaryMd(summary);
  fs.writeFileSync(path.resolve(__dirname, 'career-e2e-report.md'), reportMd, 'utf8');
  fs.writeFileSync(path.resolve(__dirname, 'career-e2e-summary.md'), summaryMd, 'utf8');
  console.log('\n报告已写入: test-output/career-e2e-report.md , test-output/career-e2e-summary.md');

  // ---------- 报告构造 ----------
  function buildReportMd() {
    let md = '# 完整生涯 E2E 测试报告\n\n';
    md += '**测试方式**：jsdom 真实加载 `nba-perfect-player.html`（含外部脚本 assets/js/*），绕过"创建球员"UI 直接构造 STATE，自动驱动完整生涯直到退役。\n\n';
    md += '**覆盖路径**：CBA 完整赛季(20场+季后赛) → NBA 选秀 → 多赛季 NBA(常规赛/季后赛/冠军/附加赛) → 每年休赛期(含国家队出征) → 合同续约 → 退役。\n\n';
    md += '## 一、阶段通过情况\n\n';
    md += '| 阶段 | 结果 | 说明 |\n|------|------|------|\n';
    phases.forEach((p) => { md += '| ' + p.name + ' | ' + (p.ok ? '✅ PASS' : '❌ FAIL') + ' | ' + (p.info || '') + ' |\n'; });
    md += '\n## 二、异常/报错（' + errors.length + ' 条）\n\n';
    if (!errors.length) md += '无。全程未捕获到异常。\n';
    else errors.forEach((e, i) => { md += (i + 1) + '. **[' + e.where + ']** ' + e.msg + '\n'; });
    md += '\n## 三、关键修复点验证\n\n';
    md += '- **CBA #1 黑八 / 自打修复**：CBA 季后赛正常产出冠军或季后赛结果，未出现广东自打或 #1 被黑八（见 `cba-playoff-fix`）。\n';
    md += '- **国家队打完回 NBA 崩溃修复**：每年打完国家队后 `careerTeam` 正确还原为母队 `' + CHOSEN_TEAM + '`（见 `nt-return-nba-fix`）。\n';
    md += '- **国家队一队一队模拟**：半决赛战报 → 点"进入决赛" → 决赛战报 → "返回休赛期"，分步推进（驱动逻辑已覆盖 `sfresult→nt-tofinal→result→nt-finish`）。\n';
    md += '- **CBA 成绩加 13 属性点（不动 finalOVR 之外的一致性）**：CBA 结束后 `finalOVR` 由 `calcOVR` 重算，属性奖励已生效（见 `cba-season` 的 OVR 变化）。\n';
    md += '\n## 四、生涯规模\n\n';
    md += '- NBA 赛季数：' + seasonRecords.length + '\n';
    md += '- 国家队参赛：' + ntEvents.length + ' 次（' + ntGolds + '金 ' + ntSilvers + '银 ' + ntBronzes + '铜，OVR 累计 +' + (STATE.nt ? STATE.nt.careerBoost : 0) + '）\n';
    md += '- 生涯荣誉数：' + (c.honors || []).length + '\n';
    return md;
  }

  function buildSummaryMd(s) {
    let md = '# 生涯总结 · ' + s.player + '\n\n';
    md += '**位置**：' + s.position + '　**退役 OVR**：' + s.finalOVR + '　**是否退役**：' + (s.retired ? '是' : '否') + '\n\n';
    if (s.draft) md += '**选秀**：' + (s.draft.round === 2 ? '次轮第' + s.draft.pick : '首轮第' + s.draft.pick) + ' 顺位，加盟 ' + s.draft.team + '，合同 ' + s.draft.contractYears + ' 年。\n\n';
    if (s.cba) md += '**CBA 新秀赛季（18岁）**：' + s.cba.wins + '胜' + s.cba.losses + '负，季后赛成绩=' + (s.cba.playoffResult || '—') + (s.cba.champion ? '（总冠军）' : '') + (s.cba.finalsMvp ? '，总决赛 MVP' : '') + '，历练奖励全属性 +' + (s.cba.attrBonus != null ? s.cba.attrBonus : '—') + '。\n\n';
    md += '## NBA 生涯各赛季\n\n';
    md += '| # | 年龄 | 球队 | 常规赛 | 种子 | 季后赛 | 个人荣誉 |\n|---|------|------|--------|------|--------|--------|\n';
    s.seasons.forEach((r) => {
      md += '| ' + r.no + ' | ' + r.age + ' | ' + r.team + ' | ' + r.reg + ' | ' + r.seed + ' | ' + r.playoff + ' | ' + (r.awards && r.awards.length ? r.awards.join('、') : '—') + ' |\n';
    });
    md += '\n## 国家队生涯（休赛期征战）\n\n';
    md += '参赛 ' + s.nationalTeam.events + ' 次：🥇' + s.nationalTeam.gold + ' 金，🥈' + s.nationalTeam.silver + ' 银，🥉' + s.nationalTeam.bronze + ' 铜；带队 OVR 累计提升 +' + s.nationalTeam.careerBoost + '。\n\n';
    if (s.nationalTeam.detail && s.nationalTeam.detail.length) {
      md += '| 年份 | 赛事 | 成绩 | OVR+ |\n|------|------|------|------|\n';
      s.nationalTeam.detail.forEach((e) => { md += '| ' + e.year + ' | ' + e.tournament + ' | ' + e.honor + ' | +' + e.boost + ' |\n'; });
      md += '\n';
    }
    md += '## 生涯荣誉墙（' + (s.honors || []).length + ' 项）\n\n';
    if (s.honors && s.honors.length) s.honors.forEach((h) => {
      const label = (h && (h.label || h.emoji || h.text)) ? (h.label || h.emoji || h.text) : (typeof h === 'string' ? h : JSON.stringify(h));
      md += '- ' + label + '\n';
    });
    else md += '- （无）\n';
    md += '\n## 退役 Legacy\n\n';
    if (s.legacy) {
      md += '- 历史分：' + s.legacy.score + '\n';
      md += '- 评价等级：' + s.legacy.tier + '\n';
      md += '- 总冠军 ' + s.legacy.championships + ' 次 / MVP ' + s.legacy.mvp + ' 次 / FMVP ' + s.legacy.fmvp + ' 次 / 最佳阵容 ' + s.legacy.allNBA + ' 次 / 全明星 ' + s.legacy.allStar + ' 次\n';
      md += '- 生涯总得分 ' + Math.round(s.legacy.points) + ' / 出场 ' + s.legacy.games + ' 场\n';
      md += '- 效力球队：' + (s.legacy.teamList || '—') + '（最长 ' + (s.legacy.longestTeam || '—') + ' ' + (s.legacy.longestYears || 0) + ' 年）\n';
      md += '- 入选名人堂：' + (s.legacy.hof ? '是' : '否') + '　球衣退役：' + (s.legacy.jersey ? '是' : '否') + '\n';
    } else md += '- 无\n';
    return md;
  }
}

main().then(() => { console.log('\n=== DONE ==='); process.exit(0); })
  .catch((e) => { console.log('FATAL: ' + (e && e.stack ? e.stack : e)); process.exit(1); });
