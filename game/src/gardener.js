'use strict';

function createGardener() {
  return { x: 743, y: 506, fromX: 743, fromY: 506, toX: 743, toY: 506,
    direction: 1, action: 'idle', elapsed: 0, travel: 0, target: null, poured: false };
}

function guideGardener(gardener, point, kind) {
  const side = point.x === BED_POINTS[0].x ? 1 : -1;
  gardener.fromX = gardener.x;
  gardener.fromY = gardener.y;
  gardener.toX = kind === 'refill' ? point.x - 27 : point.x + side * 118;
  gardener.toY = kind === 'refill' ? point.y + 36 : point.y + 50;
  gardener.direction = side === 1 ? -1 : 1;
  gardener.travel = Math.min(0.42, Math.hypot(gardener.toX - gardener.x, gardener.toY - gardener.y) / 760);
  gardener.elapsed = 0;
  gardener.action = kind;
  gardener.target = point;
  gardener.poured = false;
}

function animateGardener(gardener, time, onPour) {
  gardener.elapsed += time;
  const progress = gardener.travel ? Math.min(1, gardener.elapsed / gardener.travel) : 1;
  const motion = progress * progress * (3 - 2 * progress);
  gardener.x = gardener.fromX + (gardener.toX - gardener.fromX) * motion;
  gardener.y = gardener.fromY + (gardener.toY - gardener.fromY) * motion;
  if (gardener.action === 'water' && progress === 1 && !gardener.poured) {
    gardener.poured = true;
    onPour(gardener, gardener.target);
  }
}

function paintWateringCan(ctx, x, y, scale = 1, tilt = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(tilt);
  oval(ctx, -11, -3, 11, 10, '#235455');
  oval(ctx, -11, -3, 7, 6, '#eac195');
  polygon(ctx, [[8, 5], [12, -2], [30, -13], [32, -8], [17, 8]], '#377e79');
  oval(ctx, 31, -11, 4, 6, '#8cc8b0', -0.4);
  roundBox(ctx, -13, -9, 28, 23, 6, '#32877e');
  roundBox(ctx, -10, -6, 19, 3, 1.5, '#86c7af');
  oval(ctx, 1, -8, 8, 2.2, '#245f5d');
  ctx.restore();
}

function paintGardener(ctx, gardener, time, size = 1) {
  const { x, y, direction, action, elapsed, travel } = gardener;
  const moving = elapsed < travel;
  const pouring = action === 'water' && !moving && elapsed - travel < 1.1;
  const step = moving ? Math.sin(elapsed * 35) * 5 : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(direction * size, size);
  oval(ctx, -2, 0, 25, 6, '#8b594d60');
  strokePath(ctx, [[-8,-27],[-9-step,-10],[-12-step,-2]], '#37544d', 10);
  strokePath(ctx, [[7,-28],[8+step,-12],[10+step,-3]], '#49655a', 10);
  roundBox(ctx, -19 - step, -7, 17, 7, 3, '#573931');
  roundBox(ctx, 5 + step, -7, 16, 7, 3, '#573931');
  roundBox(ctx, -17, -62, 33, 38, 9, '#f5d08b');
  polygon(ctx, [[-11,-62],[-6,-62],[-3,-47],[9,-47],[9,-61],[15,-61],[15,-27],[-14,-27],[-14,-44]], '#4b7666');
  roundBox(ctx, -7, -44, 13, 10, 2, '#6c9380');
  strokePath(ctx, [[-15,-54],[-20,-40],[-15,-31]], '#a55d44', 7);
  const handY = pouring ? -49 : -29;
  strokePath(ctx, [[12,-54],[20,-45],[pouring ? 34 : 24, handY]], '#bc7652', 8);
  oval(ctx, 1, -71, 15, 16, '#754832');
  oval(ctx, 5, -69, 11, 13, '#c98a60');
  oval(ctx, 11, -70, 1.4, 1.5, '#422b2a');
  oval(ctx, -1, -82, 28, 7, '#9a6236', -0.1);
  oval(ctx, -1, -84, 27, 6, '#edb96b', -0.1);
  roundBox(ctx, -16, -100, 30, 17, 7, '#f1c77e');
  roundBox(ctx, -16, -89, 30, 5, 2, '#ba7849');
  strokePath(ctx, [[-13,-96],[-4,-98],[4,-97]], '#ffe0a2', 1.5);
  paintWateringCan(ctx, pouring ? 46 : 34, handY + 5 + Math.sin(time * 3) * 1.2, 0.92, pouring ? 0.5 : -0.16);
  oval(ctx, pouring ? 34 : 24, handY, 4, 4, '#d2956a');
  ctx.restore();
}
