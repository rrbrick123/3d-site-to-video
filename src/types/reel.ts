export type AspectRatio = '9:16' | '16:9';

export type GenerationStageId =
  | 'research'
  | 'script'
  | 'visuals'
  | 'voiceover'
  | 'render';

export interface GenerationStage {
  id: GenerationStageId;
  label: string;
  progress: number;
  status: 'pending' | 'active' | 'done' | 'error';
}

export type DiagramTemplate =
  | 'intake_fan'
  | 'compressor_stages'
  | 'combustion_chamber'
  | 'turbine_exhaust'
  | 'piston_cylinder'
  | 'crankshaft_rotation'
  | 'turbo_scroll'
  | 'chain_drive'
  | 'semiconductor_junction'
  | 'plasma_torus'
  | 'heat_exchange'
  | 'fluid_cycle'
  | 'generic_flow';

export type EnergyTone = 'cool' | 'neutral' | 'warm' | 'hot' | 'electric';

export interface DiagramCallout {
  label: string;
  detail?: string;
  x: number; // 0..100 normalized
  y: number; // 0..100 normalized
  anchor?: 'left' | 'right' | 'top' | 'bottom';
}

export interface ReelStep {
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
  callouts: DiagramCallout[];
  startTime: number;
  endTime: number;
  diagramSvg: string;
}

export interface KeyNumber {
  value: string;
  unit?: string;
  label: string;
  caption: string;
}

export interface ReelData {
  id: string;
  query: string;
  title: string;
  tagline: string;
  category: string;
  shortAnswer: string;
  actionChain: string;
  simplifiedNote: string;
  aspectRatio: AspectRatio;
  width: number;
  height: number;
  durationSeconds: number;
  keyNumbers: KeyNumber[];
  steps: ReelStep[];
  videoUrl: string;
  downloadUrl: string;
  voiceoverIncluded: boolean;
  heroImageUrl?: string;
  staticMode?: boolean;
}

export interface JobStatusResponse {
  jobId: string;
  status: 'running' | 'completed' | 'unrecognized' | 'error';
  stage: GenerationStageId;
  stageLabel: string;
  overallProgress: number;
  stages: GenerationStage[];
  errorMessage?: string;
  suggestions?: string[];
  reel?: ReelData;
}

export interface ExampleMachine {
  id: string;
  name: string;
  chipLabel: string;
  actionChain: string;
  category: string;
  summary: string;
  primaryStatValue: string;
  primaryStatUnit: string;
  primaryStatCaption: string;
  imageUrl: string;
}

export type AppPage = 'home' | 'examples' | 'about' | 'contact' | 'result';
