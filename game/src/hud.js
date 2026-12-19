// Flight instruments: altitude, speed and heading tapes, artificial horizon,
// fuel and hull bars, mission card and centre-screen warnings.
import { PALETTE as P, clamp } from './config.js';

function panel(ctx, x, y, w, h, r = 12) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = P.panel;
  ctx.fill();
  ctx.strokeStyle = P.panelLine;
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

function label(ctx, text, x, y, colour = P.hudDim, size = 12) {
  ctx.fillStyle = colour;
  ctx.font = `600 ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
}

function readout(ctx, text, x, y, size = 30, colour = P.hud) {
  ctx.fillStyle = colour;
  ctx.font = `800 ${size}px ui-monospace, Menlo, monospace`;
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
}

function tape(ctx, x, y, w, h, value, step, format, title) {
  panel(ctx, x, y, w, h);
  label(ctx, title, x + w / 2, y + 19);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 24, w - 8, h - 30, 8);
  ctx.clip();
  const centre = y + h / 2 + 8;
  const base = Math.round(value / step) * step;
  for (let i = -3; i <= 3; i++) {
    const v = base + i * step;
    const yy = centre - (v - value) / step * 26;
    ctx.strokeStyle = 'rgba(160,220,255,0.4)';
    ctx.beginPath();
    ctx.moveTo(x + 12, yy);
    ctx.lineTo(x + 30, yy);
    ctx.stroke();
    ctx.fillStyle = P.hudDim;
    ctx.font = '600 13px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(format(v), x + 36, yy + 4);
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(10,26,36,0.92)';
  ctx.beginPath();
  ctx.roundRect(x + 8, y + h - 38, w - 16, 32, 8);
  ctx.fill();
  ctx.fillStyle = P.warn;
  ctx.beginPath();
  ctx.moveTo(x + w - 4, centre);
  ctx.lineTo(x + w - 18, centre - 8);
  ctx.lineTo(x + w - 18, centre + 8);
  ctx.closePath();
  ctx.fill();
  readout(ctx, format(Math.round(value)), x + w / 2, y + h - 10, 24);
}

function horizon(ctx, cx, cy, r, roll, pitch) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.rotate(-roll);
  ctx.translate(0, pitch * r * 0.9);
  ctx.fillStyle = '#6db6e4';
  ctx.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * 1.6);
  ctx.fillStyle = '#8a6b45';
  ctx.fillRect(-r * 1.6, 0, r * 3.2, r * 1.6);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-r * 1.6, 0);
  ctx.lineTo(r * 1.6, 0);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  for (const dy of [-0.45, 0.45]) {
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, dy * r);
    ctx.lineTo(r * 0.42, dy * r);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = P.panelLine;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = P.warn;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.62, cy);
  ctx.lineTo(cx - r * 0.2, cy);
  ctx.lineTo(cx, cy + r * 0.16);
  ctx.lineTo(cx + r * 0.2, cy);
  ctx.lineTo(cx + r * 0.62, cy);
  ctx.stroke();
}

function bar(ctx, x, y, w, fraction, colour, title, text) {
  ctx.fillStyle = P.hudDim;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title, x + 2, y - 6);
  panel(ctx, x, y, w, 13, 6);
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, Math.max(0, (w - 4) * clamp(fraction, 0, 1)), 9, 4);
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.fillStyle = P.hud;
  ctx.font = '700 12px ui-monospace, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w, y - 6);
}

export function drawHud(ctx, w, h, s) {
  const m = Math.max(14, w * 0.016);
  // Speed tape left, altitude tape right, horizon centre-bottom.
  tape(ctx, m, h * 0.34, 104, 196, s.speed, 20, (v) => `${v}`, 'SPEED kt');
  tape(ctx, w - m - 104, h * 0.34, 104, 196, s.altitude, 50, (v) => `${v}`, 'ALT m');
  horizon(ctx, w / 2, h - 76, 54, s.roll, s.pitch);

  // Heading ribbon across the top.
  const hw = Math.min(520, w * 0.52);
  panel(ctx, w / 2 - hw / 2, m, hw, 54);
  label(ctx, 'HEADING', w / 2, m + 17, P.hudDim, 11);
  const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  for (let i = -4; i <= 4; i++) {
    const deg = Math.round(s.heading / 15) * 15 + i * 15;
    const x = w / 2 + (deg - s.heading) * 4.4;
    if (x < w / 2 - hw / 2 + 16 || x > w / 2 + hw / 2 - 84) continue;
    const wrapped = ((deg % 360) + 360) % 360;
    ctx.fillStyle = wrapped % 45 === 0 ? P.hud : P.hudDim;
    ctx.font = wrapped % 45 === 0 ? '800 16px system-ui, sans-serif' : '600 12px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(wrapped % 45 === 0 ? points[wrapped / 45] : `${wrapped}`, x, m + 40);
  }
  ctx.fillStyle = P.warn;
  ctx.beginPath();
  ctx.moveTo(w / 2, m + 50);
  ctx.lineTo(w / 2 - 7, m + 38);
  ctx.lineTo(w / 2 + 7, m + 38);
  ctx.closePath();
  ctx.fill();
  readout(ctx, `${String(Math.round(((s.heading % 360) + 360) % 360)).padStart(3, '0')}°`, w / 2 + hw / 2 - 44, m + 40, 19);

  // Mission card, top-left.
  panel(ctx, m, m, 292, 104);
  ctx.textAlign = 'left';
  ctx.fillStyle = P.warn;
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText('✉ SKYLINE COURIER', m + 16, m + 26);
  ctx.fillStyle = P.hud;
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText(s.missionLabel, m + 16, m + 52);
  ctx.fillStyle = P.hudDim;
  ctx.font = '500 13px system-ui, sans-serif';
  ctx.fillText(s.missionDetail, m + 16, m + 74);
  ctx.fillStyle = P.good;
  ctx.font = '800 15px ui-monospace, monospace';
  ctx.fillText(`RINGS ${s.ringsDone}/${s.ringsTotal}   SCORE ${s.score}`, m + 16, m + 95);

  // Fuel, hull, throttle and gear, bottom-left.
  const bw = 196;
  bar(ctx, m + 4, h - 128, bw, s.fuel / 100, s.fuel < 22 ? P.danger : P.warn, 'FUEL', `${Math.round(s.fuel)}%`);
  bar(ctx, m + 4, h - 88, bw, s.hull / 100, s.hull < 35 ? P.danger : P.good, 'HULL', `${Math.round(s.hull)}%`);
  bar(ctx, m + 4, h - 48, bw, s.throttle, '#6db6e4', 'THROTTLE', `${Math.round(s.throttle * 100)}%`);
  panel(ctx, w - m - 150, h - 74, 150, 56);
  label(ctx, 'GEAR', w - m - 112, h - 48, P.hudDim, 11);
  readout(ctx, s.gearDown ? 'DOWN' : 'UP', w - m - 112, h - 26, 19, s.gearDown ? P.good : P.hudDim);
  label(ctx, 'V/S', w - m - 38, h - 48, P.hudDim, 11);
  readout(ctx, `${s.verticalSpeed >= 0 ? '+' : ''}${s.verticalSpeed.toFixed(0)}`, w - m - 38, h - 26, 19);

  if (s.warning) {
    ctx.fillStyle = 'rgba(90,18,10,0.78)';
    const tw = ctx.measureText(s.warning).width + 150;
    ctx.beginPath();
    ctx.roundRect(w / 2 - tw / 2, h * 0.2, tw, 46, 12);
    ctx.fill();
    ctx.fillStyle = '#ffd9d2';
    ctx.font = '800 21px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`⚠ ${s.warning}`, w / 2, h * 0.2 + 30);
  }
  if (s.banner) {
    ctx.fillStyle = P.hud;
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 12;
    ctx.fillText(s.banner, w / 2, h * 0.3);
    ctx.shadowBlur = 0;
  }
}
