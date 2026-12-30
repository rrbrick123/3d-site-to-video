import type { DiagramCallout, DiagramTemplate, EnergyTone } from '../types/reel';

function esc(raw: string): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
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

function geometry(template: DiagramTemplate, tone: EnergyTone, uid: string): string {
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

  switch (template) {
    case 'intake_fan':
      return `${defs}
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
        <path d="M 305 290 L 580 290" stroke="${c.primary}" stroke-width="1.8" stroke-dasharray="6 5" marker-end="url(#${arrowId})" />`;
    case 'compressor_stages':
      return `${defs}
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
        <path d="M 525 234 L 615 230" stroke="${c.primary}" stroke-width="3" marker-end="url(#${arrowId})" />`;
    case 'combustion_chamber':
      return `${defs}
        <rect x="145" y="110" width="430" height="200" rx="22" fill="#0b1729" stroke="#334f78" stroke-width="2.5" />
        <rect x="195" y="138" width="330" height="144" rx="18" fill="url(#${gradId})" stroke="${c.primary}" stroke-width="2" stroke-dasharray="7 5" />
        <path d="M 240 210 Q 300 155, 365 185 T 495 210 Q 430 265, 365 235 T 240 210 Z" fill="${c.soft}" stroke="${c.stroke}" stroke-width="2" />
        <circle cx="285" cy="210" r="18" fill="${c.primary}" opacity="0.28" />
        <circle cx="355" cy="210" r="24" fill="${c.primary}" opacity="0.35" />
        <circle cx="430" cy="210" r="18" fill="${c.primary}" opacity="0.25" />
        <line x1="175" y1="158" x2="235" y2="178" stroke="#38bdf8" stroke-width="2.5" marker-end="url(#${arrowId})" />
        <line x1="175" y1="262" x2="235" y2="242" stroke="#38bdf8" stroke-width="2.5" marker-end="url(#${arrowId})" />
        <line x1="360" y1="82" x2="360" y2="148" stroke="#f59e0b" stroke-width="2.5" marker-end="url(#${arrowId})" />
        <line x1="510" y1="210" x2="625" y2="210" stroke="${c.primary}" stroke-width="3.5" marker-end="url(#${arrowId})" />`;
    case 'turbine_exhaust':
      return `${defs}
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
        <path d="M 555 235 L 655 230" stroke="${c.primary}" stroke-width="3.5" marker-end="url(#${arrowId})" />`;
    case 'piston_cylinder':
      return `${defs}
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
        <path d="M 420 128 L 420 68" stroke="#f59e0b" stroke-width="2.5" marker-end="url(#${arrowId})" />`;
    case 'crankshaft_rotation':
      return `${defs}
        <line x1="110" y1="220" x2="610" y2="220" stroke="#334f78" stroke-width="2" stroke-dasharray="8 6" />
        ${[190, 290, 390, 490]
          .map((x, i) => {
            const offset = i === 0 || i === 3 ? -42 : 42;
            return `<line x1="${x}" y1="220" x2="${x}" y2="${220 + offset}" stroke="#94a3b8" stroke-width="12" stroke-linecap="round" />
              <circle cx="${x}" cy="${220 + offset}" r="14" fill="#132540" stroke="${c.stroke}" stroke-width="2.5" />
              <line x1="${x}" y1="${220 + offset}" x2="${x}" y2="110" stroke="${c.primary}" stroke-width="2" stroke-dasharray="4 4" />`;
          })
          .join('')}
        <circle cx="570" cy="220" r="46" fill="none" stroke="${c.primary}" stroke-width="2.5" stroke-dasharray="8 4" />
        <path d="M 605 182 A 50 50 0 0 1 612 246" fill="none" stroke="${c.primary}" stroke-width="3" marker-end="url(#${arrowId})" />`;
    case 'turbo_scroll':
      return `${defs}
        <circle cx="220" cy="210" r="88" fill="rgba(56,189,248,0.1)" stroke="#38bdf8" stroke-width="2.5" />
        <circle cx="220" cy="210" r="32" fill="#0d1d33" stroke="#7dd3fc" stroke-width="2" />
        <path d="M 220 122 L 220 298 M 132 210 L 308 210 M 158 148 L 282 272 M 282 148 L 158 272" stroke="#38bdf8" stroke-width="2" opacity="0.7" />
        <rect x="308" y="194" width="104" height="32" fill="#1a3150" stroke="#94a3b8" stroke-width="2" />
        <circle cx="500" cy="210" r="88" fill="rgba(245,158,11,0.1)" stroke="#f59e0b" stroke-width="2.5" />
        <circle cx="500" cy="210" r="32" fill="#0d1d33" stroke="#fcd34d" stroke-width="2" />
        <path d="M 500 122 L 500 298 M 412 210 L 588 210 M 438 148 L 562 272 M 562 148 L 438 272" stroke="#f59e0b" stroke-width="2" opacity="0.7" />
        <path d="M 80 210 L 130 210" stroke="#38bdf8" stroke-width="3" marker-end="url(#${arrowId})" />
        <path d="M 590 210 L 642 210" stroke="#f59e0b" stroke-width="3" marker-end="url(#${arrowId})" />`;
    case 'chain_drive':
      return `${defs}
        <line x1="120" y1="300" x2="570" y2="120" stroke="#334f78" stroke-width="3" />
        <line x1="150" y1="335" x2="600" y2="155" stroke="#264066" stroke-width="2" stroke-dasharray="6 4" />
        ${[0, 1, 2, 3, 4, 5]
          .map((i) => `<rect x="${180 + i * 64}" y="${276 - i * 26}" width="54" height="16" rx="2" fill="#172d4c" stroke="${c.stroke}" stroke-width="2" />`)
          .join('')}
        <circle cx="150" cy="296" r="30" fill="#0b1729" stroke="${c.primary}" stroke-width="2.5" />
        <circle cx="585" cy="126" r="36" fill="#0b1729" stroke="${c.primary}" stroke-width="2.5" />
        <path d="M 195 230 L 525 100" stroke="${c.primary}" stroke-width="2.5" marker-end="url(#${arrowId})" />`;
    case 'semiconductor_junction':
      return `${defs}
        <rect x="170" y="135" width="185" height="150" rx="4" fill="rgba(56,189,248,0.14)" stroke="#38bdf8" stroke-width="2.5" />
        <rect x="355" y="135" width="10" height="150" fill="rgba(255,255,255,0.22)" />
        <rect x="365" y="135" width="185" height="150" rx="4" fill="rgba(148,163,184,0.14)" stroke="#94a3b8" stroke-width="2.5" />
        <text x="262" y="218" text-anchor="middle" fill="#bae6fd" font-family="system-ui, sans-serif" font-size="22" font-weight="700">N-TYPE</text>
        <text x="458" y="218" text-anchor="middle" fill="#cbd5e1" font-family="system-ui, sans-serif" font-size="22" font-weight="700">P-TYPE</text>
        <line x1="95" y1="210" x2="165" y2="210" stroke="#38bdf8" stroke-width="3" marker-end="url(#${arrowId})" />
        <line x1="555" y1="210" x2="625" y2="210" stroke="#94a3b8" stroke-width="3" marker-end="url(#${arrowId})" />
        <path d="M 360 128 L 320 76 M 360 128 L 360 64 M 360 128 L 400 76" stroke="${c.primary}" stroke-width="2.5" marker-end="url(#${arrowId})" />
        <circle cx="360" cy="175" r="24" fill="${c.soft}" stroke="${c.stroke}" stroke-width="1.5" />`;
    case 'plasma_torus':
      return `${defs}
        <ellipse cx="360" cy="210" rx="225" ry="118" fill="none" stroke="#334f78" stroke-width="3" />
        <ellipse cx="360" cy="210" rx="185" ry="86" fill="none" stroke="${c.primary}" stroke-width="22" opacity="0.22" />
        <ellipse cx="360" cy="210" rx="185" ry="86" fill="none" stroke="${c.stroke}" stroke-width="5" />
        <ellipse cx="360" cy="210" rx="74" ry="38" fill="#060d18" stroke="#47668e" stroke-width="2.5" />
        ${[0, 1, 2, 3, 4, 5, 6, 7]
          .map((i) => {
            const ang = (i * Math.PI) / 4;
            return `<line x1="${(360 + Math.cos(ang) * 78).toFixed(1)}" y1="${(210 + Math.sin(ang) * 40).toFixed(1)}" x2="${(360 + Math.cos(ang) * 230).toFixed(1)}" y2="${(210 + Math.sin(ang) * 120).toFixed(1)}" stroke="#64748b" stroke-width="1.5" stroke-dasharray="4 4" />`;
          })
          .join('')}
        <path d="M 355 124 L 385 124" stroke="${c.stroke}" stroke-width="3" marker-end="url(#${arrowId})" />
        <path d="M 365 296 L 335 296" stroke="${c.stroke}" stroke-width="3" marker-end="url(#${arrowId})" />`;
    case 'heat_exchange':
      return `${defs}
        <rect x="140" y="96" width="440" height="228" rx="16" fill="#0b1729" stroke="#334f78" stroke-width="2.5" />
        <path d="M 90 155 L 220 155 L 260 265 L 340 155 L 420 265 L 500 155 L 630 155" fill="none" stroke="${c.primary}" stroke-width="4.5" stroke-linejoin="round" marker-end="url(#${arrowId})" />
        <path d="M 625 265 L 105 265" fill="none" stroke="#38bdf8" stroke-width="3" stroke-dasharray="8 6" marker-end="url(#${arrowId})" />`;
    case 'fluid_cycle':
      return `${defs}
        <rect x="150" y="105" width="145" height="90" rx="12" fill="url(#${gradId})" stroke="${c.primary}" stroke-width="2" />
        <rect x="425" y="105" width="145" height="90" rx="12" fill="#0e2038" stroke="#38bdf8" stroke-width="2" />
        <rect x="285" y="255" width="150" height="75" rx="12" fill="#0b1729" stroke="#47668e" stroke-width="2" />
        <path d="M 295 150 L 418 150" stroke="${c.primary}" stroke-width="3" marker-end="url(#${arrowId})" />
        <path d="M 498 195 L 498 292 L 442 292" fill="none" stroke="#38bdf8" stroke-width="3" marker-end="url(#${arrowId})" />
        <path d="M 285 292 L 222 292 L 222 202" fill="none" stroke="${c.stroke}" stroke-width="3" marker-end="url(#${arrowId})" />`;
    default:
      return `${defs}
        <rect x="120" y="138" width="130" height="144" rx="14" fill="#0b1729" stroke="#334f78" stroke-width="2.5" />
        <rect x="295" y="118" width="130" height="184" rx="14" fill="url(#${gradId})" stroke="${c.primary}" stroke-width="2.5" />
        <rect x="470" y="138" width="130" height="144" rx="14" fill="#0b1729" stroke="#38bdf8" stroke-width="2.5" />
        <line x1="252" y1="210" x2="290" y2="210" stroke="${c.primary}" stroke-width="3" marker-end="url(#${arrowId})" />
        <line x1="427" y1="210" x2="465" y2="210" stroke="${c.primary}" stroke-width="3" marker-end="url(#${arrowId})" />`;
  }
}

export function buildClientDiagramSvg(
  template: DiagramTemplate,
  tone: EnergyTone,
  callouts: DiagramCallout[],
  flowLabel: string,
  uid: string,
): string {
  const grid = Array.from({ length: 15 }, (_, i) => i * 48)
    .map((x) => `<line x1="${x}" y1="0" x2="${x}" y2="420" stroke="#132540" stroke-width="1" />`)
    .concat(
      Array.from({ length: 9 }, (_, i) => i * 48).map(
        (y) => `<line x1="0" y1="${y}" x2="720" y2="${y}" stroke="#132540" stroke-width="1" />`,
      ),
    )
    .join('');

  const calloutMarkup = callouts
    .slice(0, 4)
    .map((pt) => {
      const cx = (pt.x / 100) * 720;
      const cy = (pt.y / 100) * 420;
      const label = esc(pt.label);
      const isLeft = cx > 396;
      const tx = isLeft ? Math.max(24, cx - 22) : Math.min(696, cx + 22);
      const ty = cy < 60 ? cy + 28 : cy > 370 ? cy - 22 : cy - 16;
      const anchor = isLeft ? 'end' : 'start';
      const boxW = label.length * 8.1 + 20;
      const boxX = isLeft ? tx - boxW : tx - 2;
      return `
        <g>
          <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="6" fill="none" stroke="#38bdf8" stroke-width="1.5" opacity="0.6">
            <animate attributeName="r" values="6;16;6" dur="2.6s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.7;0.05;0.7" dur="2.6s" repeatCount="indefinite" />
          </circle>
          <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="5.5" fill="#060d18" stroke="#38bdf8" stroke-width="2.2" />
          <line x1="${cx.toFixed(1)}" y1="${cy.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="#38bdf8" stroke-width="1.4" opacity="0.7" />
          <rect x="${boxX.toFixed(1)}" y="${(ty - 16).toFixed(1)}" width="${boxW.toFixed(1)}" height="26" rx="4" fill="#060d18" stroke="#243c60" stroke-width="1" />
          <text x="${(isLeft ? tx - 8 : tx + 8).toFixed(1)}" y="${(ty + 1).toFixed(1)}" text-anchor="${anchor}" fill="#e2e8f0" font-family="system-ui, sans-serif" font-size="13" font-weight="600">${label}</text>
        </g>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 420" width="720" height="420">
    <style>
      .flow-anim { stroke-dasharray: 10 8; animation: flowDash 1.8s linear infinite; }
      @keyframes flowDash { from { stroke-dashoffset: 36; } to { stroke-dashoffset: 0; } }
    </style>
    <rect width="720" height="420" fill="#060d18" />
    ${grid}
    ${geometry(template, tone, uid.replace(/[^a-zA-Z0-9_-]/g, '')).replace(/stroke-dasharray="[^"]*"/g, 'class="flow-anim"')}
    ${calloutMarkup}
    <text x="24" y="394" fill="#7dd3fc" font-family="ui-monospace, monospace" font-size="13">${esc(flowLabel)}</text>
  </svg>`;
}
