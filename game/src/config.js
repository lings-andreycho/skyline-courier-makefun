// Skyline Courier tuning: one dawn mail route over a chain of green islands.
export const WORLD = {
  routeLength: 9200,          // metres from departure coast to home runway
  runwayStart: 8520,
  runwayEnd: 9180,
  seaLevel: 0,
  ceiling: 420,               // metres; thin air above this pushes the nose down
  startAltitude: 148,
  startSpeed: 118,            // knots on the HUD
  minSpeed: 58,
  maxSpeed: 196,
  stallSpeed: 66,
};

export const PLANE = {
  rollRate: 1.9,
  pitchRate: 1.25,
  turnRate: 26,               // heading degrees per second at full bank
  lateralRate: 34,            // metres per second of sideways travel at full bank
  climbRate: 26,
  throttleRate: 0.55,
  fuelBurn: 0.62,             // percent per second at cruise throttle
  boostBurn: 2.4,
};

export const PALETTE = {
  skyTop: '#5ea9dd', skyMid: '#a8d8ef', skyLow: '#ffe3b3',
  sun: '#fff3c4', cloud: 'rgba(255,252,246,0.92)', cloudShade: 'rgba(190,214,232,0.55)',
  sea: '#2e7fa8', seaDeep: '#1d5f86', foam: 'rgba(255,255,255,0.75)',
  grass: '#5da653', grassDark: '#3f7d3c', field: '#d9b95c', fieldAlt: '#b7cf6a',
  sand: '#ecd9a0', rock: '#7d7468', rockDark: '#5d554c', snow: '#f4f8fb',
  pine: '#2c5f3a', trunk: '#6b4a2f', roof: '#b5543c', wall: '#f3e6cf',
  runway: '#3c4148', runwayEdge: '#f5f2e8', threshold: '#ffffff',
  ring: '#ffc93c', ringHot: '#ff8a3c', ringDone: '#7ee08a',
  ink: '#12222e', panel: 'rgba(10,26,36,0.72)', panelLine: 'rgba(160,220,255,0.55)',
  hud: '#d9f4ff', hudDim: '#8fc3d9', warn: '#ffb347', danger: '#ff6b5e', good: '#7ee08a',
  fuselage: '#f2f5f7', fuselageShade: '#c3ced6', accent: '#e4572e', accentDark: '#b23c1c',
  canopy: '#274b63', canopyLit: '#9fd4e8', tyre: '#22262b',
};

export const MISSIONS = [
  { id: 'rings', label: 'Thread the golden mail rings', detail: 'Centre each ring to stamp the parcel' },
  { id: 'storm', label: 'Cross the storm shelf', detail: 'Gusts push you sideways — correct early' },
  { id: 'landing', label: 'Land on the home runway', detail: 'Below 95 kt, gentle descent, gear down (G)' },
];

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// Deterministic hash so every pilot flies over the same islands.
export function hash01(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
