'use strict';

function pickGardenTarget(session, x, y) {
  for (const region of session.regions) {
    if (x >= region.x && x <= region.x + region.w && y >= region.y && y <= region.y + region.h) return region;
  }
  if (x >= TAP_POINT.x - 26 && x <= TAP_POINT.x + 147 && y >= TAP_POINT.y - 34 && y <= TAP_POINT.y + 20) return { type: 'tap' };
  const index = BED_POINTS.findIndex(point => Math.abs(x - point.x) <= 110 && y >= point.y - 38 && y <= point.y + 73);
  return index === -1 ? null : { type: 'bed', index };
}

function bindGardenInput(canvas, session) {
  const pointInCanvas = event => {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left) * WIDTH / bounds.width,
      y: (event.clientY - bounds.top) * HEIGHT / bounds.height,
    };
  };
  canvas.addEventListener('pointermove', event => {
    if (session.staged) return;
    const { x, y } = pointInCanvas(event);
    session.hover = pickGardenTarget(session, x, y);
    const menuButton = session.screen === 'title' || session.screen === 'season';
    canvas.style.cursor = (menuButton || (!session.paused && !session.night && session.hover)) ? 'pointer' : 'default';
  });
  canvas.addEventListener('pointerleave', () => { session.hover = null; });
  canvas.addEventListener('click', event => {
    if (session.staged) return;
    session.audio.unlock();
    const { x, y } = pointInCanvas(event);
    if (session.screen === 'title') {
      restartGarden(session);
      return;
    }
    if (session.screen === 'season' && x >= 373 && x <= 907 && y >= 505 && y <= 568) {
      restartGarden(session);
      return;
    }
    if (session.screen !== 'garden' || session.paused || session.night) return;
    const target = pickGardenTarget(session, x, y);
    if (!target) return;
    if (target.type === 'tool') session.tool = target.id;
    if (target.type === 'seed') {
      session.selectedSeed = target.id;
      session.tool = 'plant';
    }
    if (target.type === 'buy') {
      performGardenAction(session, buySeed(session.world, target.id));
      session.selectedSeed = target.id;
      session.tool = 'plant';
    }
    if (target.type === 'bed') {
      performGardenAction(session, tendBed(session.world, target.index, session.tool, session.selectedSeed), BED_POINTS[target.index]);
    }
    if (target.type === 'tap') performGardenAction(session, refillCan(session.world), TAP_POINT);
    if (target.type === 'sell') performGardenAction(session, sellBasket(session.world), { x: 1137, y: 347 });
    if (target.type === 'order') performGardenAction(session, fillMarketOrder(session.world, target.id), { x: 1137, y: 494 });
    if (target.type === 'day') beginNight(session);
  });
  window.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    if (session.staged && key !== 'r') return;
    if ([' ', 'enter', '1', '2', '3', '4', 'p', 'm', 'r'].includes(key)) event.preventDefault();
    if (event.repeat) return;
    if (key === 'r') {
      if (session.staged) session.best = getBestEarnings();
      session.staged = false;
      restartGarden(session);
    }
    if (key === 'm') {
      session.audio.toggle();
      if (!session.audio.muted) session.audio.unlock();
    }
    if (key === 'p' && session.screen === 'garden') session.paused = !session.paused;
    if (key === ' ' || key === 'enter') {
      session.audio.unlock();
      if (session.screen === 'title') restartGarden(session);
      else if (session.screen === 'garden' && !session.paused && !session.night) beginNight(session);
    }
    const tool = TOOLS[Number(key) - 1];
    if (tool && session.screen === 'garden' && !session.paused && !session.night) session.tool = tool.id;
  });
}
