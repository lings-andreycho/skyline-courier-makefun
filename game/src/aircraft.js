// The courier plane, drawn from behind and slightly above: tapered fuselage,
// gull wings with lit tips, glass canopy, spinning prop disc and mail panniers.
import { PALETTE as P } from './config.js';

function wing(ctx, side, span, chord, sweep, colour) {
  ctx.beginPath();
  ctx.moveTo(side * 14, -6);
  ctx.lineTo(side * span, -6 - sweep);
  ctx.lineTo(side * span, -6 - sweep + chord * 0.55);
  ctx.lineTo(side * 18, chord * 0.72);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
}

function tailplane(ctx, side) {
  ctx.beginPath();
  ctx.moveTo(side * 8, 74);
  ctx.lineTo(side * 62, 62);
  ctx.lineTo(side * 62, 76);
  ctx.lineTo(side * 10, 88);
  ctx.closePath();
  ctx.fillStyle = P.fuselageShade;
  ctx.fill();
}

export function drawAircraft(ctx, cx, cy, scale, roll, pitch, gearDown, propPhase, boost) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.rotate(roll);
  ctx.translate(0, pitch * 26);

  // Soft shadow blob is drawn by the scene; here only the airframe.
  tailplane(ctx, -1);
  tailplane(ctx, 1);

  // Vertical fin with the courier stripe.
  ctx.beginPath();
  ctx.moveTo(-4, 88);
  ctx.quadraticCurveTo(0, 34, 6, 30);
  ctx.lineTo(14, 84);
  ctx.closePath();
  ctx.fillStyle = P.accent;
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✉', 4, 66);

  // Main wings, far side shaded first.
  wing(ctx, -1, 168, 46, 16, P.fuselageShade);
  wing(ctx, 1, 168, 46, 16, P.fuselage);
  // Orange wing bands and navigation lights.
  for (const side of [-1, 1]) {
    ctx.fillStyle = P.accent;
    ctx.beginPath();
    ctx.moveTo(side * 118, -17);
    ctx.lineTo(side * 142, -20);
    ctx.lineTo(side * 142, 2);
    ctx.lineTo(side * 118, 8);
    ctx.closePath();
    ctx.fill();
    const glow = ctx.createRadialGradient(side * 166, -12, 1, side * 166, -12, 17);
    const light = side < 0 ? '255,80,70' : '90,255,150';
    glow.addColorStop(0, `rgba(${light},0.95)`);
    glow.addColorStop(1, `rgba(${light},0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(side * 166, -12, 17, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fuselage: a tapered body from tail (near camera) to nose.
  const body = ctx.createLinearGradient(-30, 0, 30, 0);
  body.addColorStop(0, P.fuselageShade);
  body.addColorStop(0.45, P.fuselage);
  body.addColorStop(1, '#ffffff');
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.bezierCurveTo(24, -104, 30, -52, 27, 6);
  ctx.bezierCurveTo(25, 52, 16, 84, 7, 96);
  ctx.lineTo(-7, 96);
  ctx.bezierCurveTo(-16, 84, -25, 52, -27, 6);
  ctx.bezierCurveTo(-30, -52, -24, -104, 0, -118);
  ctx.closePath();
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,90,105,0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Courier cheatline and mail panniers.
  ctx.fillStyle = P.accent;
  ctx.fillRect(-27, 18, 54, 9);
  for (const side of [-1, 1]) {
    ctx.fillStyle = side < 0 ? P.accentDark : P.accent;
    ctx.beginPath();
    ctx.roundRect(side < 0 ? -52 : 30, 6, 22, 34, 7);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('✉', side * 41, 29);
  }

  // Glass canopy with a lit instrument coaming inside.
  const glass = ctx.createLinearGradient(0, -92, 0, -30);
  glass.addColorStop(0, P.canopyLit);
  glass.addColorStop(0.55, P.canopy);
  glass.addColorStop(1, '#18374c');
  ctx.beginPath();
  ctx.ellipse(0, -58, 19, 34, 0, 0, Math.PI * 2);
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.strokeStyle = 'rgba(230,245,255,0.8)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(-7, -76, 6, 15, -0.35, 0, Math.PI * 2);
  ctx.fill();
  // Pilot helmet and glowing dials seen through the glass.
  ctx.fillStyle = '#f4c95d';
  ctx.beginPath();
  ctx.arc(0, -48, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7ee08a';
  for (const dx of [-11, 0, 11]) {
    ctx.beginPath();
    ctx.arc(dx, -34, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Propeller disc at the nose, blurred by speed.
  ctx.save();
  ctx.translate(0, -118);
  ctx.scale(1, 0.34);
  const disc = ctx.createRadialGradient(0, 0, 4, 0, 0, 58);
  disc.addColorStop(0, 'rgba(40,50,60,0.05)');
  disc.addColorStop(0.82, 'rgba(40,50,60,0.16)');
  disc.addColorStop(1, 'rgba(40,50,60,0.02)');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(0, 0, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(propPhase);
  ctx.fillStyle = 'rgba(35,42,50,0.55)';
  for (let i = 0; i < 3; i++) {
    ctx.rotate(Math.PI * 2 / 3);
    ctx.beginPath();
    ctx.ellipse(0, -34, 6, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = P.accentDark;
  ctx.beginPath();
  ctx.arc(0, -118, 8, 0, Math.PI * 2);
  ctx.fill();

  // Landing gear when lowered.
  if (gearDown) {
    ctx.strokeStyle = '#39424c';
    ctx.lineWidth = 5;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 16, 34);
      ctx.lineTo(side * 30, 74);
      ctx.stroke();
      ctx.fillStyle = P.tyre;
      ctx.beginPath();
      ctx.ellipse(side * 32, 82, 10, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cfd8de';
      ctx.beginPath();
      ctx.arc(side * 32, 82, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Boost wash: twin ribbons of warm air off the exhausts.
  if (boost) {
    for (const side of [-1, 1]) {
      const flame = ctx.createLinearGradient(0, 60, 0, 190);
      flame.addColorStop(0, 'rgba(255,190,90,0.85)');
      flame.addColorStop(1, 'rgba(255,110,50,0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(side * 20 - 7, 58);
      ctx.lineTo(side * 20 + 7, 58);
      ctx.lineTo(side * 20, 188);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}
