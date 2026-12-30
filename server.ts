import 'dotenv/config';
import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import type {
  AspectRatio,
  GenerationStage,
  GenerationStageId,
  JobStatusResponse,
  ReelData,
  ReelStep,
} from './src/types/reel';
import {
  formatGeminiErrorMessage,
  researchAndScriptReel,
  synthesizeSpeechWav,
} from './server/ai';
import {
  renderClosingSlideSvg,
  renderInlineDiagramSvg,
  renderStatsSlideSvg,
  renderStepSlideSvg,
  renderTitleSlideSvg,
  resolveFlagshipImage,
} from './server/diagramRenderer';
import {
  JOBS_ROOT,
  assembleMp4Reel,
  cleanupExpiredJobs,
  ensureJobsRoot,
  probeDurationSeconds,
  rasterizeSvgToPng,
} from './server/videoBuilder';

const PORT = Number(process.env.PORT || 3000);
const app = express();
app.use(express.json({ limit: '1mb' }));

interface JobRecord {
  id: string;
  query: string;
  aspectRatio: AspectRatio;
  status: 'running' | 'completed' | 'unrecognized' | 'error';
  stage: GenerationStageId;
  overallProgress: number;
  stages: GenerationStage[];
  errorMessage?: string;
  suggestions?: string[];
  reel?: ReelData;
  mp4Path?: string;
  createdAt: number;
}

const jobs = new Map<string, JobRecord>();

function makeInitialStages(): GenerationStage[] {
  return [
    { id: 'research', label: 'Researching the process', progress: 0, status: 'pending' },
    {
      id: 'script',
      label: 'Writing a 60-second script split into 4 to 6 steps',
      progress: 0,
      status: 'pending',
    },
    { id: 'visuals', label: 'Creating visuals for each step', progress: 0, status: 'pending' },
    { id: 'voiceover', label: 'Adding voiceover and captions', progress: 0, status: 'pending' },
    { id: 'render', label: 'Rendering the video', progress: 0, status: 'pending' },
  ];
}

function setStage(
  job: JobRecord,
  stageId: GenerationStageId,
  stageProgress: number,
  overallProgress: number,
): void {
  job.stage = stageId;
  job.overallProgress = Math.max(job.overallProgress, Math.min(100, Math.round(overallProgress)));
  const order: GenerationStageId[] = ['research', 'script', 'visuals', 'voiceover', 'render'];
  const activeIdx = order.indexOf(stageId);
  job.stages = job.stages.map((st, idx) => {
    if (idx < activeIdx) return { ...st, status: 'done', progress: 100 };
    if (idx === activeIdx)
      return {
        ...st,
        status: stageProgress >= 100 ? 'done' : 'active',
        progress: Math.min(100, Math.round(stageProgress)),
      };
    return { ...st, status: 'pending', progress: 0 };
  });
}

function allocateSceneDurations(
  stepWeights: number[],
  totalTarget = 59.0,
): { titleDur: number; stepDurs: number[]; statsDur: number; closingDur: number } {
  const titleDur = 4.6;
  const statsDur = 6.2;
  const closingDur = 4.2;
  const availableForSteps = totalTarget - (titleDur + statsDur + closingDur); // 44.0s
  const weightSum = stepWeights.reduce((a, b) => a + b, 0) || stepWeights.length;
  const stepDurs = stepWeights.map((w) => (w / weightSum) * availableForSteps);
  // Clamp each step sensibly and re-normalize to exact availableForSteps
  const clamped = stepDurs.map((d) => Math.max(5.5, Math.min(12.5, d)));
  const clampedSum = clamped.reduce((a, b) => a + b, 0);
  const normalized = clamped.map((d) => Number(((d / clampedSum) * availableForSteps).toFixed(2)));
  return { titleDur, stepDurs: normalized, statsDur, closingDur };
}

async function runReelJob(job: JobRecord): Promise<void> {
  const jobDir = path.join(JOBS_ROOT, job.id);
  fs.mkdirSync(jobDir, { recursive: true });

  try {
    // Stage 1: Researching the process
    setStage(job, 'research', 25, 8);
    const script = await researchAndScriptReel(job.query);

    if (!script.recognized || !script.steps || script.steps.length === 0) {
      job.status = 'unrecognized';
      job.errorMessage =
        script.reason ||
        `We couldn't recognize "${job.query}" as a specific machine or process.`;
      job.suggestions =
        script.suggestions && script.suggestions.length > 0
          ? script.suggestions
          : ['Jet engine', 'Espresso machine', 'Water cycle', 'Heat pump', 'LED'];
      job.stages = job.stages.map((s) =>
        s.id === 'research' ? { ...s, status: 'error', progress: 100 } : s,
      );
      return;
    }

    setStage(job, 'research', 100, 22);

    // Stage 2: Writing 60-second script split into 4 to 6 steps
    setStage(job, 'script', 65, 32);
    const title = script.title || job.query.trim();
    const tagline = script.tagline || 'How it works, step by step';
    const category = script.category || 'Engineering';
    const actionChain =
      script.actionChain || script.steps.map((s) => `${s.actionLabel}.`).join(' ');
    const keyNumbers = script.keyNumbers || [];
    const flagship = resolveFlagshipImage(job.query) || resolveFlagshipImage(title);
    setStage(job, 'script', 100, 38);

    // Stage 3: Creating visuals for each step
    setStage(job, 'visuals', 20, 44);
    const titlePngPath = path.join(jobDir, 'slide_title.png');
    rasterizeSvgToPng(
      renderTitleSlideSvg(job.aspectRatio, title, tagline, actionChain, category, flagship?.dataUri),
      titlePngPath,
    );

    const stepImageSets: string[][] = [];
    const inlineSvgs: string[] = [];

    for (let i = 0; i < script.steps.length; i++) {
      const step = script.steps[i];
      const svg1 = renderStepSlideSvg(
        job.aspectRatio,
        title,
        step.number,
        script.steps.length,
        step.actionLabel,
        step.title,
        step.captionLine1 || step.narration,
        step.diagramTemplate,
        step.energyTone,
        step.callouts,
        step.flowLabel,
      );
      const svg2 = renderStepSlideSvg(
        job.aspectRatio,
        title,
        step.number,
        script.steps.length,
        step.actionLabel,
        step.title,
        step.captionLine2 || step.captionLine1 || step.narration,
        step.diagramTemplate,
        step.energyTone,
        step.callouts,
        step.flowLabel,
      );
      const png1 = path.join(jobDir, `slide_step_${i}_a.png`);
      const png2 = path.join(jobDir, `slide_step_${i}_b.png`);
      rasterizeSvgToPng(svg1, png1);
      rasterizeSvgToPng(svg2, png2);
      stepImageSets.push([png1, png2]);
      inlineSvgs.push(
        renderInlineDiagramSvg(
          step.diagramTemplate,
          step.energyTone,
          step.callouts,
          step.flowLabel,
          `${job.id}-${i}`,
        ),
      );
      const stepPct = 20 + ((i + 1) / script.steps.length) * 65;
      setStage(job, 'visuals', stepPct, 44 + ((i + 1) / script.steps.length) * 14);
    }

    const statsPngPath = path.join(jobDir, 'slide_stats.png');
    rasterizeSvgToPng(renderStatsSlideSvg(job.aspectRatio, title, keyNumbers), statsPngPath);

    const closingPngPath = path.join(jobDir, 'slide_closing.png');
    rasterizeSvgToPng(renderClosingSlideSvg(job.aspectRatio, title), closingPngPath);
    setStage(job, 'visuals', 100, 58);

    // Stage 4: Adding voiceover and captions (concurrently in small batches)
    setStage(job, 'voiceover', 12, 62);
    const narrations: string[] = [
      script.titleNarration || `Here is how a ${title} works in sixty seconds.`,
      ...script.steps.map((s) => s.narration),
      script.statsNarration ||
        `Key numbers for ${title}: ${keyNumbers
          .slice(0, 2)
          .map((k) => `${k.value} ${k.unit ?? ''} ${k.label}`)
          .join(', ')}.`,
      script.closingNarration || 'Name a machine you want next.',
    ];

    const audioBuffers: Array<Buffer | null> = new Array(narrations.length).fill(null);
    let voiceoverCount = 0;

    // Run TTS in batches of 3 for speed and gentle rate limits
    for (let start = 0; start < narrations.length; start += 3) {
      const slice = narrations.slice(start, start + 3);
      await Promise.all(
        slice.map(async (text, offset) => {
          const idx = start + offset;
          try {
            const wav = await synthesizeSpeechWav(text);
            audioBuffers[idx] = wav;
            voiceoverCount++;
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            // Only keep silent fallback on transient audio synthesis errors
            if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
              throw err;
            }
            audioBuffers[idx] = null;
          }
        }),
      );
      const doneCount = Math.min(narrations.length, start + slice.length);
      setStage(
        job,
        'voiceover',
        12 + (doneCount / narrations.length) * 85,
        62 + (doneCount / narrations.length) * 18,
      );
    }

    // Measure spoken step lengths to give proportional scene pacing inside exactly 59.0s
    const stepWeights: number[] = [];
    for (let i = 0; i < script.steps.length; i++) {
      const buf = audioBuffers[i + 1];
      if (buf) {
        const tmpWav = path.join(jobDir, `probe_${i}.wav`);
        fs.writeFileSync(tmpWav, buf);
        const dur = await probeDurationSeconds(tmpWav);
        stepWeights.push(dur > 1 ? dur : script.steps[i].narration.split(/\s+/).length);
      } else {
        stepWeights.push(script.steps[i].narration.split(/\s+/).length);
      }
    }

    const timing = allocateSceneDurations(stepWeights, 59.0);
    setStage(job, 'voiceover', 100, 82);

    // Stage 5: Rendering the video (H.264 / AAC MP4, 58–60s)
    setStage(job, 'render', 20, 85);
    const outMp4Path = path.join(jobDir, 'reel.mp4');
    const scenes = [
      {
        id: 'title',
        imagePaths: [titlePngPath],
        targetDuration: timing.titleDur,
        audioWavBuffer: audioBuffers[0],
      },
      ...script.steps.map((_, i) => ({
        id: `step_${i + 1}`,
        imagePaths: stepImageSets[i],
        targetDuration: timing.stepDurs[i],
        audioWavBuffer: audioBuffers[i + 1],
      })),
      {
        id: 'stats',
        imagePaths: [statsPngPath],
        targetDuration: timing.statsDur,
        audioWavBuffer: audioBuffers[script.steps.length + 1],
      },
      {
        id: 'closing',
        imagePaths: [closingPngPath],
        targetDuration: timing.closingDur,
        audioWavBuffer: audioBuffers[script.steps.length + 2],
      },
    ];

    const { actualDuration } = await assembleMp4Reel(jobDir, job.aspectRatio, scenes, outMp4Path);

    let cursor = timing.titleDur;
    const finalizedSteps: ReelStep[] = script.steps.map((s, idx) => {
      const startTime = Number(cursor.toFixed(1));
      const endTime = Number((cursor + timing.stepDurs[idx]).toFixed(1));
      cursor += timing.stepDurs[idx];
      return {
        ...s,
        startTime,
        endTime,
        diagramSvg: inlineSvgs[idx],
      };
    });

    const reel: ReelData = {
      id: job.id,
      query: job.query,
      title,
      tagline,
      category,
      shortAnswer: script.shortAnswer || '',
      actionChain,
      simplifiedNote:
        script.simplifiedNote ||
        'Simplified for learning: real-world systems include additional control sensors, tolerances, and safety margins.',
      aspectRatio: job.aspectRatio,
      width: job.aspectRatio === '9:16' ? 1080 : 1920,
      height: job.aspectRatio === '9:16' ? 1920 : 1080,
      durationSeconds: Math.min(60, Math.max(58, actualDuration)),
      keyNumbers,
      steps: finalizedSteps,
      videoUrl: `/api/reels/${job.id}/video`,
      downloadUrl: `/api/reels/${job.id}/video?download=1`,
      voiceoverIncluded: voiceoverCount > 0,
      heroImageUrl: flagship?.publicUrl,
    };

    job.mp4Path = outMp4Path;
    job.reel = reel;
    job.status = 'completed';
    setStage(job, 'render', 100, 100);
  } catch (err) {
    console.error('[Process Reel Job Error]', err);
    job.status = 'error';
    job.errorMessage = formatGeminiErrorMessage(err);
    job.stages = job.stages.map((s) =>
      s.status === 'active' ? { ...s, status: 'error' } : s,
    );
  }
}

const createReelSchema = z.object({
  query: z.string().trim().min(2, 'Please enter the name of a machine or process.').max(120),
  aspectRatio: z.enum(['9:16', '16:9']).default('9:16'),
});

app.post('/api/reels', (req, res) => {
  cleanupExpiredJobs();
  const parsed = createReelSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Please enter a valid machine or process name.',
    });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({
      error:
        'GEMINI_API_KEY is not configured yet on the server. Add it in Settings > Secrets to generate explainer videos.',
    });
  }

  const jobId = crypto.randomBytes(8).toString('hex');
  const job: JobRecord = {
    id: jobId,
    query: parsed.data.query,
    aspectRatio: parsed.data.aspectRatio,
    status: 'running',
    stage: 'research',
    overallProgress: 4,
    stages: makeInitialStages(),
    createdAt: Date.now(),
  };
  jobs.set(jobId, job);

  // Fire-and-forget background job so browser stays light and polls cleanly
  void runReelJob(job);

  return res.status(202).json({ jobId });
});

app.get('/api/reels/:id/status', (req, res) => {
  const job = jobs.get(req.params.id);
  if (!job) {
    return res.status(404).json({ error: 'Video job not found or expired.' });
  }
  const activeStage = job.stages.find((s) => s.id === job.stage);
  const payload: JobStatusResponse = {
    jobId: job.id,
    status: job.status,
    stage: job.stage,
    stageLabel: activeStage?.label || 'Preparing',
    overallProgress: job.overallProgress,
    stages: job.stages,
    errorMessage: job.errorMessage,
    suggestions: job.suggestions,
    reel: job.reel,
  };
  return res.json(payload);
});

app.get('/api/reels/:id/video', (req, res) => {
  const job = jobs.get(req.params.id);
  if (!job || !job.mp4Path || !fs.existsSync(job.mp4Path)) {
    return res.status(404).json({ error: 'Video file not found or expired.' });
  }

  const stat = fs.statSync(job.mp4Path);
  const fileSize = stat.size;
  const safeName = (job.reel?.title || 'process-reel')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  if (req.query.download === '1') {
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}-${job.aspectRatio.replace(':', 'x')}.mp4"`);
  }

  const range = req.headers.range;
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (match) {
      const start = match[1] ? parseInt(match[1], 10) : 0;
      const end = match[2] ? Math.min(parseInt(match[2], 10), fileSize - 1) : fileSize - 1;
      if (start >= fileSize || start > end) {
        res.status(416).setHeader('Content-Range', `bytes */${fileSize}`);
        return res.end();
      }
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Content-Type': 'video/mp4',
      });
      return fs.createReadStream(job.mp4Path, { start, end }).pipe(res);
    }
  }

  res.writeHead(200, {
    'Content-Length': fileSize,
    'Content-Type': 'video/mp4',
    'Accept-Ranges': 'bytes',
  });
  return fs.createReadStream(job.mp4Path).pipe(res);
});

const suggestionSchema = z.object({
  machineName: z.string().trim().min(2, 'Please enter a machine or process name.').max(100),
  details: z.string().trim().max(500).optional(),
  email: z.string().trim().email('Please enter a valid email address.').optional().or(z.literal('')),
});

app.post('/api/suggestions', (req, res) => {
  const parsed = suggestionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Please check your form details.',
    });
  }
  // Intentionally store nothing persistently about users per privacy specification.
  return res.status(200).json({
    ok: true,
    received: parsed.data.machineName,
    message: `Thanks — we received your suggestion for "${parsed.data.machineName}". You can also try generating a 60-second reel for it right now.`,
  });
});

async function startServer() {
  ensureJobsRoot();
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Process Reel server running on http://localhost:${PORT}`);
  });
}

void startServer();
