'use strict';

function createEffects(seed) {
  return { random: createSeededRandom(seed ^ 0x8926ab), particles: [], jump: null };
}

function splashFromCan(effects, gardener, bed, elapsed) {
  const startX = gardener.x + gardener.direction * 72;
  const startY = gardener.y - 38;
  for (let drop = 0; drop < 33; drop++) {
    const duration = 0.44 + effects.random() * 0.23;
    const gravity = 270;
    const delay = drop * 0.023;
    const targetX = bed.x + (effects.random() - 0.5) * 63;
    const targetY = bed.y + 15 + effects.random() * 19;
    effects.particles.push({
      kind: 'water', x: startX, y: startY, age: elapsed - delay, life: duration,
      vx: (targetX - startX) / duration,
      vy: (targetY - startY - gravity * duration ** 2 / 2) / duration,
      gravity, size: 2 + effects.random() * 2.6,
    });
  }
}

function scatterSparks(effects, x, y, color, count) {
  for (let index = 0; index < count; index++) {
    const angle = effects.random() * Math.PI * 2;
    const speed = 25 + effects.random() * 80;
    effects.particles.push({
      kind: 'spark', x, y, color, age: 0, life: 0.4 + effects.random() * 0.55,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 25,
      gravity: 95, size: 1.8 + effects.random() * 3,
    });
  }
}

function floatReward(effects, x, y, amount) {
  effects.particles.push({ kind: 'reward', x, y, amount, age: 0, life: 1.7, vx: 0, vy: -43, gravity: 0 });
}

function animateEffects(effects, elapsed) {
  for (const particle of effects.particles) particle.age += elapsed;
  effects.particles = effects.particles.filter(particle => particle.age < particle.life);
  if (effects.jump) {
    effects.jump.age += elapsed;
    if (effects.jump.age >= 0.86) effects.jump = null;
  }
}

function paintEffects(ctx, effects) {
  for (const particle of effects.particles) {
    const { age, life, kind } = particle;
    if (age < 0 || kind === 'reward') continue;
    const x = particle.x + particle.vx * age;
    const y = particle.y + particle.vy * age + particle.gravity * age ** 2 / 2;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - age / life) * 2.6);
    if (kind === 'water') {
      oval(ctx, x, y, particle.size + 1.4, particle.size * 0.8 + 1, '#4a8587', Math.atan2(particle.vy, particle.vx));
      oval(ctx, x, y - 0.5, particle.size, particle.size * 0.67, '#b8fff3', Math.atan2(particle.vy, particle.vx));
    } else {
      const size = particle.size;
      polygon(ctx, [[x-size,y],[x,y-size*1.6],[x+size,y],[x,y+size*1.6]], particle.color);
    }
    ctx.restore();
  }
  if (effects.jump) {
    const { id, x, y, age } = effects.jump;
    paintCropToken(ctx, id, x + age * 42, y - Math.sin(age / 0.86 * Math.PI) * 72, 46);
  }
  for (const { x, y, age, life, vy, amount, kind } of effects.particles) {
    if (kind !== 'reward') continue;
    const height = y + vy * age;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - age / life) * 2.6);
    roundBox(ctx, x - 51, height - 25, 102, 38, 12, '#5b3926');
    oval(ctx, x - 32, height - 6, 9, 9, '#ffd177');
    label(ctx, '+' + amount, x + 10, height - 6, 26, '#fff0a8', 'center', 800);
    ctx.restore();
  }
}

function paintPollinators(ctx, time, world) {
  const sunflower = world.beds.find(bed => bed.crop?.id === 'sunflower' && cropStage(bed.crop) === 3);
  const flower = sunflower ? BED_POINTS[sunflower.index] : { x: 905, y: 195 };
  for (let index = 0; index < 3; index++) {
    const phase = time * 1.65 + index * 2.7;
    const x = flower.x + Math.cos(phase) * (30 + index * 12);
    const y = flower.y - 50 + Math.sin(phase * 1.4) * 22;
    oval(ctx, x - 1, y - 4, 4, 2 + Math.abs(Math.sin(time * 44)), '#fff5d7', -0.45);
    oval(ctx, x, y, 4.5, 3, '#4c352c', 0.25);
    roundBox(ctx, x - 2, y - 3, 3, 6, 1, '#efb541');
  }
  for (let index = 0; index < 2; index++) {
    const phase = time * 0.8 + index * 2.4;
    const x = 319 + index * 646 + Math.sin(phase) * 51;
    const y = 232 + Math.sin(phase * 1.8) * 17;
    const wing = 3 + Math.abs(Math.sin(time * 14)) * 5;
    oval(ctx, x - 3, y - 2, wing, 3.5, '#fae0a5', 0.63);
    oval(ctx, x + 3, y - 2, wing, 3.5, '#df8468', -0.63);
  }
}
