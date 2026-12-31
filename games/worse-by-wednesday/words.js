// What the forecast says. Kinds of weather, in the presenter's words, and where the towns are.
export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const WEATHER = {
  sun: { name: 'Sun', say: 'Sunny spells, some of them hostile', gift: '', color: '#ffc21f' },
  frogs: { name: 'Frogs', say: 'Frogs, heavy at times', gift: 'Shots hop on to the next one', color: '#6fd23c' },
  thunder: { name: 'Thunder', say: 'Thunder, looking for you', gift: 'Shots jump like sparks', color: '#ffe95a' },
  snow: { name: 'Snow', say: 'Snow, spinning', gift: 'Shots freeze, frozen things shatter', color: '#cfeeff' },
  wind: { name: 'Wind', say: 'Wind, and other people’s umbrellas', gift: 'Three shots instead of one', color: '#ff8fb0' },
  cows: { name: 'Cows', say: 'Scattered cows', gift: 'Every tenth shot is a cow', color: '#f6f1e6' },
  twister: { name: 'A twister', say: 'A twister, passing through', gift: 'Three shots circle you', color: '#b6a0e8' },
  rainbow: { name: 'Rainbows', say: 'Rainbows. Do not touch', gift: 'A rainbow, straight ahead, now and then', color: '#ff5a7a' },
  sharks: { name: 'High tide', say: 'High tide, with sharks', gift: 'Waves roll out of your umbrella', color: '#35b6d6' },
  traffic: { name: 'The traffic', say: 'And now the traffic', gift: 'Small cars hunt for you', color: '#ff4b33' },
  sport: { name: 'The sport', say: 'And now the sport', gift: 'Shots bounce off the edges and grow', color: '#ffffff' },
  rival: { name: 'Channel 9', say: 'The weatherman from Channel 9', gift: 'An echo of you fights along', color: '#9aa4ff' },
  saucers: { name: 'Visitors', say: 'Visitors, from the north', gift: 'Shots bend toward things', color: '#5ff0c0' },
  more: { name: 'More', say: 'More of all that', gift: 'Everything, more often', color: '#ff7a2e' },
  low: { name: 'The Low', say: 'A deep low. It has seen you', gift: '', color: '#8f7bd8' },
  home: { name: 'Go home', say: 'That was the week', gift: 'End on a high', color: '#ffc21f' },
  week: { name: 'Another week', say: 'Next week: worse', gift: 'It all stays', color: '#d8512c' },
};
export const KINDS = ['frogs', 'thunder', 'snow', 'wind', 'cows', 'twister', 'rainbow', 'sharks', 'traffic', 'sport', 'rival', 'saucers'];
export const TOWNS = [['Nether Fog', -0.5, -0.42], ['Mild', 0.1, -0.12], ['Dripping', 0.52, -0.38], ['Gusty End', 0.62, 0.3], ['Much Haze', -0.28, 0.42], ['Little Drizzle', -0.6, 0.12]];
/** The island: how far the coast is from the middle that way, as a part of the board. flood 0 to 1 brings the sea in. */
export const coast = (a, flood = 0) => (0.84 + 0.1 * Math.sin(2 * a + 0.6) + 0.06 * Math.sin(3 * a + 2) + 0.045 * Math.sin(5 * a + 1) + 0.02 * Math.sin(9 * a)) * (1 - 0.34 * flood);
export const onLand = (w, x, y) => { const u = x / (w.hw * 0.9), v = y / (w.hh * 0.9); return Math.hypot(u, v) < coast(Math.atan2(v, u), w.flood); };
