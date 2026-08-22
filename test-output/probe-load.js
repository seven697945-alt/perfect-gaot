// 探针：用 jsdom 真实加载 nba-perfect-player.html，确认能否初始化、关键驱动函数是否存在、有无致命报错
const { JSDOM } = require('C:/Users/seven/.workbuddy/binaries/node/workspace/node_modules/jsdom');
const htmlPath = 'C:/Users/seven/WorkBuddy/2026-08-22-12-02-37/nba-perfect-player.html';

function makeCtx2d() {
  const handler = {
    get(t, prop) {
      if (prop === 'measureText') return () => ({ width: 10 });
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient' || prop === 'createPattern') return () => ({ addColorStop() {} });
      if (prop === 'getImageData') return () => ({ data: new Uint8ClampedArray(4), width: 1, height: 1 });
      if (prop === 'canvas') return { width: 300, height: 150 };
      if (prop === 'getContext') return () => makeCtx2d();
      if (typeof prop === 'symbol') return undefined;
      return () => {};
    },
    set() { return true; }
  };
  return new Proxy({}, handler);
}

JSDOM.fromFile(htmlPath, {
  runScripts: 'dangerously',
  resources: 'usable',
  pretendToBeVisual: true,
  url: 'file://' + htmlPath,
  beforeParse(window) {
    window.HTMLCanvasElement.prototype.getContext = function () { return makeCtx2d(); };
    window.matchMedia = window.matchMedia || function () { return { matches: false, media: '', addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; } }; };
    window.IntersectionObserver = window.IntersectionObserver || class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } };
    if (!window.requestAnimationFrame) window.requestAnimationFrame = (cb) => setTimeout(() => cb(Date.now()), 0);
    const store = {};
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k) => (k in store ? store[k] : null),
        setItem: (k, v) => { store[k] = String(v); },
        removeItem: (k) => { delete store[k]; },
        clear: () => { for (const k in store) delete store[k]; },
        key: (i) => Object.keys(store)[i] || null,
        get length() { return Object.keys(store).length; }
      }
    });
  }
}).then(dom => {
  const w = dom.window;
  let errCount = 0;
  w.addEventListener('error', e => { errCount++; console.log('WINDOW ERROR #' + errCount + ':', (e.error && e.error.stack) || e.message); });
  setTimeout(() => {
    const cands = ['goToCareer', 'showCBASeason', 'startNewSeason', 'showCareerStats', 'chooseDraftChoice', 'chooseOffseasonEvent', 'beginOffseason', 'renderTrainingCamp', 'selectCareerTeam', 'pullCareerHandle', 'renderCareerSpin', 'showPlayerRetirementChoice', 'startSeason', 'quickSimAllGames', 'showNextOffseasonEvent', 'enterNationalTeamFromTraining'];
    console.log('===== 关键函数可用性 =====');
    cands.forEach(fn => console.log('  ' + fn + ' = ' + typeof w[fn]));
    console.log('===== STATE 初始 =====');
    console.log('  STATE typeof =', typeof w.STATE, w.STATE ? '(exists)' : '(null)');
    if (w.STATE) {
      console.log('  STATE keys =', Object.keys(w.STATE).join(', '));
      console.log('  STATE.mode =', w.STATE.mode, '| position =', w.STATE.position, '| finalOVR =', w.STATE.finalOVR);
    }
    const allFns = Object.getOwnPropertyNames(w).filter(k => typeof w[k] === 'function' && /^(goTo|show|start|render|create|enter|begin|pull|select|confirm|init)/.test(k));
    console.log('===== 候选入口/驱动函数 (' + allFns.length + ' 个) =====');
    console.log(allFns.join(', '));
    console.log('===== 初始化错误数 =', errCount, '=====');
    process.exit(0);
  }, 6000);
}).catch(e => { console.log('FROMFILE ERROR', e && e.stack || e); process.exit(1); });
