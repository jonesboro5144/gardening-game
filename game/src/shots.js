'use strict';

function prepAutopilotBeds(world, minimum = 45) {
  for (const bed of world.beds) {
    if (bed.weed || bed.aphids) tendBed(world, bed.index, 'shovel');
    if (bed.crop && cropStage(bed.crop) < 3 && bed.moisture < minimum) {
      if (!world.can) refillCan(world);
      tendBed(world, bed.index, 'water');
    }
  }
}

function sowForShot(world, index, id) {
  if (world.beds[index].weed) tendBed(world, index, 'shovel');
  if (world.beds[index].crop) return;
  if (!world.seeds[id]) buySeed(world, id);
  tendBed(world, index, 'plant', id);
}

function harvestForShot(world, indices) {
  for (const index of indices) tendBed(world, index, 'harvest');
}

function growCoverGarden(world) {
  const sowing = {
    1: [[0,'radish'],[1,'radish'],[2,'lettuce'],[3,'lettuce'],[5,'sunflower'],[6,'tomato'],[7,'strawberry']],
    3: [[0,'lettuce'],[1,'radish']],
    5: [[4,'pumpkin'],[8,'tomato']],
    6: [[0,'radish'],[2,'sunflower']],
    7: [[6,'tomato']],
    8: [[1,'lettuce'],[3,'lettuce']],
    9: [[8,'pumpkin']],
    10: [[7,'strawberry']],
  };
  while (world.day <= 10) {
    prepAutopilotBeds(world);
    if (world.day === 3) { harvestForShot(world, [0, 1]); sellBasket(world); }
    if (world.day === 4) { harvestForShot(world, [2]); sellBasket(world); }
    if (world.day === 5) { harvestForShot(world, [1, 6, 7]); sellBasket(world); }
    if (world.day === 6) harvestForShot(world, [0]);
    if (world.day === 7) harvestForShot(world, [7]);
    if (world.day === 8) harvestForShot(world, [3]);
    if (world.day === 9) harvestForShot(world, [8]);
    for (const [index, id] of sowing[world.day] ?? []) sowForShot(world, index, id);
    if (world.day === 10) break;
    prepAutopilotBeds(world);
    endWorldDay(world);
  }
  for (const id of CROP_IDS) {
    if (!world.seeds[id] && world.coins - CROPS[id].cost >= 8) buySeed(world, id);
  }
}

function stageCoverShot(session) {
  const { world } = session;
  growCoverGarden(world);
  const middle = world.beds[4];
  const drier = world.beds.find(bed => bed.crop && bed.moisture < 100);
  const bed = middle.moisture < 100 ? middle : drier;
  refillCan(world);
  session.tool = 'water';
  session.selectedSeed = 'tomato';
  if (bed) performGardenAction(session, tendBed(world, bed.index, 'water'), BED_POINTS[bed.index]);
  tickGarden(session, 0.66);
}

function runMarketAutopilot(world, until) {
  const rotations = [
    ['lettuce','radish','strawberry'], ['tomato','sunflower','strawberry'],
    ['pumpkin','lettuce','radish'], ['radish','radish','lettuce'],
  ];
  while (!world.finished && world.day < until) {
    prepAutopilotBeds(world);
    harvestForShot(world, world.beds.filter(bed => bed.crop && cropStage(bed.crop) === 3).map(bed => bed.index));
    for (let order = 0; order < world.orders.length; order++) fillMarketOrder(world, order);
    sellBasket(world);
    const rotation = rotations[seasonIndex(world.day)];
    for (const bed of world.beds) {
      if (world.day < 28) sowForShot(world, bed.index, rotation[(bed.index + world.day) % rotation.length]);
    }
    prepAutopilotBeds(world);
    endWorldDay(world);
  }
}

function stageHarvestShot(session) {
  const { world } = session;
  growCoverGarden(world);
  const reserve = world.beds[7];
  while (world.day < LAST_DAY && (world.day < 16 || world.wanted === 'strawberry')) {
    if (world.day === 10) sellBasket(world);
    prepAutopilotBeds(world);
    if (!reserve.crop) sowForShot(world, reserve.index, 'strawberry');
    endWorldDay(world);
  }
  harvestForShot(world, [reserve.index]);
  performGardenAction(session, sellBasket(world), { x: 966, y: 383 });
  session.tool = 'harvest';
  const bed = world.beds.find(candidate => candidate.index === 5 && candidate.crop && cropStage(candidate.crop) === 3) ??
    world.beds.find(candidate => candidate.crop && cropStage(candidate.crop) === 3);
  if (bed) performGardenAction(session, tendBed(world, bed.index, 'harvest'), BED_POINTS[bed.index]);
  harvestForShot(world, [1, 2, 6, 8]);
  for (const [index, id] of [[1, 'radish'], [2, 'pumpkin'], [6, 'lettuce'], [8, 'radish']]) {
    sowForShot(world, index, id);
    tendBed(world, index, 'shovel');
  }
  prepAutopilotBeds(world);
  tickGarden(session, 0.30);
}

function stageScreenshot(session, shot) {
  if (!['cover', 'title', 'harvest', 'season'].includes(shot)) return;
  session.staged = true;
  session.time = 3.4;
  if (shot === 'title') {
    const previous = createWorld(session.seed);
    growCoverGarden(previous);
    runMarketAutopilot(previous, LAST_DAY + 1);
    session.best = previous.stats.earnings;
    return;
  }
  session.screen = 'garden';
  if (shot === 'cover') stageCoverShot(session);
  if (shot === 'harvest') stageHarvestShot(session);
  if (shot === 'season') {
    growCoverGarden(session.world);
    runMarketAutopilot(session.world, LAST_DAY + 1);
    session.best = session.world.stats.earnings;
    session.screen = 'season';
  }
}
