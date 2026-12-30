import type { DiagramCallout, DiagramTemplate, EnergyTone } from '../types/reel';

function tonePalette(tone: EnergyTone): { primary: string; stroke: string; glow: string; soft: string } {
  switch (tone) {
    case 'cool':
      return {
        primary: '#38bdf8',
        stroke: '#7dd3fc',
        glow: 'rgba(56, 189, 248, 0.35)',
        soft: 'rgba(56, 189, 248, 0.14)',
      };
    case 'warm':
      return {
        primary: '#f59e0b',
        stroke: '#fcd34d',
        glow: 'rgba(245, 158, 11, 0.38)',
        soft: 'rgba(245, 158, 11, 0.16)',
      };
    case 'hot':
      return {
        primary: '#f97316',
        stroke: '#fdba74',
        glow: 'rgba(249, 115, 22, 0.42)',
        soft: 'rgba(249, 115, 22, 0.2)',
      };
    case 'electric':
      return {
        primary: '#38bdf8',
        stroke: '#bae6fd',
        glow: 'rgba(56, 189, 248, 0.45)',
        soft: 'rgba(56, 189, 248, 0.2)',
      };
    default:
      return {
        primary: '#94a3b8',
        stroke: '#cbd5e1',
        glow: 'rgba(148, 163, 184, 0.28)',
        soft: 'rgba(148, 163, 184, 0.14)',
      };
  }
}

function easeOutCubic(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBack(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  const c1 = 1.45;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  size: number,
  color: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-size, -size * 0.55);
  ctx.lineTo(-size, size * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFlowParticles(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  time: number,
  speed: number,
  count: number,
  color: string,
  radius = 4,
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;
  const tailLen = Math.min(26, radius * 5.2);

  for (let i = 0; i < count; i++) {
    const p = (time * speed + i / count) % 1;
    const x = x1 + dx * p;
    const y = y1 + dy * p;
    const alpha = Math.sin(p * Math.PI);
    const a = Math.max(0.18, alpha);

    ctx.save();
    // Subtle luminous motion trail behind the particle
    const tx = x - ux * tailLen;
    const ty = y - uy * tailLen;
    const grad = ctx.createLinearGradient(tx, ty, x, y);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    grad.addColorStop(1, color);
    ctx.globalAlpha = a * 0.42;
    ctx.strokeStyle = grad;
    ctx.lineWidth = radius * 1.15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(x, y);
    ctx.stroke();

    // Soft halo glow
    ctx.globalAlpha = a * 0.28;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius * 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Crisp bright particle body
    ctx.globalAlpha = a;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    // Specular hot core
    ctx.globalAlpha = a * 0.85;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(x, y, Math.max(1.2, radius * 0.38), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawSpokedWheel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  angle: number,
  blades: number,
  stroke: string,
  fill: string,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.rotate(angle);
  ctx.lineWidth = 2.4;
  for (let i = 0; i < blades; i++) {
    const a = (i * Math.PI * 2) / blades;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.28, Math.sin(a) * r * 0.28);
    ctx.quadraticCurveTo(
      Math.cos(a + 0.28) * r * 0.65,
      Math.sin(a + 0.28) * r * 0.65,
      Math.cos(a) * r * 0.9,
      Math.sin(a) * r * 0.9,
    );
    ctx.stroke();
  }

  ctx.fillStyle = '#0d1d33';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * Renders a live 60fps mechanical schematic inside a 720x420 logical coordinate box
 * transformed to fit (x, y, w, h) on the canvas.
 */
export function drawAnimatedSchematic(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  template: DiagramTemplate,
  tone: EnergyTone,
  callouts: DiagramCallout[],
  flowLabel: string,
  globalTime: number,
  localTime: number,
  localFrac?: number,
) {
  const p = tonePalette(tone);
  const scale = Math.min(w / 720, h / 420);
  const ox = x + (w - 720 * scale) / 2;
  const oy = y + (h - 420 * scale) / 2;

  // Subtle 2.5D parallax drift (grid drifts slowest, structure medium)
  const driftX = Math.sin(globalTime * 0.55) * 4;
  const driftY = Math.cos(globalTime * 0.42) * 2.5;

  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);

  // Subtle internal drafting grid
  ctx.save();
  ctx.translate(-driftX * 0.4, -driftY * 0.4);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.05)';
  ctx.lineWidth = 1;
  for (let gx = -24; gx <= 744; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, -24);
    ctx.lineTo(gx, 444);
    ctx.stroke();
  }
  for (let gy = -24; gy <= 444; gy += 48) {
    ctx.beginPath();
    ctx.moveTo(-24, gy);
    ctx.lineTo(744, gy);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(driftX * 0.5, driftY * 0.5);

  switch (template) {
    case 'intake_fan': {
      // Engine nacelle & core housing
      ctx.strokeStyle = '#385784';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(90, 108);
      ctx.bezierCurveTo(190, 108, 225, 92, 620, 92);
      ctx.moveTo(90, 312);
      ctx.bezierCurveTo(190, 312, 225, 328, 620, 328);
      ctx.stroke();

      const grad = ctx.createLinearGradient(200, 0, 580, 0);
      grad.addColorStop(0, p.soft);
      grad.addColorStop(1, 'rgba(11, 22, 40, 0.4)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(200, 102, 380, 216, 16);
      ctx.fill();

      // Core casing
      ctx.fillStyle = '#0b182c';
      ctx.strokeStyle = '#334f78';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(330, 152, 220, 116, 10);
      ctx.fill();
      ctx.stroke();

      // Animated fan blade shimmer simulating high-speed rotation
      ctx.fillStyle = '#0d1e36';
      ctx.strokeStyle = p.stroke;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(265, 210, 28, 102, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      for (let i = 0; i < 10; i++) {
        const phase = (globalTime * 5.2 + i * 0.628) % (Math.PI * 2);
        const by = 210 + Math.sin(phase) * 92;
        const alpha = 0.35 + 0.65 * Math.abs(Math.cos(phase));
        ctx.strokeStyle = p.stroke;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(246, by - 4);
        ctx.lineTo(284, by + 5);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Spinner nose cone
      ctx.fillStyle = '#183052';
      ctx.strokeStyle = p.stroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(208, 210);
      ctx.lineTo(264, 180);
      ctx.lineTo(264, 240);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Flowing intake particles & bypass jets
      for (const fy of [146, 210, 274]) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(64, fy);
        ctx.lineTo(222, fy);
        ctx.stroke();
        drawArrowHead(ctx, 224, fy, 0, 9, p.primary);
        drawFlowParticles(ctx, 64, fy, 224, fy, globalTime, 0.72, 3, p.stroke, 4.2);
      }
      drawFlowParticles(ctx, 300, 128, 610, 128, globalTime, 0.85, 5, p.primary, 3.6);
      drawFlowParticles(ctx, 300, 292, 610, 292, globalTime, 0.85, 5, p.primary, 3.6);
      drawFlowParticles(ctx, 336, 210, 545, 210, globalTime, 0.55, 4, '#f59e0b', 3.4);
      break;
    }

    case 'compressor_stages': {
      const grad = ctx.createLinearGradient(110, 0, 590, 0);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
      grad.addColorStop(1, 'rgba(245, 158, 11, 0.28)');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#3c5c88';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(110, 98);
      ctx.lineTo(590, 148);
      ctx.lineTo(590, 272);
      ctx.lineTo(110, 322);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Central rotating shaft
      ctx.fillStyle = '#47658d';
      ctx.fillRect(118, 206, 466, 8);

      // Animated stacked rotor blades oscillating vertically to show rotation
      for (let i = 0; i < 8; i++) {
        const bx = 160 + i * 50;
        const half = 96 - i * 6.5;
        const wobble = Math.sin(globalTime * 9 + i * 1.1) * 5;
        const isRotor = i % 2 === 0;
        ctx.strokeStyle = isRotor ? (i > 4 ? '#fcd34d' : '#7dd3fc') : '#64748b';
        ctx.lineWidth = isRotor ? 4 : 2.5;
        ctx.beginPath();
        ctx.moveTo(bx, 210 - half + (isRotor ? wobble : 0));
        ctx.lineTo(bx, 210 + half - (isRotor ? wobble : 0));
        ctx.stroke();
      }

      // Compressing particles shifting cyan -> amber and getting denser
      for (let i = 0; i < 18; i++) {
        const u = (globalTime * 0.45 + i / 18) % 1;
        const px = 85 + u * 540;
        const spread = (1 - u * 0.58) * 65;
        const py = 210 + Math.sin(i * 2.4 + globalTime * 4) * spread;
        const r = 3.5 + (1 - u) * 2.2;
        ctx.fillStyle = u < 0.45 ? '#38bdf8' : u < 0.78 ? '#fbbf24' : '#f97316';
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'combustion_chamber': {
      ctx.fillStyle = '#0b1729';
      ctx.strokeStyle = '#385784';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(145, 110, 430, 200, 22);
      ctx.fill();
      ctx.stroke();

      // Pulsing glowing flame ring
      const pulse = 1 + Math.sin(globalTime * 11) * 0.08 + Math.cos(globalTime * 17) * 0.04;
      ctx.save();
      ctx.translate(360, 210);
      ctx.scale(pulse, pulse);
      const rg = ctx.createRadialGradient(0, 0, 14, 0, 0, 155);
      rg.addColorStop(0, 'rgba(254, 240, 138, 0.78)');
      rg.addColorStop(0.35, 'rgba(249, 115, 22, 0.55)');
      rg.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.ellipse(0, 0, 155, 72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Inner flame outline
      ctx.strokeStyle = '#fdba74';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(195, 138, 330, 144, 18);
      ctx.stroke();

      // Fuel droplets injected downward
      drawFlowParticles(ctx, 360, 74, 360, 165, globalTime, 0.9, 4, '#fcd34d', 4.5);
      // Cool air entering from left
      drawFlowParticles(ctx, 110, 162, 232, 182, globalTime, 0.75, 4, '#38bdf8', 3.6);
      drawFlowParticles(ctx, 110, 258, 232, 238, globalTime, 0.75, 4, '#38bdf8', 3.6);
      // Superheated gas blasting out right
      drawFlowParticles(ctx, 450, 210, 660, 210, globalTime, 1.35, 8, '#fdba74', 4.6);
      drawFlowParticles(ctx, 450, 186, 650, 180, globalTime, 1.25, 5, '#fb923c', 3.2);
      drawFlowParticles(ctx, 450, 234, 650, 240, globalTime, 1.25, 5, '#fb923c', 3.2);
      break;
    }

    case 'turbine_exhaust': {
      const grad = ctx.createLinearGradient(120, 0, 610, 0);
      grad.addColorStop(0, 'rgba(249, 115, 22, 0.25)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0.1)');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#3c5c88';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(120, 144);
      ctx.lineTo(455, 104);
      ctx.lineTo(610, 164);
      ctx.lineTo(610, 256);
      ctx.lineTo(455, 316);
      ctx.lineTo(120, 276);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#64748b';
      ctx.fillRect(128, 206, 360, 8);

      // Spinning turbine stages
      for (let i = 0; i < 4; i++) {
        const tx = 215 + i * 56;
        const half = 68 + i * 10;
        const shift = Math.sin(globalTime * 11 + i * 1.4) * 6;
        ctx.strokeStyle = p.stroke;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(tx, 210 - half + shift);
        ctx.lineTo(tx, 210 + half - shift);
        ctx.stroke();
      }

      // Exhaust cone
      ctx.fillStyle = '#132540';
      ctx.strokeStyle = '#4f73a3';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(480, 180);
      ctx.lineTo(582, 210);
      ctx.lineTo(480, 240);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Exhaust jet streaks
      for (let i = 0; i < 12; i++) {
        const u = (globalTime * 1.4 + i / 12) % 1;
        const sx = 540 + u * 160;
        const sy = 175 + ((i * 29) % 70);
        ctx.strokeStyle = p.primary;
        ctx.globalAlpha = 1 - u;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + 34, sy);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'piston_cylinder': {
      // True crank-slider kinematics
      const crankCx = 360;
      const crankCy = 328;
      const crankR = 36;
      const rodL = 132;
      const theta = globalTime * 4.2;
      const pinX = crankCx + Math.sin(theta) * crankR;
      const pinY = crankCy - Math.cos(theta) * crankR;
      const pistonY =
        pinY - Math.sqrt(Math.max(10, rodL * rodL - (pinX - crankCx) * (pinX - crankCx)));

      // Cylinder block
      ctx.fillStyle = '#0b1729';
      ctx.strokeStyle = '#3c5c88';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(262, 74, 196, 224, 8);
      ctx.fill();
      ctx.stroke();

      // Chamber gas flash near TDC (cos(theta) ~ 1)
      const tdcProximity = Math.max(0, Math.cos(theta));
      const chamberH = Math.max(16, pistonY - 82);
      const isPowerFlash = Math.sin(theta) > 0 && tdcProximity > 0.65;
      ctx.fillStyle = isPowerFlash
        ? `rgba(251, 146, 60, ${0.25 + tdcProximity * 0.55})`
        : p.soft;
      ctx.fillRect(270, 82, 180, chamberH);

      // Spark flash glyph at top
      if (tdcProximity > 0.88) {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(360, 88, 12 + (tdcProximity - 0.88) * 90, 0, Math.PI * 2);
        ctx.fill();
      }

      // Connecting rod
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(360, pistonY + 34);
      ctx.lineTo(pinX, pinY);
      ctx.stroke();

      // Piston crown
      ctx.fillStyle = '#1b3050';
      ctx.strokeStyle = p.stroke;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(272, pistonY, 176, 56, 4);
      ctx.fill();
      ctx.stroke();

      // Piston rings
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(274, pistonY + 14);
      ctx.lineTo(446, pistonY + 14);
      ctx.moveTo(274, pistonY + 26);
      ctx.lineTo(446, pistonY + 26);
      ctx.stroke();

      // Crank circle + throw arm
      ctx.strokeStyle = '#3c5c88';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(crankCx, crankCy, crankR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(crankCx, crankCy);
      ctx.lineTo(pinX, pinY);
      ctx.stroke();

      ctx.fillStyle = p.primary;
      ctx.beginPath();
      ctx.arc(pinX, pinY, 9, 0, Math.PI * 2);
      ctx.fill();

      // Spark plug stem
      ctx.strokeStyle = p.stroke;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(360, 44);
      ctx.lineTo(360, 82);
      ctx.stroke();
      break;
    }

    case 'crankshaft_rotation': {
      ctx.strokeStyle = '#334f78';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(110, 220);
      ctx.lineTo(610, 220);
      ctx.stroke();
      ctx.setLineDash([]);

      const offsets = [0, Math.PI / 2, Math.PI * 1.5, Math.PI];
      [185, 285, 385, 485].forEach((cx, i) => {
        const a = globalTime * 4 + offsets[i];
        const py = 220 + Math.sin(a) * 44;
        const pistonTop = 98 + Math.sin(a) * 28;
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx, 220);
        ctx.lineTo(cx, py);
        ctx.stroke();

        ctx.strokeStyle = p.primary;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx, py);
        ctx.lineTo(cx, pistonTop + 26);
        ctx.stroke();

        ctx.fillStyle = Math.cos(a) > 0.7 ? '#fb923c' : '#1b3050';
        ctx.strokeStyle = p.stroke;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(cx - 22, pistonTop, 44, 26, 4);
        ctx.fill();
        ctx.stroke();
      });

      drawSpokedWheel(ctx, 575, 220, 46, globalTime * 4, 6, p.primary, '#0b1729');
      break;
    }

    case 'turbo_scroll': {
      drawSpokedWheel(ctx, 215, 210, 86, globalTime * 7.2, 8, '#38bdf8', 'rgba(56,189,248,0.08)');
      // Spinning shaft linking compressor and turbine
      ctx.fillStyle = '#1f3758';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.fillRect(301, 194, 118, 32);
      ctx.strokeRect(301, 194, 118, 32);
      const stripeX = 308 + ((globalTime * 110) % 90);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(stripeX, 198, 12, 24);

      drawSpokedWheel(ctx, 505, 210, 86, globalTime * 7.2, 8, '#f59e0b', 'rgba(245,158,11,0.08)');

      drawFlowParticles(ctx, 64, 210, 140, 210, globalTime, 1.0, 4, '#38bdf8', 4.5);
      drawFlowParticles(ctx, 585, 210, 665, 210, globalTime, 1.15, 4, '#f59e0b', 4.5);
      break;
    }

    case 'chain_drive': {
      // Inclined steel truss guide rails
      ctx.strokeStyle = '#3c5c88';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(148, 296);
      ctx.lineTo(585, 126);
      ctx.stroke();

      ctx.strokeStyle = '#264066';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(156, 326);
      ctx.lineTo(594, 156);
      ctx.stroke();
      ctx.setLineDash([]);

      // Sprockets spinning
      drawSpokedWheel(ctx, 148, 296, 30, globalTime * 2.2, 6, p.primary, '#0b1729');
      drawSpokedWheel(ctx, 585, 126, 36, globalTime * 2.2, 8, p.primary, '#0b1729');

      // Moving escalator steps climbing smoothly up the slope
      const count = 6;
      for (let i = 0; i < count; i++) {
        const u = (globalTime * 0.22 + i / count) % 1;
        const sx = 158 + u * 405;
        const sy = 278 - u * 160;
        ctx.fillStyle = '#172d4c';
        ctx.strokeStyle = p.stroke;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(sx - 26, sy - 8, 52, 16, 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'semiconductor_junction': {
      // N-type & P-type layers
      ctx.fillStyle = 'rgba(56,189,248,0.14)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(160, 145, 195, 145, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(148,163,184,0.14)';
      ctx.strokeStyle = '#94a3b8';
      ctx.beginPath();
      ctx.roundRect(365, 145, 195, 145, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(355, 145, 10, 145);

      ctx.fillStyle = '#bae6fd';
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('N-TYPE', 256, 224);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('P-TYPE', 462, 224);
      ctx.textAlign = 'left';

      // Flowing electrons moving right into junction
      drawFlowParticles(ctx, 100, 196, 355, 196, globalTime, 0.72, 5, '#38bdf8', 5);
      // Holes moving left into junction
      for (let i = 0; i < 4; i++) {
        const u = (globalTime * 0.6 + i / 4) % 1;
        const hx = 610 - u * 250;
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(hx, 240, 5.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Glowing recombination flash + rising photon pulses
      const glowPulse = 0.5 + 0.5 * Math.sin(globalTime * 7);
      const rg = ctx.createRadialGradient(360, 165, 6, 360, 165, 64);
      rg.addColorStop(0, `rgba(186, 230, 253, ${0.45 + glowPulse * 0.4})`);
      rg.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(360, 165, 64, 0, Math.PI * 2);
      ctx.fill();

      for (const ang of [-0.5, 0, 0.5]) {
        const pu = (globalTime * 0.95) % 1;
        const px = 360 + Math.sin(ang) * (25 + pu * 85);
        const py = 135 - Math.cos(ang) * (15 + pu * 75);
        ctx.strokeStyle = '#7dd3fc';
        ctx.globalAlpha = 1 - pu * 0.8;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'plasma_torus': {
      // D-shaped coil ribs
      ctx.strokeStyle = '#334f78';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(360, 210, 225, 118, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Glowing pulsing plasma ring
      const glowW = 24 + Math.sin(globalTime * 6) * 6;
      ctx.strokeStyle = p.glow;
      ctx.lineWidth = glowW;
      ctx.beginPath();
      ctx.ellipse(360, 210, 185, 86, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = p.stroke;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(360, 210, 185, 86, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Orbiting plasma particles
      for (let i = 0; i < 14; i++) {
        const a = globalTime * 2.4 + (i * Math.PI * 2) / 14;
        const px = 360 + Math.cos(a) * 185;
        const py = 210 + Math.sin(a) * 86;
        ctx.fillStyle = i % 2 === 0 ? '#bae6fd' : '#f9a8d4';
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Inner solenoid
      ctx.fillStyle = '#060d18';
      ctx.strokeStyle = '#47668e';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(360, 210, 74, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'heat_exchange': {
      ctx.fillStyle = '#0b1729';
      ctx.strokeStyle = '#334f78';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(140, 96, 440, 228, 16);
      ctx.fill();
      ctx.stroke();

      const pts = [
        [90, 155],
        [220, 155],
        [260, 265],
        [340, 155],
        [420, 265],
        [500, 155],
        [630, 155],
      ];
      ctx.strokeStyle = p.primary;
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.stroke();

      // Animated fluid beads along the serpentine coil transitioning temperature color
      for (let i = 0; i < 10; i++) {
        const u = (globalTime * 0.34 + i / 10) % 1;
        const segFloat = u * (pts.length - 1);
        const idx = Math.min(pts.length - 2, Math.floor(segFloat));
        const frac = segFloat - idx;
        const bx = pts[idx][0] + (pts[idx + 1][0] - pts[idx][0]) * frac;
        const by = pts[idx][1] + (pts[idx + 1][1] - pts[idx][1]) * frac;
        ctx.fillStyle = tone === 'cool' ? (u < 0.5 ? '#38bdf8' : '#fbbf24') : (u < 0.5 ? '#f97316' : '#38bdf8');
        ctx.beginPath();
        ctx.arc(bx, by, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      drawFlowParticles(ctx, 625, 285, 95, 285, globalTime, 0.55, 5, '#7dd3fc', 3.5);
      break;
    }

    case 'fluid_cycle': {
      const boxes: Array<[number, number, number, number, string]> = [
        [145, 102, 150, 92, p.soft],
        [425, 102, 150, 92, 'rgba(14,32,56,0.9)'],
        [285, 252, 150, 78, '#0b1729'],
      ];
      boxes.forEach(([bx, by, bw, bh, fill], idx) => {
        ctx.fillStyle = fill;
        ctx.strokeStyle = idx === 0 ? p.primary : idx === 1 ? '#38bdf8' : '#4f73a3';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 12);
        ctx.fill();
        ctx.stroke();
      });

      const loop = [
        [295, 148],
        [425, 148],
        [500, 194],
        [500, 290],
        [435, 290],
        [285, 290],
        [220, 290],
        [220, 194],
        [220, 148],
      ];
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      loop.forEach(([lx, ly], i) => (i === 0 ? ctx.moveTo(lx, ly) : ctx.lineTo(lx, ly)));
      ctx.closePath();
      ctx.stroke();

      for (let i = 0; i < 8; i++) {
        const u = (globalTime * 0.28 + i / 8) % 1;
        const sf = u * loop.length;
        const idx = Math.floor(sf) % loop.length;
        const next = (idx + 1) % loop.length;
        const frac = sf - Math.floor(sf);
        const px = loop[idx][0] + (loop[next][0] - loop[idx][0]) * frac;
        const py = loop[idx][1] + (loop[next][1] - loop[idx][1]) * frac;
        ctx.fillStyle = u < 0.35 ? p.primary : '#38bdf8';
        ctx.beginPath();
        ctx.arc(px, py, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    default: {
      const stages = [120, 295, 470];
      stages.forEach((sx, idx) => {
        const active = Math.floor(globalTime * 1.1) % 3 === idx;
        ctx.fillStyle = active ? p.soft : '#0b1729';
        ctx.strokeStyle = active ? p.stroke : '#334f78';
        ctx.lineWidth = active ? 3 : 2.2;
        ctx.beginPath();
        ctx.roundRect(sx, idx === 1 ? 118 : 138, 130, idx === 1 ? 184 : 144, 14);
        ctx.fill();
        ctx.stroke();
      });
      drawFlowParticles(ctx, 56, 210, 668, 210, globalTime, 0.55, 8, p.primary, 5);
      break;
    }
  }

  ctx.restore(); // end subtle parallax drift on mechanical layer

  // Progressive disclosure & sequential spotlighting (inspired by Animagraffs / Vox explainers)
  const visibleCallouts = callouts.slice(0, 4);
  const activeIdx =
    visibleCallouts.length > 0 && localFrac !== undefined
      ? Math.min(visibleCallouts.length - 1, Math.floor(Math.max(0, localFrac) * visibleCallouts.length))
      : visibleCallouts.length > 0
        ? Math.floor(globalTime * 0.45) % visibleCallouts.length
        : -1;

  visibleCallouts.forEach((pt, idx) => {
    const enterRaw = (localTime - idx * 0.22) / 0.48;
    const enter = easeOutCubic(enterRaw);
    if (enter <= 0.01) return;
    const pop = 0.85 + 0.15 * easeOutBack(enterRaw);
    const isSpotlit = idx === activeIdx;
    const focusAlpha = isSpotlit ? 1.0 : 0.62;

    const cx = (pt.x / 100) * 720 + driftX * 0.75;
    const cy = (pt.y / 100) * 420 + driftY * 0.75;
    const isLeft = cx > 396;
    const tx = isLeft ? Math.max(24, cx - 26) : Math.min(696, cx + 26);
    const ty = cy < 60 ? cy + 30 : cy > 366 ? cy - 26 : cy - 18;

    ctx.save();

    // Expanding target pulse ring (stronger on the currently spotlit callout)
    const ringSpeed = isSpotlit ? 1.45 : 0.75;
    const ring = (globalTime * ringSpeed + idx * 0.37) % 1;
    ctx.strokeStyle = isSpotlit ? p.stroke : 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = isSpotlit ? 2.2 : 1.3;
    ctx.globalAlpha = enter * (1 - ring) * (isSpotlit ? 0.9 : 0.42);
    ctx.beginPath();
    ctx.arc(cx, cy, (isSpotlit ? 7 : 5) + ring * (isSpotlit ? 22 : 12), 0, Math.PI * 2);
    ctx.stroke();

    // Pin dot & leader line
    ctx.globalAlpha = enter * focusAlpha;
    ctx.fillStyle = isSpotlit ? p.primary : '#060d18';
    ctx.strokeStyle = isSpotlit ? '#f8fafc' : '#38bdf8';
    ctx.lineWidth = isSpotlit ? 2.6 : 2;
    ctx.beginPath();
    ctx.arc(cx, cy, (isSpotlit ? 6.5 : 5) * pop, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = isSpotlit ? p.stroke : '#38bdf8';
    ctx.lineWidth = isSpotlit ? 2 : 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    ctx.font = `${isSpotlit ? '700' : '600'} 13px "Plus Jakarta Sans", system-ui, sans-serif`;
    const boxW = ctx.measureText(pt.label).width + 22;
    const boxX = isLeft ? tx - boxW : tx;
    ctx.fillStyle = isSpotlit ? 'rgba(11, 26, 48, 0.98)' : 'rgba(6, 13, 24, 0.88)';
    ctx.strokeStyle = isSpotlit ? '#38bdf8' : '#27446f';
    ctx.lineWidth = isSpotlit ? 1.8 : 1;
    ctx.beginPath();
    ctx.roundRect(boxX, ty - 16, boxW, 27, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isSpotlit ? '#ffffff' : '#cbd5e1';
    ctx.textAlign = isLeft ? 'right' : 'left';
    ctx.fillText(pt.label, isLeft ? tx - 11 : tx + 11, ty + 2);
    ctx.restore();
  });

  // Bottom schematic flow label with subtle animated traveling chevron
  const chevronX = 24 + ((globalTime * 16) % 10);
  ctx.save();
  ctx.strokeStyle = p.primary;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(chevronX, 386);
  ctx.lineTo(chevronX + 6, 391.5);
  ctx.lineTo(chevronX, 397);
  ctx.stroke();

  ctx.fillStyle = '#7dd3fc';
  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(flowLabel, 42, 396);
  ctx.restore();

  ctx.restore();
}
