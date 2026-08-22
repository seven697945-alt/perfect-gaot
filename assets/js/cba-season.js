/**
 * CBA 赛季模块 — 18岁广东队新秀赛季
 * 完整流程：20场常规赛（快速模拟+关键场box score）→ 排名 → 季后赛BO5 → 冠军
 * 复用主文件 simulate82StyleMatchup / calcTeamLineup / generateBoxScore
 */
(function () {
  'use strict';

  // 12 支 CBA 球队
  var CBA_TEAM_INFO = {
    'CBA_GD': { cn: '广东华南虎',   abbr: 'GD', tier: 'strong' },
    'CBA_LN': { cn: '辽宁飞豹',     abbr: 'LN', tier: 'strong' },
    'CBA_XJ': { cn: '新疆飞虎',     abbr: 'XJ', tier: 'strong' },
    'CBA_ZJ': { cn: '浙江猛狮',     abbr: 'ZJ', tier: 'strong' },
    'CBA_SZ': { cn: '深圳马可波罗', abbr: 'SZ', tier: 'medium' },
    'CBA_BJ': { cn: '北京首钢',     abbr: 'BJ', tier: 'medium' },
    'CBA_SH': { cn: '上海久事',     abbr: 'SH', tier: 'medium' },
    'CBA_SD': { cn: '山东高速',     abbr: 'SD', tier: 'medium' },
    'CBA_GX': { cn: '浙江广厦',     abbr: 'GX', tier: 'medium' },
    'CBA_JL': { cn: '吉林东北虎',   abbr: 'JL', tier: 'weak' },
    'CBA_FJ': { cn: '福建豹发力',   abbr: 'FJ', tier: 'weak' },
    'CBA_TJ': { cn: '天津先行者',   abbr: 'TJ', tier: 'weak' }
  };
  var ALL_CBA_TEAMS = Object.keys(CBA_TEAM_INFO);

  function genPlayer(cnName, pos, ovr, attrOverrides) {
    var base = Math.round(ovr);
    var a = {
      threePT: base - 5, MID: base - 2, FIN: base,     DNK: base - 8,
      HAN:     base - 3, PAS: base - 4, PDEF: base - 3, IDEF: base - 2,
      BLK:     base - 8, REB: base - 6, ATH: base - 2, STR: base - 5, CLU: base - 4
    };
    if (attrOverrides) for (var k in attrOverrides) a[k] = attrOverrides[k];
    for (var k2 in a) a[k2] = Math.max(35, Math.min(82, a[k2]));
    return {
      name: cnName, cname: cnName, pos: pos, ovr: base,
      threePT: a.threePT, MID: a.MID, FIN: a.FIN, DNK: a.DNK,
      HAN: a.HAN, PAS: a.PAS, PDEF: a.PDEF, IDEF: a.IDEF,
      BLK: a.BLK, REB: a.REB, ATH: a.ATH, STR: a.STR, CLU: a.CLU
    };
  }

  var POS_PREFIX = { PG: '控卫', SG: '分卫', SF: '小前', PF: '大前', C: '中锋' };

  function genTeamRoster(teamAbbr, tier) {
    var tierCfg = {
      // OVR 整体 +6 提升，让 CBA 比赛对抗更合理（避免 OVR 50 玩家轻松 80% 胜率）
      strong: { starterOvr: [76, 74, 72, 70, 68], benchOvr: [66, 64, 62, 60, 58] },
      medium: { starterOvr: [72, 70, 68, 66, 64], benchOvr: [62, 60, 58, 56, 54] },
      weak:   { starterOvr: [68, 66, 64, 62, 60], benchOvr: [58, 56, 54, 52, 50] }
    };
    var cfg = tierCfg[tier] || tierCfg.medium;
    var positions = ['PG', 'SG', 'SF', 'PF', 'C'];
    var roster = [];
    positions.forEach(function (pos, i) {
      var ovr = cfg.starterOvr[i];
      var overrides = null;
      if (pos === 'C')  overrides = { REB: ovr + 5, BLK: ovr + 2, IDEF: ovr + 2, FIN: ovr + 2, STR: ovr + 3, threePT: ovr - 15 };
      if (pos === 'PG') overrides = { PAS: ovr + 5, HAN: ovr + 3, threePT: ovr + 2, STR: ovr - 6, REB: ovr - 8, BLK: ovr - 10 };
      if (pos === 'SG') overrides = { threePT: ovr + 4, MID: ovr + 2, STR: ovr - 4, REB: ovr - 4 };
      if (pos === 'SF') overrides = { ATH: ovr + 2, threePT: ovr + 1, PDEF: ovr + 1 };
      if (pos === 'PF') overrides = { REB: ovr + 3, IDEF: ovr + 2, STR: ovr + 2, threePT: ovr - 6, HAN: ovr - 4 };
      roster.push(genPlayer(teamAbbr + POS_PREFIX[pos] + (i + 1), pos, ovr, overrides));
    });
    positions.forEach(function (pos, i) {
      roster.push(genPlayer(teamAbbr + POS_PREFIX[pos] + '替' + (i + 1), pos, cfg.benchOvr[i]));
    });
    return roster;
  }

  function injectCBATeams() {
    if (typeof NBA2K_DATA === 'undefined') return false;
    ALL_CBA_TEAMS.forEach(function (teamId) {
      var info = CBA_TEAM_INFO[teamId];
      if (!NBA2K_DATA[teamId]) NBA2K_DATA[teamId] = genTeamRoster(info.abbr, info.tier);
    });
    return true;
  }

  function buildSchedule() {
    var opponents = ALL_CBA_TEAMS.filter(function (t) { return t !== 'CBA_GD'; });
    var full = [];
    opponents.forEach(function (opp) {
      full.push({ opp: opp, home: true });
      full.push({ opp: opp, home: false });
    });
    for (var i = full.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = full[i]; full[i] = full[j]; full[j] = tmp;
    }
    return full.slice(0, 20);
  }

  function isKeyGame(opp) {
    var info = CBA_TEAM_INFO[opp];
    return info && (info.tier === 'strong' || opp === 'CBA_ZJ');
  }

  function initState() {
    STATE.cba = {
      phase: 'regular',
      schedule: buildSchedule(),
      currentGame: 0,
      wins: 0,
      losses: 0,
      stats: { pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, tov: 0,
               fgm: 0, fga: 0, threeM: 0, threeA: 0, games: 0, mins: 0 },
      results: [],
      bestGame: null,
      playoffBracket: null,
      playoffResult: null,
      champion: false,
      finalsMvp: false,
      draftStockBonus: 0
    };
  }

  function computeStandings() {
    var standings = {};
    ALL_CBA_TEAMS.forEach(function (t) {
      standings[t] = { team: t, cn: CBA_TEAM_INFO[t].cn, wins: 0, losses: 0, gb: 0 };
    });
    STATE.cba.results.forEach(function (r) {
      if (r.won) { standings['CBA_GD'].wins++; standings[r.opp].losses++; }
      else { standings['CBA_GD'].losses++; standings[r.opp].wins++; }
    });
    var sorted = Object.values(standings).sort(function (a, b) {
      if (b.wins !== a.wins) return b.wins - a.wins;
      return a.losses - b.losses;
    });
    var topWins = sorted[0].wins, topLosses = sorted[0].losses;
    sorted.forEach(function (s) { s.gb = ((topWins - s.wins) + (s.losses - topLosses)) / 2; });
    return sorted;
  }

  function simulateOneGame(oppTeam, isHome, seedBonus) {
    STATE.careerTeam = 'CBA_GD';
    STATE._lineupCache = {};
    var result = simulate82StyleMatchup('CBA_GD', oppTeam, { teamAHome: isHome, includeBoxScore: true, seedBonus: seedBonus || 0 });
    var userStats = null;
    if (result.boxScore && result.boxScore['CBA_GD']) {
      for (var i = 0; i < result.boxScore['CBA_GD'].length; i++) {
        if (result.boxScore['CBA_GD'][i].isUser) { userStats = result.boxScore['CBA_GD'][i]; break; }
      }
    }
    return { result: result, userStats: userStats };
  }

  function accumulateGame(oppTeam, isHome, result, userStats) {
    var cba = STATE.cba;
    cba.stats.games++;
    if (result.won) cba.wins++; else cba.losses++;
    if (userStats) {
      cba.stats.pts += userStats.pts || 0;
      cba.stats.reb += userStats.reb || 0;
      cba.stats.ast += userStats.ast || 0;
      cba.stats.stl += userStats.stl || 0;
      cba.stats.blk += userStats.blk || 0;
      cba.stats.tov += userStats.tov || 0;
      cba.stats.fgm += userStats.fgm || 0;
      cba.stats.fga += userStats.fga || 0;
      cba.stats.threeM += userStats.threeM || 0;
      cba.stats.threeA += userStats.threeA || 0;
      cba.stats.mins += userStats.mins || 0;
      if (!cba.bestGame || userStats.pts > cba.bestGame.pts) cba.bestGame = { pts: userStats.pts, gameIdx: cba.stats.games - 1 };
    }
    cba.results.push({
      opp: oppTeam, oppCn: CBA_TEAM_INFO[oppTeam].cn,
      home: isHome, won: result.won, scoreA: result.scoreA, scoreB: result.scoreB,
      userStats: userStats, keyEvents: result.keyEvents || []
    });
  }

  function accumulatePlayoffGame(userStats) {
    var cba = STATE.cba;
    cba.stats.games++;
    if (userStats) {
      cba.stats.pts += userStats.pts || 0;
      cba.stats.reb += userStats.reb || 0;
      cba.stats.ast += userStats.ast || 0;
      cba.stats.stl += userStats.stl || 0;
      cba.stats.blk += userStats.blk || 0;
      cba.stats.tov += userStats.tov || 0;
      cba.stats.fgm += userStats.fgm || 0;
      cba.stats.fga += userStats.fga || 0;
      cba.stats.threeM += userStats.threeM || 0;
      cba.stats.threeA += userStats.threeA || 0;
      cba.stats.mins += userStats.mins || 0;
      if (!cba.bestGame || userStats.pts > cba.bestGame.pts) cba.bestGame = { pts: userStats.pts, gameIdx: cba.stats.games - 1 };
    }
  }

  function playAllRegularSeason() {
    var cba = STATE.cba;
    while (cba.currentGame < cba.schedule.length) {
      var g = cba.schedule[cba.currentGame];
      var sim = simulateOneGame(g.opp, g.home);
      accumulateGame(g.opp, g.home, sim.result, sim.userStats);
      cba.currentGame++;
    }
  }

  function startPlayoffs() {
    var cba = STATE.cba;
    var standings = computeStandings();
    var gdRank = standings.findIndex(function (s) { return s.team === 'CBA_GD'; }) + 1;
    if (gdRank > 8) {
      cba.phase = 'done';
      cba.playoffResult = 'missed';
      cba.draftStockBonus = calcDraftStock();
      return { missed: true, rank: gdRank, standings: standings };
    }
    cba.playoffBracket = {
      rounds: [
        { name: '1/4 决赛', series: [
          { teamA: standings[0].team, teamB: standings[7].team, winsA: 0, winsB: 0, done: false },
          { teamA: standings[3].team, teamB: standings[4].team, winsA: 0, winsB: 0, done: false },
          { teamA: standings[2].team, teamB: standings[5].team, winsA: 0, winsB: 0, done: false },
          { teamA: standings[1].team, teamB: standings[6].team, winsA: 0, winsB: 0, done: false }
        ]},
        { name: '半决赛', series: [
          { teamA: null, teamB: null, winsA: 0, winsB: 0, done: false },
          { teamA: null, teamB: null, winsA: 0, winsB: 0, done: false }
        ]},
        { name: '总决赛', series: [
          { teamA: null, teamB: null, winsA: 0, winsB: 0, done: false }
        ]}
      ],
      currentRound: 0,
      gdSeed: gdRank,
      standings: standings
    };
    cba.phase = 'playoff';
    return { missed: false, rank: gdRank, standings: standings };
  }

  // 取某队季后赛种子（排名+1）；用于种子加权
  function seedOf(teamId) {
    var st = STATE.cba.playoffBracket && STATE.cba.playoffBracket.standings;
    if (!st) return 4;
    for (var i = 0; i < st.length; i++) if (st[i].team === teamId) return i + 1;
    return 4;
  }
  // 种子加权：teamA 是高种子（数字小）则给正加成，让排名高的更稳（避免 #1 被黑八）
  function playoffSeedBonus(teamA, teamB) {
    var diff = seedOf(teamB) - seedOf(teamA);
    return Math.max(-12, Math.min(12, diff * 2));
  }

  function simulatePlayoffGame(series) {
    var gameNum = series.winsA + series.winsB + 1;
    var gdSeed = STATE.cba.playoffBracket.gdSeed;
    var highSeedHome = (gameNum === 1 || gameNum === 3 || gameNum === 5);
    var gdHome = (gdSeed <= 4) ? highSeedHome : !highSeedHome;
    // 广东的对手 = 系列赛里不是广东的那支队（避免 #1 时 series.teamA 就是广东导致自打）
    var opp = series.teamA === 'CBA_GD' ? series.teamB : series.teamA;
    var sim = simulateOneGame(opp, gdHome, playoffSeedBonus('CBA_GD', opp));
    accumulatePlayoffGame(sim.userStats);
    var gdWon = sim.result.won; // simulateOneGame 中 teamA 恒为 CBA_GD
    // 广东赢了 → 自己所在槽位 wins +1（修低种子时写反的问题）
    if (gdWon) {
      if (series.teamA === 'CBA_GD') series.winsA++; else series.winsB++;
    } else {
      if (series.teamA === 'CBA_GD') series.winsB++; else series.winsA++;
    }
    if (series.winsA >= 3 || series.winsB >= 3) {
      series.done = true;
      series.winner = series.winsA >= 3 ? series.teamA : series.teamB;
    }
    return { result: sim.result, userStats: sim.userStats, gameNum: gameNum, isHome: gdHome, seriesDone: series.done, seriesWinner: series.winner };
  }

  function calcDraftStock() {
    var cba = STATE.cba;
    var g = Math.max(1, cba.stats.games);
    var ppg = cba.stats.pts / g;
    var rpg = cba.stats.reb / g;
    var apg = cba.stats.ast / g;
    var winRate = cba.wins / g;
    var per = ppg + rpg * 0.7 + apg * 0.7;
    var bonus = 0;
    if (ppg >= 28)      bonus += 6;
    else if (ppg >= 22) bonus += 4;
    else if (ppg >= 18) bonus += 3;
    else if (ppg >= 14) bonus += 1;
    if (winRate >= 0.75)      bonus += 3;
    else if (winRate >= 0.5)  bonus += 1;
    if (per >= 35)      bonus += 2;
    else if (per >= 28) bonus += 1;
    if (cba.champion)              bonus += 8;
    else if (cba.playoffResult === 'finalist')   bonus += 5;
    else if (cba.playoffResult === 'semifinal')  bonus += 3;
    else if (cba.playoffResult === 'qfinal')     bonus += 1;
    if (cba.finalsMvp)             bonus += 2;
    return bonus;
  }

  function renderCBAScreen() {
    var cba = STATE.cba;
    var area = document.getElementById('career-area');
    if (!area) return;
    var info = CBA_TEAM_INFO['CBA_GD'];
    var ppg = (cba.stats.pts / Math.max(1, cba.stats.games)).toFixed(1);
    var rpg = (cba.stats.reb / Math.max(1, cba.stats.games)).toFixed(1);
    var apg = (cba.stats.ast / Math.max(1, cba.stats.games)).toFixed(1);
    var totalGames = cba.stats.games;
    var html = '<div style="padding:0 12px;" id="career-scroll">';
    html += '<div class="reveal-card" style="position:relative;">';
    html += '<div style="font-size:13px;color:var(--text-dim);">' + phaseLabel(cba.phase) + ' · 18岁</div>';
    html += '<div style="font-size:24px;font-weight:800;margin:6px 0;font-family:var(--font-display);letter-spacing:2px;">' + info.cn + '</div>';
    html += '<div style="font-size:12px;color:var(--text-dim);">位置：' + (SIM_CONFIG.POSITIONS[STATE.position] || STATE.position) + ' · 首发</div>';
    if (cba.phase === 'regular') html += '<div style="margin-top:6px;font-size:12px;color:var(--orange);">常规赛 ' + cba.currentGame + ' / 20 场已完成</div>';
    html += '</div>';

    html += '<div style="margin-top:8px;background:var(--bg-card);border:2px solid var(--border);border-radius:var(--radius-sm);padding:10px 12px;">';
    html += '<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">';
    html += '<div style="text-align:center;flex:1;min-width:50px;"><div style="font-size:18px;font-weight:800;color:#4caf50;">' + cba.wins + '</div><div style="font-size:11px;color:var(--text-dim);">胜</div></div>';
    html += '<div style="text-align:center;flex:1;min-width:50px;"><div style="font-size:18px;font-weight:800;color:#f44336;">' + cba.losses + '</div><div style="font-size:11px;color:var(--text-dim);">负</div></div>';
    html += '<div style="text-align:center;flex:1;min-width:50px;"><div style="font-size:18px;font-weight:800;color:#ff9800;">' + ppg + '</div><div style="font-size:11px;color:var(--text-dim);">PPG</div></div>';
    html += '<div style="text-align:center;flex:1;min-width:50px;"><div style="font-size:18px;font-weight:800;color:#ff9800;">' + rpg + '</div><div style="font-size:11px;color:var(--text-dim);">RPG</div></div>';
    html += '<div style="text-align:center;flex:1;min-width:50px;"><div style="font-size:18px;font-weight:800;color:#ff9800;">' + apg + '</div><div style="font-size:11px;color:var(--text-dim);">APG</div></div>';
    html += '<div style="text-align:center;flex:1;min-width:50px;"><div style="font-size:18px;font-weight:800;">' + totalGames + '</div><div style="font-size:11px;color:var(--text-dim);">总场</div></div>';
    html += '</div></div>';

    if (cba.champion || cba.finalsMvp) {
      html += '<div style="margin-top:8px;background:linear-gradient(135deg,rgba(255,215,0,0.15),rgba(255,165,0,0.15));border:2px solid #ffd700;border-radius:var(--radius);padding:10px;text-align:center;">';
      if (cba.champion) html += '<div style="font-size:18px;font-weight:800;color:#ffd700;">🏆 CBA 总冠军</div>';
      if (cba.finalsMvp) html += '<div style="font-size:13px;font-weight:700;color:#ff9800;margin-top:2px;">⭐ 总决赛 MVP</div>';
      html += '</div>';
    }

    if (cba.phase === 'regular') {
      html += renderRegularList(cba);
      html += '<div style="margin-top:10px;text-align:center;padding-bottom:20px;">';
      html += '<button class="btn btn-primary" onclick="window._cbaPlayRegular()" style="min-width:240px;">🏃 快速跑完剩余常规赛</button>';
      html += '<div style="font-size:11px;color:var(--text-dim);margin-top:4px;">将一次性模拟剩余 ' + (cba.schedule.length - cba.currentGame) + ' 场比赛</div>';
      html += '</div>';
    } else if (cba.phase === 'playoff') {
      html += renderPlayoffBracket(cba);
      html += '<div style="margin-top:10px;text-align:center;padding-bottom:20px;">';
      html += '<button class="btn btn-primary" onclick="window._cbaPlayPlayoff()" style="min-width:240px;">⚔️ 征战季后赛</button>';
      html += '</div>';
    } else {
      html += renderSeasonSummary(cba);
      html += '<div style="margin-top:10px;text-align:center;padding-bottom:20px;">';
      html += '<button class="btn btn-primary" onclick="window._cbaFinish()" style="min-width:240px;">🎯 参加NBA选秀</button>';
      html += '</div>';
    }
    html += '</div>';
    area.innerHTML = html;
  }

  function phaseLabel(p) {
    return { regular: 'CBA 常规赛', playoff: 'CBA 季后赛', done: 'CBA 赛季结束' }[p] || 'CBA';
  }

  function renderRegularList(cba) {
    var html = '<div style="margin-top:8px;background:var(--bg-card);border:2px solid var(--border);border-radius:var(--radius-sm);padding:8px 4px;">';
    html += '<div style="font-size:12px;font-weight:700;color:var(--text-dim);padding:4px 8px;">📅 常规赛程（最近 6 场）</div>';
    var start = Math.max(0, cba.results.length - 6);
    for (var i = start; i < cba.results.length; i++) html += renderGameRow(cba.results[i], i);
    if (cba.results.length === 0) html += '<div style="text-align:center;font-size:12px;color:var(--text-dim);padding:10px;">点击下方按钮开始常规赛</div>';
    html += '</div>';
    return html;
  }

  function renderGameRow(r, idx) {
    var key = isKeyGame(r.opp);
    var resultColor = r.won ? '#4caf50' : '#f44336';
    var resultText = r.won ? 'W' : 'L';
    var html = '<div style="display:flex;align-items:center;gap:6px;padding:6px 8px;margin:2px 0;border-radius:6px;';
    html += (key ? 'background:rgba(255,152,0,0.08);border-left:3px solid #ff9800;' : '') + '">';
    html += '<div style="width:22px;text-align:center;font-size:11px;font-weight:700;color:' + resultColor + ';">' + resultText + '</div>';
    html += '<div style="flex:1;min-width:0;">';
    html += '<div style="font-size:12px;font-weight:600;">vs ' + r.oppCn + (r.home ? ' 🏠' : ' ✈️') + (key ? ' ⭐' : '') + '</div>';
    html += '<div style="font-size:11px;color:var(--text-dim);">' + r.scoreA + '-' + r.scoreB;
    if (r.userStats) html += ' · 你 ' + r.userStats.pts + '分' + r.userStats.reb + '板' + r.userStats.ast + '助';
    html += '</div></div></div>';
    return html;
  }

  function renderPlayoffBracket(cba) {
    var b = cba.playoffBracket;
    var standings = b.standings;
    var gdRank = b.gdSeed;
    var html = '<div style="margin-top:8px;background:var(--bg-card);border:2px solid var(--border);border-radius:var(--radius-sm);padding:8px 10px;">';
    html += '<div style="font-size:12px;font-weight:700;color:var(--orange);margin-bottom:6px;">🏅 常规赛排名（广东 #' + gdRank + '）</div>';
    standings.forEach(function (s, i) {
      var isGd = s.team === 'CBA_GD';
      html += '<div style="display:flex;align-items:center;gap:6px;padding:3px 6px;font-size:12px;' + (isGd ? 'background:rgba(255,152,0,0.15);border-radius:4px;font-weight:700;' : '') + '">';
      html += '<div style="width:18px;text-align:center;color:var(--text-dim);">' + (i + 1) + '</div>';
      html += '<div style="flex:1;">' + s.cn + '</div>';
      html += '<div style="font-weight:600;">' + s.wins + '-' + s.losses + '</div>';
      if (s.gb > 0) html += '<div style="color:var(--text-dim);font-size:11px;">' + s.gb.toFixed(1) + 'GB</div>';
      html += '</div>';
    });
    var curRound = b.rounds[b.currentRound];
    var mySeries = null;
    for (var i = 0; i < curRound.series.length; i++) {
      var s = curRound.series[i];
      if (s.teamA === 'CBA_GD' || s.teamB === 'CBA_GD') { mySeries = s; break; }
    }
    if (mySeries) {
      var opp = mySeries.teamA === 'CBA_GD' ? mySeries.teamB : mySeries.teamA;
      html += '<div style="margin-top:10px;font-size:13px;font-weight:700;color:var(--orange);">⚔️ ' + curRound.name + '：广东 vs ' + CBA_TEAM_INFO[opp].cn + '</div>';
      html += '<div style="font-size:11px;color:var(--text-dim);margin-top:2px;">BO5 · 目前 ' + Math.max(mySeries.winsA, mySeries.winsB) + ' 胜</div>';
    }
    html += '</div>';
    return html;
  }

  function renderSeasonSummary(cba) {
    var g = Math.max(1, cba.stats.games);
    var ppg = (cba.stats.pts / g).toFixed(1);
    var rpg = (cba.stats.reb / g).toFixed(1);
    var apg = (cba.stats.ast / g).toFixed(1);
    var wr = (cba.wins / g * 100).toFixed(0);
    var fg = cba.stats.fga > 0 ? (cba.stats.fgm / cba.stats.fga * 100).toFixed(1) : '0.0';
    var fg3 = cba.stats.threeA > 0 ? (cba.stats.threeM / cba.stats.threeA * 100).toFixed(1) : '0.0';
    var resultText = {
      'champion': '🏆 CBA 总冠军',
      'finalist': '🥈 总决赛亚军',
      'semifinal': '半决赛',
      'qfinal': '八强',
      'missed': '未进季后赛'
    }[cba.playoffResult] || '赛季结束';
    var s = '<div style="margin-top:8px;background:var(--bg-card);border:2px solid var(--orange);border-radius:var(--radius);padding:10px 12px;">';
    s += '<div style="font-size:14px;font-weight:700;color:var(--orange);text-align:center;margin-bottom:6px;">📊 CBA 赛季总结 · ' + resultText + '</div>';
    s += '<div style="font-size:12px;color:var(--text-dim);line-height:1.8;">';
    s += '总战绩：' + cba.wins + '胜' + cba.losses + '负（胜率 ' + wr + '%）<br>';
    s += '场均：' + ppg + '分 ' + rpg + '板 ' + apg + '助<br>';
    s += '投篮：' + fg + '% · 三分：' + fg3 + '%';
    if (cba.bestGame) s += '<br>最高单场：' + cba.bestGame.pts + '分';
    s += '</div>';
    // 全属性奖励
    var bonusText = '';
    if (cba.attrBonus && cba.attrBonus > 0) {
      bonusText = '全属性 +' + cba.attrBonus;
    } else if (cba.champion === false && cba.playoffResult === 'missed') {
      bonusText = '无';
    } else if (cba.playoffResult === null) {
      bonusText = '—';
    } else {
      bonusText = '无';
    }
    s += '<div style="margin-top:6px;font-size:13px;font-weight:700;color:var(--green,#4caf50);text-align:center;">🎁 历练奖励：' + bonusText + '</div>';
    s += '<div style="margin-top:8px;text-align:center;font-size:13px;font-weight:700;color:var(--orange);">选秀行情：' + getDraftProjectionText(cba.draftStockBonus) + '</div>';
    s += '</div>';
    return s;
  }

  function getDraftProjectionText(bonus) {
    var ovr = STATE.finalOVR || 50;
    var v = ovr + bonus;
    if (v >= 95) return '🏆 状元签热门';
    if (v >= 88) return '乐透区前五';
    if (v >= 84) return '乐透区（首轮前14）';
    if (v >= 78) return '首轮中后段';
    if (v >= 70) return '次轮';
    return '落选风险';
  }

  function showGamePopup(result) {
    var overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.65);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;';
    var card = document.createElement('div');
    card.style.cssText = 'background:var(--bg-card,#fff);border-radius:12px;max-width:400px;width:100%;max-height:85vh;overflow-y:auto;padding:16px;';
    var winColor = result.won ? '#4caf50' : '#f44336';
    var resultText = result.won ? '胜利！' : '惜败';
    var html = '<div style="text-align:center;">';
    html += '<div style="font-size:13px;color:var(--text-dim);">CBA 常规赛</div>';
    html += '<div style="font-size:22px;font-weight:800;color:' + winColor + ';margin:4px 0;">' + resultText + '</div>';
    html += '<div style="font-size:16px;font-weight:700;margin:4px 0;">广东 ' + result.scoreA + ' : ' + result.scoreB + ' ' + result.oppCn + '</div>';
    html += '<div style="font-size:11px;color:var(--text-dim);">' + (result.home ? '主场' : '客场') + '</div>';
    if (result.keyEvents && result.keyEvents.length) html += '<div style="font-size:11px;color:var(--text-dim);margin:4px 0;">' + result.keyEvents.join(' · ') + '</div>';
    if (result.userStats) {
      var u = result.userStats;
      html += '<div style="margin-top:10px;background:var(--bg-elevated,#f5f5f5);border-radius:8px;padding:8px 10px;">';
      html += '<div style="font-size:12px;font-weight:700;color:var(--orange);margin-bottom:4px;">我的数据</div>';
      html += '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;text-align:center;font-size:11px;">';
      var cells = [
        ['得分', u.pts], ['篮板', u.reb], ['助攻', u.ast], ['抢断', u.stl],
        ['盖帽', u.blk], ['失误', u.tov], ['投篮', u.fgm + '/' + u.fga], ['三分', u.threeM + '/' + u.threeA]
      ];
      cells.forEach(function (c) {
        html += '<div><div style="font-size:14px;font-weight:700;">' + c[1] + '</div><div style="font-size:10px;color:var(--text-dim);">' + c[0] + '</div></div>';
      });
      html += '<div><div style="font-size:14px;font-weight:700;">' + u.mins + '</div><div style="font-size:10px;color:var(--text-dim);">分钟</div></div>';
      html += '</div></div>';
    }
    html += '<button class="btn btn-primary" id="cba-popup-next" style="margin-top:12px;width:100%;">继续 ⏭</button>';
    html += '</div>';
    card.innerHTML = html;
    overlay.appendChild(card);
    document.body.appendChild(overlay);
    document.getElementById('cba-popup-next').onclick = function () {
      overlay.remove();
      popupNextKeyGame();
    };
  }

  function popupNextKeyGame() {
    var cba = STATE.cba;
    // 找下一个关键场
    for (var i = 0; i < cba.results.length; i++) {
      if (isKeyGame(cba.results[i].opp) && !cba.results[i]._popupShown) {
        cba.results[i]._popupShown = true;
        showGamePopup(cba.results[i]);
        return;
      }
    }
    // 关键场都弹完了
    // 如果 phase 还是 regular 但 currentGame 跑满了，说明 playRegularSeason 漏调 startPlayoffs，补上
    if (cba.phase === 'regular' && cba.currentGame >= cba.schedule.length) {
      startPlayoffs();
    }
    renderCBAScreen();
  }

  function playRegularSeason() {
    playAllRegularSeason();
    // 跑完常规赛，自动判断进季后赛 / 未进季后赛
    startPlayoffs();
    renderCBAScreen();
    setTimeout(function () { popupNextKeyGame(); }, 200);
  }

  function playPlayoffs() {
    var cba = STATE.cba;
    var start = startPlayoffs();
    if (start.missed) { renderCBAScreen(); return; }
    while (cba.phase === 'playoff') {
      var bracket = cba.playoffBracket;
      var curRound = bracket.rounds[bracket.currentRound];
      var mySeries = null;
      for (var i = 0; i < curRound.series.length; i++) {
        if (curRound.series[i].teamA === 'CBA_GD' || curRound.series[i].teamB === 'CBA_GD') {
          mySeries = curRound.series[i]; break;
        }
      }
      if (!mySeries) break;
      while (mySeries && !mySeries.done) simulatePlayoffGame(mySeries);
      for (var j = 0; j < curRound.series.length; j++) {
        if (curRound.series[j].done) continue;
        var s = curRound.series[j];
        while (!s.done) {
          var simR = simulate82StyleMatchup(s.teamA, s.teamB, { includeBoxScore: false, seedBonus: playoffSeedBonus(s.teamA, s.teamB) });
          if (simR.won) s.winsA++; else s.winsB++;
          if (s.winsA >= 3 || s.winsB >= 3) { s.done = true; s.winner = s.winsA >= 3 ? s.teamA : s.teamB; }
        }
      }
      if (mySeries.winner !== 'CBA_GD') {
        cba.playoffResult = bracket.currentRound === 0 ? 'qfinal' : (bracket.currentRound === 1 ? 'semifinal' : 'finalist');
        cba.phase = 'done';
        cba.draftStockBonus = calcDraftStock();
        break;
      }
      if (bracket.currentRound < bracket.rounds.length - 1) {
        var nextRound = bracket.rounds[bracket.currentRound + 1];
        var curSeries = curRound.series;
        if (bracket.currentRound === 0) {
          nextRound.series[0].teamA = curSeries[0].winner;
          nextRound.series[0].teamB = curSeries[1].winner;
          nextRound.series[1].teamA = curSeries[2].winner;
          nextRound.series[1].teamB = curSeries[3].winner;
        } else if (bracket.currentRound === 1) {
          nextRound.series[0].teamA = curSeries[0].winner;
          nextRound.series[0].teamB = curSeries[1].winner;
        }
        bracket.currentRound++;
      } else {
        cba.playoffResult = 'champion';
        cba.champion = true;
        cba.finalsMvp = true;
        cba.phase = 'done';
        cba.draftStockBonus = calcDraftStock();
      }
    }
    renderCBAScreen();
  }

  // ================================================================
  // 14. CBA 成绩 → 全属性奖励
  // ================================================================
  function applyCBAAttributeBonus() {
    var cba = STATE.cba;
    var bonus = 0;
    var label = '';
    if (cba.champion)              { bonus = 3; label = 'CBA 总冠军'; }
    else if (cba.playoffResult === 'finalist')   { bonus = 2; label = 'CBA 总决赛亚军'; }
    else if (cba.playoffResult === 'semifinal' || cba.playoffResult === 'qfinal') {
      bonus = 1; label = 'CBA 季后赛（' + (cba.playoffResult === 'semifinal' ? '半决赛' : '八强') + '）';
    } else {
      return { bonus: 0, label: '未进季后赛' };
    }
    // 给 13 维属性每维 +bonus（clamp 99），然后让 calcOVR 重新算 OVR
    var keys = ['threePT', 'MID', 'FIN', 'DNK', 'HAN', 'PAS', 'PDEF', 'IDEF', 'BLK', 'REB', 'ATH', 'STR', 'CLU'];
    if (STATE.attrs) {
      keys.forEach(function (k) {
        if (typeof STATE.attrs[k] === 'number') {
          STATE.attrs[k] = Math.min(99, STATE.attrs[k] + bonus);
        }
      });
      // 重新计算 OVR（用真实算法，保持属性面板和 OVR 一致）
      if (typeof calcOVR === 'function') {
        STATE.finalOVR = calcOVR(STATE.attrs, STATE.position);
      }
    }
    cba.attrBonus = bonus;
    cba.attrBonusLabel = label;
    return { bonus: bonus, label: label };
  }

  function finishCBA() {
    STATE.career = STATE.career || {};
    STATE.career.flags = STATE.career.flags || {};
    STATE.career.flags.cbaDone = true;
    STATE.career.flags.cbaChampion = !!STATE.cba.champion;
    STATE.career.flags.cbaFinalsMvp = !!STATE.cba.finalsMvp;
    STATE.career.currentAge = 19;
    STATE.career.seasonCount = 0;
    if (STATE.cba.champion) {
      STATE.career.honors = STATE.career.honors || [];
      if (STATE.career.honors.indexOf('CBA 总冠军') < 0) STATE.career.honors.push('CBA 总冠军');
      if (STATE.cba.finalsMvp && STATE.career.honors.indexOf('CBA 总决赛 MVP') < 0) {
        STATE.career.honors.push('CBA 总决赛 MVP');
      }
    }
    STATE.careerTeam = null;
    STATE._lineupCache = {};
    // CBA 成绩 → 全属性奖励（必须先于选秀剧情前执行）
    applyCBAAttributeBonus();
    if (typeof showDraftStory === 'function') {
      showScreen('screen-career');
      showDraftStory();
      if (STATE.cba && STATE.cba.draftStockBonus && STATE._draftPending) {
        STATE._draftPending.draftStockBonus = (STATE._draftPending.draftStockBonus || 0) + STATE.cba.draftStockBonus;
      }
    }
  }

  window.showCBASeason = function () {
    if (!injectCBATeams()) { alert('CBA数据注入失败，请刷新重试'); return; }
    if (!STATE.cba) initState();
    STATE.career.currentAge = 18;
    showScreen('screen-career');
    renderCBAScreen();
  };
  window._cbaPlayRegular = playRegularSeason;
  window._cbaPlayPlayoff = playPlayoffs;
  window._cbaFinish = finishCBA;

})();
