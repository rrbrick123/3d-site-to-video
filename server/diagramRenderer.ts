import fs from 'fs';
import path from 'path';
import type { AspectRatio, DiagramCallout, DiagramTemplate, EnergyTone, KeyNumber } from '../src/types/reel';

function escapeXml(raw: string | undefined | null): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapText(text: string, maxChars: number, maxLines = 3): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxChars) {
      current += ' ' + w;
    } else {
      lines.push(current);
      current = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (lines.length < maxLines && current) {
    // append remaining words if we exited early
    const consumedWords = lines.join(' ').split(/\s+/).filter(Boolean).length;
    const remainder = words.slice(consumedWords).join(' ');
    if (remainder.length > maxChars) {
      lines.push(remainder.slice(0, maxChars - 1).trimEnd() + '…');
    } else if (remainder) {
      lines.push(remainder);
    }
  }
  return lines.slice(0, maxLines);
}

const FLAGSHIP_IMAGE_FILES: Array<{ match: string[]; file: string; publicUrl: string }> = [
  {
    match: ['jet engine', 'turbofan', 'turbojet', 'jet'],
    file: 'example_jet_engine_1798606749241.jpg',
    publicUrl: '/src/assets/images/example_jet_engine_1798606749241.jpg',
  },
  {
    match: ['v8 engine', 'v8', 'eight cylinder'],
    file: 'example_v8_engine_1798606750335.jpg',
    publicUrl: '/src/assets/images/example_v8_engine_1798606750335.jpg',
  },
  {
    match: ['turbocharger', 'turbo'],
    file: 'example_turbocharger_1798606749849.jpg',
    publicUrl: '/src/assets/images/example_turbocharger_1798606749849.jpg',
  },
  {
    match: ['escalator', 'moving staircase'],
    file: 'example_escalator_1798606749519.jpg',
    publicUrl: '/src/assets/images/example_escalator_1798606749519.jpg',
  },
  {
    match: ['led', 'light emitting diode', 'light-emitting diode'],
    file: 'example_led_1798606748970.jpg',
    publicUrl: '/src/assets/images/example_led_1798606748970.jpg',
  },
  {
    match: ['fusion reactor', 'tokamak', 'nuclear fusion'],
    file: 'example_fusion_reactor_1798606753269.jpg',
    publicUrl: '/src/assets/images/example_fusion_reactor_1798606753269.jpg',
  },
];

export function resolveFlagshipImage(query: string): { publicUrl: string; dataUri: string } | null {
  const lower = query.toLowerCase().trim();
  const hit = FLAGSHIP_IMAGE_FILES.find((entry) =>
    entry.match.some((kw) => lower === kw || lower.includes(kw)),
  );
  if (!hit) return null;
  try {
    const candidates = [
      path.resolve(process.cwd(), 'src/assets/images', hit.file),
      path.resolve(process.cwd(), 'dist/src/assets/images', hit.file),
    ];
    for (const fullPath of candidates) {
      if (fs.existsSync(fullPath)) {
        const b64 = fs.readFileSync(fullPath).toString('base64');
        return { publicUrl: hit.publicUrl, dataUri: `data:image/jpeg;base64,${b64}` };
      }
    }
  } catch {
    return null;
  }
  return null;
}

function toneColor(tone: EnergyTone): { primary: string; soft: string; stroke: string } {
  switch (tone) {
    case 'cool':
      return { primary: '#38bdf8', soft: 'rgba(56,189,248,0.16)', stroke: '#7dd3fc' };
    case 'warm':
      return { primary: '#f59e0b', soft: 'rgba(245,158,11,0.16)', stroke: '#fcd34d' };
    case 'hot':
      return { primary: '#f97316', soft: 'rgba(249,115,22,0.2)', stroke: '#fdba74' };
    case 'electric':
      return { primary: '#38bdf8', soft: 'rgba(56,189,248,0.22)', stroke: '#bae6fd' };
    default:
      return { primary: '#94a3b8', soft: 'rgba(148,163,184,0.14)', stroke: '#cbd5e1' };
  }
}

function renderTemplateGeometry(template: DiagramTemplate, tone: EnergyTone, uid: string): string {
  const c = toneColor(tone);
  const arrowId = `arr-${uid}`;
  const gradId = `g-${uid}`;

  const defs = `
    <defs>
      <marker id="${arrowId}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="${c.primary}" />
      </marker>
      <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${c.primary}" stop-opacity="0.06" />
        <stop offset="50%" stop-color="${c.primary}" stop-opacity="0.28" />
        <stop offset="100%" stop-color="${c.primary}" stop-opacity="0.08" />
      </linearGradient>
    </defs>
  `;

  let body = '';

  switch (template) {
    case 'intake_fan':
      body = `
        <path d="M 80 110 C 190 110, 220 92, 620 92" fill="none" stroke="#334f78" stroke-width="3" />
        <path d="M 80 310 C 190 310, 220 328, 620 328" fill="none" stroke="#334f78" stroke-width="3" />
        <rect x="200" y="102" width="380" height="216" rx="16" fill="url(#${gradId})" stroke="#264066" stroke-width="1.5" />
        <ellipse cx="265" cy="210" rx="28" ry="102" fill="#0d1e36" stroke="${c.stroke}" stroke-width="2" />
        <path d="M 248 122 L 284 152 M 244 158 L 288 182 M 242 196 L 290 212 M 244 234 L 288 248 M 248 272 L 284 294" stroke="${c.stroke}" stroke-width="2.2" stroke-linecap="round" />
        <polygon points="210,210 265,182 265,238" fill="#183052" stroke="${c.stroke}" stroke-width="1.5" />
        <rect x="330" y="152" width="220" height="116" rx="10" fill="#0b182c" stroke="#334f78" stroke-width="2" />
        <path d="M 90 155 L 222 155" stroke="${c.primary}" stroke-width="2.5" marker-end="url(#${arrowId})" />
        <path d="M 75 210 L 195 210" stroke="${c.primary}" stroke-width="3" marker-end="url(#${arrowId})" />
        <path d="M 90 265 L 222 265" stroke="${c.primary}" stroke-width="2.5" marker-end="url(#${arrowId})" />
        <path d="M 305 130 L 580 130" stroke="${c.primary}" stroke-width="1.8" stroke-dasharray="6 5" marker-end="url(#${arrowId})" />
        <path d="M 305 290 L 580 290" stroke="${c.primary}" stroke-width="1.8" stroke-dasharray="6 5" marker-end="url(#${arrowId})" />
      `;
      break;

    case 'compressor_stages':
      body = `
        <polygon points="110,98 590,148 590,272 110,322" fill="url(#${gradId})" stroke="#334f78" stroke-width="2.5" />
        <line x1="120" y1="210" x2="585" y2="210" stroke="#4b6b94" stroke-width="6" />
        ${[160, 210, 260, 310, 360, 410, 460, 510]
          .map((x, i) => {
            const half = 98 - i * 6.5;
            return `<line x1="${x}" y1="${210 - half}" x2="${x}" y2="${210 + half}" stroke="${i % 2 === 0 ? c.stroke : '#64748b'}" stroke-width="${i % 2 === 0 ? 3 : 2}" />`;
          })
          .join('')}
        <path d="M 92 178 L 152 184" stroke="#38bdf8" stroke-width="2.5" marker-end="url(#${arrowId})" />
        <path d="M 525 186 L 615 190" stroke="${c.primary}" stroke-width="3" marker-end="url(#${arrowId})" />
        <path d="M 525 234 L 615 230" stroke="${c.primary}" stroke-width="3" marker-end="url(#${arrowId})" />
      `;
      break;

    case 'combustion_chamber':
      body = `
        <rect x="145" y="110" width="430" height="200" rx="22" fill="#0b1729" stroke="#334f78" stroke-width="2.5" />
        <rect x="195" y="138" width="330" height="144" rx="18" fill="url(#${gradId})" stroke="${c.primary}" stroke-width="2" stroke-dasharray="7 5" />
        <path d="M 240 210 Q 300 155, 365 185 T 495 210 Q 430 265, 365 235 T 240 210 Z" fill="${c.soft}" stroke="${c.stroke}" stroke-width="2" />
        <circle cx="285" cy="210" r="18" fill="${c.primary}" opacity="0.28" />
        <circle cx="355" cy="210" r="24" fill="${c.primary}" opacity="0.35" />
        <circle cx="430" cy="210" r="18" fill="${c.primary}" opacity="0.25" />
        <line x1="175" y1="158" x2="235" y2="178" stroke="#38bdf8" stroke-width="2.5" marker-end="url(#${arrowId})" />
        <line x1="175" y1="262" x2="235" y2="242" stroke="#38bdf8" stroke-width="2.5" marker-end="url(#${arrowId})" />
        <line x1="360" y1="82" x2="360" y2="148" stroke="#f59e0b" stroke-width="2.5" marker-end="url(#${arrowId})" />
        <line x1="510" y1="210" x2="625" y2="210" stroke="${c.primary}" stroke-width="3.5" marker-end="url(#${arrowId})" />
      `;
      break;

    case 'turbine_exhaust':
      body = `
        <polygon points="120,144 455,104 610,164 610,256 455,316 120,276" fill="url(#${gradId})" stroke="#334f78" stroke-width="2.5" />
        <line x1="130" y1="210" x2="540" y2="210" stroke="#64748b" stroke-width="8" />
        ${[210, 265, 320, 375]
          .map((x, i) => {
            const half = 68 + i * 10;
            return `<line x1="${x}" y1="${210 - half}" x2="${x}" y2="${210 + half}" stroke="${c.stroke}" stroke-width="3.5" />`;
          })
          .join('')}
        <polygon points="480,180 578,210 480,240" fill="#132540" stroke="#47668e" stroke-width="2" />
        <path d="M 85 180 L 185 180" stroke="${c.primary}" stroke-width="2.8" marker-end="url(#${arrowId})" />
        <path d="M 85 240 L 185 240" stroke="${c.primary}" stroke-width="2.8" marker-end="url(#${arrowId})" />
        <path d="M 555 185 L 655 190" stroke="${c.primary}" stroke-width="3.5" marker-end="url(#${arrowId})" />
        <path d="M 555 235 L 655 230" stroke="${c.primary}" stroke-width="3.5" marker-end="url(#${arrowId})" />
      `;
      break;

    case 'piston_cylinder':
      body = `
        <rect x="260" y="90" width="200" height="210" rx="8" fill="#0b1729" stroke="#3c5c88" stroke-width="3" />
        <rect x="268" y="98" width="184" height="82" fill="url(#${gradId})" />
        <rect x="272" y="182" width="176" height="62" rx="4" fill="#1b3050" stroke="${c.stroke}" stroke-width="2" />
        <line x1="272" y1="196" x2="448" y2="196" stroke="#64748b" stroke-width="2" />
        <line x1="272" y1="210" x2="448" y2="210" stroke="#64748b" stroke-width="2" />
        <line x1="360" y1="244" x2="388" y2="338" stroke="#94a3b8" stroke-width="10" stroke-linecap="round" />
        <circle cx="360" cy="330" r="36" fill="none" stroke="#3c5c88" stroke-width="2.5" stroke-dasharray="6 4" />
        <circle cx="388" cy="338" r="10" fill="${c.primary}" />
        <line x1="360" y1="62" x2="360" y2="105" stroke="${c.stroke}" stroke-width="4" />
        <path d="M 300 68 L 300 128" stroke="#38bdf8" stroke-width="2.5" marker-end="url(#${arrowId})" />
        <path d="M 420 128 L 420 68" stroke="#f59e0b" stroke-width="2.5" marker-end="url(#${arrowId})" />
        <line x1="510" y1="195" x2="510" y2="265" stroke="${c.primary}" stroke-width="2.5" marker-end="url(#${arrowId})" />
      `;
      break;

    case 'crankshaft_rotation':
      body = `
        <line x1="110" y1="220" x2="610" y2="220" stroke="#334f78" stroke-width="2" stroke-dasharray="8 6" />
        ${[190, 290, 390, 490]
          .map((x, i) => {
            const offset = i === 0 || i === 3 ? -42 : 42;
            return `
              <line x1="${x}" y1="220" x2="${x}" y2="${220 + offset}" stroke="#94a3b8" stroke-width="12" stroke-linecap="round" />
              <circle cx="${x}" cy="${220 + offset}" r="14" fill="#132540" stroke="${c.stroke}" stroke-width="2.5" />
              <line x1="${x}" y1="${220 + offset}" x2="${x}" y2="${110}" stroke="${c.primary}" stroke-width="2" stroke-dasharray="4 4" />
            `;
          })
          .join('')}
        <circle cx="570" cy="220" r="46" fill="none" stroke="${c.primary}" stroke-width="2.5" stroke-dasharray="8 4" />
        <path d="M 605 182 A 50 50 0 0 1 612 246" fill="none" stroke="${c.primary}" stroke-width="3" marker-end="url(#${arrowId})" />
      `;
      break;

    case 'turbo_scroll':
      body = `
        <circle cx="220" cy="210" r="88" fill="rgba(56,189,248,0.1)" stroke="#38bdf8" stroke-width="2.5" />
        <circle cx="220" cy="210" r="32" fill="#0d1d33" stroke="#7dd3fc" stroke-width="2" />
        <path d="M 220 122 L 220 298 M 132 210 L 308 210 M 158 148 L 282 272 M 282 148 L 158 272" stroke="#38bdf8" stroke-width="2" opacity="0.7" />
        <rect x="308" y="194" width="104" height="32" fill="#1a3150" stroke="#94a3b8" stroke-width="2" />
        <circle cx="500" cy="210" r="88" fill="rgba(245,158,11,0.1)" stroke="#f59e0b" stroke-width="2.5" />
        <circle cx="500" cy="210" r="32" fill="#0d1d33" stroke="#fcd34d" stroke-width="2" />
        <path d="M 500 122 L 500 298 M 412 210 L 588 210 M 438 148 L 562 272 M 562 148 L 438 272" stroke="#f59e0b" stroke-width="2" opacity="0.7" />
        <path d="M 80 210 L 130 210" stroke="#38bdf8" stroke-width="3" marker-end="url(#${arrowId})" />
        <path d="M 590 210 L 642 210" stroke="#f59e0b" stroke-width="3" marker-end="url(#${arrowId})" />
      `;
      break;

    case 'chain_drive':
      body = `
        <line x1="120" y1="300" x2="570" y2="120" stroke="#334f78" stroke-width="3" />
        <line x1="150" y1="335" x2="600" y2="155" stroke="#264066" stroke-width="2" stroke-dasharray="6 4" />
        ${[0, 1, 2, 3, 4, 5].map((i) => {
          const x = 180 + i * 64;
          const y = 276 - i * 26;
          return `<rect x="${x}" y="${y}" width="54" height="16" rx="2" fill="#172d4c" stroke="${c.stroke}" stroke-width="2" />`;
        }).join('')}
        <circle cx="150" cy="296" r="30" fill="#0b1729" stroke="${c.primary}" stroke-width="2.5" />
        <circle cx="585" cy="126" r="36" fill="#0b1729" stroke="${c.primary}" stroke-width="2.5" />
        <path d="M 195 230 L 525 100" stroke="${c.primary}" stroke-width="2.5" marker-end="url(#${arrowId})" />
      `;
      break;

    case 'semiconductor_junction':
      body = `
        <rect x="170" y="135" width="185" height="150" rx="4" fill="rgba(56,189,248,0.14)" stroke="#38bdf8" stroke-width="2.5" />
        <rect x="355" y="135" width="10" height="150" fill="rgba(255,255,255,0.22)" />
        <rect x="365" y="135" width="185" height="150" rx="4" fill="rgba(148,163,184,0.14)" stroke="#94a3b8" stroke-width="2.5" />
        <text x="262" y="218" text-anchor="middle" fill="#bae6fd" font-family="Liberation Sans" font-size="22" font-weight="700">N-TYPE</text>
        <text x="458" y="218" text-anchor="middle" fill="#cbd5e1" font-family="Liberation Sans" font-size="22" font-weight="700">P-TYPE</text>
        <line x1="95" y1="210" x2="165" y2="210" stroke="#38bdf8" stroke-width="3" marker-end="url(#${arrowId})" />
        <line x1="555" y1="210" x2="625" y2="210" stroke="#94a3b8" stroke-width="3" marker-end="url(#${arrowId})" />
        <path d="M 360 128 L 320 76 M 360 128 L 360 64 M 360 128 L 400 76" stroke="${c.primary}" stroke-width="2.5" marker-end="url(#${arrowId})" />
        <circle cx="360" cy="175" r="24" fill="${c.soft}" stroke="${c.stroke}" stroke-width="1.5" />
      `;
      break;

    case 'plasma_torus':
      body = `
        <ellipse cx="360" cy="210" rx="225" ry="118" fill="none" stroke="#334f78" stroke-width="3" />
        <ellipse cx="360" cy="210" rx="185" ry="86" fill="none" stroke="${c.primary}" stroke-width="22" opacity="0.22" />
        <ellipse cx="360" cy="210" rx="185" ry="86" fill="none" stroke="${c.stroke}" stroke-width="5" />
        <ellipse cx="360" cy="210" rx="74" ry="38" fill="#060d18" stroke="#47668e" stroke-width="2.5" />
        ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const ang = (i * Math.PI) / 4;
          const x1 = 360 + Math.cos(ang) * 78;
          const y1 = 210 + Math.sin(ang) * 40;
          const x2 = 360 + Math.cos(ang) * 230;
          const y2 = 210 + Math.sin(ang) * 120;
          return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#64748b" stroke-width="1.5" stroke-dasharray="4 4" />`;
        }).join('')}
        <path d="M 355 124 L 385 124" stroke="${c.stroke}" stroke-width="3" marker-end="url(#${arrowId})" />
        <path d="M 365 296 L 335 296" stroke="${c.stroke}" stroke-width="3" marker-end="url(#${arrowId})" />
      `;
      break;

    case 'heat_exchange':
      body = `
        <rect x="140" y="96" width="440" height="228" rx="16" fill="#0b1729" stroke="#334f78" stroke-width="2.5" />
        <path d="M 90 155 L 220 155 L 260 265 L 340 155 L 420 265 L 500 155 L 630 155" fill="none" stroke="${c.primary}" stroke-width="4.5" stroke-linejoin="round" marker-end="url(#${arrowId})" />
        <path d="M 625 265 L 105 265" fill="none" stroke="#38bdf8" stroke-width="3" stroke-dasharray="8 6" marker-end="url(#${arrowId})" />
      `;
      break;

    case 'fluid_cycle':
      body = `
        <rect x="150" y="105" width="145" height="90" rx="12" fill="url(#${gradId})" stroke="${c.primary}" stroke-width="2" />
        <rect x="425" y="105" width="145" height="90" rx="12" fill="#0e2038" stroke="#38bdf8" stroke-width="2" />
        <rect x="285" y="255" width="150" height="75" rx="12" fill="#0b1729" stroke="#47668e" stroke-width="2" />
        <path d="M 295 150 L 418 150" stroke="${c.primary}" stroke-width="3" marker-end="url(#${arrowId})" />
        <path d="M 498 195 L 498 292 L 442 292" fill="none" stroke="#38bdf8" stroke-width="3" marker-end="url(#${arrowId})" />
        <path d="M 285 292 L 222 292 L 222 202" fill="none" stroke="${c.stroke}" stroke-width="3" marker-end="url(#${arrowId})" />
      `;
      break;

    case 'generic_flow':
    default:
      body = `
        <rect x="120" y="138" width="130" height="144" rx="14" fill="#0b1729" stroke="#334f78" stroke-width="2.5" />
        <rect x="295" y="118" width="130" height="184" rx="14" fill="url(#${gradId})" stroke="${c.primary}" stroke-width="2.5" />
        <rect x="470" y="138" width="130" height="144" rx="14" fill="#0b1729" stroke="#38bdf8" stroke-width="2.5" />
        <line x1="252" y1="210" x2="290" y2="210" stroke="${c.primary}" stroke-width="3" marker-end="url(#${arrowId})" />
        <line x1="427" y1="210" x2="465" y2="210" stroke="${c.primary}" stroke-width="3" marker-end="url(#${arrowId})" />
        <line x1="60" y1="210" x2="115" y2="210" stroke="#38bdf8" stroke-width="2.5" marker-end="url(#${arrowId})" />
        <line x1="602" y1="210" x2="660" y2="210" stroke="${c.stroke}" stroke-width="2.5" marker-end="url(#${arrowId})" />
      `;
      break;
  }

  return defs + body;
}

function renderCallouts(callouts: DiagramCallout[], w: number, h: number): string {
  return callouts
    .slice(0, 4)
    .map((pt) => {
      const cx = (pt.x / 100) * w;
      const cy = (pt.y / 100) * h;
      const label = escapeXml(pt.label);
      const isLeft = cx > w * 0.55;
      const tx = isLeft ? Math.max(24, cx - 22) : Math.min(w - 24, cx + 22);
      const ty = cy < 60 ? cy + 28 : cy > h - 50 ? cy - 22 : cy - 16;
      const anchor = isLeft ? 'end' : 'start';
      return `
        <g>
          <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="5.5" fill="#060d18" stroke="#38bdf8" stroke-width="2.2" />
          <line x1="${cx.toFixed(1)}" y1="${cy.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="#38bdf8" stroke-width="1.4" opacity="0.7" />
          <rect x="${(isLeft ? tx - label.length * 8.4 - 18 : tx - 2).toFixed(1)}" y="${(ty - 16).toFixed(1)}" width="${(label.length * 8.4 + 20).toFixed(1)}" height="26" rx="4" fill="#060d18" stroke="#243c60" stroke-width="1" />
          <text x="${(isLeft ? tx - 8 : tx + 8).toFixed(1)}" y="${(ty + 1).toFixed(1)}" text-anchor="${anchor}" fill="#e2e8f0" font-family="Liberation Sans" font-size="13" font-weight="600">${label}</text>
        </g>
      `;
    })
    .join('');
}

export function renderInlineDiagramSvg(
  template: DiagramTemplate,
  tone: EnergyTone,
  callouts: DiagramCallout[],
  flowLabel: string,
  uniqueId: string,
): string {
  const safeId = uniqueId.replace(/[^a-zA-Z0-9_-]/g, '');
  const grid = Array.from({ length: 15 }, (_, i) => i * 48)
    .map((x) => `<line x1="${x}" y1="0" x2="${x}" y2="420" stroke="#132540" stroke-width="1" />`)
    .concat(
      Array.from({ length: 9 }, (_, i) => i * 48).map(
        (y) => `<line x1="0" y1="${y}" x2="720" y2="${y}" stroke="#132540" stroke-width="1" />`,
      ),
    )
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 420" width="720" height="420" role="img" aria-label="${escapeXml(flowLabel)}">
    <rect width="720" height="420" fill="#060d18" />
    ${grid}
    ${renderTemplateGeometry(template, tone, safeId)}
    ${renderCallouts(callouts, 720, 420)}
    <text x="24" y="394" fill="#7dd3fc" font-family="JetBrains Mono" font-size="13">${escapeXml(flowLabel)}</text>
  </svg>`;
}

function slideDims(ratio: AspectRatio): { w: number; h: number } {
  return ratio === '9:16' ? { w: 1080, h: 1920 } : { w: 1920, h: 1080 };
}

function blueprintBackdrop(w: number, h: number): string {
  const step = 64;
  const lines: string[] = [];
  for (let x = 0; x <= w; x += step) {
    lines.push(`<line x1="${x}" y1="0" x2="${x}" y2="${h}" stroke="#11223b" stroke-width="1" />`);
  }
  for (let y = 0; y <= h; y += step) {
    lines.push(`<line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="#11223b" stroke-width="1" />`);
  }
  return `
    <rect width="${w}" height="${h}" fill="#060d18" />
    ${lines.join('')}
  `;
}

export function renderTitleSlideSvg(
  ratio: AspectRatio,
  title: string,
  tagline: string,
  actionChain: string,
  category: string,
  heroDataUri?: string,
): string {
  const { w, h } = slideDims(ratio);
  const isVertical = ratio === '9:16';
  const titleLines = wrapText(title, isVertical ? 18 : 28, 3);
  const taglineLines = wrapText(tagline, isVertical ? 32 : 48, 2);

  if (isVertical) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
      ${blueprintBackdrop(w, h)}
      <text x="84" y="160" fill="#38bdf8" font-family="JetBrains Mono" font-size="28" font-weight="600">PROCESS REEL · ${escapeXml(category)}</text>
      <line x1="84" y1="196" x2="${w - 84}" y2="196" stroke="#1e3558" stroke-width="2" />
      ${titleLines
        .map(
          (line, idx) =>
            `<text x="84" y="${330 + idx * 108}" fill="#f8fafc" font-family="Liberation Sans" font-size="92" font-weight="700">${escapeXml(line)}</text>`,
        )
        .join('')}
      ${taglineLines
        .map(
          (line, idx) =>
            `<text x="84" y="${330 + titleLines.length * 108 + 20 + idx * 54}" fill="#94a3b8" font-family="Liberation Sans" font-size="38">${escapeXml(line)}</text>`,
        )
        .join('')}
      ${
        heroDataUri
          ? `<rect x="84" y="820" width="${w - 168}" height="520" rx="24" fill="#0b1628" stroke="#1e3558" stroke-width="2" />
             <clipPath id="heroClip"><rect x="86" y="822" width="${w - 172}" height="516" rx="22" /></clipPath>
             <image href="${heroDataUri}" x="86" y="822" width="${w - 172}" height="516" preserveAspectRatio="xMidYMid slice" clip-path="url(#heroClip)" />`
          : `<rect x="84" y="820" width="${w - 168}" height="520" rx="24" fill="#0b1628" stroke="#1e3558" stroke-width="2" />
             <circle cx="540" cy="1080" r="185" fill="none" stroke="#1d365a" stroke-width="2" />
             <circle cx="540" cy="1080" r="135" fill="none" stroke="#38bdf8" stroke-width="3" stroke-dasharray="16 10" />
             <circle cx="540" cy="1080" r="44" fill="#0f2542" stroke="#38bdf8" stroke-width="3" />`
      }
      <text x="84" y="1480" fill="#e2e8f0" font-family="Liberation Sans" font-size="44" font-weight="700">${escapeXml(actionChain)}</text>
      <text x="84" y="1548" fill="#64748b" font-family="JetBrains Mono" font-size="28">60-SECOND STEP-BY-STEP BREAKDOWN</text>
      <rect x="84" y="1770" width="${w - 168}" height="6" rx="3" fill="#172c4a" />
    </svg>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
    ${blueprintBackdrop(w, h)}
    <text x="110" y="128" fill="#38bdf8" font-family="JetBrains Mono" font-size="26" font-weight="600">PROCESS REEL · ${escapeXml(category)}</text>
    <line x1="110" y1="160" x2="${w - 110}" y2="160" stroke="#1e3558" stroke-width="2" />
    ${titleLines
      .map(
        (line, idx) =>
          `<text x="110" y="${330 + idx * 96}" fill="#f8fafc" font-family="Liberation Sans" font-size="84" font-weight="700">${escapeXml(line)}</text>`,
      )
      .join('')}
    ${taglineLines
      .map(
        (line, idx) =>
          `<text x="110" y="${340 + titleLines.length * 96 + idx * 48}" fill="#94a3b8" font-family="Liberation Sans" font-size="34">${escapeXml(line)}</text>`,
      )
      .join('')}
    <text x="110" y="760" fill="#e2e8f0" font-family="Liberation Sans" font-size="38" font-weight="700">${escapeXml(actionChain)}</text>
    <text x="110" y="818" fill="#64748b" font-family="JetBrains Mono" font-size="24">60-SECOND STEP-BY-STEP BREAKDOWN</text>
    ${
      heroDataUri
        ? `<rect x="1020" y="250" width="790" height="460" rx="20" fill="#0b1628" stroke="#1e3558" stroke-width="2" />
           <clipPath id="heroClipL"><rect x="1022" y="252" width="786" height="456" rx="18" /></clipPath>
           <image href="${heroDataUri}" x="1022" y="252" width="786" height="456" preserveAspectRatio="xMidYMid slice" clip-path="url(#heroClipL)" />`
        : `<rect x="1060" y="250" width="740" height="460" rx="20" fill="#0b1628" stroke="#1e3558" stroke-width="2" />
           <circle cx="1430" cy="480" r="155" fill="none" stroke="#1d365a" stroke-width="2" />
           <circle cx="1430" cy="480" r="112" fill="none" stroke="#38bdf8" stroke-width="3" stroke-dasharray="14 10" />
           <circle cx="1430" cy="480" r="36" fill="#0f2542" stroke="#38bdf8" stroke-width="3" />`
    }
    <rect x="110" y="968" width="${w - 220}" height="6" rx="3" fill="#172c4a" />
  </svg>`;
}

export function renderStepSlideSvg(
  ratio: AspectRatio,
  machineTitle: string,
  stepNum: number,
  totalSteps: number,
  actionLabel: string,
  stepTitle: string,
  captionText: string,
  template: DiagramTemplate,
  tone: EnergyTone,
  callouts: DiagramCallout[],
  flowLabel: string,
): string {
  const { w, h } = slideDims(ratio);
  const isVertical = ratio === '9:16';
  const stepNumStr = String(stepNum).padStart(2, '0');
  const totalStr = String(totalSteps).padStart(2, '0');
  const captionLines = wrapText(captionText, isVertical ? 36 : 62, 2);
  const titleLines = wrapText(stepTitle, isVertical ? 22 : 30, 2);
  const diagramSvgContent = renderTemplateGeometry(template, tone, `s${stepNum}`);
  const calloutContent = renderCallouts(callouts, 720, 420);

  if (isVertical) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
      ${blueprintBackdrop(w, h)}
      <text x="84" y="136" fill="#94a3b8" font-family="JetBrains Mono" font-size="26">${escapeXml(machineTitle)}</text>
      <text x="${w - 84}" y="136" text-anchor="end" fill="#38bdf8" font-family="JetBrains Mono" font-size="28" font-weight="600">${stepNumStr} / ${totalStr}</text>
      <line x1="84" y1="168" x2="${w - 84}" y2="168" stroke="#1e3558" stroke-width="2" />

      <text x="84" y="292" fill="#38bdf8" font-family="JetBrains Mono" font-size="38" font-weight="700">${stepNumStr}. ${escapeXml(actionLabel.toUpperCase())}</text>
      ${titleLines
        .map(
          (line, idx) =>
            `<text x="84" y="${388 + idx * 78}" fill="#f8fafc" font-family="Liberation Sans" font-size="68" font-weight="700">${escapeXml(line)}</text>`,
        )
        .join('')}

      <rect x="72" y="545" width="936" height="600" rx="22" fill="#0b1628" stroke="#1e3558" stroke-width="2" />
      <g transform="translate(108, 598) scale(1.2)">
        ${diagramSvgContent}
        ${calloutContent}
      </g>
      <text x="108" y="1116" fill="#7dd3fc" font-family="JetBrains Mono" font-size="24">${escapeXml(flowLabel)}</text>

      <rect x="72" y="1290" width="936" height="210" rx="18" fill="#0b1628" stroke="#243c60" stroke-width="2" />
      ${captionLines
        .map(
          (line, idx) =>
            `<text x="540" y="${captionLines.length === 1 ? 1408 : 1378 + idx * 56}" text-anchor="middle" fill="#f8fafc" font-family="Liberation Sans" font-size="40" font-weight="600">${escapeXml(line)}</text>`,
        )
        .join('')}

      <text x="84" y="1720" fill="#64748b" font-family="JetBrains Mono" font-size="22">Simplified for learning · Process Reel</text>
      <rect x="84" y="1770" width="${w - 168}" height="6" rx="3" fill="#172c4a" />
    </svg>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
    ${blueprintBackdrop(w, h)}
    <text x="104" y="96" fill="#94a3b8" font-family="JetBrains Mono" font-size="24">${escapeXml(machineTitle)}</text>
    <text x="${w - 104}" y="96" text-anchor="end" fill="#38bdf8" font-family="JetBrains Mono" font-size="26" font-weight="600">${stepNumStr} / ${totalStr}</text>
    <line x1="104" y1="124" x2="${w - 104}" y2="124" stroke="#1e3558" stroke-width="2" />

    <text x="104" y="264" fill="#38bdf8" font-family="JetBrains Mono" font-size="36" font-weight="700">${stepNumStr}. ${escapeXml(actionLabel.toUpperCase())}</text>
    ${titleLines
      .map(
        (line, idx) =>
          `<text x="104" y="${350 + idx * 72}" fill="#f8fafc" font-family="Liberation Sans" font-size="60" font-weight="700">${escapeXml(line)}</text>`,
      )
      .join('')}
    <text x="104" y="540" fill="#7dd3fc" font-family="JetBrains Mono" font-size="24">${escapeXml(flowLabel)}</text>

    <rect x="850" y="178" width="966" height="580" rx="20" fill="#0b1628" stroke="#1e3558" stroke-width="2" />
    <g transform="translate(894, 210) scale(1.22)">
      ${diagramSvgContent}
      ${calloutContent}
    </g>

    <rect x="104" y="802" width="${w - 208}" height="122" rx="14" fill="#0b1628" stroke="#243c60" stroke-width="2" />
    ${captionLines
      .map(
        (line, idx) =>
          `<text x="${w / 2}" y="${captionLines.length === 1 ? 876 : 852 + idx * 46}" text-anchor="middle" fill="#f8fafc" font-family="Liberation Sans" font-size="34" font-weight="600">${escapeXml(line)}</text>`,
      )
      .join('')}
    <rect x="104" y="968" width="${w - 208}" height="6" rx="3" fill="#172c4a" />
  </svg>`;
}

export function renderStatsSlideSvg(
  ratio: AspectRatio,
  machineTitle: string,
  keyNumbers: KeyNumber[],
): string {
  const { w, h } = slideDims(ratio);
  const isVertical = ratio === '9:16';
  const cards = keyNumbers.slice(0, 4);

  if (isVertical) {
    const startY = 430;
    const cardH = 260;
    const gap = 36;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
      ${blueprintBackdrop(w, h)}
      <text x="84" y="150" fill="#38bdf8" font-family="JetBrains Mono" font-size="28" font-weight="600">KEY NUMBERS</text>
      <text x="84" y="250" fill="#f8fafc" font-family="Liberation Sans" font-size="68" font-weight="700">${escapeXml(machineTitle)}</text>
      <line x1="84" y1="305" x2="${w - 84}" y2="305" stroke="#1e3558" stroke-width="2" />
      ${cards
        .map((stat, idx) => {
          const y = startY + idx * (cardH + gap);
          const capLines = wrapText(stat.caption, 38, 2);
          return `
            <rect x="84" y="${y}" width="${w - 168}" height="${cardH}" rx="20" fill="#0b1628" stroke="#1e3558" stroke-width="2" />
            <text x="132" y="${y + 108}" fill="#38bdf8" font-family="JetBrains Mono" font-size="82" font-weight="700">${escapeXml(stat.value)}<tspan fill="#94a3b8" font-size="38"> ${escapeXml(stat.unit ?? '')}</tspan></text>
            <text x="132" y="${y + 162}" fill="#f1f5f9" font-family="Liberation Sans" font-size="32" font-weight="700">${escapeXml(stat.label)}</text>
            ${capLines
              .map(
                (cl, ci) =>
                  `<text x="132" y="${y + 208 + ci * 34}" fill="#94a3b8" font-family="Liberation Sans" font-size="26">${escapeXml(cl)}</text>`,
              )
              .join('')}
          `;
        })
        .join('')}
      <rect x="84" y="1770" width="${w - 168}" height="6" rx="3" fill="#172c4a" />
    </svg>`;
  }

  const cardW = cards.length <= 2 ? 790 : 398;
  const gap = 36;
  const totalW = cards.length * cardW + (cards.length - 1) * gap;
  const startX = (w - totalW) / 2;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
    ${blueprintBackdrop(w, h)}
    <text x="110" y="140" fill="#38bdf8" font-family="JetBrains Mono" font-size="26" font-weight="600">KEY NUMBERS</text>
    <text x="110" y="236" fill="#f8fafc" font-family="Liberation Sans" font-size="66" font-weight="700">${escapeXml(machineTitle)}</text>
    <line x1="110" y1="286" x2="${w - 110}" y2="286" stroke="#1e3558" stroke-width="2" />
    ${cards
      .map((stat, idx) => {
        const x = startX + idx * (cardW + gap);
        const capLines = wrapText(stat.caption, 22, 3);
        return `
          <rect x="${x}" y="380" width="${cardW}" height="410" rx="20" fill="#0b1628" stroke="#1e3558" stroke-width="2" />
          <text x="${x + 42}" y="520" fill="#38bdf8" font-family="JetBrains Mono" font-size="72" font-weight="700">${escapeXml(stat.value)}</text>
          <text x="${x + 42}" y="576" fill="#94a3b8" font-family="JetBrains Mono" font-size="30">${escapeXml(stat.unit ?? '')}</text>
          <text x="${x + 42}" y="646" fill="#f1f5f9" font-family="Liberation Sans" font-size="30" font-weight="700">${escapeXml(stat.label)}</text>
          ${capLines
            .map(
              (cl, ci) =>
                `<text x="${x + 42}" y="${696 + ci * 36}" fill="#94a3b8" font-family="Liberation Sans" font-size="25">${escapeXml(cl)}</text>`,
            )
            .join('')}
        `;
      })
      .join('')}
    <rect x="110" y="968" width="${w - 220}" height="6" rx="3" fill="#172c4a" />
  </svg>`;
}

export function renderClosingSlideSvg(ratio: AspectRatio, machineTitle: string): string {
  const { w, h } = slideDims(ratio);
  const isVertical = ratio === '9:16';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
    ${blueprintBackdrop(w, h)}
    <circle cx="${w / 2}" cy="${h / 2}" r="${isVertical ? 360 : 320}" fill="none" stroke="#162b4a" stroke-width="2" />
    <circle cx="${w / 2}" cy="${h / 2}" r="${isVertical ? 260 : 230}" fill="none" stroke="#1e3c68" stroke-width="2" stroke-dasharray="12 10" />
    <text x="${w / 2}" y="${h / 2 - (isVertical ? 140 : 120)}" text-anchor="middle" fill="#38bdf8" font-family="JetBrains Mono" font-size="30" font-weight="600">PROCESS REEL</text>
    <text x="${w / 2}" y="${h / 2 - 20}" text-anchor="middle" fill="#f8fafc" font-family="Liberation Sans" font-size="${isVertical ? 68 : 74}" font-weight="700">Name a machine</text>
    <text x="${w / 2}" y="${h / 2 + (isVertical ? 64 : 68)}" text-anchor="middle" fill="#f8fafc" font-family="Liberation Sans" font-size="${isVertical ? 68 : 74}" font-weight="700">you want next</text>
    <rect x="${w / 2 - 220}" y="${h / 2 + (isVertical ? 130 : 126)}" width="440" height="74" rx="12" fill="#38bdf8" />
    <text x="${w / 2}" y="${h / 2 + (isVertical ? 178 : 174)}" text-anchor="middle" fill="#060d18" font-family="Liberation Sans" font-size="30" font-weight="700">Try another process</text>
    <text x="${w / 2}" y="${h / 2 + (isVertical ? 275 : 260)}" text-anchor="middle" fill="#64748b" font-family="JetBrains Mono" font-size="24">Covered: ${escapeXml(machineTitle)} · Simplified for learning</text>
    <rect x="${isVertical ? 84 : 110}" y="${isVertical ? 1770 : 968}" width="${w - (isVertical ? 168 : 220)}" height="6" rx="3" fill="#38bdf8" />
  </svg>`;
}
