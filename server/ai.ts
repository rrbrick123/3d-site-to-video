import { GoogleGenAI } from '@google/genai';
import type { DiagramTemplate, EnergyTone } from '../src/types/reel';

export const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// TTS requires v1beta
export const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

export interface ScriptedStep {
  number: number;
  actionLabel: string;
  title: string;
  explanation: string;
  narration: string;
  captionLine1: string;
  captionLine2: string;
  diagramTemplate: DiagramTemplate;
  energyTone: EnergyTone;
  flowLabel: string;
  callouts: Array<{
    label: string;
    detail?: string;
    x: number;
    y: number;
    anchor?: 'left' | 'right' | 'top' | 'bottom';
  }>;
}

export interface ResearchScriptResult {
  recognized: boolean;
  reason?: string;
  suggestions?: string[];
  title?: string;
  tagline?: string;
  category?: string;
  shortAnswer?: string;
  actionChain?: string;
  simplifiedNote?: string;
  titleNarration?: string;
  statsNarration?: string;
  closingNarration?: string;
  keyNumbers?: Array<{
    value: string;
    unit?: string;
    label: string;
    caption: string;
  }>;
  steps?: ScriptedStep[];
}

function isRetryableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('503') ||
    msg.includes('500') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('DEADLINE_EXCEEDED') ||
    msg.includes('ECONNRESET') ||
    msg.includes('fetch failed')
  );
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt === maxAttempts || !isRetryableError(err)) {
        throw err;
      }
      const delayMs = 700 * Math.pow(2, attempt - 1);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

export function formatGeminiErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return 'The AI service key could not be verified. Please check your GEMINI_API_KEY configuration in Settings > Secrets.';
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return 'The AI service is temporarily rate limited. Please wait a moment and try again.';
  }
  if (!process.env.GEMINI_API_KEY) {
    return 'GEMINI_API_KEY is not configured on the server yet. Add it in Settings > Secrets to generate new videos.';
  }
  return 'Could not complete the request right now. Please try again in a moment.';
}

export async function researchAndScriptReel(query: string): Promise<ResearchScriptResult> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is missing');
  }

  const systemInstruction = `You are a factual mechanical engineering and science educator creating a 60-second explainer video script inspired by crisp cutaway technical explainers.

RULES:
1. First, decide if the user's input refers to a real, identifiable machine, device, physical system, biological process, chemical process, industrial process, or natural cycle.
   - If it is gibberish, fictional nonsense, purely offensive, completely vague (like "stuff" or "thing"), or unrecognizable, return recognized: false, a friendly plain-language reason, and 4 to 6 real, similar machine or process suggestions.
   - Otherwise, return recognized: true.
2. ACCURACY: Use ONLY verified, accurate real-world facts, units, temperatures, pressures, speeds, and mechanisms. Never invent numbers.
3. STRUCTURE:
   - title: Clean canonical name (2 to 4 words, e.g., "Turbofan Jet Engine", "Espresso Machine").
   - tagline: Crisp 5 to 9 word descriptor (e.g., "Continuous thrust from compressed air and fuel").
   - category: 1 to 2 words (e.g., "Aerospace", "Thermal Systems", "Electronics").
   - shortAnswer: Plain-language overview in 2 to 3 concise sentences.
   - actionChain: One-word action label from each step joined by periods and spaces (e.g., "Suck. Squeeze. Burn. Blow.").
   - steps: Between 4 and 6 steps (prefer 4 or 5 for crisp 60-second pacing).
     Each step MUST have:
       - number: 1, 2, 3...
       - actionLabel: ONE crisp verb word (e.g., "Suck", "Squeeze", "Burn", "Blow", "Heat", "Extract", "Cool").
       - title: Short plain-language step title (2 to 5 words).
       - explanation: 2 to 3 clear factual sentences for the written page below the video.
       - narration: Spoken voiceover text for this step (STRICTLY 15 to 22 words per step, written in 2 short active sentences with natural pauses so it lands smoothly at ~140 words per minute like a calm cutaway documentary!).
       - captionLine1: First half of burned-in caption (max 52 characters, clean readable summary of first half of narration).
       - captionLine2: Second half of burned-in caption (max 52 characters, clean readable summary of second half of narration).
       - diagramTemplate: Choose the closest engineering cutaway schematic from:
         "intake_fan", "compressor_stages", "combustion_chamber", "turbine_exhaust",
         "piston_cylinder", "crankshaft_rotation", "turbo_scroll", "chain_drive",
         "semiconductor_junction", "plasma_torus", "heat_exchange", "fluid_cycle", "generic_flow".
       - energyTone: "cool" (intake/cold/water), "neutral" (mechanical structure), "warm" (compression/moderate heat), "hot" (combustion/fire/exhaust), or "electric" (photons/plasma/electrons).
       - flowLabel: Short directional process note (2 to 4 words, e.g., "Ambient air drawn in", "Pressure rises 40:1").
       - callouts: 3 concise labeled parts pointing to real features of that schematic (x from 14 to 86, y from 18 to 82). Keep labels 1 to 3 words max.
   - keyNumbers: 3 or 4 verified spec cards with value (short big number like "1,600" or "9" or "40:1"), optional unit (e.g., "°C", "bar", "RPM", "lm/W"), label (short name), and caption (5 to 9 words).
   - titleNarration: Strictly 7 to 12 words opening line (e.g., "Here is how a turbofan jet engine works in sixty seconds.").
   - statsNarration: Strictly 12 to 18 words highlighting 2 key numbers from keyNumbers.
   - closingNarration: Strictly 7 to 11 words closing line ("Name a machine or process you want explained next.").
   - simplifiedNote: 1 clear sentence starting with "Simplified for learning:" explaining what real-world complexity is omitted.
4. Keep prose natural, direct, and free of hype or filler words.`;

  const responseSchema = {
    type: 'object',
    properties: {
      recognized: { type: 'boolean' },
      reason: { type: 'string' },
      suggestions: { type: 'array', items: { type: 'string' } },
      title: { type: 'string' },
      tagline: { type: 'string' },
      category: { type: 'string' },
      shortAnswer: { type: 'string' },
      actionChain: { type: 'string' },
      simplifiedNote: { type: 'string' },
      titleNarration: { type: 'string' },
      statsNarration: { type: 'string' },
      closingNarration: { type: 'string' },
      keyNumbers: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            value: { type: 'string' },
            unit: { type: 'string' },
            label: { type: 'string' },
            caption: { type: 'string' },
          },
          required: ['value', 'label', 'caption'],
        },
      },
      steps: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            number: { type: 'integer' },
            actionLabel: { type: 'string' },
            title: { type: 'string' },
            explanation: { type: 'string' },
            narration: { type: 'string' },
            captionLine1: { type: 'string' },
            captionLine2: { type: 'string' },
            diagramTemplate: {
              type: 'string',
              enum: [
                'intake_fan',
                'compressor_stages',
                'combustion_chamber',
                'turbine_exhaust',
                'piston_cylinder',
                'crankshaft_rotation',
                'turbo_scroll',
                'chain_drive',
                'semiconductor_junction',
                'plasma_torus',
                'heat_exchange',
                'fluid_cycle',
                'generic_flow',
              ],
            },
            energyTone: {
              type: 'string',
              enum: ['cool', 'neutral', 'warm', 'hot', 'electric'],
            },
            flowLabel: { type: 'string' },
            callouts: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  label: { type: 'string' },
                  detail: { type: 'string' },
                  x: { type: 'number' },
                  y: { type: 'number' },
                  anchor: {
                    type: 'string',
                    enum: ['left', 'right', 'top', 'bottom'],
                  },
                },
                required: ['label', 'x', 'y'],
              },
            },
          },
          required: [
            'number',
            'actionLabel',
            'title',
            'explanation',
            'narration',
            'captionLine1',
            'captionLine2',
            'diagramTemplate',
            'energyTone',
            'flowLabel',
            'callouts',
          ],
        },
      },
    },
    required: ['recognized'],
  };

  const interaction = await withRetry(() =>
    ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: `Create a verified 60-second explainer script for: "${query.trim()}"`,
      generation_config: {
        thinking_level: 'minimal',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: responseSchema,
      },
      store: false,
    }),
  );

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error('Empty response received while researching process');
  }

  const parsed = JSON.parse(rawText) as ResearchScriptResult;
  if (parsed.recognized) {
    if (!parsed.steps || parsed.steps.length < 4) {
      return {
        recognized: false,
        reason: `We couldn't find enough clear technical steps for "${query.trim()}". Try naming a specific machine or physical process.`,
        suggestions: ['Jet engine', 'Espresso machine', 'Water cycle', 'Heat pump', 'LED'],
      };
    }
    parsed.steps = parsed.steps.slice(0, 6).map((s, idx) => ({
      ...s,
      number: idx + 1,
      actionLabel: s.actionLabel.split(/\s+/)[0].replace(/[^a-zA-Z0-9-]/g, '') || `Step${idx + 1}`,
      callouts: (s.callouts || []).slice(0, 4).map((c) => ({
        ...c,
        x: Math.max(12, Math.min(88, Number(c.x) || 50)),
        y: Math.max(16, Math.min(82, Number(c.y) || 50)),
      })),
    }));
    parsed.keyNumbers = (parsed.keyNumbers || []).slice(0, 4);
  }
  return parsed;
}

export async function synthesizeSpeechWav(text: string): Promise<Buffer> {
  const cleanText = text.trim();
  if (!cleanText) {
    throw new Error('Empty narration text');
  }

  const interaction = await withRetry(() =>
    audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: cleanText,
          annotations: [
            {
              type: 'speech_metadata',
              style:
                'Calm, warm, grounded technical documentary narrator like an expert visual educator guiding you through a cutaway model. Speak at an unhurried, confident pace around 138 to 145 words per minute. Use crisp diction, gentle pitch variation, subtle emphasis on action verbs and key numbers, and brief natural breathing pauses between sentences so the listener can follow each moving part.',
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: 'en-US',
            voice: 'Kore',
          },
        ],
      },
      store: false,
    }),
  );

  const audio = interaction.output_audio;
  if (!audio?.data) {
    throw new Error('Voiceover generator returned no audio bytes');
  }
  return Buffer.from(audio.data, 'base64');
}
