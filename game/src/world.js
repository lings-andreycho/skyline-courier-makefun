// The route: islands, a winding river, villages, storm shelf and home runway.
// Everything is a pure function of distance so the world never needs assets.
import { WORLD, hash01, clamp, smoothstep } from './config.js';

// Mail rings: distance along route, lateral offset (m), altitude (m), radius (m).
export const RINGS = [
  { at: 620, x: -40, alt: 150, r: 34 },
  { at: 1320, x: 85, alt: 185, r: 32 },
  { at: 2050, x: -120, alt: 130, r: 30 },
  { at: 2780, x: 30, alt: 225, r: 30 },
  { at: 3520, x: 150, alt: 165, r: 28 },
  { at: 4260, x: -90, alt: 205, r: 28 },
  { at: 4980, x: -170, alt: 145, r: 27 },
  { at: 5700, x: 60, alt: 240, r: 27 },
  { at: 6420, x: 175, alt: 175, r: 26 },
  { at: 7140, x: -60, alt: 195, r: 26 },
  { at: 7820, x: 0, alt: 150, r: 30 },
];

export const STORM = { from: 4600, to: 6600 };

// How far the valley centre wanders from the route line at a given distance.
export function valleyCentre(distance) {
  return Math.sin(distance * 0.00042) * 190 + Math.sin(distance * 0.00113 + 1.7) * 70;
}

// Land height (m) at a route distance and lateral offset. Sea is 0.
export function terrainHeight(distance, lateral) {
  const centre = valleyCentre(distance);
  const off = Math.abs(lateral - centre);
  const island = smoothstep(620, 180, off);
  const hills = 46 + 38 * Math.sin(distance * 0.0016 + lateral * 0.004)
    + 26 * Math.sin(distance * 0.0041 - lateral * 0.002);
  let height = island * Math.max(6, hills);
  // Mountain shoulders rise away from the valley floor.
  const shoulder = smoothstep(240, 620, off) * (150 + 90 * hash01(Math.floor(distance / 700)));
  height += island * shoulder;
  // Flatten the home island so the runway sits on honest ground.
  const home = smoothstep(7900, 8450, distance);
  height = height * (1 - home) + home * smoothstep(420, 90, Math.abs(lateral)) * 14;
  return Math.max(0, height);
}

export function isStorm(distance) {
  return distance >= STORM.from && distance <= STORM.to;
}

// Sideways gust strength in the storm shelf, gusting with time.
export function gustAt(distance, time) {
  if (!isStorm(distance)) return 0;
  const depth = Math.sin((distance - STORM.from) / (STORM.to - STORM.from) * Math.PI);
  return depth * (Math.sin(time * 0.9) * 14 + Math.sin(time * 2.3 + 1.2) * 8);
}

// Scenery anchors scattered deterministically beside the route.
export function sceneryNear(distance, span) {
  const items = [];
  const first = Math.floor((distance - 60) / 90);
  const last = Math.ceil((distance + span) / 90);
  for (let slot = first; slot <= last; slot++) {
    const at = slot * 90 + hash01(slot * 3 + 1) * 60;
    const side = hash01(slot * 3 + 2) < 0.5 ? -1 : 1;
    const lateral = valleyCentre(at) + side * (70 + hash01(slot * 3 + 3) * 330);
    const ground = terrainHeight(at, lateral);
    if (ground < 4) continue;
    const roll = hash01(slot * 7 + 5);
    const kind = roll < 0.52 ? 'pine' : roll < 0.74 ? 'house' : roll < 0.88 ? 'lighthouse' : 'windmill';
    items.push({ at, lateral, ground, kind, seed: slot });
  }
  return items;
}

export function runwayCentre(distance) {
  return clamp((distance - WORLD.runwayStart) * 0, 0, 0); // runway is on the route line
}
