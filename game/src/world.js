'use strict';

function seasonIndex(day) {
  return Math.min(3, Math.floor((day - 1) / 7));
}

function rollWeather(random) {
  const chance = random();
  return chance < 0.55 ? 'sunny' : chance < 0.80 ? 'cloudy' : 'rain';
}

function createOrder(index) {
  const [id, customer, quantity, reward] = ORDER_CUSTOMERS[index % ORDER_CUSTOMERS.length];
  return { id, customer, quantity, reward };
}

function createWorld(seed) {
  const random = createSeededRandom(seed);
  const weatherRandom = createSeededRandom(seed ^ 2);
  const marketRandom = createSeededRandom(seed ^ 0x4515);
  return {
    random, weatherRandom, marketRandom, day: 1, weather: 'sunny', forecast: rollWeather(weatherRandom),
    wanted: 'radish', coins: 40, can: CAN_CAPACITY, compost: 0,
    seeds: { ...Object.fromEntries(CROP_IDS.map(id => [id, 0])), radish: 2, lettuce: 2 },
    basket: Object.fromEntries(CROP_IDS.map(id => [id, 0])),
    orders: [createOrder(0), createOrder(1)], nextOrder: 2,
    beds: BED_POINTS.map((_, index) => createBed(index)),
    stats: { earnings: 0, harvested: 0, orders: 0, tended: 0, planted: 0, watered: 0, sold: 0 },
    dayIncome: 0, finished: false, report: null,
  };
}

function cropInSeason(world, id) {
  return CROPS[id].seasons.includes(seasonIndex(world.day));
}

function marketUnitPrice(world, id) {
  return Math.round(CROPS[id].price * (cropInSeason(world, id) ? 1.5 : 1) *
    (world.wanted === id ? 1.5 : 1));
}

function basketCount(world) {
  return Object.values(world.basket).reduce((sum, count) => sum + count, 0);
}

function basketValue(world) {
  return CROP_IDS.reduce((sum, id) => sum + world.basket[id] * marketUnitPrice(world, id), 0);
}

function earnCoins(world, amount) {
  world.coins += amount;
  world.stats.earnings += amount;
  world.dayIncome += amount;
}

function buySeed(world, id) {
  if (world.finished || !Object.hasOwn(CROPS, id)) return { message: 'Choose a seed.' };
  const crop = CROPS[id];
  if (world.coins < crop.cost) return { message: 'You need more coins.' };
  world.coins -= crop.cost;
  world.seeds[id]++;
  return { kind: 'buy', message: crop.name + ' seed purchased' };
}

function sellBasket(world) {
  if (world.finished || !basketCount(world)) return { message: 'Your basket is empty.' };
  const amount = basketValue(world);
  world.stats.sold += basketCount(world);
  for (const id of CROP_IDS) world.basket[id] = 0;
  earnCoins(world, amount);
  return { kind: 'sale', amount, message: 'Basket sold at the market' };
}

function fillMarketOrder(world, slot) {
  const order = world.orders[slot];
  if (world.finished || !order || world.basket[order.id] < order.quantity) {
    return { message: 'Harvest more for this order.' };
  }
  world.basket[order.id] -= order.quantity;
  world.stats.sold += order.quantity;
  world.stats.orders++;
  earnCoins(world, order.reward);
  do {
    world.orders[slot] = createOrder(world.nextOrder++);
  } while (world.orders[slot].id === world.orders[1 - slot].id);
  return { kind: 'sale', amount: order.reward, message: order.customer + ' order delivered' };
}

function refillCan(world) {
  if (world.finished) return {};
  world.can = CAN_CAPACITY;
  return { kind: 'refill', message: 'Watering can refilled' };
}

function tendBed(world, index, tool, seed) {
  const bed = world.beds[index];
  if (world.finished || !bed) return {};
  if (bed.weed || bed.aphids) {
    const weed = bed.weed;
    if (weed) world.compost++;
    bed.weed = false;
    bed.aphids = false;
    world.stats.tended++;
    return { kind: 'clear', message: weed ? 'Weed pulled · +1 compost' : 'Aphids brushed away' };
  }
  if (tool === 'plant') {
    if (bed.crop) return { message: 'This bed already has a crop.' };
    if (!world.seeds[seed]) return { message: 'Buy this seed with its gold price button.' };
    world.seeds[seed]--;
    world.stats.planted++;
    bed.crop = plantCrop(seed);
    return { kind: 'plant', message: CROPS[seed].name + ' planted' };
  }
  if (tool === 'water') {
    if (!world.can) return { message: 'Can empty · refill at the tap' };
    if (!waterBed(bed)) return { message: 'This bed is already soaked.' };
    world.can--;
    world.stats.watered++;
    return { kind: 'water', message: 'Watered · soil moisture ' + bed.moisture + '%' };
  }
  if (tool === 'shovel') {
    if (!bed.crop || cropStage(bed.crop) === 3) return { message: 'Compost is for growing crops.' };
    if (!world.compost) return { message: 'Pull weeds to collect compost.' };
    world.compost--;
    bed.fertility = Math.min(3, bed.fertility + 1);
    advanceCropStage(bed.crop);
    return { kind: 'compost', message: 'Compost added · one stage of growth' };
  }
  if (tool === 'harvest') {
    if (!bed.crop || cropStage(bed.crop) < 3) return { message: 'Pick crops marked READY!' };
    const crop = bed.crop;
    const count = 1 + Number(cropInSeason(world, crop.id)) + Number(bed.fertility > 0);
    world.basket[crop.id] += count;
    world.stats.harvested += count;
    bed.fertility = Math.max(0, bed.fertility - 1);
    bed.crop = regrowCrop(crop);
    return {
      kind: 'harvest', id: crop.id, count,
      message: count + ' × ' + CROPS[crop.id].name + ' added to the basket',
    };
  }
  return {};
}

function endWorldDay(world) {
  if (world.finished) return world.report;
  const growth = advanceSoil(world.beds, world.weather, seasonIndex(world.day), world.random);
  world.report = { ...growth, day: world.day, income: world.dayIncome, forecast: world.forecast };
  world.dayIncome = 0;
  if (world.day === LAST_DAY) {
    world.finished = true;
    return world.report;
  }
  world.day++;
  world.weather = world.forecast;
  world.forecast = rollWeather(world.weatherRandom);
  world.wanted = CROP_IDS[Math.floor(world.marketRandom() * CROP_IDS.length)];
  if (world.weather === 'rain') for (const bed of world.beds) bed.moisture = 100;
  return world.report;
}

function seasonStars(earnings) {
  if (earnings >= EARNINGS_GOAL) return 3;
  if (earnings >= EARNINGS_GOAL * 0.67) return 2;
  return earnings > 0 ? 1 : 0;
}
