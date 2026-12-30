import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';
import { promisify } from 'util';
import { Resvg } from '@resvg/resvg-js';
import type { AspectRatio } from '../src/types/reel';

const execFileAsync = promisify(execFile);

export const JOBS_ROOT = '/tmp/process-reel-jobs';

export function ensureJobsRoot(): void {
  fs.mkdirSync(JOBS_ROOT, { recursive: true });
}

export function cleanupExpiredJobs(maxAgeMs = 2 * 60 * 60 * 1000): void {
  ensureJobsRoot();
  const now = Date.now();
  try {
    for (const entry of fs.readdirSync(JOBS_ROOT)) {
      const fullPath = path.join(JOBS_ROOT, entry);
      const stat = fs.statSync(fullPath);
      if (now - stat.mtimeMs > maxAgeMs) {
        fs.rmSync(fullPath, { recursive: true, force: true });
      }
    }
  } catch {
    // non-fatal cleanup error
  }
}

export function rasterizeSvgToPng(svg: string, outPath: string): void {
  const resvg = new Resvg(svg, {
    font: {
      loadSystemFonts: true,
      defaultFontFamily: 'Liberation Sans',
    },
    fitTo: {
      mode: 'original',
    },
  });
  const rendered = resvg.render();
  fs.writeFileSync(outPath, rendered.asPng());
}

export async function probeDurationSeconds(filePath: string): Promise<number> {
  try {
    const { stdout } = await execFileAsync('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      filePath,
    ]);
    const val = parseFloat(stdout.trim());
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch {
    return 0;
  }
}

export interface VideoSceneInput {
  id: string;
  imagePaths: string[]; // 1 frame for static card, 2 frames for dual caption beats
  targetDuration: number; // exact allocated duration in seconds
  audioWavBuffer: Buffer | null;
}

export async function assembleMp4Reel(
  jobDir: string,
  aspectRatio: AspectRatio,
  scenes: VideoSceneInput[],
  outMp4Path: string,
): Promise<{ actualDuration: number }> {
  const width = aspectRatio === '9:16' ? 1080 : 1920;
  const height = aspectRatio === '9:16' ? 1920 : 1080;
  const barX = aspectRatio === '9:16' ? 84 : 110;
  const barY = aspectRatio === '9:16' ? 1770 : 968;
  const barW = width - barX * 2;
  const totalDuration = scenes.reduce((sum, s) => sum + s.targetDuration, 0);

  const segmentPaths: string[] = [];

  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    const segDur = Math.max(2.0, scene.targetDuration);
    const segAudioPath = path.join(jobDir, `seg_${i}_audio.m4a`);
    const segVideoPath = path.join(jobDir, `seg_${i}.mp4`);

    // 1. Prepare audio track normalized to EXACT segDur (44.1kHz stereo AAC)
    if (scene.audioWavBuffer && scene.audioWavBuffer.length > 100) {
      const rawWavPath = path.join(jobDir, `seg_${i}_raw.wav`);
      fs.writeFileSync(rawWavPath, scene.audioWavBuffer);
      const rawDur = await probeDurationSeconds(rawWavPath);

      const filters: string[] = [];
      if (rawDur > segDur - 0.25 && rawDur > 0) {
        const neededRatio = Math.min(1.18, rawDur / Math.max(1.0, segDur - 0.25));
        filters.push(`atempo=${neededRatio.toFixed(4)}`);
      }
      filters.push('loudnorm=I=-16:TP=-1.5:LRA=11');
      filters.push('adelay=180|180');
      filters.push(`apad=whole_dur=${segDur.toFixed(3)}`);

      await execFileAsync('ffmpeg', [
        '-y',
        '-i',
        rawWavPath,
        '-af',
        filters.join(','),
        '-t',
        segDur.toFixed(3),
        '-ar',
        '44100',
        '-ac',
        '2',
        '-c:a',
        'aac',
        '-b:a',
        '128k',
        segAudioPath,
      ]);
    } else {
      await execFileAsync('ffmpeg', [
        '-y',
        '-f',
        'lavfi',
        '-i',
        'anullsrc=r=44100:cl=stereo',
        '-t',
        segDur.toFixed(3),
        '-c:a',
        'aac',
        '-b:a',
        '128k',
        segAudioPath,
      ]);
    }

    // 2. Render visual segment with subtle Ken Burns motion & smooth fade (supports 2 caption beats cleanly!)
    const zoomFrames = Math.max(15, Math.round(segDur * 15));
    const zoomFilter = `zoompan=z='min(1.028,1.0+${(0.026 / zoomFrames).toFixed(6)}*on)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=${width}x${height}:fps=15`;
    if (scene.imagePaths.length >= 2) {
      const half = segDur / 2;
      const half1 = Number(half.toFixed(3));
      const half2 = Number((segDur - half1).toFixed(3));
      const fadeOutStart = Math.max(0.2, segDur - 0.25).toFixed(3);
      await execFileAsync('ffmpeg', [
        '-y',
        '-loop',
        '1',
        '-t',
        half1.toFixed(3),
        '-framerate',
        '15',
        '-i',
        scene.imagePaths[0],
        '-loop',
        '1',
        '-t',
        half2.toFixed(3),
        '-framerate',
        '15',
        '-i',
        scene.imagePaths[1],
        '-i',
        segAudioPath,
        '-filter_complex',
        `[0:v][1:v]concat=n=2:v=1:a=0,${zoomFilter},format=yuv420p,fade=t=in:st=0:d=0.22,fade=t=out:st=${fadeOutStart}:d=0.22[v]`,
        '-map',
        '[v]',
        '-map',
        '2:a',
        '-t',
        segDur.toFixed(3),
        '-c:v',
        'libx264',
        '-preset',
        'ultrafast',
        '-crf',
        '20',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'copy',
        '-shortest',
        segVideoPath,
      ]);
    } else {
      const fadeOutStart = Math.max(0.2, segDur - 0.25).toFixed(3);
      const gentleZoom = `zoompan=z='min(1.034,1.0+${(0.032 / zoomFrames).toFixed(6)}*on)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=${width}x${height}:fps=15`;
      await execFileAsync('ffmpeg', [
        '-y',
        '-loop',
        '1',
        '-t',
        segDur.toFixed(3),
        '-framerate',
        '15',
        '-i',
        scene.imagePaths[0],
        '-i',
        segAudioPath,
        '-vf',
        `${gentleZoom},format=yuv420p,fade=t=in:st=0:d=0.25,fade=t=out:st=${fadeOutStart}:d=0.25`,
        '-t',
        segDur.toFixed(3),
        '-c:v',
        'libx264',
        '-preset',
        'ultrafast',
        '-crf',
        '20',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'copy',
        '-shortest',
        segVideoPath,
      ]);
    }

    segmentPaths.push(segVideoPath);
  }

  // 3. Concatenate all segments
  const concatListPath = path.join(jobDir, 'concat.txt');
  fs.writeFileSync(
    concatListPath,
    segmentPaths.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join('\n'),
  );
  const rawConcatPath = path.join(jobDir, 'raw_concat.mp4');
  await execFileAsync('ffmpeg', [
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    concatListPath,
    '-c',
    'copy',
    rawConcatPath,
  ]);

  // 4. Overlay continuous animated progress bar across exact totalDuration & enforce <= 59.8s faststart MP4
  const cappedDur = Math.min(59.8, Math.max(58.0, totalDuration));
  await execFileAsync('ffmpeg', [
    '-y',
    '-i',
    rawConcatPath,
    '-vf',
    `drawbox=x=${barX}:y=${barY}:w='min(${barW},${barW}*t/${cappedDur.toFixed(2)})':h=6:color=#38bdf8@0.95:t=fill`,
    '-t',
    cappedDur.toFixed(3),
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '22',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    '128k',
    '-movflags',
    '+faststart',
    outMp4Path,
  ]);

  const actualDuration = await probeDurationSeconds(outMp4Path);
  return { actualDuration: Number(actualDuration.toFixed(1)) || Number(cappedDur.toFixed(1)) };
}
