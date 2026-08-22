/**
 * 国家队线 — NBA 休赛期征战国家队
 * 流程：选赛事（按年份自动）→ 选 2-3 名中国男篮历史名宿 → 真打 2 场（半决赛+决赛）→ 战报+荣誉
 * 复用 simulate82StyleMatchup / calcTeamLineup / generateBoxScore
 */
(function () {
  'use strict';

  // ================================================================
  // 1. 国家队基础 — 中国男篮历史名宿（13维SIM_CONFIG属性）
  // ================================================================
  var CHINA_LEGENDS = [
    { name: '姚明',   cname: '姚明',   pos: 'C',  ovr: 94, peakAge: 26, era: '2002-2011', tag: 'NBA状元/名人堂',     attrs: { threePT: 30, MID: 55, FIN: 92, DNK: 88, HAN: 72, PAS: 60, PDEF: 48, IDEF: 96, BLK: 95, REB: 97, ATH: 52, STR: 95, CLU: 75 } },
    { name: '易建联', cname: '易建联', pos: 'PF', ovr: 88, peakAge: 26, era: '2007-2023', tag: 'NBA乐透/全面大前',  attrs: { threePT: 65, MID: 75, FIN: 85, DNK: 82, HAN: 65, PAS: 58, PDEF: 70, IDEF: 85, BLK: 78, REB: 88, ATH: 78, STR: 82, CLU: 75 } },
    { name: '王治郅', cname: '王治郅', pos: 'C',  ovr: 86, peakAge: 28, era: '1995-2010', tag: '梦幻脚步/技术流中锋', attrs: { threePT: 70, MID: 80, FIN: 88, DNK: 75, HAN: 70, PAS: 72, PDEF: 55, IDEF: 82, BLK: 80, REB: 85, ATH: 65, STR: 80, CLU: 80 } },
    { name: '刘玉栋', cname: '刘玉栋', pos: 'PF', ovr: 87, peakAge: 28, era: '1993-2010', tag: '战神/中距离杀手',   attrs: { threePT: 60, MID: 95, FIN: 85, DNK: 78, HAN: 65, PAS: 55, PDEF: 65, IDEF: 80, BLK: 60, REB: 85, ATH: 70, STR: 88, CLU: 90 } },
    { name: '胡卫东', cname: '胡卫东', pos: 'SG', ovr: 86, peakAge: 28, era: '1992-2005', tag: '中国乔丹/能突能投',  attrs: { threePT: 88, MID: 82, FIN: 85, DNK: 85, HAN: 82, PAS: 78, PDEF: 70, IDEF: 50, BLK: 45, REB: 65, ATH: 88, STR: 75, CLU: 82 } },
    { name: '朱芳雨', cname: '朱芳雨', pos: 'SF', ovr: 84, peakAge: 28, era: '1999-2017', tag: 'CBA万先生/精准三分', attrs: { threePT: 92, MID: 80, FIN: 80, DNK: 70, HAN: 70, PAS: 65, PDEF: 75, IDEF: 65, BLK: 50, REB: 75, ATH: 75, STR: 80, CLU: 88 } },
    { name: '巩晓彬', cname: '巩晓彬', pos: 'PF', ovr: 84, peakAge: 26, era: '1991-2003', tag: '亚洲第一大前/快攻', attrs: { threePT: 60, MID: 75, FIN: 82, DNK: 78, HAN: 72, PAS: 70, PDEF: 70, IDEF: 80, BLK: 70, REB: 82, ATH: 82, STR: 78, CLU: 75 } },
    { name: '王仕鹏', cname: '王仕鹏', pos: 'SG', ovr: 82, peakAge: 28, era: '2002-2014', tag: '绝杀斯洛文尼亚/关键先生', attrs: { threePT: 90, MID: 78, FIN: 78, DNK: 68, HAN: 70, PAS: 60, PDEF: 60, IDEF: 50, BLK: 40, REB: 65, ATH: 78, STR: 72, CLU: 92 } },
    { name: '巴特尔', cname: '巴特尔', pos: 'C',  ovr: 82, peakAge: 28, era: '1994-2013', tag: 'NBA冠军成员/硬汉内线', attrs: { threePT: 25, MID: 50, FIN: 78, DNK: 80, HAN: 60, PAS: 50, PDEF: 60, IDEF: 85, BLK: 82, REB: 88, ATH: 65, STR: 95, CLU: 70 } },
    { name: '孙悦',   cname: '孙悦',   pos: 'SG', ovr: 80, peakAge: 26, era: '2005-2017', tag: 'NBA冠军成员/全能锋卫', attrs: { threePT: 75, MID: 72, FIN: 75, DNK: 75, HAN: 75, PAS: 78, PDEF: 78, IDEF: 70, BLK: 75, REB: 72, ATH: 85, STR: 72, CLU: 75 } }
  ];

  // ================================================================
  // 2. 国际对手模板
  // ================================================================
  var NT_OPP_TIERS = {
    elite:  { starterOvr: [92, 90, 88, 86, 84], benchOvr: [82, 80, 78, 76, 74] },  // 美国梦之队
    strong: { starterOvr: [86, 84, 82, 80, 78], benchOvr: [76, 74, 72, 70, 68] },  // 西班牙/阿根廷
    medium: { starterOvr: [82, 80, 78, 76, 74], benchOvr: [72, 70, 68, 66, 64] }   // 塞尔维亚/澳大利亚
  };
  var NT_OPP_INFO = {
    'NT_USA': { cn: '美国梦之队',   abbr: 'USA', tier: 'elite' },
    'NT_ESP': { cn: '西班牙',       abbr: 'ESP', tier: 'strong' },
    'NT_ARG': { cn: '阿根廷',       abbr: 'ARG', tier: 'strong' },
    'NT_SRB': { cn: '塞尔维亚',     abbr: 'SRB', tier: 'medium' },
    'NT_AUS': { cn: '澳大利亚',     abbr: 'AUS', tier: 'medium' }
  };

  var POS_PREFIX = { PG: '控卫', SG: '分卫', SF: '小前', PF: '大前', C: '中锋' };

  function genPlayer(cnName, pos, ovr, attrOverrides) {
    var base = Math.round(ovr);
    var a = {
      threePT: base - 5, MID: base - 2, FIN: base,     DNK: base - 8,
      HAN:     base - 3, PAS: base - 4, PDEF: base - 3, IDEF: base - 2,
      BLK:     base - 8, REB: base - 6, ATH: base - 2, STR: base - 5, CLU: base - 4
    };
    if (attrOverrides) for (var k in attrOverrides) a[k] = attrOverrides[k];
    for (var k2 in a) a[k2] = Math.max(35, Math.min(95, a[k2]));
    return {
      name: cnName, cname: cnName, pos: pos, ovr: base,
      threePT: a.threePT, MID: a.MID, FIN: a.FIN, DNK: a.DNK,
      HAN: a.HAN, PAS: a.PAS, PDEF: a.PDEF, IDEF: a.IDEF,
      BLK: a.BLK, REB: a.REB, ATH: a.ATH, STR: a.STR, CLU: a.CLU
    };
  }

  function genOpponentRoster(abbr, tier) {
    var cfg = NT_OPP_TIERS[tier] || NT_OPP_TIERS.medium;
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
      roster.push(genPlayer(abbr + POS_PREFIX[pos] + (i + 1), pos, ovr, overrides));
    });
    positions.forEach(function (pos, i) {
      roster.push(genPlayer(abbr + POS_PREFIX[pos] + '替' + (i + 1), pos, cfg.benchOvr[i]));
    });
    return roster;
  }

  function injectOpponents() {
    if (typeof NBA2K_DATA === 'undefined') return false;
    Object.keys(NT_OPP_INFO).forEach(function (teamId) {
      var info = NT_OPP_INFO[teamId];
      if (!NBA2K_DATA[teamId]) NBA2K_DATA[teamId] = genOpponentRoster(info.abbr, info.tier);
    });
    return true;
  }

  // ================================================================
  // 3. 国家队构造：用户 + 选中的名宿
  // ================================================================
  function buildChinaTeam(legendUids) {
    var boost = (STATE.nt && STATE.nt.careerBoost) || 0;
    var team = [];
    // 用户（不加 boost）
    var userName = (typeof getHupuDisplayName === 'function') ? getHupuDisplayName() : '我';
    var userOvr = STATE.finalOVR || 75;
    team.push({
      name: userName, cname: userName, pos: STATE.position || 'SF',
      ovr: Math.max(60, userOvr),
      _lineupOvr: Math.max(60, userOvr),
      threePT: STATE.attrs?.threePT || 60, MID: STATE.attrs?.MID || 60, FIN: STATE.attrs?.FIN || 60,
      DNK: STATE.attrs?.DNK || 60, HAN: STATE.attrs?.HAN || 60, PAS: STATE.attrs?.PAS || 60,
      PDEF: STATE.attrs?.PDEF || 60, IDEF: STATE.attrs?.IDEF || 60, BLK: STATE.attrs?.BLK || 60,
      REB: STATE.attrs?.REB || 60, ATH: STATE.attrs?.ATH || 60, STR: STATE.attrs?.STR || 60,
      CLU: STATE.attrs?.CLU || 60,
      _isUser: true
    });
    // 名宿
    legendUids.forEach(function (uid) {
      var l = CHINA_LEGENDS[uid];
      if (!l) return;
      team.push({
        name: l.name, cname: l.cname, pos: l.pos, ovr: Math.min(99, l.ovr + boost),
        _lineupOvr: Math.min(99, l.ovr + boost),
        threePT: l.attrs.threePT, MID: l.attrs.MID, FIN: l.attrs.FIN, DNK: l.attrs.DNK,
        HAN: l.attrs.HAN, PAS: l.attrs.PAS, PDEF: l.attrs.PDEF, IDEF: l.attrs.IDEF,
        BLK: l.attrs.BLK, REB: l.attrs.REB, ATH: l.attrs.ATH, STR: l.attrs.STR,
        CLU: l.attrs.CLU
      });
    });
    // 名宿不到 11 人，用模板补充剩余位置（也加 boost）
    var positions = ['PG', 'SG', 'SF', 'PF', 'C'];
    while (team.length < 11) {
      var pos = positions[(team.length - 1) % 5];
      team.push(genPlayer('中国替补' + team.length, pos, 65 + boost));
    }
    return team;
  }

  // ================================================================
  // 4. 赛事判定（按年份）
  // ================================================================
  // 计算当前休赛期对应的国家队赛事年份（与生涯赛季数挂钩，保证每届唯一）
  function getNTYear() {
    return (STATE.career && STATE.career.seasons && STATE.career.seasons.length > 0)
      ? (2025 + STATE.career.seasons.length)
      : 2026;
  }

  // 该年份是否已出征过（防止同一休赛期重复打、重复发奖）
  function hasPlayedNTYear(year) {
    var played = (STATE.career && STATE.career.ntPlayedYears) || [];
    return played.indexOf(year) >= 0;
  }

  function getTournament(year) {
    // 用开始年份（NBA 起步 2025），每年 +1
    // 2028 奥运、2027 世界杯、2026 亚运会、2029 亚洲杯... 简化
    var mod = year % 4;
    if (mod === 0) return { name: '奥运会',   icon: '🥇', year: year, isOlympics: true,  major: true,  pool: ['NT_ESP', 'NT_ARG'] };
    if (mod === 1) return { name: '亚洲杯',   icon: '🏆', year: year, isOlympics: false, major: false, pool: ['NT_SRB', 'NT_AUS'] };
    if (mod === 2) return { name: '世界杯',   icon: '🏆', year: year, isOlympics: false, major: true,  pool: ['NT_ARG', 'NT_ESP'] };
    return            { name: '亚运会',   icon: '🏅', year: year, isOlympics: false, major: false, pool: ['NT_AUS', 'NT_SRB'] };
  }

  // ================================================================
  // 5. 模拟一场国家队比赛
  // ================================================================
  function simulateNTGame(oppTeamId, legendUids) {
    var chnId = 'NT_CHN';
    if (STATE._ntPrevCareerTeam == null) STATE._ntPrevCareerTeam = STATE.careerTeam; // 只在首场保存真实 NBA 球队，避免一队一队模拟时反复覆盖
    NBA2K_DATA[chnId] = buildChinaTeam(legendUids);
    STATE.careerTeam = chnId;
    STATE._lineupCache = {};
    var result = simulate82StyleMatchup(chnId, oppTeamId, { includeBoxScore: true });
    var userStats = null;
    if (result.boxScore && result.boxScore[chnId]) {
      for (var i = 0; i < result.boxScore[chnId].length; i++) {
        if (result.boxScore[chnId][i].isUser) { userStats = result.boxScore[chnId][i]; break; }
      }
    }
    return { result: result, userStats: userStats };
  }

  // ================================================================
  // 6. 状态
  // ================================================================
  function initState(year) {
    // 保留累计的 careerBoost 和 events（生涯数据）
    var prev = STATE.nt || {};
    STATE.nt = {
      year: year,
      phase: 'pick_legends',   // pick_legends / pick_opponent / simulating / result
      selectedLegends: [],
      pickedOpp: null,
      results: [],             // 每场结果
      finalRank: null,         // 'champion' / 'finalist' / 'semifinal'
      medal: null,             // 'gold' / 'silver' / 'bronze'
      honor: '',
      careerBoost: prev.careerBoost || 0,  // 累计 OVR 提升（不退化）
      events: prev.events || [],           // 历次赛事记录
      returnTo: prev.returnTo || 'mycard'  // 结束后回到哪：training / mycard
    };
  }

  // ================================================================
  // 7. 渲染国家队屏幕
  // ================================================================
  function renderNTScreen() {
    var nt = STATE.nt;
    if (!nt) {
      var curYear = getNTYear();
      initState(curYear);
      nt = STATE.nt;
    }
    var area = document.getElementById('career-area');
    if (!area) return;
    var html = '<div style="padding:0 12px;" id="career-scroll">';
    html += '<div class="reveal-card" style="position:relative;">';
    html += '<div style="font-size:13px;color:var(--text-dim);">🏀 国家队 · ' + nt.year + ' · ' + nt.tournament.name + '</div>';
    html += '<div style="font-size:24px;font-weight:800;margin:6px 0;font-family:var(--font-display);letter-spacing:2px;">中国男篮</div>';
    html += '<div style="font-size:12px;color:var(--text-dim);">' + (typeof getHupuDisplayName === 'function' ? getHupuDisplayName() : '我') + ' · ' + (SIM_CONFIG.POSITIONS[STATE.position] || STATE.position) + ' · OVR ' + STATE.finalOVR + '</div>';
    html += '</div>';

    if (nt.phase === 'pick_legends') {
      html += '<div style="margin-top:8px;background:var(--bg-card);border:2px solid var(--orange);border-radius:var(--radius);padding:10px;">';
      html += '<div style="font-size:13px;font-weight:700;color:var(--orange);margin-bottom:6px;">📋 选择 0-3 名中国男篮历史名宿</div>';
      html += '<div style="font-size:11px;color:var(--text-dim);margin-bottom:8px;">勾选 0-3 位老将与你并肩作战（不选也行，单核带队）</div>';
      html += '<div style="display:flex;flex-direction:column;gap:6px;">';
      CHINA_LEGENDS.forEach(function (l, idx) {
        var checked = nt.selectedLegends.indexOf(idx) >= 0;
        var posName = SIM_CONFIG.POSITIONS[l.pos] || l.pos;
        html += '<label style="display:flex;align-items:center;gap:8px;padding:6px 8px;border:1.5px solid ' + (checked ? 'var(--orange)' : 'var(--border)') + ';border-radius:6px;cursor:pointer;background:' + (checked ? 'rgba(255,152,0,0.1)' : 'transparent') + ';">';
        html += '<input type="checkbox" data-uid="' + idx + '" ' + (checked ? 'checked' : '') + ' class="nt-legend-cb" style="width:16px;height:16px;">';
        html += '<div style="flex:1;min-width:0;">';
        html += '<div style="font-size:13px;font-weight:700;">' + l.name + ' <span style="color:var(--text-dim);font-weight:400;font-size:11px;">' + l.era + ' · ' + l.tag + '</span></div>';
        html += '<div style="font-size:11px;color:var(--text-dim);">' + posName + ' · OVR ' + l.ovr + ' · 巅峰 ' + l.peakAge + '岁</div>';
        html += '</div></label>';
      });
      html += '</div>';
      html += '<div style="margin-top:10px;text-align:center;">';
      html += '<button class="btn btn-primary" id="nt-confirm-legends" style="min-width:200px;">确认出征 →</button>';
      html += '</div></div>';
    } else if (nt.phase === 'ready') {
      // 选完名宿 → 显示赛程预览
      html += '<div style="margin-top:8px;background:var(--bg-card);border:2px solid var(--border);border-radius:var(--radius);padding:10px;">';
      html += '<div style="font-size:13px;font-weight:700;color:var(--orange);margin-bottom:8px;">🏆 你的队伍</div>';
      html += '<div style="font-size:12px;color:var(--text-dim);line-height:1.7;">';
      html += '· ' + (typeof getHupuDisplayName === 'function' ? getHupuDisplayName() : '我') + '（你 · OVR ' + STATE.finalOVR + '）<br>';
      nt.selectedLegends.forEach(function (uid) {
        var l = CHINA_LEGENDS[uid];
        if (l) html += '· ' + l.name + '（' + (SIM_CONFIG.POSITIONS[l.pos] || l.pos) + ' · OVR ' + l.ovr + '）<br>';
      });
      html += '</div></div>';
      html += '<div style="margin-top:8px;background:var(--bg-card);border:2px solid var(--orange);border-radius:var(--radius);padding:10px;">';
      html += '<div style="font-size:13px;font-weight:700;color:var(--orange);margin-bottom:6px;">📅 赛程</div>';
      html += '<div style="font-size:12px;color:var(--text-dim);line-height:1.8;">';
      html += '半决赛 vs ' + NT_OPP_INFO[nt.tournament.pool[0]].cn + '（' + (NT_OPP_INFO[nt.tournament.pool[0]].tier === 'elite' ? '超一流' : (NT_OPP_INFO[nt.tournament.pool[0]].tier === 'strong' ? '强队' : '中等')) + '）<br>';
      html += '决赛 vs ' + NT_OPP_INFO[nt.tournament.pool[1]].cn + '（' + (NT_OPP_INFO[nt.tournament.pool[1]].tier === 'elite' ? '超一流' : (NT_OPP_INFO[nt.tournament.pool[1]].tier === 'strong' ? '强队' : '中等')) + '）';
      html += '</div></div>';
      html += '<div style="margin-top:10px;text-align:center;padding-bottom:20px;">';
      html += '<button class="btn btn-primary" id="nt-start" style="min-width:200px;">⚔️ 开始征战</button>';
      html += '</div>';
    } else if (nt.phase === 'simulating') {
      html += '<div style="margin-top:8px;text-align:center;padding:30px 0;">';
      html += '<div style="font-size:16px;color:var(--orange);font-weight:700;">⚔️ ' + (nt.simLabel === 'F' ? '决赛' : '半决赛') + '比赛中...</div>';
      html += '<div style="font-size:12px;color:var(--text-dim);margin-top:6px;">' + (nt.simLabel === 'F' ? '决赛' : '半决赛') + ' vs ' + (nt.simLabel === 'F' ? NT_OPP_INFO[nt.tournament.pool[1]].cn : NT_OPP_INFO[nt.tournament.pool[0]].cn) + '</div>';
      html += '</div>';
    } else if (nt.phase === 'sfresult') {
      // 半决赛战报 + 进入决赛按钮（一队一队）
      var sf = nt.results[nt.results.length - 1];
      var sfOpp = NT_OPP_INFO[sf.opp].cn;
      var sfWon = sf.won;
      html += '<div style="margin-top:8px;background:var(--bg-card);border:2px solid var(--orange);border-radius:var(--radius);padding:10px;">';
      html += '<div style="font-size:14px;font-weight:700;color:var(--orange);text-align:center;">🏆 半决赛战报</div>';
      html += '<div style="margin-top:6px;font-size:13px;text-align:center;color:' + (sfWon ? '#4caf50' : '#f44336') + ';font-weight:700;">' + (sfWon ? '晋级决赛！' : '憾负') + '</div>';
      html += '<div style="font-size:12px;color:var(--text-dim);text-align:center;margin-top:4px;">中国 ' + sf.scoreA + ' : ' + sf.scoreB + ' ' + sfOpp;
      if (sf.userStats) html += '（你 ' + sf.userStats.pts + '分' + sf.userStats.reb + '板' + sf.userStats.ast + '助）';
      html += '</div></div>';
      html += '<div style="margin-top:10px;text-align:center;padding-bottom:20px;">';
      html += '<button class="btn btn-primary" id="nt-tofinal" style="min-width:200px;">🥇 进入决赛 →</button>';
      html += '</div>';
    } else if (nt.phase === 'result') {
      // 战报 + 总结
      html += renderNTResults(nt);
      html += '<div style="margin-top:10px;text-align:center;padding-bottom:20px;">';
      html += '<button class="btn btn-primary" id="nt-finish" style="min-width:200px;">返回休赛期 →</button>';
      html += '</div>';
    }

    html += '</div>';
    area.innerHTML = html;
    bindNTHandlers();
  }

  function renderNTResults(nt) {
    var html = '<div style="margin-top:8px;background:var(--bg-card);border:2px solid ' + (nt.medal === 'gold' ? '#ffd700' : (nt.medal === 'silver' ? '#c0c0c0' : '#cd7f32')) + ';border-radius:var(--radius);padding:10px;">';
    var medalEmoji = { gold: '🥇', silver: '🥈', bronze: '🥉' }[nt.medal] || '🏅';
    html += '<div style="font-size:18px;font-weight:800;text-align:center;color:var(--orange);">' + medalEmoji + ' ' + nt.tournament.name + ' · ' + nt.honor + '</div>';
    html += '<div style="margin-top:6px;font-size:12px;color:var(--text-dim);line-height:1.8;">';
    nt.results.forEach(function (r, i) {
      var label = i === 0 ? '半决赛' : '决赛';
      var oppCn = NT_OPP_INFO[r.opp].cn;
      var resultText = r.won ? '<span style="color:#4caf50;font-weight:700;">胜</span>' : '<span style="color:#f44336;font-weight:700;">负</span>';
      html += label + ' vs ' + oppCn + '：' + resultText + ' ' + r.scoreA + '-' + r.scoreB;
      if (r.userStats) html += '（你 ' + r.userStats.pts + '分' + r.userStats.reb + '板' + r.userStats.ast + '助）';
      html += '<br>';
    });
    html += '</div></div>';
    return html;
  }

  // ================================================================
  // 8. 事件绑定
  // ================================================================
  function bindNTHandlers() {
    var nt = STATE.nt;
    if (!nt) return;
    if (nt.phase === 'pick_legends') {
      var cbs = document.querySelectorAll('.nt-legend-cb');
      for (var i = 0; i < cbs.length; i++) {
        cbs[i].onchange = function () {
          var uid = parseInt(this.getAttribute('data-uid'));
          var idx = nt.selectedLegends.indexOf(uid);
          if (this.checked && idx < 0 && nt.selectedLegends.length < 3) {
            nt.selectedLegends.push(uid);
          } else if (!this.checked && idx >= 0) {
            nt.selectedLegends.splice(idx, 1);
          } else {
            // 选满 3 个，不让加
            this.checked = idx >= 0;
            if (nt.selectedLegends.length >= 3 && idx < 0) {
              alert('最多选 3 位名宿');
            }
          }
        };
      }
      var confirmBtn = document.getElementById('nt-confirm-legends');
      if (confirmBtn) confirmBtn.onclick = function () {
        if (nt.selectedLegends.length > 3) { alert('最多选 3 位名宿'); return; }
        nt.tournament = getTournament(nt.year);
        nt.phase = 'ready';
        renderNTScreen();
      };
    } else if (nt.phase === 'ready') {
      var startBtn = document.getElementById('nt-start');
      if (startBtn) startBtn.onclick = function () {
        startNTournament();
      };
    } else if (nt.phase === 'sfresult') {
      var toFinalBtn = document.getElementById('nt-tofinal');
      if (toFinalBtn) toFinalBtn.onclick = function () {
        advanceToFinal();
      };
    } else if (nt.phase === 'result') {
      var finishBtn = document.getElementById('nt-finish');
      if (finishBtn) finishBtn.onclick = function () {
        finishNT();
      };
    }
  }

  // ================================================================
  // 9. 国家队比赛流程
  // ================================================================
  // 一队一队模拟：打完一场出战报，用户点「下一场」再打
  function playNTGame(label, oppId) {
    var nt = STATE.nt;
    nt.phase = 'simulating';
    nt.simLabel = label;
    renderNTScreen();
    setTimeout(function () {
      var sim = simulateNTGame(oppId, nt.selectedLegends);
      nt.results.push({
        opp: oppId, label: label,
        won: sim.result.won, scoreA: sim.result.scoreA, scoreB: sim.result.scoreB,
        userStats: sim.userStats
      });
      if (label === 'SF') {
        if (sim.result.won) {
          // 半决赛胜 → 等用户点「进入决赛」再打
          nt.phase = 'sfresult';
          renderNTScreen();
        } else {
          // 半决赛负 = 铜牌，直接结算
          nt.medal = 'bronze';
          nt.honor = '四强';
          nt.finalRank = 'semifinal';
          nt.phase = 'result';
          awardNTMedal();
          renderNTScreen();
        }
      } else { // 决赛
        if (sim.result.won) {
          nt.medal = 'gold';
          nt.honor = '冠军';
          nt.finalRank = 'champion';
        } else {
          nt.medal = 'silver';
          nt.honor = '亚军';
          nt.finalRank = 'finalist';
        }
        nt.phase = 'result';
        awardNTMedal();
        renderNTScreen();
      }
    }, 800);
  }

  function startNTournament() {
    var nt = STATE.nt;
    playNTGame('SF', nt.tournament.pool[0]);
  }

  // 半决赛赢了之后，用户点「进入决赛」触发
  function advanceToFinal() {
    var nt = STATE.nt;
    playNTGame('F', nt.tournament.pool[1]);
  }

  function awardNTMedal() {
    var nt = STATE.nt;
    STATE.career = STATE.career || {};
    STATE.career.honors = STATE.career.honors || [];
    var label = nt.tournament.name + ' ' + nt.honor;
    if (STATE.career.honors.indexOf(label) < 0) STATE.career.honors.push(label);
    // 国家队人气加成
    if (typeof addProfileDelta === 'function') {
      if (nt.medal === 'gold') addProfileDelta('chinaPopularity', 5);
      else if (nt.medal === 'silver') addProfileDelta('chinaPopularity', 3);
      else if (nt.medal === 'bronze') addProfileDelta('chinaPopularity', 1);
    }
    // 国家队 OVR 累计加成（按成绩）
    var boost = 0;
    if (nt.medal === 'gold')   boost = 3;
    else if (nt.medal === 'silver') boost = 2;
    else if (nt.medal === 'bronze') boost = 1;
    STATE.nt.careerBoost = (STATE.nt.careerBoost || 0) + boost;
    // 记录已出征年份，防止同届重复打
    STATE.career.ntPlayedYears = STATE.career.ntPlayedYears || [];
    if (STATE.career.ntPlayedYears.indexOf(nt.year) < 0) {
      STATE.career.ntPlayedYears.push(nt.year);
    }
    // 记录到 events（退役汇总用）
    STATE.nt.events = STATE.nt.events || [];
    STATE.nt.events.push({
      year: nt.year,
      tournament: nt.tournament.name,
      medal: nt.medal,
      honor: nt.honor,
      boost: boost
    });
  }

  function finishNT() {
    // 清理临时状态，恢复 NBA 主线
    if (STATE._ntPrevCareerTeam != null) STATE.careerTeam = STATE._ntPrevCareerTeam;
    STATE._ntPrevCareerTeam = null;
    STATE._lineupCache = {};
    delete NBA2K_DATA['NT_CHN'];
    // 回到进入前的界面（训练营 or 我的卡片）
    var back = (STATE.nt && STATE.nt.returnTo) || 'mycard';
    if (back === 'training' && typeof renderTrainingCamp === 'function') {
      renderTrainingCamp();
    } else if (typeof showMyCard === 'function') {
      showMyCard();
    } else if (typeof showScreen === 'function') {
      showScreen('screen-mycard');
    }
  }

  // ================================================================
  // 10. 公开入口
  // ================================================================
  window.showNationalTeam = function (year, from) {
    if (!injectOpponents()) { alert('国家队对手注入失败'); return; }
    var curYear = year || getNTYear();
    // 同一休赛期（年份）只能出征一次，避免重复发奖 / 重复刷 OVR
    if (hasPlayedNTYear(curYear)) {
      alert('本届（' + curYear + '）国家队已出征过，不能重复出战');
      return;
    }
    initState(curYear);
    STATE.nt.tournament = getTournament(curYear);
    STATE.nt.returnTo = from || 'mycard';
    if (typeof showScreen === 'function') showScreen('screen-career');
    renderNTScreen();
  };

  // 从训练营进入国家队（休赛期专属入口）
  window.enterNationalTeamFromTraining = function () {
    window.showNationalTeam(null, 'training');
  };

  // 从我的卡片进入国家队（hook）
  var _origShowMyCard = window.showMyCard;
  // 不直接 hook（避免影响主流程），而是让用户在 MyCard 上手动点按钮调用 showNationalTeam

})();
