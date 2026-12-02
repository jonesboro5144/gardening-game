'use strict';

function getBestEarnings() {
  try { return Number(localStorage.getItem('rooftop-harvest-best')) || 0; }
  catch { return 0; }
}

function saveBestEarnings(session) {
  session.best = Math.max(session.best, session.world.stats.earnings);
  try { localStorage.setItem('rooftop-harvest-best', String(session.best)); }
  catch { /* The terrace remains playable with browser storage disabled. */ }
}

function createGardenSession(seed) {
  return {
    seed, world: createWorld(seed), gardener: createGardener(), effects: createEffects(seed),
    audio: createGardenAudio(), screen: 'title', best: getBestEarnings(), tool: 'plant',
    selectedSeed: 'radish', paused: false, staged: false, night: null, time: 0,
    message: '', messageTime: 0, regions: [], hover: null,
  };
}

function restartGarden(session) {
  session.world = createWorld(session.seed);
  session.gardener = createGardener();
  session.effects = createEffects(session.seed);
  session.screen = 'garden';
  session.tool = 'plant';
  session.selectedSeed = 'radish';
  session.message = 'Select a seed and plant it in an empty bed.';
  session.messageTime = 4;
  session.paused = false;
  session.night = null;
  session.hover = null;
}

function performGardenAction(session, action, point) {
  if (action.message) {
    session.message = action.message;
    session.messageTime = 3.6;
  }
  if (!action.kind) return;
  session.audio.play(action.kind);
  if (!point) return;
  const { x, y } = point;
  if (action.kind === 'sale') {
    floatReward(session.effects, x, y, action.amount);
    scatterSparks(session.effects, x, y, '#ffda75', 17);
    return;
  }
  guideGardener(session.gardener, point, action.kind);
  if (action.kind === 'harvest') {
    session.effects.jump = { x, y: y + 14, age: 0, id: action.id };
    scatterSparks(session.effects, x, y + 10, '#ffdf85', 22);
  }
  if (action.kind === 'plant' || action.kind === 'compost' || action.kind === 'clear') {
    scatterSparks(session.effects, x, y + 16, action.kind === 'clear' ? '#c6d775' : '#fff1ad', 10);
  }
}

function beginNight(session) {
  const report = endWorldDay(session.world);
  session.night = { report, age: 0, duration: 2.05 };
  session.audio.play('night');
  session.messageTime = 0;
}

function tickGarden(session, elapsed) {
  if (session.paused) return;
  session.time += elapsed;
  session.messageTime -= elapsed;
  if (session.night) {
    session.night.age += elapsed;
    if (session.night.age >= session.night.duration) {
      session.night = null;
      if (session.world.finished) {
        saveBestEarnings(session);
        session.screen = 'season';
      }
    }
  }
  animateEffects(session.effects, elapsed);
  animateGardener(session.gardener, elapsed, (gardener, bed) => {
    splashFromCan(session.effects, gardener, bed, Math.max(0, gardener.elapsed - gardener.travel));
  });
}

function startGarden() {
  const canvas = document.querySelector('#garden');
  const ctx = canvas.getContext('2d', { alpha: false });
  const params = new URLSearchParams(location.search);
  const seed = params.has('seed') ? Number(params.get('seed')) >>> 0 : Date.now() >>> 0;
  const session = createGardenSession(seed);
  stageScreenshot(session, params.get('shot'));
  bindGardenInput(canvas, session);
  paintFrame(ctx, session);
  let previous = performance.now();
  function frame(now) {
    if (!session.staged) {
      tickGarden(session, Math.min(0.05, (now - previous) / 1000));
      paintFrame(ctx, session);
    }
    previous = now;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (typeof document !== 'undefined') startGarden();
