'use strict';

function createBed(index) {
  return { index, moisture: 35, fertility: 0, weed: false, aphids: false, crop: null };
}

function waterBed(bed) {
  if (bed.moisture === 100) return false;
  bed.moisture = Math.min(100, bed.moisture + 60);
  return true;
}

function adjacentBeds(beds, index) {
  return beds.filter(bed => {
    const across = Math.abs(index % 3 - bed.index % 3);
    const down = Math.abs(Math.floor(index / 3) - Math.floor(bed.index / 3));
    return across + down === 1;
  });
}

function advanceSoil(beds, weather, season, random) {
  const flowering = new Set(beds.filter(bed => bed.crop?.id === 'sunflower' &&
    cropStage(bed.crop) === 3 && !bed.aphids).map(bed => bed.index));
  let growing = 0;
  let ripe = 0;
  for (const bed of beds) {
    if (weather === 'rain') bed.moisture = 100;
    const crop = bed.crop;
    if (crop && !bed.aphids && bed.moisture > 0 && cropStage(crop) < 3) {
      const priorStage = cropStage(crop);
      const beeBonus = adjacentBeds(beds, bed.index).some(neighbor => flowering.has(neighbor.index)) ? 1 : 0;
      growCrop(crop, (1 + beeBonus) * (season === 3 && crop.id !== 'radish' ? 0.5 : 1));
      growing++;
      if (priorStage < 3 && cropStage(crop) === 3) ripe++;
    }
    const thirst = crop?.id === 'tomato' ? 10 : 0;
    if (weather !== 'rain') bed.moisture = Math.max(0, bed.moisture - WEATHER[weather].loss - thirst);
    if (!crop && random() < 0.22) bed.weed = true;
    if (crop && cropStage(crop) < 3 && random() < 0.10) bed.aphids = true;
  }
  return { growing, ripe };
}
