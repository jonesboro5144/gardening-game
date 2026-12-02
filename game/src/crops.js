'use strict';

function plantCrop(id) {
  return { id, age: 0, target: CROPS[id].days, harvested: false };
}

function cropStage(crop) {
  if (crop.age >= crop.target) return 3;
  if (crop.age === 0 && !crop.harvested) return 0;
  return crop.age >= crop.target * 0.58 || crop.harvested ? 2 : 1;
}

function growCrop(crop, amount) {
  crop.age = Math.min(crop.target, crop.age + amount);
}

function advanceCropStage(crop) {
  const nextAge = [0.5, crop.target * 0.58, crop.target, crop.target][cropStage(crop)];
  growCrop(crop, nextAge - crop.age);
}

function regrowCrop(crop) {
  const days = CROPS[crop.id].regrow;
  return days && !crop.harvested ? { id: crop.id, age: 0, target: days, harvested: true } : null;
}

function paintLeaf(ctx, x, y, angle, length, width, color, veins = '#d3de86') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-width, -length * 0.28, -width * 0.92, -length * 0.76, 0, -length);
  ctx.bezierCurveTo(width, -length * 0.76, width, -length * 0.28, 0, 0);
  ctx.fill();
  strokePath(ctx, [[0, -2], [1, -length * 0.72]], veins, 1);
  ctx.restore();
}

function paintBlossom(ctx, x, y, radius, petals, petalColor, centerColor) {
  for (let petal = 0; petal < petals; petal++) {
    const angle = petal / petals * Math.PI * 2;
    oval(ctx, x + Math.cos(angle) * radius * 0.72, y + Math.sin(angle) * radius * 0.72,
      radius * 0.62, radius * 0.33, petalColor, angle);
  }
  oval(ctx, x, y, radius * 0.62, radius * 0.62, centerColor);
}

function paintCropToken(ctx, id, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 28, size / 28);
  if (id === 'radish') {
    paintLeaf(ctx, 0, -3, -0.59, 16, 5, '#59983f');
    paintLeaf(ctx, 0, -3, 0.69, 15, 5, '#86b853');
    oval(ctx, 0, 4, 10, 9, '#ca4668', -0.25);
    strokePath(ctx, [[1, 12], [-1, 16], [-5, 17]], '#fff0cb', 1.5);
    oval(ctx, -3, 2, 4, 2, '#f1889a', -0.4);
  } else if (id === 'lettuce') {
    for (let leaf = 0; leaf < 7; leaf++) {
      paintLeaf(ctx, 0, 7, (leaf - 3) * 0.49, 21 - Math.abs(leaf - 3), 8,
        ['#548538', '#7ca63d', '#a4ba50'][leaf % 3]);
    }
    oval(ctx, 0, 7, 11, 5, '#86a744');
  } else if (id === 'tomato') {
    oval(ctx, 0, 2, 13, 11, '#df563b');
    oval(ctx, -4, -1, 5, 3, '#fa9160', -0.4);
    polygon(ctx, [[0, -12], [2, -7], [9, -7], [4, -4], [0, -5], [-8, -4], [-4, -8]], '#426a39');
  } else if (id === 'strawberry') {
    ctx.fillStyle = '#d74c5d';
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.bezierCurveTo(-6, 14, -20, -5, -10, -10);
    ctx.bezierCurveTo(-5, -13, 7, -13, 11, -9);
    ctx.bezierCurveTo(19, -3, 7, 13, 0, 14);
    ctx.fill();
    polygon(ctx, [[0, -16], [3, -10], [10, -10], [4, -6], [1, -8], [-6, -6], [-4, -10]], '#528343');
    for (const [sx, sy] of [[-6,-2],[5,-2],[0,3],[-5,6],[3,8]]) oval(ctx, sx, sy, 0.9, 1.5, '#ffe38e', 0.3);
  } else if (id === 'sunflower') {
    paintBlossom(ctx, 0, 0, 11, 10, '#f6bf45', '#75432b');
    for (const [sx, sy] of [[-3,-1],[3,2],[1,-4],[-1,4]]) oval(ctx, sx, sy, 1, 1, '#c48239');
  } else if (id === 'pumpkin') {
    oval(ctx, 0, 2, 16, 10, '#ce632b');
    oval(ctx, -7, 2, 8, 10, '#eb8736', -0.18);
    oval(ctx, 7, 2, 8, 10, '#ec8733', 0.18);
    oval(ctx, 0, 2, 7, 11, '#f3a043');
    strokePath(ctx, [[0, -8], [1, -13], [6, -14]], '#687239', 3);
  }
  ctx.restore();
}

const cropSprouts = {
  radish: { stem: '#b46871', height: 14, leaf: 13, width: 4, angles: [-0.76, 0.63] },
  lettuce: { stem: '#83a54e', height: 10, leaf: 14, width: 6, angles: [-1, -0.12, 0.87] },
  tomato: { stem: '#79a649', height: 22, leaf: 15, width: 4, angles: [-0.74, 0.76] },
  strawberry: { stem: '#ab7760', height: 11, leaf: 10, width: 5, angles: [-1.04, 0.04, 1.02] },
  sunflower: { stem: '#8aa44c', height: 21, leaf: 14, width: 7, angles: [-0.97, 0.84] },
  pumpkin: { stem: '#648b40', height: 10, leaf: 17, width: 7, angles: [-1.24, 0.62] },
};

function paintCropSprout(ctx, id) {
  const { stem, height, leaf, width, angles } = cropSprouts[id];
  strokePath(ctx, [[0, 0], [-1, -height * 0.55], [2, -height]], stem, 2);
  angles.forEach((angle, index) => {
    paintLeaf(ctx, 0, -height * 0.73 + index * 2, angle, leaf, width, index % 2 ? '#a4b85a' : '#70a14b');
  });
}

function paintCropGrowth(ctx, crop, x, y, sway) {
  const stage = cropStage(crop);
  ctx.save();
  ctx.translate(x, y);
  oval(ctx, 0, 0, stage === 0 ? 13 : 24, 6, '#49281e');
  if (stage === 0) {
    oval(ctx, 0, -2, 10, 4, '#aa6b46');
    oval(ctx, 0, -4, 3, 1.9, CROPS[crop.id].color, -0.4);
    ctx.restore();
    return;
  }
  ctx.rotate(sway);
  if (stage === 1) {
    paintCropSprout(ctx, crop.id);
    ctx.restore();
    return;
  }
  const ripe = stage === 3;
  if (crop.id === 'lettuce') {
    for (let leaf = 0; leaf < 9; leaf++) {
      const angle = (leaf - 4) * 0.36;
      paintLeaf(ctx, 0, 1, angle, (ripe ? 42 : 28) - Math.abs(leaf - 4) * 2,
        ripe ? 14 : 9, ['#608638', '#88a945', '#abc054'][leaf % 3]);
    }
    paintCropToken(ctx, crop.id, 0, -10, ripe ? 27 : 16);
  } else if (crop.id === 'sunflower') {
    const height = ripe ? 56 : 44;
    strokePath(ctx, [[0, 0], [1, -height / 2], [-2, -height]], '#749b41', 4);
    paintLeaf(ctx, 0, -15, -1.03, 30, 10, '#538442');
    paintLeaf(ctx, 0, -26, 1.05, 32, 10, '#86a74a');
    if (ripe) paintCropToken(ctx, crop.id, -2, -height, 39);
    else paintLeaf(ctx, -2, -height + 4, 0.1, 12, 7, '#a8a947');
  } else if (crop.id === 'pumpkin') {
    strokePath(ctx, [[-29, 0], [-13, 3], [0, -11], [15, -6], [28, -11]], '#75a14c', 3);
    paintLeaf(ctx, -12, -5, -0.9, 32, 13, '#719d49');
    paintLeaf(ctx, 8, -8, 0.7, 30, 12, '#679642');
    if (ripe) paintCropToken(ctx, crop.id, 4, -6, 37);
    else paintBlossom(ctx, 20, -11, 5, 5, '#f6c95a', '#e39738');
  } else {
    const height = crop.id === 'tomato' ? 45 : 29;
    if (crop.id === 'tomato') {
      strokePath(ctx, [[7, 6], [7, -53]], '#cd985d', 2);
      strokePath(ctx, [[3, -23], [11, -23]], '#ead9aa', 2);
    }
    strokePath(ctx, [[0, 0], [-1, -height / 2], [1, -height]], '#75a14c', 3);
    for (const [lx, ly, angle] of [[0,-10,-1],[0,-16,0.95],[0,-height+9,-0.58],[0,-height+4,0.41]]) {
      paintLeaf(ctx, lx, ly, angle, crop.id === 'radish' ? 21 : 24, 7, angle > 0 ? '#8eae50' : '#5d9046');
    }
    if (ripe && crop.id === 'radish') {
      paintCropToken(ctx, crop.id, 0, -5, 30);
    } else if (ripe) {
      paintCropToken(ctx, crop.id, -13, -height + 15, 24);
      paintCropToken(ctx, crop.id, 13, -height + 24, 23);
      paintCropToken(ctx, crop.id, 2, -height + 33, 19);
    } else if (crop.id !== 'radish') {
      paintBlossom(ctx, -12, -height + 9, 5, 5, crop.id === 'tomato' ? '#f9cb57' : '#fff0e3', '#df9c46');
      paintBlossom(ctx, 12, -height + 16, 4, 5, '#ffedbc', '#df9c46');
    } else {
      oval(ctx, 0, -1, 7, 4, '#bd4b60');
    }
  }
  ctx.restore();
}
