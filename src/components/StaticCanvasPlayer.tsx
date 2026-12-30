import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Pause, Download, Volume2, VolumeX, Loader2 } from 'lucide-react';
import type { ReelData } from '../types/reel';
import { drawAnimatedSchematic } from './AnimatedSchematicCanvas';

interface StaticCanvasPlayerProps {
  reel: ReelData;
  seekTarget?: { time: number; seq: number } | null;
  onTimeUpdate?: (time: number) => void;
}

function easeOutCubic(x: number): number {
  const t = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - t, 3);
}

function articleFor(phrase: string): string {
  const word = phrase.trim().toLowerCase();
  if (/^(led|lcd|mri|atm|ac\b)/.test(word)) return 'an';
  return /^[aeiou]/.test(word) ? 'an' : 'a';
}

const SPEED_OPTIONS = [0.85, 0.9, 1.0, 1.1] as const;

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
    } else {
      if (line) lines.push(line);
      line = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

function drawBlueprintGrid(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  ctx.fillStyle = '#060d18';
  ctx.fillRect(0, 0, w, h);

  // Subtle ambient radial sheen drifting gently
  const gx = w * (0.5 + Math.sin(t * 0.25) * 0.08);
  const gy = h * (0.38 + Math.cos(t * 0.2) * 0.06);
  const rad = ctx.createRadialGradient(gx, gy, 20, gx, gy, Math.max(w, h) * 0.6);
  rad.addColorStop(0, 'rgba(56, 189, 248, 0.075)');
  rad.addColorStop(1, 'rgba(6, 13, 24, 0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.05)';
  ctx.lineWidth = 1;
  const shift = (t * 8) % 64;
  for (let x = -64 + shift; x <= w + 64; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
}

export function StaticCanvasPlayer({ reel, seekTarget, onTimeUpdate }: StaticCanvasPlayerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const heroImgRef = useRef<HTMLImageElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);
  const timeRef = useRef(0);
  const spokenKeyRef = useRef<string>('');
  const ambientTimerRef = useRef<number | null>(null);
  const ambientClockRef = useRef(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [speechRate, setSpeechRate] = useState<number>(0.9);
  const [currentTime, setCurrentTime] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;
  const speechRateRef = useRef(speechRate);
  speechRateRef.current = speechRate;
  const pauseTimerRef = useRef<number | null>(null);

  const isVertical = reel.aspectRatio === '9:16';
  const cw = isVertical ? 1080 : 1920;
  const ch = isVertical ? 1920 : 1080;
  const duration = reel.durationSeconds || 59;
  const titleEnd = reel.steps[0]?.startTime ?? 4.6;
  const stepsEnd = reel.steps[reel.steps.length - 1]?.endTime ?? 48.6;
  const statsEnd = stepsEnd + 6.2;

  useEffect(() => {
    timeRef.current = 0;
    setCurrentTime(0);
    setIsPlaying(false);
    spokenKeyRef.current = '';
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();

    if (reel.heroImageUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = reel.heroImageUrl;
      heroImgRef.current = img;
    } else {
      heroImgRef.current = null;
    }
  }, [reel]);

  const cancelSpeech = useCallback(() => {
    if (pauseTimerRef.current !== null) {
      window.clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }, []);

  const pickNarratorVoice = useCallback((synth: SpeechSynthesis): SpeechSynthesisVoice | null => {
    const voices = synth.getVoices();
    const english = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
    if (english.length === 0) return null;

    // Prefer warm, natural neural documentary voices (Kurzgesagt/Animagraffs clarity)
    const rankedTokens = [
      'Aria Online (Natural)',
      'Jenny Online (Natural)',
      'Andrew Online (Natural)',
      'Brian Online (Natural)',
      'Ava Online (Natural)',
      'Google UK English Male',
      'Google UK English Female',
      'Google US English',
      'Daniel',
      'Samantha',
      'Karen',
      'Serena',
      'Aria',
      'Jenny',
      'Natural',
    ];
    for (const token of rankedTokens) {
      const hit = english.find((v) => v.name.includes(token));
      if (hit) return hit;
    }
    return english.find((v) => v.lang === 'en-US') ?? english[0] ?? null;
  }, []);

  const speak = useCallback(
    (key: string, text: string) => {
      if (isMutedRef.current || !('speechSynthesis' in window)) return;
      if (spokenKeyRef.current === key) return;
      spokenKeyRef.current = key;
      const synth = window.speechSynthesis;
      cancelSpeech();

      // Split into short sentences so the narrator breathes naturally like a cutaway documentary
      const sentences = text
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const voice = pickNarratorVoice(synth);

      const speakSentence = (index: number) => {
        if (isMutedRef.current || spokenKeyRef.current !== key || index >= sentences.length) return;
        const utter = new SpeechSynthesisUtterance(sentences[index]);
        utter.voice = voice;
        utter.lang = voice?.lang ?? 'en-US';
        utter.rate = speechRateRef.current;
        utter.pitch = 0.98;
        utter.onend = () => {
          if (index + 1 < sentences.length && spokenKeyRef.current === key) {
            pauseTimerRef.current = window.setTimeout(() => speakSentence(index + 1), 220);
          }
        };
        synth.speak(utter);
      };

      speakSentence(0);
    },
    [cancelSpeech, pickNarratorVoice],
  );

  const drawFrame = useCallback(
    (t: number, visualClock?: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const animT = visualClock ?? t;
      drawBlueprintGrid(ctx, cw, ch, animT);
      const pad = isVertical ? 84 : 110;
      const barY = isVertical ? 1770 : 968;
      const barW = cw - pad * 2;

      if (t < titleEnd) {
        const local = t;
        const enter = easeOutCubic(local / 0.65);
        const fadeOut = t > titleEnd - 0.35 ? Math.max(0, (titleEnd - t) / 0.35) : 1;

        ctx.save();
        ctx.globalAlpha = fadeOut;

        ctx.fillStyle = '#38bdf8';
        ctx.font = `600 ${isVertical ? 28 : 26}px "JetBrains Mono", monospace`;
        ctx.fillText(`PROCESS REEL · ${reel.category}`, pad, isVertical ? 160 : 128);
        ctx.strokeStyle = '#1e3558';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pad, isVertical ? 196 : 160);
        ctx.lineTo(pad + barW * enter, isVertical ? 196 : 160);
        ctx.stroke();

        // Title slide-up entrance
        const yOff = (1 - enter) * 28;
        ctx.globalAlpha = fadeOut * enter;
        ctx.fillStyle = '#f8fafc';
        ctx.font = `700 ${isVertical ? 88 : 80}px "Outfit", system-ui, sans-serif`;
        const titleLines = wrapCanvasText(ctx, reel.title, isVertical ? barW : 840, 3);
        titleLines.forEach((ln, idx) => {
          ctx.fillText(ln, pad, 330 + yOff + idx * (isVertical ? 104 : 94));
        });

        ctx.fillStyle = '#94a3b8';
        ctx.font = `400 ${isVertical ? 38 : 34}px "Plus Jakarta Sans", system-ui, sans-serif`;
        const tagY = 350 + yOff + titleLines.length * (isVertical ? 104 : 94);
        wrapCanvasText(ctx, reel.tagline, isVertical ? barW : 820, 2).forEach((ln, idx) => {
          ctx.fillText(ln, pad, tagY + idx * (isVertical ? 52 : 46));
        });

        // Hero cutaway card with smooth Ken Burns zoom drift
        const img = heroImgRef.current;
        const boxX = isVertical ? pad : 1020;
        const boxY = isVertical ? 820 : 250;
        const boxW = isVertical ? barW : 790;
        const boxH = isVertical ? 520 : 460;
        ctx.fillStyle = '#0b1628';
        ctx.strokeStyle = '#243e66';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, boxH, 22);
        ctx.fill();
        ctx.stroke();

        if (img && img.complete && img.naturalWidth > 0) {
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(boxX + 2, boxY + 2, boxW - 4, boxH - 4, 20);
          ctx.clip();
          const kenBurns = 1.0 + Math.sin(animT * 0.45) * 0.035 + 0.035;
          const baseScale = Math.max(boxW / img.naturalWidth, boxH / img.naturalHeight) * kenBurns;
          const dw = img.naturalWidth * baseScale;
          const dh = img.naturalHeight * baseScale;
          const panX = Math.sin(animT * 0.35) * 14;
          ctx.drawImage(img, boxX + (boxW - dw) / 2 + panX, boxY + (boxH - dh) / 2, dw, dh);
          ctx.restore();
        } else {
          // Animated schematic preview when no hero photo exists
          drawAnimatedSchematic(
            ctx,
            boxX + 24,
            boxY + 24,
            boxW - 48,
            boxH - 48,
            reel.steps[0]?.diagramTemplate ?? 'generic_flow',
            reel.steps[0]?.energyTone ?? 'cool',
            [],
            reel.category,
            animT,
            local,
          );
        }

        // Animated sweeping highlight edge along hero card
        const sweepX = boxX + ((animT * 180) % (boxW - 140));
        const sg = ctx.createLinearGradient(sweepX, 0, sweepX + 140, 0);
        sg.addColorStop(0, 'rgba(56, 189, 248, 0)');
        sg.addColorStop(0.5, 'rgba(56, 189, 248, 0.85)');
        sg.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = sg;
        ctx.fillRect(boxX + 20, boxY + boxH - 3, boxW - 40, 3);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = `700 ${isVertical ? 44 : 38}px "Outfit", system-ui, sans-serif`;
        ctx.fillText(reel.actionChain, pad, isVertical ? 1480 : 760);
        ctx.fillStyle = '#64748b';
        ctx.font = `400 ${isVertical ? 28 : 24}px "JetBrains Mono", monospace`;
        ctx.fillText('60-SECOND STEP-BY-STEP BREAKDOWN', pad, isVertical ? 1548 : 818);
        ctx.restore();
      } else if (t < stepsEnd) {
        const step =
          reel.steps.find((s) => t >= s.startTime && t < s.endTime) || reel.steps[reel.steps.length - 1];
        const stepDur = Math.max(1, step.endTime - step.startTime);
        const local = Math.max(0, t - step.startTime);
        const localFrac = Math.min(1, local / stepDur);
        const enter = easeOutCubic(local / 0.45);
        const exit = step.endTime - t < 0.28 ? Math.max(0, (step.endTime - t) / 0.28) : 1;

        ctx.save();
        ctx.globalAlpha = exit;

        // Top meta strip
        ctx.fillStyle = '#94a3b8';
        ctx.font = `400 ${isVertical ? 26 : 24}px "JetBrains Mono", monospace`;
        ctx.fillText(reel.title, pad, isVertical ? 136 : 96);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#38bdf8';
        ctx.font = `600 ${isVertical ? 28 : 26}px "JetBrains Mono", monospace`;
        ctx.fillText(
          `${String(step.number).padStart(2, '0')} / ${String(reel.steps.length).padStart(2, '0')}`,
          cw - pad,
          isVertical ? 136 : 96,
        );
        ctx.textAlign = 'left';

        ctx.strokeStyle = '#1e3558';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pad, isVertical ? 168 : 124);
        ctx.lineTo(cw - pad, isVertical ? 168 : 124);
        ctx.stroke();

        // Step heading with gentle slide-up
        const slide = (1 - enter) * 20;
        ctx.globalAlpha = exit * enter;
        ctx.fillStyle = '#38bdf8';
        ctx.font = `700 ${isVertical ? 38 : 34}px "JetBrains Mono", monospace`;
        ctx.fillText(
          `${String(step.number).padStart(2, '0')}. ${step.actionLabel.toUpperCase()}`,
          pad,
          (isVertical ? 292 : 260) + slide,
        );

        ctx.fillStyle = '#f8fafc';
        ctx.font = `700 ${isVertical ? 68 : 58}px "Outfit", system-ui, sans-serif`;
        wrapCanvasText(ctx, step.title, isVertical ? barW : 690, 2).forEach((ln, idx) => {
          ctx.fillText(ln, pad, (isVertical ? 386 : 346) + slide + idx * (isVertical ? 76 : 68));
        });

        // Live 60fps animated mechanical diagram box
        const dx = isVertical ? 72 : 850;
        const dy = isVertical ? 545 : 178;
        const dw = isVertical ? 936 : 966;
        const dh = isVertical ? 600 : 580;
        ctx.fillStyle = '#0b1628';
        ctx.strokeStyle = '#243e66';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(dx, dy, dw, dh, 22);
        ctx.fill();
        ctx.stroke();

        drawAnimatedSchematic(
          ctx,
          dx + 16,
          dy + 16,
          dw - 32,
          dh - 32,
          step.diagramTemplate,
          step.energyTone,
          step.callouts,
          step.flowLabel,
          animT,
          local,
          localFrac,
        );

        // Live step progress line on top of schematic panel
        ctx.fillStyle = 'rgba(56, 189, 248, 0.9)';
        ctx.fillRect(dx + 22, dy + 2, (dw - 44) * localFrac, 4);

        // Animated two-beat burned-in captions with smooth transition
        const beat = localFrac < 0.5 ? 0 : 1;
        const beatProgress = beat === 0 ? localFrac / 0.5 : (localFrac - 0.5) / 0.5;
        const capAlpha = Math.min(1, beatProgress / 0.14);
        const capSlide = (1 - easeOutCubic(Math.min(1, beatProgress / 0.2))) * 14;
        const caption = beat === 0 ? step.captionLine1 : step.captionLine2;

        const cx = isVertical ? 72 : pad;
        const cy = isVertical ? 1290 : 802;
        const cwid = isVertical ? 936 : barW;
        const chgt = isVertical ? 210 : 122;
        ctx.fillStyle = '#0b1628';
        ctx.strokeStyle = '#27446f';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(cx, cy, cwid, chgt, 16);
        ctx.fill();
        ctx.stroke();

        ctx.save();
        ctx.globalAlpha = exit * capAlpha;
        ctx.fillStyle = '#f8fafc';
        ctx.font = `600 ${isVertical ? 40 : 34}px "Plus Jakarta Sans", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        const capLines = wrapCanvasText(ctx, caption, cwid - 80, 2);
        capLines.forEach((ln, idx) => {
          const base =
            capLines.length === 1
              ? cy + chgt / 2 + 12
              : cy + chgt / 2 - (isVertical ? 12 : 8) + idx * (isVertical ? 54 : 44);
          ctx.fillText(ln, cw / 2, base + capSlide);
        });
        ctx.restore();

        ctx.fillStyle = '#64748b';
        ctx.font = `400 ${isVertical ? 22 : 20}px "JetBrains Mono", monospace`;
        ctx.fillText('Simplified for learning · Process Reel', pad, isVertical ? 1720 : 948);
        ctx.restore();
      } else if (t < statsEnd) {
        const local = t - stepsEnd;
        const fadeOut = t > statsEnd - 0.3 ? Math.max(0, (statsEnd - t) / 0.3) : 1;

        ctx.save();
        ctx.globalAlpha = fadeOut;
        ctx.fillStyle = '#38bdf8';
        ctx.font = `600 ${isVertical ? 28 : 26}px "JetBrains Mono", monospace`;
        ctx.fillText('KEY NUMBERS', pad, isVertical ? 150 : 140);
        ctx.fillStyle = '#f8fafc';
        ctx.font = `700 ${isVertical ? 68 : 66}px "Outfit", system-ui, sans-serif`;
        ctx.fillText(reel.title, pad, isVertical ? 250 : 236);
        ctx.strokeStyle = '#1e3558';
        ctx.beginPath();
        ctx.moveTo(pad, isVertical ? 305 : 286);
        ctx.lineTo(cw - pad, isVertical ? 305 : 286);
        ctx.stroke();

        const cards = reel.keyNumbers.slice(0, 4);
        if (isVertical) {
          cards.forEach((stat, idx) => {
            const enter = easeOutCubic((local - idx * 0.22) / 0.45);
            const y = 430 + idx * 296 + (1 - enter) * 28;
            ctx.save();
            ctx.globalAlpha = fadeOut * enter;
            ctx.fillStyle = '#0b1628';
            ctx.strokeStyle = '#243e66';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(pad, y, barW, 260, 20);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#38bdf8';
            ctx.font = '700 76px "JetBrains Mono", monospace';
            ctx.fillText(`${stat.value}${stat.unit ? ` ${stat.unit}` : ''}`, pad + 48, y + 106);
            ctx.fillStyle = '#f1f5f9';
            ctx.font = '700 32px "Plus Jakarta Sans", system-ui, sans-serif';
            ctx.fillText(stat.label, pad + 48, y + 162);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '400 26px "Plus Jakarta Sans", system-ui, sans-serif';
            ctx.fillText(stat.caption, pad + 48, y + 210);
            ctx.restore();
          });
        } else {
          const gap = 34;
          const cardW = (barW - gap * (cards.length - 1)) / cards.length;
          cards.forEach((stat, idx) => {
            const enter = easeOutCubic((local - idx * 0.22) / 0.45);
            const x = pad + idx * (cardW + gap);
            const y = 380 + (1 - enter) * 32;
            ctx.save();
            ctx.globalAlpha = fadeOut * enter;
            ctx.fillStyle = '#0b1628';
            ctx.strokeStyle = '#243e66';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(x, y, cardW, 410, 20);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#38bdf8';
            ctx.font = '700 64px "JetBrains Mono", monospace';
            ctx.fillText(stat.value, x + 36, y + 135);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '400 28px "JetBrains Mono", monospace';
            ctx.fillText(stat.unit ?? '', x + 36, y + 186);
            ctx.fillStyle = '#f1f5f9';
            ctx.font = '700 30px "Plus Jakarta Sans", system-ui, sans-serif';
            ctx.fillText(stat.label, x + 36, y + 258);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '400 24px "Plus Jakarta Sans", system-ui, sans-serif';
            wrapCanvasText(ctx, stat.caption, cardW - 72, 2).forEach((ln, ci) => {
              ctx.fillText(ln, x + 36, y + 310 + ci * 34);
            });
            ctx.restore();
          });
        }
        ctx.restore();
      } else {
        const local = t - statsEnd;
        const enter = easeOutCubic(local / 0.55);
        const pulse = 1 + Math.sin(animT * 2.2) * 0.03;

        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cw / 2, ch / 2, (isVertical ? 360 : 320) * pulse, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.setLineDash([12, 10]);
        ctx.beginPath();
        ctx.arc(cw / 2, ch / 2, (isVertical ? 270 : 240), animT * 0.4, animT * 0.4 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.globalAlpha = enter;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#38bdf8';
        ctx.font = '600 30px "JetBrains Mono", monospace';
        ctx.fillText('PROCESS REEL', cw / 2, ch / 2 - 140);
        ctx.fillStyle = '#f8fafc';
        ctx.font = `700 ${isVertical ? 68 : 74}px "Outfit", system-ui, sans-serif`;
        ctx.fillText('Name a machine', cw / 2, ch / 2 - 20);
        ctx.fillText('you want next', cw / 2, ch / 2 + 64);

        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.roundRect(cw / 2 - 220, ch / 2 + 126, 440, 74, 12);
        ctx.fill();
        ctx.fillStyle = '#060d18';
        ctx.font = '700 30px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText('Try another process', cw / 2, ch / 2 + 174);
        ctx.textAlign = 'left';
        ctx.restore();
      }

      // Bottom progress bar with step notch markers
      ctx.fillStyle = '#172c4a';
      ctx.fillRect(pad, barY, barW, 6);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(pad, barY, barW * Math.min(1, t / duration), 6);
      reel.steps.forEach((s) => {
        const mx = pad + (s.startTime / duration) * barW;
        ctx.fillStyle = t >= s.startTime ? '#bae6fd' : '#334f78';
        ctx.fillRect(mx - 1.5, barY - 4, 3, 14);
      });
    },
    [ch, cw, duration, isVertical, reel, statsEnd, stepsEnd, titleEnd],
  );

  // Gentle live preview loop even while paused so the schematic visibly breathes on load!
  useEffect(() => {
    if (isPlaying || isExporting) {
      if (ambientTimerRef.current !== null) {
        cancelAnimationFrame(ambientTimerRef.current);
        ambientTimerRef.current = null;
      }
      return;
    }

    let last = performance.now();
    const idleLoop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      ambientClockRef.current += dt;
      drawFrame(timeRef.current, ambientClockRef.current);
      ambientTimerRef.current = requestAnimationFrame(idleLoop);
    };
    ambientTimerRef.current = requestAnimationFrame(idleLoop);

    return () => {
      if (ambientTimerRef.current !== null) {
        cancelAnimationFrame(ambientTimerRef.current);
        ambientTimerRef.current = null;
      }
    };
  }, [drawFrame, isExporting, isPlaying]);

  useEffect(() => {
    if (!seekTarget) return;
    timeRef.current = Math.max(0, Math.min(duration, seekTarget.time));
    setCurrentTime(timeRef.current);
    spokenKeyRef.current = '';
    setIsPlaying(true);
  }, [duration, seekTarget]);

  // Main 60fps playback loop
  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastFrameRef.current = null;
      cancelSpeech();
      return;
    }

    const tick = (now: number) => {
      if (lastFrameRef.current === null) lastFrameRef.current = now;
      const dt = Math.min(0.1, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;
      const next = Math.min(duration, timeRef.current + dt);
      timeRef.current = next;
      ambientClockRef.current = next;
      setCurrentTime(next);
      onTimeUpdate?.(next);
      drawFrame(next, next);

      if (next < titleEnd) {
        speak('title', `Here is how ${articleFor(reel.title)} ${reel.title} works, in sixty seconds.`);
      } else if (next < stepsEnd) {
        const s = reel.steps.find((st) => next >= st.startTime && next < st.endTime);
        if (s) speak(`step-${s.number}`, s.narration);
      } else if (next < statsEnd) {
        speak(
          'stats',
          `A few key numbers. ${reel.keyNumbers
            .slice(0, 2)
            .map((k) => `${k.value} ${k.unit ?? ''} ${k.label}`)
            .join('. ')}.`,
        );
      } else {
        speak('close', 'Name a machine or process you want explained next.');
      }

      if (next >= duration) {
        setIsPlaying(false);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [cancelSpeech, drawFrame, duration, isPlaying, onTimeUpdate, reel, speak, statsEnd, stepsEnd, titleEnd]);

  // Smooth real-time animated video export covering every scene with live motion
  const handleDownload = async () => {
    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined') return;
    setIsPlaying(false);
    setIsExporting(true);
    try {
      const stream = canvas.captureStream(24);
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 3_000_000 });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.start();

      // Capture 16 seconds of smooth real 24fps animated scenes (title, each step, stats, close)
      const segments: Array<{ start: number; end: number; ms: number }> = [
        { start: 0.2, end: Math.min(titleEnd - 0.1, 3.0), ms: 2200 },
        ...reel.steps.map((s) => ({ start: s.startTime + 0.1, end: s.endTime - 0.2, ms: 2400 })),
        { start: stepsEnd + 0.2, end: statsEnd - 0.2, ms: 2200 },
        { start: statsEnd + 0.2, end: duration - 0.1, ms: 1800 },
      ];

      for (const seg of segments) {
        const segStart = performance.now();
        await new Promise<void>((resolve) => {
          const stepExport = (now: number) => {
            const p = Math.min(1, (now - segStart) / seg.ms);
            const t = seg.start + (seg.end - seg.start) * p;
            drawFrame(t, now / 1000);
            if (p < 1) requestAnimationFrame(stepExport);
            else resolve();
          };
          requestAnimationFrame(stepExport);
        });
      }

      await new Promise<void>((resolve) => {
        recorder.onstop = () => resolve();
        recorder.stop();
      });

      const blob = new Blob(chunks, { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${reel.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.webm`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setIsExporting(false);
    }
  };

  const fmt = (sec: number) => {
    const s = Math.max(0, Math.floor(sec));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-[#1c3152] bg-[#0b1628]">
      <div
        className={`relative mx-auto w-full bg-[#060d18] ${
          isVertical ? 'aspect-[9/16] max-h-[640px]' : 'aspect-video'
        }`}
      >
        <canvas
          ref={canvasRef}
          width={cw}
          height={ch}
          onClick={() => setIsPlaying((p) => !p)}
          className="h-full w-full cursor-pointer object-contain"
        />
      </div>

      <div className="border-t border-[#1c3152] p-4">
        <div className="flex items-center gap-3">
          <input
            type="range"
            aria-label="Video playback position"
            min={0}
            max={duration}
            step={0.1}
            value={currentTime}
            onChange={(e) => {
              const val = parseFloat(e.target.value);
              timeRef.current = val;
              setCurrentTime(val);
              spokenKeyRef.current = '';
              drawFrame(val, ambientClockRef.current);
              onTimeUpdate?.(val);
            }}
            className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-[#1a2f4f] accent-sky-400"
          />
          <span className="w-20 shrink-0 text-right font-mono text-xs tabular-nums text-slate-300">
            {fmt(currentTime)} / {fmt(duration)}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (timeRef.current >= duration - 0.1) timeRef.current = 0;
                setIsPlaying((p) => !p);
              }}
              className="inline-flex h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-sky-400 px-4 text-sm font-semibold text-[#060d18] transition-colors hover:bg-sky-300"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-4 w-4 fill-current" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  <span>Play</span>
                </>
              )}
            </button>

            <button
              type="button"
              aria-label={isMuted ? 'Unmute voiceover' : 'Mute voiceover'}
              onClick={() => {
                setIsMuted((m) => {
                  const next = !m;
                  if (next) cancelSpeech();
                  return next;
                });
              }}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#243d63] text-slate-200 transition-colors hover:border-sky-400/60 hover:text-white"
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              aria-label={`Voiceover speed ${speechRate}x. Click to change speed.`}
              onClick={() => {
                setSpeechRate((prev) => {
                  const idx = SPEED_OPTIONS.indexOf(prev as (typeof SPEED_OPTIONS)[number]);
                  const next = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
                  return next;
                });
              }}
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg border border-[#243d63] px-3 font-mono text-xs font-medium tabular-nums text-slate-200 transition-colors hover:border-sky-400/60 hover:text-white"
            >
              {speechRate === 1 ? '1.0' : speechRate}×
            </button>
          </div>

          <button
            type="button"
            disabled={isExporting}
            onClick={() => void handleDownload()}
            className="inline-flex h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-[#243d63] bg-[#102038] px-4 text-sm font-medium text-white transition-colors hover:border-sky-400/70 hover:bg-[#162d4f] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isExporting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Exporting...</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                <span>Download Video</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
