// The colours, floor and light of each department.
// a, b: the floor; wall, slab: the balconies; deep: what the well fades into; glow: shop windows; sun, air: light from the roof and all round.
export const LOOKS = [
  { a: '#f3e4c4', b: '#dcb887', wall: '#2f7a62', slab: '#2a6a56', deep: '#123f35', glow: '#ffd592', sun: '#fff0d2', air: '#bcd8c8', rays: 12, twist: 0, check: 0, ink: '#f3e4c4' },
  { a: '#f7e6a6', b: '#74b7cc', wall: '#3f9fb8', slab: '#2b7f9f', deep: '#14506a', glow: '#fff2b8', sun: '#ffffff', air: '#cfe9f2', rays: 14, twist: 0, check: 1.15, ink: '#fbf3cf' },
  { a: '#fdebc6', b: '#f3a94a', wall: '#5470d6', slab: '#4259bd', deep: '#27337f', glow: '#ffe07a', sun: '#fff3d6', air: '#c9d2ff', rays: 7, twist: 0.26, check: 0, ink: '#ffd28a' },
  { a: '#f0d2b4', b: '#b4694f', wall: '#86304c', slab: '#74293f', deep: '#3b1230', glow: '#ffb765', sun: '#ffe0b8', air: '#e2b3b3', rays: 26, twist: 0, check: 0.55, ink: '#f7cfa4' },
  { a: '#dfe5f7', b: '#8794d8', wall: '#27367f', slab: '#1f2d74', deep: '#0b1240', glow: '#ff9a3d', sun: '#f2f0ff', air: '#8f9cf0', rays: 10, twist: -0.16, check: 0.7, ink: '#ffb46b' },
  { a: '#d3e2eb', b: '#9fbfd2', wall: '#a9c0d0', slab: '#6c91ab', deep: '#b5cbd9', glow: '#ffffff', sun: '#f4fbff', air: '#cfe2ee', rays: 5, twist: 0.5, check: 0, ink: '#ffffff' },
  { a: '#6b5fb0', b: '#4a3f8c', wall: '#241c52', slab: '#2c2264', deep: '#080516', glow: '#9fe6ff', sun: '#fff0dc', air: '#8a78e8', rays: 0, twist: 0, check: 1.5, ink: '#c9beff' },
  { a: '#fff4d8', b: '#ffcf74', wall: '#ffffff', slab: '#ffffff', deep: '#62b9ea', glow: '#ffffff', sun: '#fffaf0', air: '#cdeaff', rays: 16, twist: 0.1, check: 0, ink: '#ffffff' },
];
export const SKIES = ['#62b9ea', '#f29a5b', '#7fd0a0', '#e7c04f', '#7d7be0', '#e6806a'];
export const lookOf = (d) => (d < 7 ? LOOKS[d] : { ...LOOKS[7], deep: SKIES[(d - 7) % SKIES.length] });
export const CHIPS = { wood: ['#a4622f', '#d9a066', '#2b8f86'], tin: ['#c9d6de', '#ffffff', '#f2a93b'], crock: ['#f6d9a8', '#e0915a', '#ffffff'], drum: ['#2f62b8', '#fbf3e0', '#d79a35'], brass: ['#e0a33a', '#fff0c4', '#c98a28'], soft: ['#ffffff', '#dfe9f5', '#aebfd0'], piano: ['#16161f', '#fffaf0', '#d9a441'] };
