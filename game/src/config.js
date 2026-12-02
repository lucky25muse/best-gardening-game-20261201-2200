// Sunpatch Garden — balance tables: crops, seasons, weather, tools, goals.
// Everything the simulation and the shop need to agree on lives here.

export const COLS = 6;
export const ROWS = 4;
export const DAYS_PER_SEASON = 10;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const YEAR_DAYS = DAYS_PER_SEASON * SEASONS.length; // 40
export const DAY_SECONDS = 50; // real seconds per game day at 1x speed
export const START_COINS = 40;
export const GOAL_COINS = 500; // earn this much total by the end of Year 1

// seasons: growth multiplier per season index [Spring, Summer, Autumn, Winter]
// appetite: fertility a harvest takes out of the soil
// thirst: moisture the crop drinks per day while growing
// family: crop family for rotation — soil remembers the last family
// harvested from a bed and rewards a change of family next planting.
export const CROPS = {
  radish: {
    name: 'Radish', seed: 3, sell: 9, days: 2, appetite: 8, thirst: 14,
    seasons: [1.3, 1.0, 1.3, 0.5], color: '#e5484d', leaf: '#3e9b4f', family: 'root',
    blurb: 'Fast and cheerful. Loves spring and autumn.',
  },
  carrot: {
    name: 'Carrot', seed: 5, sell: 15, days: 3, appetite: 10, thirst: 12,
    seasons: [1.2, 1.0, 1.2, 0.6], color: '#f08c2e', leaf: '#4aa855', family: 'root',
    blurb: 'Steady earner, happy most of the year.',
  },
  sunflower: {
    name: 'Sunflower', seed: 6, sell: 22, days: 4, appetite: 12, thirst: 16,
    seasons: [1.0, 1.4, 0.8, 0.3], color: '#f5c542', leaf: '#57a047', family: 'flower',
    blurb: 'Summer star. Neighbours grow 15% faster beside it, and its bees pollinate them.',
    companion: true,
  },
  tomato: {
    name: 'Tomato', seed: 8, sell: 32, days: 5, appetite: 16, thirst: 20,
    seasons: [0.9, 1.4, 0.9, 0.2], color: '#d93b2b', leaf: '#3f8f46', family: 'fruit',
    blurb: 'Thirsty, slow, and worth it in summer.',
  },
  pumpkin: {
    name: 'Pumpkin', seed: 12, sell: 58, days: 7, appetite: 22, thirst: 18,
    seasons: [0.7, 1.0, 1.5, 0.3], color: '#e87e1e', leaf: '#5d9c4a', family: 'fruit',
    blurb: 'The autumn payday. Feed the soil first.',
  },
  moonberry: {
    name: 'Moonberry', seed: 15, sell: 74, days: 6, appetite: 18, thirst: 15,
    seasons: [0.8, 0.8, 1.1, 1.3], color: '#7a5fd0', leaf: '#4a7d8f', family: 'berry',
    blurb: 'Glows in the cold. The only crop that loves winter.',
    unlockEarned: 150,
  },
  starmelon: {
    name: 'Star Melon', seed: 18, sell: 98, days: 8, appetite: 24, thirst: 22,
    seasons: [0.8, 1.35, 1.1, 0.2], color: '#3f9e63', leaf: '#4c9950', family: 'fruit',
    blurb: 'The long game: eight thirsty days, the best payday in the garden.',
    unlockEarned: 250,
  },
};

// Rotation, bees, and golden harvests (round-3 additions).
export const ROTATION_BONUS = 1.2;   // fresh family after a harvest: +20% growth
export const TIRED_SOIL = 0.85;      // same family again: -15% growth
export const GOLDEN_CHANCE = 0.08;   // a ripening crop turns golden: double yield
export const ORDERS_PER_SEASON = 3;  // market orders posted each season
export const CROP_ORDER = ['radish', 'carrot', 'sunflower', 'tomato', 'pumpkin', 'moonberry', 'starmelon'];

// moistureDelta: added to every tile at dawn. growth: global growth multiplier.
export const WEATHER = {
  sunny:    { name: 'Sunny',    icon: '☀', moistureDelta: -16, growth: 1.1,  weight: [3, 4, 3, 1] },
  cloudy:   { name: 'Cloudy',   icon: '☁', moistureDelta: -9,  growth: 1.0,  weight: [3, 2, 3, 3] },
  rain:     { name: 'Rain',     icon: '🌧', moistureDelta: 34,  growth: 1.05, weight: [3, 1, 3, 2] },
  heatwave: { name: 'Heatwave', icon: '🔥', moistureDelta: -30, growth: 0.95, weight: [0, 3, 0, 0] },
  frost:    { name: 'Frost',    icon: '❄', moistureDelta: -4,  growth: 0.45, weight: [0, 0, 1, 4] },
};

export const TOOLS = [
  { id: 'hand',    name: 'Hand',         icon: '✋', hint: 'Harvest ripe crops, shoo pests' },
  { id: 'can',     name: 'Watering Can', icon: '🫗', hint: 'Water a bed (+45 moisture)' },
  { id: 'seed',    name: 'Seeds',        icon: '🌱', hint: 'Plant the selected seed' },
  { id: 'compost', name: 'Compost',      icon: '🍂', hint: 'Feed a bed (+40 fertility, 4 coins)' },
  { id: 'shovel',  name: 'Shovel',       icon: '⛏', hint: 'Clear a bed' },
];

export const WATER_AMOUNT = 45;
export const COMPOST_COST = 4;
export const COMPOST_AMOUNT = 40;
export const GROW_MOISTURE_MIN = 25; // below this, crops pause
export const SOGGY = 95;            // above this, growth slows
export const PEST_CHANCE = [0.10, 0.20, 0.14, 0.05]; // per growing tile per day, by season

export const UNLOCKS = [
  { id: 'moonberry', earned: 150, text: 'Moonberry seeds unlocked!' },
  { id: 'bigcan',    earned: 250, text: 'Big Can unlocked — watering now covers 3×3 beds!' },
  { id: 'sprinkler', earned: 400, text: 'Sprinkler unlocked — every bed gets +12 moisture at dawn!' },
];
