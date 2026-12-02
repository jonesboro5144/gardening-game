'use strict';

function paintPanel(ctx, x, y, width, height, radius = 14) {
  roundBox(ctx, x, y + 4, width, height, radius, '#623a3638');
  roundBox(ctx, x, y, width, height, radius, '#fff0d4', '#fff6df');
  roundBox(ctx, x + 4, y + 4, width - 8, height - 8, radius - 3, null, '#e4bd973f');
}

function paintCoin(ctx, x, y, radius = 10) {
  oval(ctx, x + 1, y + 2, radius, radius, '#ad6d36');
  oval(ctx, x, y, radius, radius, '#f4be5e');
  oval(ctx, x, y, radius * 0.65, radius * 0.72, '#ffd888');
  strokePath(ctx, [[x,y-radius*0.42],[x,y+radius*0.42]], '#be783a', 1.4);
}

function paintButton(ctx, session, region, text, style = {}) {
  const { x, y, w, h, type, id } = region;
  const { fill = '#31584a', hover = '#397665', ink = '#fff3d2', size = 17 } = style;
  const active = session.hover?.type === type && session.hover.id === id;
  roundBox(ctx, x, y + 2, w, h, 8, '#774c3329');
  roundBox(ctx, x, y, w, h, 8, active ? hover : fill);
  label(ctx, text, x + w / 2, y + h / 2, size, ink, 'center', 800);
  session.regions.push(region);
}

function paintCalendar(ctx, world) {
  paintPanel(ctx, 237, 13, 729, 116);
  const season = SEASONS[seasonIndex(world.day)];
  label(ctx, 'DAY ' + world.day + ' / 28', 255, 38, 25, PALETTE.ink, 'left', 900);
  roundBox(ctx, 425, 25, 110, 27, 8, season.color);
  label(ctx, season.name.toUpperCase(), 480, 38, 14, PALETTE.ink, 'center', 900);
  label(ctx, 'Rooftop Harvest', 942, 38, 23, '#9c5942', 'right', 700, true);
  const left = 255;
  const step = 24.65;
  SEASONS.forEach((item, index) => {
    const x = left + index * 7 * step;
    label(ctx, item.name, x, 70, 14, '#6e493c', 'left', 800);
    for (let slot = 0; slot < 7; slot++) {
      const day = index * 7 + slot + 1;
      const cellX = x + slot * step;
      const current = day === world.day;
      ctx.globalAlpha = day < world.day ? 0.55 : 1;
      roundBox(ctx, cellX, 84, 20, 26, 4, current ? PALETTE.ink : item.color);
      ctx.globalAlpha = 1;
      label(ctx, day, cellX + 10, 97, 11, current ? '#fff4da' : PALETTE.ink, 'center', current ? 900 : 700);
      if (current) roundBox(ctx, cellX + 3, 114, 14, 3, 1.5, PALETTE.ink);
    }
  });
}

function paintTopHud(ctx, session) {
  const { world } = session;
  paintPanel(ctx, 15, 13, 210, 116);
  label(ctx, 'COINS', 30, 34, 13, '#7e5241', 'left', 850);
  paintCoin(ctx, 40, 63, 11);
  label(ctx, world.coins, 56, 61, world.coins >= 1000 ? 25 : 35, PALETTE.ink, 'left', 900);
  label(ctx, 'EARNED', 209, 34, 13, '#7e5241', 'right', 850);
  label(ctx, world.stats.earnings + ' / ' + EARNINGS_GOAL, 209, 63, 15, PALETTE.ink, 'right', 800);
  roundBox(ctx, 30, 97, 180, 12, 6, '#ead2b2');
  roundBox(ctx, 30, 97, 180 * Math.min(1, world.stats.earnings / EARNINGS_GOAL), 12, 6, '#789b67');
  paintCalendar(ctx, world);
  paintPanel(ctx, 978, 13, 287, 116);
  label(ctx, 'TODAY', 995, 32, 12, '#7e5241', 'left', 850);
  label(ctx, 'TOMORROW', 1126, 32, 12, '#7e5241', 'left', 850);
  paintWeatherIcon(ctx, world.weather, 1007, 57, 0.84);
  paintWeatherIcon(ctx, world.forecast, 1138, 57, 0.84);
  label(ctx, WEATHER[world.weather].label, 1027, 56, 17);
  label(ctx, world.finished ? '—' : WEATHER[world.forecast].label, 1158, 56, 17);
  strokePath(ctx, [[994,76],[1249,76]], '#e5c19e', 1);
  paintWateringCan(ctx, 1013, 98, 0.57, -0.1);
  for (let index = 0; index < CAN_CAPACITY; index++) {
    paintDrop(ctx, 1050 + index * 26, 98, 6, index < world.can ? PALETTE.teal : '#dac2a6');
  }
  label(ctx, world.can + '/' + CAN_CAPACITY, 1247, 99, 16, PALETTE.ink, 'right', 850);
}

function paintSeeds(ctx, session) {
  const { world, selectedSeed } = session;
  paintPanel(ctx, 15, 158, 220, 467);
  label(ctx, 'Seed pouch', 31, 184, 27, PALETTE.ink, 'left', 700, true);
  label(ctx, 'Select a seed or buy more', 31, 212, 13, PALETTE.muted);
  CROP_IDS.forEach((id, index) => {
    const y = 229 + index * 48;
    const selected = selectedSeed === id;
    const hovered = session.hover?.type === 'seed' && session.hover.id === id;
    roundBox(ctx, 26, y, 197, 42, 8, selected ? '#e4e5b1' : hovered ? '#f8dec0' : '#f8e5c8');
    if (selected) roundBox(ctx, 26, y + 5, 3, 32, 1.5, '#668355');
    paintCropToken(ctx, id, 47, y + 20, 23);
    label(ctx, CROPS[id].name, 66, y + 14, 15, PALETTE.ink, 'left', 800);
    const inSeason = cropInSeason(world, id);
    label(ctx, '×' + world.seeds[id] + '  ·  ' + CROPS[id].days + 'd' + (inSeason ? '  ↑' : ''),
      66, y + 31, 13, inSeason ? '#416044' : '#785243', 'left', 750);
    session.regions.push({ type: 'seed', id, x: 26, y, w: 147, h: 42 });
    paintButton(ctx, session, { type: 'buy', id, x: 174, y: y + 6, w: 43, h: 29 }, '+' + CROPS[id].cost,
      { fill: '#f0cc84', hover: '#ffc66a', ink: '#563521', size: 14 });
  });
  strokePath(ctx, [[30,523],[220,523]], '#ddba98', 1);
  const crop = CROPS[selectedSeed];
  const months = crop.seasons.map(index => SEASONS[index].name).join(' / ');
  const bonusText = months ? months + ' bonus' : 'Grows at full speed all year';
  label(ctx, bonusText, 31, 543, 14, '#416044', 'left', 800);
  const cropTip = {
    radish: 'Quick 2-day harvest', lettuce: 'Two cool-season bonuses', tomato: 'Uses extra water',
    strawberry: 'Regrows once in 2 days', sunflower: 'Boosts neighboring crops', pumpkin: 'Biggest fall harvest',
  };
  label(ctx, cropTip[selectedSeed], 31, 565, 14, PALETTE.muted);
  if (months) label(ctx, '+1 crop and +50% in season', 31, 586, 13, PALETTE.muted);
  label(ctx, 'Base sale', 31, 607, 14, PALETTE.muted, 'left', 700);
  paintCoin(ctx, 183, 607, 7);
  label(ctx, crop.price, 215, 607, 15, PALETTE.ink, 'right', 850);
}

function paintBasket(ctx, session) {
  const { world } = session;
  paintPanel(ctx, 1020, 158, 245, 258);
  label(ctx, 'Harvest basket', 1036, 184, 26, PALETTE.ink, 'left', 700, true);
  label(ctx, basketCount(world) + ' crops ready to sell', 1037, 213, 15, PALETTE.muted);
  CROP_IDS.forEach((id, index) => {
    const x = 1034 + index % 3 * 74;
    const y = 232 + Math.floor(index / 3) * 60;
    const count = world.basket[id];
    roundBox(ctx, x, y, 68, 53, 8, count ? '#f0dba9' : '#f6e2c8');
    ctx.globalAlpha = count ? 1 : 0.69;
    paintCropToken(ctx, id, x + 23, y + 25, 27);
    ctx.globalAlpha = 1;
    label(ctx, count, x + 55, y + 27, 18, PALETTE.ink, 'right', 850);
  });
  paintButton(ctx, session, { type: 'sell', x: 1034, y: 357, w: 216, h: 43 },
    'Sell basket  ·  ' + basketValue(world) + 'g', { fill: basketCount(world) ? '#31584a' : '#705645' });
}

function paintMarket(ctx, session) {
  const { world } = session;
  paintPanel(ctx, 1020, 427, 245, 198);
  label(ctx, 'Market orders', 1036, 452, 26, PALETTE.ink, 'left', 700, true);
  paintCropToken(ctx, world.wanted, 1045, 483, 18);
  label(ctx, CROPS[world.wanted].name + '  +50% today', 1062, 483, 15, '#6f442f', 'left', 850);
  world.orders.forEach((order, index) => {
    const y = 500 + index * 53;
    const ready = world.basket[order.id] >= order.quantity;
    roundBox(ctx, 1033, y, 218, 47, 7, ready ? '#e1e4b5' : '#f5dec1');
    const hover = session.hover?.type === 'order' && session.hover.id === index;
    label(ctx, order.customer, 1044, y + 13, 15, PALETTE.ink, 'left', 850);
    label(ctx, world.basket[order.id] + '/' + order.quantity + ' ' + CROPS[order.id].name,
      1044, y + 32, 13, PALETTE.muted, 'left', 700);
    paintButton(ctx, session, { type: 'order', id: index, x: 1178, y: y + 7, w: 66, h: 30 },
      hover && ready ? 'Deliver' : '+' + order.reward + 'g',
      { fill: ready ? '#31584a' : '#e9c389', hover: ready ? '#397665' : '#f7cf89',
        ink: ready ? '#fff3d2' : '#64412e', size: 14 });
  });
}

function paintToolIcon(ctx, id, x, y) {
  if (id === 'plant') {
    oval(ctx, x, y, 8, 11, '#bd8354', 0.64);
    strokePath(ctx, [[x-4,y+5],[x+4,y-6]], '#ffe0a5', 1.5);
  } else if (id === 'water') {
    paintWateringCan(ctx, x - 4, y, 0.58, -0.1);
  } else if (id === 'harvest') {
    oval(ctx, x, y-3, 9, 9, '#8a552d');
    oval(ctx, x, y-3, 6, 6, '#efc688');
    polygon(ctx, [[x-11,y-1],[x+11,y-1],[x+8,y+9],[x-8,y+9]], '#b78347');
    strokePath(ctx, [[x-8,y+3],[x+8,y+3]], '#f7d093', 1.6);
  } else {
    strokePath(ctx, [[x+8,y-10],[x-4,y+4]], '#995e3e', 4);
    polygon(ctx, [[x-3,y-1],[x+3,y+5],[x-5,y+11],[x-10,y+10],[x-11,y+5]], '#658b7e');
  }
}

function paintToolbar(ctx, session) {
  paintPanel(ctx, 15, 648, 1250, 59);
  TOOLS.forEach(({ id, label: title }, index) => {
    const x = 25 + index * 140;
    const selected = session.tool === id;
    const hover = session.hover?.type === 'tool' && session.hover.id === id;
    roundBox(ctx, x, 657, 132, 40, 8, selected ? '#dce1b4' : hover ? '#f3d5ab' : '#f7e2c4');
    roundBox(ctx, x + 6, 666, 22, 22, 5, selected ? '#3c6250' : '#e8c7a4');
    label(ctx, index + 1, x + 17, 677, 13, selected ? '#fff3d4' : PALETTE.ink, 'center', 850);
    paintToolIcon(ctx, id, x + 47, 677);
    label(ctx, title, x + 67, 676, 15, PALETTE.ink, 'left', 850);
    session.regions.push({ type: 'tool', id, x, y: 657, w: 132, h: 40 });
  });
  const help = session.messageTime > 0 ? session.message : 'Click a bed to ' + {
    plant: 'plant', water: 'water', harvest: 'harvest', shovel: 'clear or compost',
  }[session.tool];
  label(ctx, help, 593, 668, 15, PALETTE.ink, 'left', 750);
  label(ctx, 'Compost ×' + session.world.compost + '    ·    P Pause    ·    M ' + (session.audio.muted ? 'Unmute' : 'Mute'),
    593, 688, 13, PALETTE.muted);
  paintButton(ctx, session, { type: 'day', x: 1042, y: 656, w: 210, h: 44 },
    'End day   ·   Space', { fill: '#a74938', hover: '#b9563e', size: 19 });
}

function paintHud(ctx, session) {
  session.regions.length = 0;
  paintTopHud(ctx, session);
  paintSeeds(ctx, session);
  paintBasket(ctx, session);
  paintMarket(ctx, session);
  paintToolbar(ctx, session);
}

function paintNightReport(ctx, night) {
  const veil = Math.min(0.62, night.age * 2, (night.duration - night.age) * 2);
  ctx.save();
  ctx.globalAlpha = Math.min(1, veil * 2.1);
  ctx.fillStyle = '#3a24499c';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  paintPanel(ctx, 396, 259, 488, 197, 20);
  label(ctx, 'Day ' + night.report.day + ' at dusk', 640, 299, 33, PALETTE.ink, 'center', 700, true);
  const { growing, ripe, income, forecast, day } = night.report;
  label(ctx, growing + ' grew  ·  ' + ripe + ' ripened  ·  +' + income + 'g earned',
    640, 346, 20, PALETTE.ink, 'center', 750);
  if (day < LAST_DAY) {
    paintWeatherIcon(ctx, forecast, 561, 394, 0.9);
    label(ctx, 'Tomorrow  ·  ' + WEATHER[forecast].label, 584, 394, 17);
  } else label(ctx, 'The rooftop year has ended.', 640, 394, 17, PALETTE.muted, 'center');
  ctx.restore();
}
