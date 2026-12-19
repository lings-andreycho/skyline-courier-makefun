// Sortie logic: ring scoring, storm warnings, landing judgement and grades.
import { WORLD, MISSIONS, clamp } from './config.js';
import { RINGS, terrainHeight, isStorm } from './world.js';

export function freshSortie() {
  return {
    mode: 'title', // title | fly | landed | crashed
    time: 0,
    distance: 0,
    lateral: 0,
    altitude: WORLD.startAltitude,
    speed: WORLD.startSpeed,
    heading: 90,
    roll: 0,
    pitch: 0,
    verticalSpeed: 0,
    throttle: 0.62,
    fuel: 100,
    hull: 100,
    gearDown: false,
    boost: false,
    propPhase: 0,
    score: 0,
    ringsState: RINGS.map(() => 'open'),
    nextRing: 0,
    banner: '',
    bannerUntil: 0,
    warning: '',
    result: '',
    grade: '',
  };
}

export function missionCard(s) {
  if (s.distance >= WORLD.runwayStart - 1500) return MISSIONS[2];
  if (isStorm(s.distance)) return MISSIONS[1];
  return MISSIONS[0];
}

// Returns an event string when a ring is resolved this step.
export function judgeRings(s) {
  const ring = RINGS[s.nextRing];
  if (!ring) return '';
  if (s.distance < ring.at) return '';
  const dx = s.lateral - ring.x;
  const dy = s.altitude - ring.alt;
  const off = Math.hypot(dx, dy);
  let event;
  if (off <= ring.r * 0.45) {
    s.ringsState[s.nextRing] = 'done';
    s.score += 300;
    s.banner = '✉ PERFECT STAMP +300';
    event = 'perfect';
  } else if (off <= ring.r) {
    s.ringsState[s.nextRing] = 'done';
    s.score += 180;
    s.banner = '✉ RING THREADED +180';
    event = 'ring';
  } else {
    s.ringsState[s.nextRing] = 'missed';
    s.banner = 'Parcel unstamped — ring missed';
    event = 'miss';
  }
  s.bannerUntil = s.time + 2.2;
  s.nextRing += 1;
  return event;
}

export function groundClearance(s) {
  return s.altitude - terrainHeight(s.distance, s.lateral);
}

// Judge touchdown or terrain strike. Returns '' while still airborne.
export function judgeGround(s) {
  const ground = terrainHeight(s.distance, s.lateral);
  const onRunway = s.distance >= WORLD.runwayStart && s.distance <= WORLD.runwayEnd
    && Math.abs(s.lateral) <= 23;
  if (s.altitude > ground + 15.5) return '';
  if (!onRunway) {
    if (s.altitude <= ground + 6) {
      s.mode = 'crashed';
      s.result = ground < 3 ? 'Ditched in the sea short of the islands.' : 'Struck the island slope.';
      return 'crash';
    }
    return '';
  }
  // On the runway strip: grade the arrival.
  const sink = -s.verticalSpeed;
  if (!s.gearDown) {
    s.mode = 'crashed';
    s.result = 'Belly landing — the gear was still up.';
    return 'crash';
  }
  if (sink > 9 || s.speed > 128) {
    s.mode = 'crashed';
    s.result = sink > 9 ? 'Arrived too hard and broke the gear.' : 'Touched down far too fast.';
    return 'crash';
  }
  s.mode = 'landed';
  const rings = s.ringsState.filter((r) => r === 'done').length;
  const smoothness = sink < 2.5 ? 400 : sink < 5 ? 260 : 140;
  s.score += smoothness + Math.round(s.fuel) * 4 + Math.round(s.hull) * 2;
  s.result = sink < 2.5 ? 'Greased it on. The parcels never rattled.'
    : sink < 5 ? 'Firm arrival, parcels intact.' : 'Heavy arrival, but home.';
  s.grade = rings >= 9 && s.hull > 80 ? 'S — Dawn Legend'
    : rings >= 7 ? 'A — Trusted Courier'
    : rings >= 5 ? 'B — Reliable Post'
    : rings >= 3 ? 'C — Parcel Survivor' : 'D — Lucky to be home';
  return 'landed';
}

export function warningFor(s) {
  if (s.mode !== 'fly') return '';
  if (s.speed < 66) return 'STALL — nose down, add throttle';
  if (s.fuel <= 0) return 'ENGINE OUT — glide to the runway';
  if (s.fuel < 18) return 'LOW FUEL';
  if (groundClearance(s) < 34 && s.verticalSpeed < -4) return 'TERRAIN — PULL UP';
  if (s.distance > WORLD.runwayStart - 900 && !s.gearDown) return 'GEAR UP — press G';
  if (isStorm(s.distance)) return 'STORM SHELF — gusts from the side';
  return '';
}

export function progressFraction(s) {
  return clamp(s.distance / WORLD.routeLength, 0, 1);
}
