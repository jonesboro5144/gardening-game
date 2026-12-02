'use strict';

function roundBox(ctx, x, y, width, height, radius, fill, stroke) {
  if (width <= 0 || height <= 0) return;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, Math.min(radius, width / 2, height / 2));
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
}

function oval(ctx, x, y, width, height, fill, angle = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, width, height, angle, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function polygon(ctx, points, fill) {
  ctx.beginPath();
  points.forEach(([x,y], index) => index ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function strokePath(ctx, points, color, width) {
  ctx.beginPath();
  points.forEach(([x,y], index) => index ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

function label(ctx, value, x, y, size = 17, color = PALETTE.ink, align = 'left', weight = 600, serif = false) {
  ctx.font = weight + ' ' + size + 'px ' + (serif ? 'Georgia, serif' : 'system-ui, sans-serif');
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.textAlign = align;
  ctx.fillText(value, x, y);
}

function paintDrop(ctx, x, y, radius, color) {
  ctx.beginPath();
  ctx.moveTo(x, y - radius * 1.45);
  ctx.bezierCurveTo(x + radius * 2.35, y + radius * 1.2, x + radius * 0.75, y + radius * 1.35, x, y + radius * 1.35);
  ctx.bezierCurveTo(x - radius * 0.75, y + radius * 1.35, x - radius * 2.35, y + radius * 1.2, x, y - radius * 1.45);
  ctx.fillStyle = color;
  ctx.fill();
}

function paintWeatherIcon(ctx, weather, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  if (weather !== 'rain') {
    const sunX = weather === 'sunny' ? 0 : -4;
    const sunY = weather === 'sunny' ? 0 : -4;
    for (let ray = 0; ray < 8; ray++) {
      const angle = ray * Math.PI / 4;
      strokePath(ctx, [[sunX+Math.cos(angle)*9,sunY+Math.sin(angle)*9],
        [sunX+Math.cos(angle)*12,sunY+Math.sin(angle)*12]], '#b66d32', 1.5);
    }
    oval(ctx, sunX, sunY, 7, 7, '#efb44e');
  }
  if (weather !== 'sunny') {
    const cloud = weather === 'rain' ? '#778bad' : '#ae9ca6';
    oval(ctx, 1, 1, 10, 4.4, cloud);
    oval(ctx, 2, -2, 6, 5.4, cloud);
    if (weather === 'rain') for (let i = -1; i <= 1; i++) paintDrop(ctx, 1 + i * 6, 9, 1.8, '#377c92');
  }
  ctx.restore();
}

const skylineLayers = ['#ad839a', '#987185', '#805f76'].map((color, layer) => {
  const random = createSeededRandom(498 + layer * 73);
  const buildings = [];
  let x = -12;
  while (x < WIDTH) {
    const width = 24 + random() * (layer === 2 ? 50 : 36);
    const height = 15 + random() ** 1.65 * (95 + layer * 7);
    const roof = Math.floor(random() * 4);
    buildings.push({ x, width, height, roof, light: random() > 0.4 });
    x += width + 3 + random() * 6;
  }
  return { color, buildings };
});

function paintSkyline(ctx, bottom) {
  skylineLayers.forEach(({ color, buildings }, layer) => {
    for (const { x, width, height, roof, light } of buildings) {
      const top = bottom - height - (2 - layer) * 16;
      roundBox(ctx, x, top, width, height + 34, 1, color);
      if (roof === 1) {
        roundBox(ctx, x + width * 0.3, top - 9, width * 0.4, 10, 1, color);
        strokePath(ctx, [[x+width/2,top-9],[x+width/2,top-16]], color, 1);
      } else if (roof === 2) {
        polygon(ctx, [[x,top+2],[x+width*0.5,top-9],[x+width,top+2]], color);
      } else if (roof === 3) {
        roundBox(ctx, x + 3, top - 3, width - 6, 4, 1, color);
      }
      if (layer > 0) {
        for (let windowY = top + 10; windowY < bottom - 3; windowY += 12) {
          for (let windowX = x + 6; windowX < x + width - 6; windowX += 9) {
            roundBox(ctx, windowX, windowY, 3, 4, 1, light ? '#ffc58a83' : '#efb5a950');
          }
        }
      }
    }
  });
}

function paintTerrace(ctx, world, time, sunX = 620) {
  const sky = ctx.createLinearGradient(0, 0, 0, 335);
  sky.addColorStop(0, '#a59bbc');
  sky.addColorStop(0.29, '#d6a8b9');
  sky.addColorStop(0.61, '#f9baa2');
  sky.addColorStop(1, '#ffd38d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const halo = ctx.createRadialGradient(sunX, 163, 26, sunX, 163, 168);
  halo.addColorStop(0, '#ffdf87c9');
  halo.addColorStop(1, '#ffda8900');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 168, 0, 336, 331);
  oval(ctx, sunX, 163, 30, 30, '#ffe6a2');
  for (const [x,y,w,h] of [[189,153,88,4],[363,178,74,3],[735,152,87,4],[957,169,83,4],[1095,127,62,3]]) {
    oval(ctx, x, y, w, h, '#ffe0c269', -0.03);
    oval(ctx, x + 33, y + 7, w * 0.65, h * 0.66, '#fbd1c181', -0.06);
  }
  paintSkyline(ctx, 223);
  const floor = ctx.createLinearGradient(0, 220, 0, 681);
  floor.addColorStop(0, '#e8a787');
  floor.addColorStop(0.55, '#edba95');
  floor.addColorStop(1, '#f4c9a0');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 226, WIDTH, 494);
  for (let row = 0; row < 10; row++) {
    const y = 237 + row ** 1.27 * 26;
    strokePath(ctx, [[0,y],[WIDTH,y]], '#ac685446', 1.4);
    strokePath(ctx, [[0,y+2],[WIDTH,y+2]], '#ffddaf88', 1);
  }
  for (let plank = -9; plank <= 9; plank++) {
    strokePath(ctx, [[640+plank*54,226],[640+plank*153,719]], '#ab695147', 1.2);
  }
  roundBox(ctx, 0, 212, WIDTH, 21, 0, '#a96f68');
  roundBox(ctx, 0, 209, WIDTH, 7, 0, '#f6c096');
  roundBox(ctx, 0, 229, WIDTH, 3, 0, '#94564b');
  for (let post = 7; post < WIDTH; post += 86) {
    roundBox(ctx, post, 189, 6, 26, 2, '#724c54');
    oval(ctx, post + 3, 189, 4.5, 2.8, '#a46c64');
  }
  strokePath(ctx, [[0,196],[WIDTH,196]], '#815259', 3);
  strokePath(ctx, [[0,199],[WIDTH,199]], '#f7c29b', 1);
  if (world.weather === 'rain') paintRain(ctx, time);
}

function paintRain(ctx, time) {
  for (let i = 0; i < 35; i++) {
    const x = 245 + (i * 113 + time * 42) % 790;
    const y = 128 + (i * 59 + time * 175) % 511;
    strokePath(ctx, [[x,y],[x+5,y+11]], '#d6f4f5a0', 1.5);
  }
}

function paintTap(ctx, hovered) {
  const { x, y } = TAP_POINT;
  oval(ctx, x, y + 16, 23, 6, '#935e4f');
  roundBox(ctx, x - 22, y + 3, 43, 13, 5, '#7b625c');
  roundBox(ctx, x - 19, y + 2, 37, 8, 4, '#bad0c0');
  strokePath(ctx, [[x-8,y+4],[x-8,y-20],[x+10,y-20],[x+10,y-12]], '#435f5a', 8);
  strokePath(ctx, [[x-9,y+1],[x-9,y-21],[x+7,y-21]], '#a3c2ad', 2.5);
  oval(ctx, x - 7, y - 28, 9, 3.5, '#b7543c');
  paintDrop(ctx, x + 10, y - 4, 3, '#7cd9d5');
  roundBox(ctx, x + 25, y - 22, 121, 28, 8, hovered ? '#ffdc8c' : '#fff0d0', '#b0785c');
  label(ctx, 'REFILL TAP', x + 85, y - 8, 13, PALETTE.ink, 'center', 850);
}

function paintBed(ctx, bed, point, time, hovered) {
  const { x, y } = point;
  const wet = bed.moisture / 100;
  polygon(ctx, [[x-106,y+45],[x+108,y+47],[x+132,y+73],[x-85,y+83]], '#934c3b44');
  polygon(ctx, [[x-93,y-27],[x+93,y-27],[x+111,y+40],[x-111,y+40]], '#d78b5a');
  polygon(ctx, [[x-84,y-20],[x+84,y-20],[x+99,y+34],[x-99,y+34]], wet > 0.4 ? '#613a2b' : '#79503b');
  strokePath(ctx, [[x-84,y-20],[x+84,y-20],[x+98,y+32]], '#a05f3d', 2);
  for (let grain = 0; grain < 27; grain++) {
    const gx = x - 82 + (grain * 73 + bed.index * 16) % 165;
    const gy = y - 15 + (grain * 27) % 47;
    oval(ctx, gx, gy, 2 + grain % 3, 0.9, grain % 2 ? '#edb27c55' : '#351c215c', -0.15);
  }
  for (const offset of [-56, 0, 56]) {
    oval(ctx, x + offset, y + 13, 19, 5, '#411e1c55');
    strokePath(ctx, [[x+offset-18,y+18],[x+offset-2,y+21],[x+offset+14,y+18]], '#ac71494d', 1.25);
  }
  if (bed.crop) {
    const sway = Math.sin(time * 2 + bed.index * 1.9) * 0.052;
    for (const [dx, dy, scale] of [[-54,8,0.88],[53,11,0.85],[0,25,1.04]]) {
      ctx.save();
      ctx.translate(x + dx, y + dy);
      ctx.scale(scale, scale);
      paintCropGrowth(ctx, bed.crop, 0, 0, sway + dx * 0.001);
      ctx.restore();
    }
  }
  if (bed.weed) {
    for (const [dx,dy] of [[-37,15],[21,26],[46,5]]) {
      for (let leaf = -1; leaf <= 1; leaf++) paintLeaf(ctx, x+dx, y+dy, leaf*0.61, 19, 4, '#8b9b48');
    }
  }
  if (bed.aphids) {
    for (const [dx,dy] of [[-40,-6],[-28,-10],[-31,1]]) {
      oval(ctx, x + dx, y + dy, 4.5, 3.3, '#a7c444', 0.6);
      strokePath(ctx, [[x+dx-3,y+dy-3],[x+dx+2,y+dy+3]], '#445523', 1);
    }
  }
  polygon(ctx, [[x-111,y+38],[x+111,y+38],[x+102,y+72],[x-103,y+72]], '#99543c');
  polygon(ctx, [[x-106,y+41],[x+107,y+41],[x+100,y+68],[x-100,y+68]], '#b96d49');
  strokePath(ctx, [[x-109,y+39],[x+109,y+39]], hovered ? '#fff3a5' : '#fbb982', hovered ? 4 : 3);
  for (const pin of [-1, 1]) {
    oval(ctx, x+pin*99, y+48, 2, 2, '#633a30');
    oval(ctx, x+pin*96, y+64, 2, 2, '#633a30');
  }
  strokePath(ctx, [[x-91,y+66],[x+90,y+66]], '#ed94645f', 1);
  const cropName = bed.crop ? CROPS[bed.crop.id].name : 'Empty bed';
  label(ctx, cropName, x-88, y+54, 15, '#fff1d1', 'left', 750);
  paintDrop(ctx, x+27, y+54, 4.2, '#a9ebe2');
  roundBox(ctx, x+37, y+49, 48, 10, 5, '#713f30');
  roundBox(ctx, x+37, y+49, 48 * wet, 10, 5, '#77d6ce');
  if (bed.fertility) oval(ctx, x+13, y+54, 3.2, 3.2, '#c6d580');
  if (bed.weed || bed.aphids) {
    paintBedFlag(ctx, x+59, y-23, bed.weed ? 'WEED' : 'APHIDS', '#834343', '#fff4d9');
  } else if (bed.crop && cropStage(bed.crop) === 3) {
    const bright = (Math.sin(time * 3 + bed.index) + 1) * 0.5;
    if (bright > 0.22) {
      polygon(ctx, [[x+76,y+6],[x+80,y],[x+84,y+6],[x+80,y+13]], '#ffd985');
      polygon(ctx, [[x-81,y+19],[x-78,y+14],[x-75,y+19],[x-78,y+24]], '#ffe29a');
    }
    paintBedFlag(ctx, x+60, y-29, 'READY!', '#f9d676', '#503221');
  }
}

function paintBedFlag(ctx, x, y, text, fill, ink) {
  roundBox(ctx, x-45, y-11, 90, 25, 7, '#4f2b273b');
  roundBox(ctx, x-46, y-14, 90, 25, 7, fill);
  polygon(ctx, [[x+17,y+9],[x+24,y+16],[x+30,y+9]], fill);
  label(ctx, text, x-1, y-1, 16, ink, 'center', 900);
}

function paintGardenScene(ctx, session) {
  const { world, gardener, time, hover } = session;
  paintTerrace(ctx, world, time);
  paintTap(ctx, hover?.type === 'tap');
  let gardenerPainted = false;
  for (const bed of world.beds) {
    const point = BED_POINTS[bed.index];
    if (!gardenerPainted && gardener.y < point.y) {
      paintGardener(ctx, gardener, time);
      gardenerPainted = true;
    }
    paintBed(ctx, bed, point, time, hover?.type === 'bed' && hover.index === bed.index);
  }
  if (!gardenerPainted) paintGardener(ctx, gardener, time);
  paintPollinators(ctx, time, world);
}

function paintTitleScreen(ctx, session) {
  paintTerrace(ctx, session.world, session.time, 1093);
  const displayIds = ['lettuce', 'tomato', 'sunflower', 'radish', 'strawberry', 'pumpkin'];
  displayIds.forEach((id, index) => {
    const bed = createBed(index);
    bed.crop = plantCrop(id);
    growCrop(bed.crop, CROPS[id].days);
    paintBed(ctx, bed, { x: 820 + (index % 2) * 240, y: 263 + Math.floor(index / 2) * 141 }, session.time, false);
  });
  paintGardener(ctx, { x: 948, y: 650, direction: -1, action: 'idle', elapsed: 0, travel: 0 }, session.time, 1.13);
  paintPollinators(ctx, session.time, session.world);
  paintPanel(ctx, 58, 61, 591, 592, 24);
  strokePath(ctx, [[94,120],[607,120]], '#deb893', 1);
  label(ctx, 'THE TERRACE ABOVE THE CITY', 94, 100, 15, '#895844', 'left', 850);
  label(ctx, 'Rooftop', 88, 183, 93, PALETTE.ink, 'left', 700, true);
  label(ctx, 'Harvest', 88, 266, 97, '#a74938', 'left', 700, true);
  label(ctx, 'Plant, water, and harvest your way to', 95, 338, 23);
  label(ctx, '300 coins across four seasons.', 95, 369, 23);
  strokePath(ctx, [[95,399],[607,399]], '#deb893', 1);
  label(ctx, '1 Plant    2 Water    3 Harvest    4 Shovel', 95, 425, 19);
  label(ctx, 'Click beds to tend them · Tap to refill', 95, 456, 17, PALETTE.muted);
  label(ctx, 'Space End day   P Pause   M Mute   R Restart', 95, 483, 16, PALETTE.muted);
  roundBox(ctx, 94, 519, 517, 62, 12, '#31584a');
  label(ctx, 'Start gardening', 115, 549, 25, '#fff0ca', 'left', 800);
  label(ctx, 'Click or press Space  →', 586, 549, 16, '#fff0ca', 'right', 650);
  label(ctx, 'BEST EARNINGS', 95, 614, 14, PALETTE.muted, 'left', 850);
  label(ctx, session.best + ' coins', 610, 614, 19, PALETTE.ink, 'right', 800);
}

function paintSeasonScreen(ctx, session) {
  const { world } = session;
  const stars = seasonStars(world.stats.earnings);
  ctx.fillStyle = '#68423b5c';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  paintPanel(ctx, 327, 75, 626, 570, 24);
  label(ctx, 'ROOFTOP HARVEST', 640, 112, 16, '#975d46', 'center', 850);
  label(ctx, 'Season complete', 640, 161, 53, PALETTE.ink, 'center', 700, true);
  for (let i = 0; i < 3; i++) paintStar(ctx, 579 + i * 61, 226, 25, i < stars ? '#e9a646' : '#e8ccab');
  label(ctx, 'FINAL EARNINGS', 640, 281, 19, PALETTE.muted, 'center', 850);
  label(ctx, world.stats.earnings + ' coins', 640, 326, 51, PALETTE.ink, 'center', 850);
  label(ctx, 'Goal ' + EARNINGS_GOAL + '  ·  Best ' + session.best, 640, 365, 18, PALETTE.muted, 'center', 650);
  strokePath(ctx, [[372,392],[908,392]], '#ddbb98', 1);
  const stats = [
    [world.stats.harvested, 'Harvested'], [world.stats.orders, 'Orders filled'], [world.stats.tended, 'Beds cleared'],
  ];
  stats.forEach(([value, title], index) => {
    const x = 458 + index * 182;
    label(ctx, value, x, 427, 29, PALETTE.ink, 'center', 850);
    label(ctx, title, x, 460, 17, PALETTE.muted, 'center', 700);
  });
  roundBox(ctx, 373, 505, 534, 63, 12, '#31584a');
  label(ctx, 'Grow another season', 640, 535, 23, '#fff0ca', 'center', 800);
  label(ctx, 'Press R to restart', 640, 601, 17, PALETTE.muted, 'center', 700);
}

function paintStar(ctx, x, y, radius, color) {
  const points = [];
  for (let point = 0; point < 10; point++) {
    const angle = point * Math.PI / 5 - Math.PI / 2;
    const length = radius * (point % 2 ? 0.46 : 1);
    points.push([x + Math.cos(angle)*length,y + Math.sin(angle)*length]);
  }
  polygon(ctx, points, color);
}

function paintFrame(ctx, session) {
  if (session.screen === 'title') {
    paintTitleScreen(ctx, session);
    return;
  }
  paintGardenScene(ctx, session);
  paintHud(ctx, session);
  paintEffects(ctx, session.effects);
  if (session.night) paintNightReport(ctx, session.night);
  if (session.screen === 'season') paintSeasonScreen(ctx, session);
  if (session.paused) {
    ctx.fillStyle = '#3b292785';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    paintPanel(ctx, 449, 273, 382, 161, 20);
    label(ctx, 'Paused', 640, 327, 41, PALETTE.ink, 'center', 700, true);
    label(ctx, 'Press P to return to the terrace', 640, 381, 19, PALETTE.muted, 'center');
  }
}
