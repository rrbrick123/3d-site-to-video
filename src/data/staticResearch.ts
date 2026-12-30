import type {
  AspectRatio,
  DiagramCallout,
  DiagramTemplate,
  EnergyTone,
  KeyNumber,
  ReelData,
  ReelStep,
} from '../types/reel';
import { findStaticReel, STATIC_SUGGESTIONS } from './staticReels';
import { buildClientDiagramSvg } from './staticSvg';

interface WikiSummary {
  type?: string;
  title?: string;
  description?: string;
  extract?: string;
  thumbnail?: { source?: string };
}

function cleanText(raw: string): string {
  return raw
    .replace(/\s+/g, ' ')
    .replace(/\[[^\]]*\]/g, '')
    .trim();
}

function splitIntoSentences(text: string): string[] {
  const cleaned = cleanText(text);
  const raw = cleaned.match(/[^.!?]+[.!?]+/g) || [];
  return raw
    .map((s) => s.trim())
    .filter((s) => s.length >= 28 && !s.startsWith('==') && !s.includes('may refer to:'));
}

function shortenCaption(text: string, maxLen = 54): string {
  const c = cleanText(text).replace(/["“”]/g, '');
  if (c.length <= maxLen) return c;
  const cut = c.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > 24 ? cut.slice(0, lastSpace) : cut).trim() + '…';
}

function inferVisualSpec(
  sentence: string,
  stepIdx: number,
): { template: DiagramTemplate; tone: EnergyTone; flowLabel: string; callouts: DiagramCallout[] } {
  const s = sentence.toLowerCase();
  if (/compress|squeeze|pressur|pump/.test(s)) {
    return {
      template: 'compressor_stages',
      tone: 'warm',
      flowLabel: 'Pressure rises through compression stage',
      callouts: [
        { label: 'Inlet flow', x: 26, y: 36 },
        { label: 'Core stage', x: 50, y: 50 },
        { label: 'High pressure', x: 76, y: 36 },
      ],
    };
  }
  if (/evaporat|condens|cool|refrigerat|chill|coil|heat exchange|radiat|thermal/.test(s)) {
    return {
      template: 'heat_exchange',
      tone: /heat|warm|boil|condens/.test(s) ? 'warm' : 'cool',
      flowLabel: 'Thermal energy transfers across coils',
      callouts: [
        { label: 'Coil loop', x: 28, y: 36 },
        { label: 'Heat transfer', x: 52, y: 52 },
        { label: 'Outlet air', x: 76, y: 36 },
      ],
    };
  }
  if (/combust|burn|ignit|flame|spark|fuel|fire/.test(s)) {
    return {
      template: 'combustion_chamber',
      tone: 'hot',
      flowLabel: 'Energy released inside reaction chamber',
      callouts: [
        { label: 'Fuel / input', x: 50, y: 24 },
        { label: 'Active zone', x: 50, y: 50 },
        { label: 'Exhaust path', x: 78, y: 50 },
      ],
    };
  }
  if (/piston|cylinder|stroke|crank/.test(s)) {
    return {
      template: 'piston_cylinder',
      tone: stepIdx % 2 === 0 ? 'cool' : 'warm',
      flowLabel: 'Reciprocating motion drives mechanical shaft',
      callouts: [
        { label: 'Valve / port', x: 42, y: 22 },
        { label: 'Piston', x: 50, y: 50 },
        { label: 'Linkage', x: 54, y: 72 },
      ],
    };
  }
  if (/turbine|rotor|propeller|blade|fan|air|wind/.test(s)) {
    return {
      template: stepIdx === 0 ? 'intake_fan' : 'turbine_exhaust',
      tone: stepIdx === 0 ? 'cool' : 'warm',
      flowLabel: 'Flow accelerates across rotating blades',
      callouts: [
        { label: 'Blades', x: 38, y: 32 },
        { label: 'Main shaft', x: 54, y: 52 },
        { label: 'Exit stream', x: 78, y: 40 },
      ],
    };
  }
  if (/electric|electron|diode|solar|battery|voltage|current|circuit|semiconductor|photon/.test(s)) {
    return {
      template: 'semiconductor_junction',
      tone: 'electric',
      flowLabel: 'Charge carriers flow across active layer',
      callouts: [
        { label: 'Input side', x: 28, y: 40 },
        { label: 'Active zone', x: 50, y: 50 },
        { label: 'Output', x: 72, y: 40 },
      ],
    };
  }
  if (/plasma|fusion|magnet|nuclear|atom/.test(s)) {
    return {
      template: 'plasma_torus',
      tone: 'electric',
      flowLabel: 'Field confines high-energy core',
      callouts: [
        { label: 'Containment', x: 28, y: 34 },
        { label: 'Core field', x: 50, y: 29 },
        { label: 'Center axis', x: 50, y: 52 },
      ],
    };
  }
  if (/gear|chain|motor|belt|wheel|conveyor|drive/.test(s)) {
    return {
      template: 'chain_drive',
      tone: 'neutral',
      flowLabel: 'Mechanical torque transfers along drive path',
      callouts: [
        { label: 'Drive gear', x: 76, y: 32 },
        { label: 'Linkage', x: 52, y: 50 },
        { label: 'Guide wheel', x: 24, y: 66 },
      ],
    };
  }
  if (/cycle|water|loop|vapor|liquid|circulat|pipe|valve|fluid|refrigerant/.test(s)) {
    return {
      template: 'fluid_cycle',
      tone: 'cool',
      flowLabel: 'Continuous closed-loop fluid cycle',
      callouts: [
        { label: 'Stage A', x: 30, y: 34 },
        { label: 'Stage B', x: 70, y: 34 },
        { label: 'Return loop', x: 50, y: 70 },
      ],
    };
  }
  return {
    template: 'generic_flow',
    tone: stepIdx % 2 === 0 ? 'cool' : 'neutral',
    flowLabel: 'Input flows through sequential stages',
    callouts: [
      { label: 'Input stage', x: 26, y: 40 },
      { label: 'Process core', x: 50, y: 34 },
      { label: 'Output stage', x: 74, y: 40 },
    ],
  };
}

const STEP_VERBS = ['Start', 'Move', 'Convert', 'Deliver', 'Complete'];

function pickActionVerb(sentence: string, idx: number): string {
  const s = sentence.toLowerCase();
  const pairs: Array<[RegExp, string]> = [
    [/compress|squeeze/, 'Compress'],
    [/evaporat/, 'Evaporate'],
    [/condens/, 'Condense'],
    [/cool|chill|refrigerat/, 'Cool'],
    [/heat|warm|boil/, 'Heat'],
    [/burn|ignit|combust/, 'Ignite'],
    [/spin|rotat|turn/, 'Spin'],
    [/pump|push|pressur/, 'Pump'],
    [/absorb|collect|draw|pull|intake/, 'Capture'],
    [/transfer|exchange|move|flow|circulat/, 'Transfer'],
    [/convert|transform|generat/, 'Convert'],
    [/release|exhaust|emit|output|discharge/, 'Release'],
    [/control|regulat|sensor|thermostat/, 'Regulate'],
    [/power|electric|voltage|current/, 'Power'],
  ];
  for (const [re, verb] of pairs) {
    if (re.test(s)) return verb;
  }
  return STEP_VERBS[idx] || `Step${idx + 1}`;
}

function makeStepTitle(sentence: string, verb: string): string {
  const words = sentence
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !['the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'are', 'was', 'has', 'have'].includes(w.toLowerCase()));
  if (words.length >= 2) {
    const picked = words.slice(0, 3).join(' ');
    return picked.charAt(0).toUpperCase() + picked.slice(1);
  }
  return `${verb} stage`;
}

function extractRealNumbers(text: string): KeyNumber[] {
  const found: KeyNumber[] = [];
  const seen = new Set<string>();
  const regex =
    /\b(\d{1,3}(?:,\d{3})*(?:\.\d+)?)\s*(°C|°F|K|%|RPM|rpm|W|kW|MW|GW|V|A|Hz|kHz|MHz|GHz|bar|psi|Pa|kPa|MPa|m\/s|km\/h|mph|mm|cm|m|km|kg|liters|L|BTU|hours|hrs|years)\b/g;

  let m: RegExpExecArray | null;
  while ((m = regex.exec(text)) !== null && found.length < 4) {
    const val = m[1];
    const unit = m[2];
    const key = `${val}-${unit.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const start = Math.max(0, m.index - 28);
    const end = Math.min(text.length, m.index + m[0].length + 34);
    const snippet = cleanText(text.slice(start, end));
    found.push({
      value: val,
      unit,
      label: `Measured (${unit})`,
      caption: snippet.length > 56 ? snippet.slice(0, 55).trimEnd() + '…' : snippet,
    });
  }

  return found;
}

export interface StaticLookupResult {
  status: 'ok' | 'unrecognized';
  reel?: ReelData;
  errorMessage?: string;
  suggestions?: string[];
}

export async function resolveStaticReelForAnyTopic(
  query: string,
  aspectRatio: AspectRatio,
): Promise<StaticLookupResult> {
  // 1. Curated verified blueprints first (instant & highest fidelity)
  const curated = findStaticReel(query, aspectRatio);
  if (curated) {
    return { status: 'ok', reel: curated };
  }

  // 2. Live public Wikipedia REST lookup (CORS-enabled, zero API keys, real verified facts)
  const q = query.trim();
  let matchedTitle = q;
  let suggestions: string[] = [];

  try {
    const searchRes = await fetch(
      `https://en.wikipedia.org/w/api.php?action=opensearch&format=json&origin=*&limit=5&search=${encodeURIComponent(q)}`,
    );
    if (searchRes.ok) {
      const data = (await searchRes.json()) as [string, string[]];
      if (Array.isArray(data?.[1]) && data[1].length > 0) {
        matchedTitle = data[1][0];
        suggestions = data[1].slice(0, 5);
      }
    }
  } catch {
    // Continue to direct summary lookup below
  }

  try {
    const summaryRes = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(matchedTitle.replace(/\s+/g, '_'))}`,
    );

    if (!summaryRes.ok) {
      return {
        status: 'unrecognized',
        errorMessage: `We couldn't find clear facts for "${q}". Try entering a more specific machine or process name.`,
        suggestions: suggestions.length > 0 ? suggestions : STATIC_SUGGESTIONS,
      };
    }

    const summary = (await summaryRes.json()) as WikiSummary;
    if (!summary.extract || summary.type === 'disambiguation') {
      return {
        status: 'unrecognized',
        errorMessage: `"${q}" matched multiple meanings. Pick a more specific name below.`,
        suggestions: suggestions.length > 0 ? suggestions : STATIC_SUGGESTIONS,
      };
    }

    // Fetch a slightly longer plain-text extract to get rich step-by-step facts
    let fullText = summary.extract;
    try {
      const extRes = await fetch(
        `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exchars=2200&format=json&origin=*&titles=${encodeURIComponent(summary.title || matchedTitle)}`,
      );
      if (extRes.ok) {
        const extJson = (await extRes.json()) as {
          query?: { pages?: Record<string, { extract?: string }> };
        };
        const pages = extJson.query?.pages ? Object.values(extJson.query.pages) : [];
        if (pages[0]?.extract && pages[0].extract.length > fullText.length) {
          fullText = pages[0].extract;
        }
      }
    } catch {
      // Summary extract alone is enough
    }

    const sentences = splitIntoSentences(fullText);
    const shortAnswer =
      splitIntoSentences(summary.extract).slice(0, 3).join(' ') || summary.extract;

    // Pick 4 distinct factual sentences spanning the explanation
    const pool = sentences.length >= 4 ? sentences : splitIntoSentences(summary.extract);
    const picked: string[] = [];
    if (pool.length >= 4) {
      const stride = Math.max(1, Math.floor(pool.length / 4));
      for (let i = 0; i < pool.length && picked.length < 4; i += stride) {
        picked.push(pool[i]);
      }
    } else {
      picked.push(...pool);
    }

    // Ensure at least 4 concise readable scenes
    while (picked.length < 4) {
      if (picked.length === 0) picked.push(shortAnswer);
      else if (picked.length === 1)
        picked.push(`Key parts inside ${summary.title || q} transfer energy smoothly from input to output.`);
      else if (picked.length === 2)
        picked.push(`Control and safety components keep ${summary.title || q} operating within its designed range.`);
      else
        picked.push(`Together, these stages let ${summary.title || q} perform its role reliably and efficiently.`);
    }

    const usedVerbs = new Set<string>();
    const rawVerbs: string[] = [];
    const titleDur = 4.6;
    const statsDur = 6.2;
    const closingDur = 4.2;
    const perStep = Number(((59.0 - (titleDur + statsDur + closingDur)) / 4).toFixed(2));
    let cursor = titleDur;

    const steps: ReelStep[] = picked.slice(0, 4).map((sent, idx) => {
      let verb = pickActionVerb(sent, idx);
      if (usedVerbs.has(verb)) verb = STEP_VERBS[idx] || `Step${idx + 1}`;
      usedVerbs.add(verb);
      rawVerbs.push(verb);

      const vis = inferVisualSpec(sent, idx);
      const startTime = Number(cursor.toFixed(1));
      const endTime = Number((cursor + perStep).toFixed(1));
      cursor += perStep;

      const splitIdx = Math.floor(sent.length / 2);
      const spaceNearMid = sent.indexOf(' ', splitIdx);
      const line1 = shortenCaption(spaceNearMid > 12 ? sent.slice(0, spaceNearMid) : sent, 52);
      const line2 = shortenCaption(
        spaceNearMid > 12 ? sent.slice(spaceNearMid + 1) : `Step ${idx + 1} of ${summary.title || q}.`,
        52,
      );

      return {
        number: idx + 1,
        actionLabel: verb,
        title: makeStepTitle(sent, verb),
        explanation: sent,
        narration: `Step ${idx + 1}, ${verb.toLowerCase()}. ${sent.slice(0, 170)}`,
        captionLine1: line1,
        captionLine2: line2,
        diagramTemplate: vis.template,
        energyTone: vis.tone,
        flowLabel: vis.flowLabel,
        callouts: vis.callouts,
        startTime,
        endTime,
        diagramSvg: buildClientDiagramSvg(
          vis.template,
          vis.tone,
          vis.callouts,
          vis.flowLabel,
          `wiki-${idx}-${Date.now()}`,
        ),
      };
    });

    const realNums = extractRealNumbers(fullText);
    const keyNumbers: KeyNumber[] =
      realNums.length >= 2
        ? realNums
        : [
            { value: '59', unit: 'sec', label: 'Reel length', caption: 'Timed under 1 minute total' },
            { value: String(steps.length), unit: 'steps', label: 'Stages', caption: 'Plain-language breakdown' },
            {
              value: aspectRatio === '9:16' ? '1080×1920' : '1920×1080',
              label: 'Canvas resolution',
              caption: 'Downloadable animated video',
            },
            {
              value: 'Verified',
              label: 'Reference source',
              caption: 'Pulled live from Wikipedia summary',
            },
          ];

    const title = summary.title || matchedTitle;
    const actionChain = rawVerbs.map((v) => `${v}.`).join(' ');

    return {
      status: 'ok',
      reel: {
        id: `wiki-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${aspectRatio}`,
        query: q,
        title,
        tagline: summary.description
          ? summary.description.charAt(0).toUpperCase() + summary.description.slice(1)
          : `How ${title} works step by step`,
        category: 'Explainer',
        shortAnswer,
        actionChain,
        simplifiedNote: `Simplified for learning: summarized from the public Wikipedia article for "${title}". Real-world designs include additional controls and tolerances.`,
        aspectRatio,
        width: aspectRatio === '9:16' ? 1080 : 1920,
        height: aspectRatio === '9:16' ? 1920 : 1080,
        durationSeconds: 59,
        keyNumbers,
        steps,
        videoUrl: '',
        downloadUrl: '',
        voiceoverIncluded: true,
        heroImageUrl: summary.thumbnail?.source,
        staticMode: true,
      },
    };
  } catch {
    return {
      status: 'unrecognized',
      errorMessage: `Couldn't look up "${q}" right now. Check your internet connection or try one of the featured machines below.`,
      suggestions: STATIC_SUGGESTIONS,
    };
  }
}
