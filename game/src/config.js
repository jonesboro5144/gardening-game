'use strict';

const WIDTH = 1280;
const HEIGHT = 720;
const LAST_DAY = 28;
const EARNINGS_GOAL = 300;
const CAN_CAPACITY = 6;
const PALETTE = {
  ink: '#472923', muted: '#745043', cream: '#fff2d8', paper: '#ffedcd',
  gold: '#f6c56c', green: '#30564a', teal: '#28766f', water: '#6bd3d4',
};
const SEASONS = [
  { name: 'Spring', color: '#95ac70' },
  { name: 'Summer', color: '#edac5f' },
  { name: 'Autumn', color: '#cd7957' },
  { name: 'Winter', color: '#9aaccb' },
];
const WEATHER = {
  sunny: { label: 'Sunny', loss: 25 },
  cloudy: { label: 'Cloudy', loss: 10 },
  rain: { label: 'Rain', loss: 0 },
};
const CROPS = {
  radish: { name: 'Radish', days: 2, cost: 5, price: 12, seasons: [], color: '#ca4a68' },
  lettuce: { name: 'Lettuce', days: 3, cost: 8, price: 20, seasons: [0, 2], color: '#78a638' },
  tomato: { name: 'Tomato', days: 4, cost: 12, price: 32, seasons: [1], color: '#e25f35' },
  strawberry: { name: 'Strawberry', days: 4, cost: 15, price: 40, seasons: [0, 1], color: '#c94953', regrow: 2 },
  sunflower: { name: 'Sunflower', days: 5, cost: 10, price: 28, seasons: [1], color: '#eaa035' },
  pumpkin: { name: 'Pumpkin', days: 6, cost: 18, price: 55, seasons: [2], color: '#e78032' },
};
const CROP_IDS = Object.keys(CROPS);
const ORDER_CUSTOMERS = [
  ['radish', 'Corner Deli', 3, 47], ['tomato', 'The Baker', 3, 58],
  ['sunflower', 'Florist', 2, 78], ['lettuce', 'Bistro', 3, 82],
  ['strawberry', 'Jam Maker', 2, 108], ['pumpkin', 'Soup Cart', 2, 140],
];
const TOOLS = [
  { id: 'plant', label: 'Plant' }, { id: 'water', label: 'Water' },
  { id: 'harvest', label: 'Harvest' }, { id: 'shovel', label: 'Shovel' },
];
const BED_POINTS = Array.from({ length: 9 }, (_, index) => ({
  x: 372 + (index % 3) * 255,
  y: 274 + Math.floor(index / 3) * 143,
}));
const TAP_POINT = { x: 770, y: 215 };
