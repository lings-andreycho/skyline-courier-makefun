// Chase-view renderer: dawn sky, layered island terrain, river, villages,
// golden mail rings, storm shelf and the home runway, all projected by hand.
import { PALETTE as P, WORLD, clamp, lerp, hash01 } from './config.js';
import { RINGS, terrainHeight, valleyCentre, sceneryNear, isStorm } from './world.js';
import { drawAircraft } from './aircraft.js';

const VIEW = 2600; // metres of world drawn ahead

// Project a world point (distance ahead, lateral offset, height) to screen.
function project(s, w, h, ahead, lateral, height) {
  const depth = Math.max(18, ahead);
  const scale = (h * 1.05) / depth;
  const horizon = h * 0.42 + s.pitch * h * 0.16;
  return {
    x: w / 2 + (lateral - s.lateral) * scale - s.roll * w * 0.045 * clamp(600 / depth, 0, 1),
    y: horizon + (s.altitude - height) * scale,
    scale,
    depth,
  };
}

function sky(ctx, w, h, s) {
  const g = ctx.createLinearGradient(0, 0, 0, h * 0.62);
  if (isStorm(s.distance)) {
    g.addColorStop(0, '#4a6076'); g.addColorStop(0.6, '#7d93a6'); g.addColorStop(1, '#c8bfa8');
  } else {
    g.addColorStop(0, P.skyTop); g.addColorStop(0.55, P.skyMid); g.addColorStop(1, P.skyLow);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // Low dawn sun with a warm halo, drifting slowly against heading.
  const sunX = w * 0.76 - ((s.heading - 90) * w) / 900;
  const sunY = h * 0.2 + s.pitch * h * 0.1;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, h * 0.34);
  halo.addColorStop(0, 'rgba(255,240,190,0.95)');
  halo.addColorStop(0.25, 'rgba(255,214,140,0.45)');
  halo.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h * 0.7);
  ctx.fillStyle = P.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, h * 0.045, 0, Math.PI * 2);
  ctx.fill();
}

function cloud(ctx, x, y, size, dark) {
  ctx.fillStyle = dark ? 'rgba(84,102,120,0.92)' : P.cloud;
  for (const [dx, dy, r] of [[0, 0, 1], [-0.85, 0.16, 0.72], [0.85, 0.14, 0.78], [-0.35, -0.3, 0.66], [0.42, -0.26, 0.6]]) {
    ctx.beginPath();
    ctx.ellipse(x + dx * size, y + dy * size * 0.55, size * r, size * r * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = dark ? 'rgba(52,66,82,0.55)' : P.cloudShade;
  ctx.beginPath();
  ctx.ellipse(x, y + size * 0.3, size * 1.25, size * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
}

function clouds(ctx, w, h, s) {
  for (let i = 0; i < 11; i++) {
    const ahead = 700 + i * 330 - (s.distance % 330);
    const lateral = (hash01(i * 13 + Math.floor(s.distance / 330) * 7) - 0.5) * 3000;
    const height = 360 + hash01(i * 17) * 210;
    const p = project(s, w, h, ahead, s.lateral + lateral, height);
    if (p.x < -220 || p.x > w + 220 || p.y > h * 0.34) continue;
    cloud(ctx, p.x, p.y, clamp(30 * p.scale * 8, 20, 88), isStorm(s.distance + ahead));
  }
  if (isStorm(s.distance)) {
    // Rain streaks slanting past the canopy.
    ctx.strokeStyle = 'rgba(220,238,250,0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const x = hash01(i * 31 + Math.floor(s.time * 9)) * w;
      const y = hash01(i * 47 + Math.floor(s.time * 9)) * h;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 13, y + 34);
    }
    ctx.stroke();
  }
}

function terrainStrip(ctx, w, h, s, aheadFar, aheadNear) {
  const steps = 26;
  const farPts = [];
  const nearPts = [];
  for (let i = 0; i <= steps; i++) {
    const lateral = s.lateral + (i / steps - 0.5) * 3400;
    farPts.push(project(s, w, h, aheadFar, lateral, terrainHeight(s.distance + aheadFar, lateral)));
    nearPts.push(project(s, w, h, aheadNear, lateral, terrainHeight(s.distance + aheadNear, lateral)));
  }
  for (let i = 0; i < steps; i++) {
    const lateralMid = s.lateral + ((i + 0.5) / steps - 0.5) * 3400;
    const heightMid = terrainHeight(s.distance + (aheadFar + aheadNear) / 2, lateralMid);
    let colour;
    if (heightMid < 3) colour = hash01(i + Math.floor(s.distance / 120)) < 0.5 ? P.sea : P.seaDeep;
    else if (heightMid < 12) colour = P.sand;
    else if (heightMid > 190) colour = P.snow;
    else if (heightMid > 130) colour = P.rock;
    else if (heightMid > 92) colour = P.rockDark;
    else {
      const patch = hash01(Math.floor((s.distance + aheadNear) / 240) * 19 + i * 3);
      colour = patch < 0.55 ? P.grass : patch < 0.72 ? P.grassDark : patch < 0.87 ? P.field : P.fieldAlt;
    }
    ctx.beginPath();
    ctx.moveTo(farPts[i].x, farPts[i].y);
    ctx.lineTo(farPts[i + 1].x, farPts[i + 1].y);
    ctx.lineTo(nearPts[i + 1].x, nearPts[i + 1].y);
    ctx.lineTo(nearPts[i].x, nearPts[i].y);
    ctx.closePath();
    ctx.fillStyle = colour;
    ctx.fill();
  }
}

function river(ctx, w, h, s) {
  ctx.beginPath();
  let started = false;
  for (let ahead = VIEW; ahead >= 60; ahead -= 120) {
    const at = s.distance + ahead;
    const p = project(s, w, h, ahead, valleyCentre(at) + 150, terrainHeight(at, valleyCentre(at) + 150) + 1);
    if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
  }
  ctx.strokeStyle = 'rgba(96,186,224,0.85)';
  ctx.lineWidth = Math.max(2, h * 0.012);
  ctx.lineCap = 'round';
  ctx.stroke();
}

function sceneryItem(ctx, p, item) {
  const u = clamp(p.scale * 26, 1.5, 46);
  if (item.kind === 'pine') {
    ctx.fillStyle = P.trunk;
    ctx.fillRect(p.x - u * 0.07, p.y - u * 0.5, u * 0.14, u * 0.5);
    ctx.fillStyle = P.pine;
    for (let tier = 0; tier < 3; tier++) {
      const tw = u * (0.85 - tier * 0.2);
      const ty = p.y - u * (0.42 + tier * 0.42);
      ctx.beginPath();
      ctx.moveTo(p.x - tw / 2, ty);
      ctx.lineTo(p.x + tw / 2, ty);
      ctx.lineTo(p.x, ty - u * 0.72);
      ctx.closePath();
      ctx.fill();
    }
  } else if (item.kind === 'house') {
    ctx.fillStyle = P.wall;
    ctx.fillRect(p.x - u * 0.55, p.y - u * 0.62, u * 1.1, u * 0.62);
    ctx.fillStyle = P.roof;
    ctx.beginPath();
    ctx.moveTo(p.x - u * 0.68, p.y - u * 0.6);
    ctx.lineTo(p.x + u * 0.68, p.y - u * 0.6);
    ctx.lineTo(p.x, p.y - u * 1.12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd97a';
    ctx.fillRect(p.x - u * 0.32, p.y - u * 0.44, u * 0.2, u * 0.24);
    ctx.fillRect(p.x + u * 0.14, p.y - u * 0.44, u * 0.2, u * 0.24);
  } else if (item.kind === 'lighthouse') {
    for (let band = 0; band < 4; band++) {
      ctx.fillStyle = band % 2 ? '#ffffff' : P.accent;
      const bw = u * (0.42 - band * 0.045);
      ctx.fillRect(p.x - bw / 2, p.y - u * (0.55 + band * 0.55), bw, u * 0.55);
    }
    ctx.fillStyle = '#ffe9a3';
    ctx.beginPath();
    ctx.arc(p.x, p.y - u * 2.85, u * 0.24, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#e8e2d4';
    ctx.lineWidth = Math.max(1.4, u * 0.09);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x, p.y - u * 1.7);
    ctx.stroke();
    ctx.save();
    ctx.translate(p.x, p.y - u * 1.7);
    ctx.rotate(item.seed);
    ctx.fillStyle = 'rgba(245,242,232,0.92)';
    for (let blade = 0; blade < 3; blade++) {
      ctx.rotate(Math.PI * 2 / 3);
      ctx.beginPath();
      ctx.ellipse(0, -u * 0.52, u * 0.13, u * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function runway(ctx, w, h, s) {
  const near = WORLD.runwayStart - s.distance;
  const far = WORLD.runwayEnd - s.distance;
  if (far < 40 || near > VIEW) return;
  const a = project(s, w, h, Math.max(40, near), -23, 15);
  const b = project(s, w, h, Math.max(40, near), 23, 15);
  const c = project(s, w, h, Math.max(60, far), 23, 15);
  const d = project(s, w, h, Math.max(60, far), -23, 15);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
  ctx.closePath();
  ctx.fillStyle = P.runway;
  ctx.fill();
  // Edge lights and centreline dashes marching to the threshold.
  for (let at = WORLD.runwayStart; at <= WORLD.runwayEnd; at += 55) {
    const ahead = at - s.distance;
    if (ahead < 35) continue;
    for (const side of [-23, 23]) {
      const p = project(s, w, h, ahead, side, 15);
      ctx.fillStyle = '#ffe9a3';
      ctx.beginPath();
      ctx.arc(p.x, p.y, clamp(p.scale * 3.2, 1.2, 7), 0, Math.PI * 2);
      ctx.fill();
    }
    const p1 = project(s, w, h, ahead, 0, 15);
    const p2 = project(s, w, h, ahead + 26, 0, 15);
    ctx.strokeStyle = P.threshold;
    ctx.lineWidth = clamp(p1.scale * 4.5, 1, 9);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }
  // Threshold bars.
  if (near > 35) {
    for (let i = -3; i <= 3; i++) {
      const p1 = project(s, w, h, near + 8, i * 6, 15);
      const p2 = project(s, w, h, near + 46, i * 6, 15);
      ctx.strokeStyle = P.threshold;
      ctx.lineWidth = clamp(p1.scale * 5, 1.4, 10);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }
  }
  // PAPI lights beside the threshold: two white, two red when on glidepath.
  if (near > 60 && near < 1800) {
    for (let i = 0; i < 4; i++) {
      const p = project(s, w, h, near + 30, -34 - i * 7, 16);
      ctx.fillStyle = i < 2 ? '#ffffff' : '#ff5040';
      ctx.beginPath();
      ctx.arc(p.x, p.y, clamp(p.scale * 4, 2, 9), 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function rings(ctx, w, h, s) {
  const sorted = RINGS
    .map((ring, index) => ({ ring, index, ahead: ring.at - s.distance }))
    .filter((r) => r.ahead > 25 && r.ahead < VIEW)
    .sort((a, b) => b.ahead - a.ahead);
  for (const { ring, index, ahead } of sorted) {
    const p = project(s, w, h, ahead, ring.x, ring.alt);
    const radius = ring.r * p.scale;
    if (radius < 3) continue;
    const isNext = index === s.nextRing;
    const done = s.ringsState[index] === 'done';
    const missed = s.ringsState[index] === 'missed';
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(1, 0.92);
    ctx.strokeStyle = done ? P.ringDone : missed ? 'rgba(150,160,170,0.5)' : isNext ? P.ringHot : P.ring;
    ctx.lineWidth = clamp(radius * 0.11, 2.5, 17);
    ctx.shadowColor = isNext ? 'rgba(255,160,60,0.9)' : 'rgba(255,200,60,0.55)';
    ctx.shadowBlur = isNext ? 26 : 12;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Mail pennants around the rim.
    ctx.fillStyle = done ? P.ringDone : P.accent;
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2 + s.time * (isNext ? 0.7 : 0.15);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * radius, Math.sin(a) * radius, clamp(radius * 0.07, 1.6, 8), 0, Math.PI * 2);
      ctx.fill();
    }
    if (isNext && radius > 26) {
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${clamp(radius * 0.34, 13, 34)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('✉', 0, radius * 0.12);
    }
    ctx.restore();
  }
}

export function drawScene(ctx, w, h, s) {
  sky(ctx, w, h, s);
  // Distant island silhouettes on the horizon.
  ctx.fillStyle = 'rgba(90,130,150,0.5)';
  for (let i = 0; i < 7; i++) {
    const x = (hash01(i * 23 + Math.floor(s.distance / 1400)) * 1.3 - 0.15) * w;
    const peak = h * (0.3 + hash01(i * 29) * 0.09) + s.pitch * h * 0.12;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.16, h * 0.44 + s.pitch * h * 0.14);
    ctx.lineTo(x, peak);
    ctx.lineTo(x + w * 0.16, h * 0.44 + s.pitch * h * 0.14);
    ctx.closePath();
    ctx.fill();
  }
  // Terrain in far-to-near bands with growing resolution.
  const bands = [2600, 1900, 1400, 1020, 740, 540, 390, 280, 200, 140, 95, 60, 34];
  for (let i = 0; i < bands.length - 1; i++) {
    terrainStrip(ctx, w, h, s, bands[i], bands[i + 1]);
  }
  river(ctx, w, h, s);
  runway(ctx, w, h, s);
  const items = sceneryNear(s.distance, 1900)
    .map((item) => ({ item, ahead: item.at - s.distance }))
    .filter((r) => r.ahead > 30)
    .sort((a, b) => b.ahead - a.ahead);
  for (const { item, ahead } of items) {
    const p = project(s, w, h, ahead, item.lateral, item.ground);
    if (p.x > -80 && p.x < w + 80 && p.y < h + 40) sceneryItem(ctx, p, item);
  }
  rings(ctx, w, h, s);
  clouds(ctx, w, h, s);

  // Ground shadow of the plane, shrinking with altitude.
  const ground = terrainHeight(s.distance + 60, s.lateral);
  const shadowP = project(s, w, h, 120, s.lateral, ground);
  const shadowR = clamp(120 - (s.altitude - ground) * 0.32, 18, 120);
  ctx.fillStyle = 'rgba(20,40,30,0.3)';
  ctx.beginPath();
  ctx.ellipse(clamp(shadowP.x, w * 0.2, w * 0.8), clamp(shadowP.y, h * 0.45, h * 0.96), shadowR, shadowR * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();

  // Speed lines when boosting.
  if (s.boost && s.mode === 'fly') {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i < 26; i++) {
      const a = hash01(i * 41 + Math.floor(s.time * 14)) * Math.PI * 2;
      const r0 = Math.min(w, h) * (0.34 + hash01(i * 43) * 0.2);
      const x = w / 2 + Math.cos(a) * r0 * 1.5;
      const y = h / 2 + Math.sin(a) * r0;
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * 54, y + Math.sin(a) * 34);
    }
    ctx.stroke();
  }

  const planeScale = clamp(Math.min(w, h) / 620, 0.72, 1.5);
  drawAircraft(ctx, w / 2, h * 0.66, planeScale, s.roll, s.pitch, s.gearDown, s.propPhase, s.boost);
  void lerp;
}
