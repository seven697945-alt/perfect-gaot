/* =====================================================================
 * china-national-team.js
 * 中国国家队线 — 阶段2 prototype：注入 NBA2K_DATA['CHN'] / ['USA']，
 * 复用 HTML 内联的 simulate82StyleMatchup + samplePerfectPlayerSimulation 真打国际比赛。
 *
 * 名宿数据已 inline（INLINE_LEGENDS），fetch 仅做 best-effort 增量加载，
 * 所以 file:// / 任何 origin / 离线环境都能跑。
 *
 * 用法（玩家）：
 *   打开 nba-perfect-player.html 后，页面任意位置点击右下角"中国 vs 美国 模拟"按钮。
 *
 * 用法（开发者）：
 *   runChinaVsUSA()                                       // 默认阵容（姚明+阿联+大郅+刘玉栋+胡卫东+朱芳雨）
 *   runChinaVsUSA({ legendUids: ['cn_yao_1', ...] })       // 自选名宿
 *   window.NBA2K_DATA['CHN']                              // 查看已注入的中国队
 * ===================================================================== */
(function () {
  'use strict';

  // ===== 内联名宿池（与 assets/data/china-legends.json 同步）=====
  // 这样不依赖 fetch，file:// 协议或 preview panel 也能跑
  var INLINE_LEGENDS = {
    version: 1,
    rowCount: 10,
    layout: '中国男篮历史名宿巅峰卡',
    rows: [
      { uid: 'cn_yao_1', nameCn: '姚明', nameEn: 'Yao Ming', pos: 'C', peakAge: 26, ovr: 94, era: '2002-2011', tag: 'NBA状元/名人堂',
        attrs: { threePT: 30, MID: 55, FIN: 92, DNK: 88, HAN: 72, PAS: 60, PDEF: 48, IDEF: 96, BLK: 95, REB: 97, ATH: 52, STR: 95, CLU: 75 } },
      { uid: 'cn_yi_2', nameCn: '易建联', nameEn: 'Yi Jianlian', pos: 'PF', peakAge: 26, ovr: 88, era: '2007-2023', tag: 'NBA乐透/全面大前锋',
        attrs: { threePT: 72, MID: 80, FIN: 85, DNK: 82, HAN: 75, PAS: 62, PDEF: 62, IDEF: 82, BLK: 80, REB: 85, ATH: 82, STR: 78, CLU: 72 } },
      { uid: 'cn_wangzz_3', nameCn: '王治郅', nameEn: 'Wang Zhizhi', pos: 'C', peakAge: 27, ovr: 86, era: '1995-2010', tag: '技术型内线/亚洲冠军',
        attrs: { threePT: 62, MID: 85, FIN: 82, DNK: 65, HAN: 78, PAS: 65, PDEF: 55, IDEF: 82, BLK: 78, REB: 80, ATH: 72, STR: 72, CLU: 72 } },
      { uid: 'cn_liuyd_4', nameCn: '刘玉栋', nameEn: 'Liu Yudong', pos: 'PF', peakAge: 28, ovr: 87, era: '1993-2003', tag: '战神/CBA传奇',
        attrs: { threePT: 68, MID: 85, FIN: 88, DNK: 70, HAN: 72, PAS: 60, PDEF: 60, IDEF: 78, BLK: 55, REB: 82, ATH: 70, STR: 90, CLU: 85 } },
      { uid: 'cn_huwd_5', nameCn: '胡卫东', nameEn: 'Hu Weidong', pos: 'SG', peakAge: 26, ovr: 86, era: '1994-2003', tag: '中国乔丹/黄金一代',
        attrs: { threePT: 88, MID: 82, FIN: 80, DNK: 78, HAN: 82, PAS: 75, PDEF: 68, IDEF: 48, BLK: 38, REB: 60, ATH: 88, STR: 68, CLU: 82 } },
      { uid: 'cn_zhu_6', nameCn: '朱芳雨', nameEn: 'Zhu Fangyu', pos: 'SF', peakAge: 27, ovr: 84, era: '2003-2017', tag: 'CBA万分先生/大心脏',
        attrs: { threePT: 88, MID: 78, FIN: 78, DNK: 65, HAN: 72, PAS: 62, PDEF: 68, IDEF: 60, BLK: 42, REB: 72, ATH: 72, STR: 75, CLU: 82 } },
      { uid: 'cn_gong_7', nameCn: '巩晓彬', nameEn: 'Gong Xiaobin', pos: 'PF', peakAge: 27, ovr: 84, era: '1991-2003', tag: '逍遥王/技术全面',
        attrs: { threePT: 55, MID: 78, FIN: 82, DNK: 72, HAN: 75, PAS: 65, PDEF: 62, IDEF: 72, BLK: 58, REB: 75, ATH: 78, STR: 78, CLU: 72 } },
      { uid: 'cn_wangsp_8', nameCn: '王仕鹏', nameEn: 'Wang Shipeng', pos: 'SG', peakAge: 26, ovr: 82, era: '2003-2017', tag: '绝杀王/三分神射',
        attrs: { threePT: 88, MID: 75, FIN: 75, DNK: 58, HAN: 70, PAS: 58, PDEF: 55, IDEF: 42, BLK: 32, REB: 55, ATH: 72, STR: 68, CLU: 85 } },
      { uid: 'cn_bate_9', nameCn: '巴特尔', nameEn: 'Mengke Bateer', pos: 'C', peakAge: 28, ovr: 82, era: '1993-2011', tag: 'NBA冠军成员/力量型内线',
        attrs: { threePT: 25, MID: 55, FIN: 78, DNK: 75, HAN: 65, PAS: 55, PDEF: 50, IDEF: 88, BLK: 78, REB: 88, ATH: 60, STR: 92, CLU: 60 } },
      { uid: 'cn_suny_10', nameCn: '孙悦', nameEn: 'Sun Yue', pos: 'SG', peakAge: 24, ovr: 80, era: '2005-2020', tag: 'NBA冠军成员/防守型双能卫',
        attrs: { threePT: 72, MID: 68, FIN: 68, DNK: 65, HAN: 72, PAS: 72, PDEF: 78, IDEF: 62, BLK: 55, REB: 60, ATH: 80, STR: 68, CLU: 62 } }
    ]
  };

  var DEFAULT_LEGEND_UIDS = [
    'cn_yao_1', 'cn_yi_2', 'cn_wangzz_3', 'cn_liuyd_4', 'cn_huwd_5', 'cn_zhu_6'
  ];

  // ===== 名宿 JSON 行 → NBA2K_DATA 可消费的球员对象 =====
  function legendToPlayer(row) {
    return Object.assign({}, row, {
      name: row.nameCn,
      cname: row.nameCn,
      _lineupOvr: row.ovr,
      _isLegend: true
    });
  }

  // ===== 默认现役国手模板（5 人 OVR 78-82）=====
  function defaultCurrentGuoShou() {
    var rows = [
      { nameCn: '现役国手1', pos: 'PG', ovr: 80,
        attrs: { threePT: 75, MID: 75, FIN: 78, DNK: 60, HAN: 82, PAS: 85, PDEF: 78, IDEF: 42, BLK: 30, REB: 52, ATH: 82, STR: 65, CLU: 72 } },
      { nameCn: '现役国手2', pos: 'SG', ovr: 79,
        attrs: { threePT: 82, MID: 72, FIN: 75, DNK: 62, HAN: 72, PAS: 65, PDEF: 72, IDEF: 42, BLK: 32, REB: 55, ATH: 78, STR: 65, CLU: 72 } },
      { nameCn: '现役国手3', pos: 'SF', ovr: 81,
        attrs: { threePT: 78, MID: 78, FIN: 80, DNK: 68, HAN: 72, PAS: 65, PDEF: 72, IDEF: 55, BLK: 42, REB: 65, ATH: 78, STR: 70, CLU: 72 } },
      { nameCn: '现役国手4', pos: 'PF', ovr: 80,
        attrs: { threePT: 62, MID: 72, FIN: 80, DNK: 72, HAN: 68, PAS: 58, PDEF: 65, IDEF: 75, BLK: 68, REB: 78, ATH: 75, STR: 78, CLU: 68 } },
      { nameCn: '现役国手5', pos: 'C',  ovr: 79,
        attrs: { threePT: 42, MID: 62, FIN: 78, DNK: 72, HAN: 62, PAS: 55, PDEF: 52, IDEF: 82, BLK: 78, REB: 82, ATH: 65, STR: 82, CLU: 62 } }
    ];
    return rows.map(function (r) {
      return Object.assign({}, r, { name: r.nameCn, cname: r.nameCn, _lineupOvr: r.ovr });
    });
  }

  // ===== 默认玩家对象（从 STATE 取，没有就 85 / SF 兜底）=====
  function defaultUserPlayer() {
    var ovr = (typeof STATE !== 'undefined' && STATE.finalOVR) || 85;
    var pos = (typeof STATE !== 'undefined' && STATE.position) || 'SF';
    var attrs = (typeof STATE !== 'undefined' && STATE.attrs) || {
      threePT: 75, MID: 75, FIN: 78, DNK: 65, HAN: 75, PAS: 72,
      PDEF: 70, IDEF: 55, BLK: 45, REB: 62, ATH: 78, STR: 68, CLU: 72
    };
    return { nameCn: '我', cname: '我', name: '我', pos: pos, ovr: ovr, _lineupOvr: ovr, _isUser: true, attrs: attrs };
  }

  // ===== USA Dream Team 模板（12 人 OVR 79-95，梦之队强度）=====
  var USA_ROSTER = [
    { nameCn: 'USA-PG', pos: 'PG', ovr: 95,
      attrs: { threePT: 82, MID: 82, FIN: 90, DNK: 78, HAN: 92, PAS: 95, PDEF: 88, IDEF: 55, BLK: 38, REB: 62, ATH: 92, STR: 78, CLU: 88 } },
    { nameCn: 'USA-SG', pos: 'SG', ovr: 93,
      attrs: { threePT: 90, MID: 82, FIN: 82, DNK: 75, HAN: 82, PAS: 75, PDEF: 82, IDEF: 55, BLK: 35, REB: 62, ATH: 88, STR: 72, CLU: 85 } },
    { nameCn: 'USA-SF', pos: 'SF', ovr: 94,
      attrs: { threePT: 85, MID: 85, FIN: 88, DNK: 85, HAN: 80, PAS: 78, PDEF: 85, IDEF: 78, BLK: 65, REB: 78, ATH: 88, STR: 80, CLU: 85 } },
    { nameCn: 'USA-PF', pos: 'PF', ovr: 92,
      attrs: { threePT: 75, MID: 78, FIN: 88, DNK: 82, HAN: 72, PAS: 68, PDEF: 78, IDEF: 88, BLK: 82, REB: 88, ATH: 78, STR: 88, CLU: 78 } },
    { nameCn: 'USA-C',  pos: 'C',  ovr: 95,
      attrs: { threePT: 55, MID: 75, FIN: 95, DNK: 88, HAN: 78, PAS: 72, PDEF: 55, IDEF: 95, BLK: 95, REB: 95, ATH: 72, STR: 95, CLU: 80 } },
    { nameCn: 'USA-B1', pos: 'SG', ovr: 88,
      attrs: { threePT: 85, MID: 78, FIN: 80, DNK: 68, HAN: 75, PAS: 68, PDEF: 75, IDEF: 45, BLK: 35, REB: 58, ATH: 82, STR: 68, CLU: 78 } },
    { nameCn: 'USA-B2', pos: 'SF', ovr: 87,
      attrs: { threePT: 80, MID: 80, FIN: 82, DNK: 72, HAN: 75, PAS: 72, PDEF: 78, IDEF: 68, BLK: 55, REB: 72, ATH: 80, STR: 75, CLU: 78 } },
    { nameCn: 'USA-B3', pos: 'PF', ovr: 86,
      attrs: { threePT: 65, MID: 72, FIN: 82, DNK: 72, HAN: 68, PAS: 62, PDEF: 72, IDEF: 82, BLK: 75, REB: 82, ATH: 75, STR: 82, CLU: 72 } },
    { nameCn: 'USA-B4', pos: 'C',  ovr: 87,
      attrs: { threePT: 42, MID: 65, FIN: 85, DNK: 80, HAN: 65, PAS: 58, PDEF: 52, IDEF: 88, BLK: 88, REB: 88, ATH: 68, STR: 88, CLU: 68 } },
    { nameCn: 'USA-B5', pos: 'PG', ovr: 86,
      attrs: { threePT: 78, MID: 75, FIN: 78, DNK: 62, HAN: 82, PAS: 88, PDEF: 78, IDEF: 45, BLK: 32, REB: 55, ATH: 82, STR: 65, CLU: 75 } },
    { nameCn: 'USA-D1', pos: 'SG', ovr: 80,
      attrs: { threePT: 78, MID: 72, FIN: 72, DNK: 58, HAN: 68, PAS: 62, PDEF: 68, IDEF: 42, BLK: 30, REB: 52, ATH: 72, STR: 62, CLU: 68 } },
    { nameCn: 'USA-D2', pos: 'C',  ovr: 79,
      attrs: { threePT: 38, MID: 58, FIN: 75, DNK: 72, HAN: 55, PAS: 52, PDEF: 48, IDEF: 78, BLK: 78, REB: 80, ATH: 62, STR: 82, CLU: 58 } }
  ].map(function (p) {
    return Object.assign({ name: p.nameCn, cname: p.nameCn, _lineupOvr: p.ovr }, p);
  });

  // ===== 名宿池：先 inline，best-effort fetch 增量覆盖 =====
  var legendsCache = INLINE_LEGENDS;
  var fetchAttempted = false;

  function loadLegends() {
    if (fetchAttempted) return Promise.resolve(legendsCache);
    fetchAttempted = true;
    return fetch('assets/data/china-legends.json')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { if (d && d.rows) { legendsCache = d; console.log('[china-national-team] 已用 fetch 数据覆盖'); } return legendsCache; })
      .catch(function () { console.log('[china-national-team] fetch 失败，使用 inline 数据'); return legendsCache; });
  }

  // ===== 构造中国队 12 人 roster =====
  function buildChinaRoster(opts) {
    opts = opts || {};
    var uids = opts.legendUids || DEFAULT_LEGEND_UIDS;
    var legends = uids
      .map(function (u) { return (legendsCache.rows.find(function (r) { return r.uid === u; }) || null); })
      .filter(Boolean)
      .map(legendToPlayer);
    var current = opts.currentGuoShou || defaultCurrentGuoShou();
    var user = opts.userPlayer || defaultUserPlayer();
    return [user].concat(current).concat(legends);
  }

  // ===== 注入 NBA2K_DATA =====
  function ensureUSAInjected() {
    if (typeof window.NBA2K_DATA === 'undefined') return false;
    if (!window.NBA2K_DATA['USA']) window.NBA2K_DATA['USA'] = USA_ROSTER;
    return true;
  }

  function injectChina(opts) {
    return loadLegends().then(function () {
      if (!ensureUSAInjected()) return false;
      window.NBA2K_DATA['CHN'] = buildChinaRoster(opts);
      return true;
    });
  }

  // ===== 公开 API：单场 =====
  window.simulateNationalTeamGame = function (opts) {
    return injectChina(opts).then(function (ok) {
      if (!ok || typeof simulate82StyleMatchup !== 'function') return null;
      return simulate82StyleMatchup('CHN', 'USA', { teamAHome: false, neutralState: true, includeBoxScore: false });
    });
  };

  // ===== 公开 API：prototype 400 场 =====
  window.runChinaVsUSA = function (opts) {
    setButtonState('loading', '中国 vs 美国 模拟中...');
    return injectChina(opts).then(function (ok) {
      if (!ok) { setButtonState('error', 'NBA2K_DATA 未就绪'); alert('国家队注入失败，请确认已打开 nba-perfect-player.html 主页面（不是 preview 卡片）'); return null; }
      if (typeof window.samplePerfectPlayerSimulation !== 'function') {
        setButtonState('error', 'sim 引擎未加载');
        alert('samplePerfectPlayerSimulation 未找到，请稍候页面完全加载');
        return null;
      }
      var report = window.samplePerfectPlayerSimulation('CHN', 'USA', 400);
      var msg =
        '中国 vs 美国 · 模拟 400 场\n\n' +
        '中国胜率：' + (report.winRate * 100).toFixed(1) + '%\n' +
        '中国场均：' + report.avgA.toFixed(1) + ' 分\n' +
        '美国场均：' + report.avgB.toFixed(1) + ' 分\n' +
        '单场最高：' + report.maxScore + '   最低：' + report.minScore;
      console.log('[China vs USA]', report);
      console.log('[China roster]', window.NBA2K_DATA['CHN']);
      setButtonState('ready', '中国 vs 美国 模拟 · ' + (report.winRate * 100).toFixed(1) + '% 胜率');
      alert(msg);
      return report;
    });
  };

  // ===== 浮动调试按钮 =====
  function setButtonState(state, text) {
    var btn = document.getElementById('china-debug-btn');
    if (!btn) return;
    btn.textContent = text;
    btn.setAttribute('data-state', state);
    btn.disabled = (state === 'loading');
  }

  function mountDebugButton() {
    if (document.getElementById('china-debug-btn')) return;
    var btn = document.createElement('button');
    btn.id = 'china-debug-btn';
    btn.textContent = '中国 vs 美国 模拟';
    btn.setAttribute('data-state', 'ready');
    btn.style.cssText =
      'position:fixed;right:14px;bottom:14px;z-index:9999;padding:10px 14px;' +
      'border:0;border-radius:10px;background:#ff6b35;color:#fff;' +
      'font-weight:600;font-size:13px;cursor:pointer;' +
      'box-shadow:0 2px 12px rgba(45,31,14,0.18);font-family:inherit;' +
      'transition:background .15s;';
    btn.addEventListener('click', function () { window.runChinaVsUSA(); });
    btn.addEventListener('mouseenter', function () { if (btn.getAttribute('data-state') === 'ready') btn.style.background = '#ff8a5c'; });
    btn.addEventListener('mouseleave', function () { btn.style.background = '#ff6b35'; });
    document.body.appendChild(btn);
    console.log('[china-national-team] 浮动按钮已挂载');
  }

  function mountWhenReady(attempts) {
    attempts = attempts || 0;
    if (document.body) { mountDebugButton(); return; }
    if (attempts > 60) {
      console.warn('[china-national-team] body 未出现，按钮挂载放弃');
      return;
    }
    setTimeout(function () { mountWhenReady(attempts + 1); }, 50);
  }

  // ===== 启动 =====
  function init() {
    mountWhenReady();
    ensureUSAInjected();
    loadLegends().then(function () {
      if (ensureUSAInjected()) {
        window.NBA2K_DATA['CHN'] = buildChinaRoster();
      }
    });
  }

  // 立即启动（不依赖 DOMContentLoaded）
  init();
})();