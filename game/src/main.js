// Skyline Courier: fly the dawn mail route, thread the golden rings,
// ride out the storm shelf, and put her down on the home runway.
import { WORLD, PLANE, PALETTE as P, clamp, lerp } from './config.js';
import { RINGS, gustAt, terrainHeight } from './world.js';
import { drawScene } from './render.js';
import { drawHud } from './hud.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { freshSortie, missionCard, judgeRings, judgeGround, warningFor, progressFraction } from './missions.js';

const canvas = document.getElementById('sky');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();
let s = freshSortie();
let last = performance.now();
let warnBeepAt = 0;

function resize() {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(innerWidth * ratio);
  canvas.height = Math.round(innerHeight * ratio);
}
addEventListener('resize', resize);
resize();

// Screenshot poses: ?shot=cover|storm|landing freezes a composed moment.
const shot = new URLSearchParams(location.search).get('shot');
function poseForShot() {
  if (!shot) return;
  s.mode = 'fly';
  if (shot === 'cover') {
    Object.assign(s, { distance: 1075, lateral: 52, altitude: 176, speed: 124, heading: 90, roll: -0.14, pitch: 0.04, throttle: 0.68, fuel: 91, score: 480 });
    s.ringsState[0] = 'done'; s.nextRing = 1;
  } else if (shot === 'storm') {
    Object.assign(s, { distance: 5380, lateral: -18, altitude: 218, speed: 141, heading: 82, roll: 0.42, pitch: -0.06, throttle: 0.84, fuel: 57, hull: 88, score: 1260, boost: true });
    s.ringsState = s.ringsState.map((_, i) => (i < 7 ? 'done' : 'open'));
    s.nextRing = 7;
  } else if (shot === 'landing') {
    Object.assign(s, { distance: 8240, lateral: 2, altitude: 64, speed: 86, heading: 90, roll: 0.02, pitch: -0.08, throttle: 0.32, fuel: 38, hull: 94, score: 1980, gearDown: true, verticalSpeed: -3.2 });
    s.ringsState = s.ringsState.map((_, i) => (i < 10 ? 'done' : 'open'));
    s.nextRing = 10;
  }
  s.banner = shot === 'cover' ? '✉ RING THREADED +180'
    : shot === 'landing' ? 'Home runway ahead — gear down' : '';
  s.warning = shot === 'storm' ? 'STORM SHELF — gusts from the side' : '';
  s.bannerUntil = 999;
}
poseForShot();

function startSortie() {
  s = freshSortie();
  s.mode = 'fly';
  s.banner = 'Dawn route clear — first ring ahead';
  s.bannerUntil = 3;
  audio.unlock();
  status.textContent = 'Sortie started. Thread the golden mail rings.';
}

function step(dt) {
  if (s.mode === 'title') {
    s.time += dt;
    s.distance = (s.distance + dt * 42) % 2400;
    s.altitude = 165 + Math.sin(s.time * 0.35) * 14;
    s.roll = Math.sin(s.time * 0.4) * 0.14;
    s.propPhase += dt * 30;
    if (input.anyStart() && !shot) startSortie();
    input.clearPressed();
    return;
  }
  if (s.mode !== 'fly') {
    if ((input.wasPressed('r') || input.wasPressed('enter')) && !shot) startSortie();
    input.clearPressed();
    return;
  }

  s.time += dt;
  const axes = input.axes();
  const stalled = s.speed < WORLD.stallSpeed;
  const authority = clamp(s.speed / 110, 0.35, 1.15);

  // Bank and pitch ease toward the pilot's command; a stall drops the nose.
  const targetRoll = axes.roll * 0.72;
  s.roll = lerp(s.roll, targetRoll, 1 - Math.exp(-dt * PLANE.rollRate * authority));
  const targetPitch = stalled ? -0.42 : axes.pitch * 0.38;
  s.pitch = lerp(s.pitch, targetPitch, 1 - Math.exp(-dt * PLANE.pitchRate * authority));
  s.heading += Math.sin(s.roll) * PLANE.turnRate * dt;

  if (input.throttleUp()) s.throttle = clamp(s.throttle + PLANE.throttleRate * dt, 0, 1);
  if (input.throttleDown()) s.throttle = clamp(s.throttle - PLANE.throttleRate * dt, 0, 1);
  s.boost = input.boost() && s.fuel > 0;
  if (input.wasPressed('g')) {
    s.gearDown = !s.gearDown;
    s.banner = s.gearDown ? 'Gear down and locked' : 'Gear up';
    s.bannerUntil = s.time + 1.6;
  }

  // Energy: throttle and boost push, climbing and drag bleed, diving gains.
  const thrust = s.fuel > 0 ? (s.throttle - 0.52) * 26 + (s.boost ? 30 : 0) : -9;
  const gravity = -s.pitch * 34;
  const drag = (s.speed - 118) * 0.055 + (s.gearDown ? 2.6 : 0) + (input.brake() ? 15 : 0);
  s.speed = clamp(s.speed + (thrust + gravity - drag) * dt, WORLD.minSpeed - 14, WORLD.maxSpeed);

  const lift = clamp((s.speed - 58) / 62, 0, 1.15);
  s.verticalSpeed = s.pitch * PLANE.climbRate * lift - (stalled ? 13 : 0)
    - (s.altitude > WORLD.ceiling ? 7 : 0);
  s.altitude = Math.max(0, s.altitude + s.verticalSpeed * dt);

  const metresPerSecond = s.speed * 0.514;
  s.distance += metresPerSecond * dt;
  s.lateral += (Math.sin(s.roll) * PLANE.lateralRate * authority + gustAt(s.distance, s.time)) * dt;
  s.lateral = clamp(s.lateral, -620, 620);
  s.propPhase += dt * (14 + s.throttle * 46);

  if (s.fuel > 0) {
    s.fuel = Math.max(0, s.fuel - dt * (PLANE.fuelBurn * (0.45 + s.throttle) + (s.boost ? PLANE.boostBurn : 0)));
  }

  const ringEvent = judgeRings(s);
  if (ringEvent === 'ring' || ringEvent === 'perfect') { audio.ring(); status.textContent = s.banner; }
  if (ringEvent === 'miss') audio.miss();

  // Scraping terrain or water costs hull before it ends the flight.
  const ground = terrainHeight(s.distance, s.lateral);
  if (s.altitude < ground + 9 && s.distance < WORLD.runwayStart) {
    s.hull = Math.max(0, s.hull - dt * 26);
    s.altitude = ground + 9;
    s.verticalSpeed = Math.abs(s.verticalSpeed) * 0.4;
    if (s.hull <= 0) {
      s.mode = 'crashed';
      s.result = 'The airframe gave up over the islands.';
    }
  }

  const groundEvent = judgeGround(s);
  if (groundEvent === 'landed') { audio.fanfare(); status.textContent = `Landed. ${s.result} Grade ${s.grade}`; }
  if (groundEvent === 'crash') { audio.thump(); status.textContent = `Crashed. ${s.result}`; }
  if (s.distance > WORLD.routeLength + 500 && s.mode === 'fly') {
    s.mode = 'crashed';
    s.result = 'You overflew home and ran out of island.';
  }

  s.warning = warningFor(s);
  if (s.warning && s.time > warnBeepAt) {
    audio.warn();
    warnBeepAt = s.time + 1.4;
  }
  if (s.time > s.bannerUntil) s.banner = '';
  audio.engine(s.throttle, s.speed);
  input.clearPressed();
}

function overlayPanel(w, h, pw, ph) {
  ctx.beginPath();
  ctx.roundRect(w / 2 - pw / 2, h / 2 - ph / 2, pw, ph, 22);
  ctx.fillStyle = 'rgba(9,28,40,0.82)';
  ctx.fill();
  ctx.strokeStyle = P.panelLine;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function centred(text, x, y, font, colour) {
  ctx.fillStyle = colour;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
}

function drawTitle(w, h) {
  overlayPanel(w, h, Math.min(760, w * 0.88), 430);
  const cy = h / 2;
  centred('✉  SKYLINE COURIER', w / 2, cy - 148, '800 52px system-ui, sans-serif', '#ffffff');
  centred('The dawn mail run over the green islands', w / 2, cy - 108, '600 21px system-ui, sans-serif', P.hud);
  const lines = [
    'Thread 11 golden rings to stamp every parcel,',
    'ride the storm shelf without losing the route,',
    'then land gently on the home runway.',
    '',
    'A / D or mouse — bank        W / S — climb & descend',
    'Shift / Ctrl — throttle        Space — boost        B — air brake',
    'G — landing gear (down before the runway!)',
  ];
  lines.forEach((line, i) => {
    centred(line, w / 2, cy - 58 + i * 31, i < 3 ? '500 19px system-ui, sans-serif' : '700 17px ui-monospace, monospace', i < 3 ? '#e8f6ff' : P.warn);
  });
  centred('Press ENTER or click to take off', w / 2, cy + 178, '800 23px system-ui, sans-serif', P.good);
}

function drawEnd(w, h) {
  overlayPanel(w, h, Math.min(720, w * 0.88), 400);
  const cy = h / 2;
  const landed = s.mode === 'landed';
  centred(landed ? '🛬  MAIL DELIVERED' : '💥  SORTIE LOST', w / 2, cy - 132, '800 44px system-ui, sans-serif', landed ? P.good : P.danger);
  centred(s.result, w / 2, cy - 88, '600 20px system-ui, sans-serif', '#e8f6ff');
  const rings = s.ringsState.filter((r) => r === 'done').length;
  const rows = [
    `Rings stamped   ${rings} / ${RINGS.length}`,
    `Fuel remaining  ${Math.round(s.fuel)}%`,
    `Hull            ${Math.round(s.hull)}%`,
    `Final score     ${s.score}`,
  ];
  if (landed) rows.push(`Grade           ${s.grade}`);
  rows.forEach((row, i) => {
    centred(row, w / 2, cy - 30 + i * 36, '700 20px ui-monospace, monospace', P.hud);
  });
  centred('Press R to fly the route again', w / 2, cy + 164, '800 21px system-ui, sans-serif', P.warn);
}

function drawProgress(w, h) {
  const bw = Math.min(560, w * 0.5);
  const x = w / 2 - bw / 2;
  const y = h - 34;
  ctx.beginPath();
  ctx.roundRect(x, y, bw, 10, 5);
  ctx.fillStyle = 'rgba(10,26,36,0.65)';
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, (bw - 4) * progressFraction(s), 6, 3);
  ctx.fillStyle = P.warn;
  ctx.fill();
  centred('COAST', x + 24, y - 8, '700 11px system-ui, sans-serif', P.hudDim);
  centred('HOME RUNWAY', x + bw - 44, y - 8, '700 11px system-ui, sans-serif', P.hudDim);
}

function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (!shot) step(dt);
  else { s.time += dt; s.propPhase += dt * 34; }

  const ratio = Math.min(devicePixelRatio || 1, 2);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  const w = innerWidth;
  const h = innerHeight;
  drawScene(ctx, w, h, s);
  if (s.mode === 'fly') {
    const card = missionCard(s);
    drawHud(ctx, w, h, {
      ...s,
      missionLabel: card.label,
      missionDetail: card.detail,
      ringsDone: s.ringsState.filter((r) => r === 'done').length,
      ringsTotal: RINGS.length,
    });
    drawProgress(w, h);
  }
  if (s.mode === 'title' && !shot) drawTitle(w, h);
  if ((s.mode === 'landed' || s.mode === 'crashed') && !shot) drawEnd(w, h);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
