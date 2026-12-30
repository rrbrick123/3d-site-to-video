import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Pause, Download, Volume2, VolumeX, Loader2 } from 'lucide-react';
import type { ReelData } from '../types/reel';

interface StaticCanvasPlayerProps {
  reel: ReelData;
  seekTarget?: { time: number; seq: number } | null;
  onTimeUpdate?: (time: number) => void;
}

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

function drawBlueprintGrid(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#060d18';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += 64) {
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
  const stepImgsRef = useRef<Map<number, HTMLImageElement>>(new Map());
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number | null>(null);
  const timeRef = useRef(0);
  const spokenKeyRef = useRef<string>('');

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;

  const isVertical = reel.aspectRatio === '9:16';
  const cw = isVertical ? 1080 : 1920;
  const ch = isVertical ? 1920 : 1080;
  const duration = reel.durationSeconds || 59;
  const titleEnd = reel.steps[0]?.startTime ?? 4.6;
  const stepsEnd = reel.steps[reel.steps.length - 1]?.endTime ?? 48.6;
  const statsEnd = stepsEnd + 6.2;

  // Preload hero image & step diagram SVGs as images for crisp canvas drawing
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

    const map = new Map<number, HTMLImageElement>();
    for (const step of reel.steps) {
      const img = new Image();
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(step.diagramSvg)}`;
      map.set(step.number, img);
    }
    stepImgsRef.current = map;
  }, [reel]);

  const speak = useCallback((key: string, text: string) => {
    if (isMutedRef.current || !('speechSynthesis' in window)) return;
    if (spokenKeyRef.current === key) return;
    spokenKeyRef.current = key;
    const synth = window.speechSynthesis;
    synth.cancel();
    const utter = new SpeechSynthesisUtterance(text);

    // Prefer clear, natural English explainer/teacher voices when available
    const voices = synth.getVoices();
    const preferredOrder = [
      'Aria',
      'Jenny',
      'Google US English',
      'Google UK English Female',
      'Samantha',
      'Karen',
      'Daniel',
      'Serena',
      'Natural',
    ];
    const englishVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
    let chosen: SpeechSynthesisVoice | undefined;
    for (const token of preferredOrder) {
      chosen = englishVoices.find((v) => v.name.includes(token));
      if (chosen) break;
    }
    utter.voice = chosen ?? englishVoices[0] ?? null;
    utter.lang = chosen?.lang ?? 'en-US';
    utter.rate = 0.96;
    utter.pitch = 1.04;
    synth.speak(utter);
  }, []);

  const drawFrame = useCallback(
    (t: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      drawBlueprintGrid(ctx, cw, ch);
      const pad = isVertical ? 84 : 110;
      const barY = isVertical ? 1770 : 968;
      const barW = cw - pad * 2;

      if (t < titleEnd) {
        // Opening title card
        ctx.fillStyle = '#38bdf8';
        ctx.font = `600 ${isVertical ? 28 : 26}px "JetBrains Mono", monospace`;
        ctx.fillText(`PROCESS REEL · ${reel.category}`, pad, isVertical ? 160 : 128);
        ctx.strokeStyle = '#1e3558';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pad, isVertical ? 196 : 160);
        ctx.lineTo(cw - pad, isVertical ? 196 : 160);
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = `700 ${isVertical ? 88 : 80}px "Outfit", system-ui, sans-serif`;
        const titleLines = wrapCanvasText(ctx, reel.title, isVertical ? barW : 840, 3);
        titleLines.forEach((ln, idx) => {
          ctx.fillText(ln, pad, (isVertical ? 330 : 330) + idx * (isVertical ? 104 : 94));
        });

        ctx.fillStyle = '#94a3b8';
        ctx.font = `400 ${isVertical ? 38 : 34}px "Plus Jakarta Sans", system-ui, sans-serif`;
        const tagY = (isVertical ? 350 : 348) + titleLines.length * (isVertical ? 104 : 94);
        wrapCanvasText(ctx, reel.tagline, isVertical ? barW : 820, 2).forEach((ln, idx) => {
          ctx.fillText(ln, pad, tagY + idx * (isVertical ? 52 : 46));
        });

        const img = heroImgRef.current;
        const boxX = isVertical ? pad : 1020;
        const boxY = isVertical ? 820 : 250;
        const boxW = isVertical ? barW : 790;
        const boxH = isVertical ? 520 : 460;
        ctx.fillStyle = '#0b1628';
        ctx.strokeStyle = '#1e3558';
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
          const scale = Math.max(boxW / img.naturalWidth, boxH / img.naturalHeight);
          const dw = img.naturalWidth * scale;
          const dh = img.naturalHeight * scale;
          ctx.drawImage(img, boxX + (boxW - dw) / 2, boxY + (boxH - dh) / 2, dw, dh);
          ctx.restore();
        }

        ctx.fillStyle = '#e2e8f0';
        ctx.font = `700 ${isVertical ? 44 : 38}px "Outfit", system-ui, sans-serif`;
        ctx.fillText(reel.actionChain, pad, isVertical ? 1480 : 760);
        ctx.fillStyle = '#64748b';
        ctx.font = `400 ${isVertical ? 28 : 24}px "JetBrains Mono", monospace`;
        ctx.fillText('60-SECOND STEP-BY-STEP BREAKDOWN', pad, isVertical ? 1548 : 818);
      } else if (t < stepsEnd) {
        const step =
          reel.steps.find((s) => t >= s.startTime && t < s.endTime) || reel.steps[reel.steps.length - 1];
        const localFrac = Math.min(1, Math.max(0, (t - step.startTime) / (step.endTime - step.startTime)));
        const caption = localFrac < 0.5 ? step.captionLine1 : step.captionLine2;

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

        ctx.fillStyle = '#38bdf8';
        ctx.font = `700 ${isVertical ? 38 : 34}px "JetBrains Mono", monospace`;
        ctx.fillText(
          `${String(step.number).padStart(2, '0')}. ${step.actionLabel.toUpperCase()}`,
          pad,
          isVertical ? 292 : 260,
        );

        ctx.fillStyle = '#f8fafc';
        ctx.font = `700 ${isVertical ? 68 : 58}px "Outfit", system-ui, sans-serif`;
        wrapCanvasText(ctx, step.title, isVertical ? barW : 690, 2).forEach((ln, idx) => {
          ctx.fillText(ln, pad, (isVertical ? 386 : 346) + idx * (isVertical ? 76 : 68));
        });

        // Diagram panel
        const dx = isVertical ? 72 : 850;
        const dy = isVertical ? 545 : 178;
        const dw = isVertical ? 936 : 966;
        const dh = isVertical ? 600 : 580;
        ctx.fillStyle = '#0b1628';
        ctx.strokeStyle = '#1e3558';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(dx, dy, dw, dh, 22);
        ctx.fill();
        ctx.stroke();

        const svgImg = stepImgsRef.current.get(step.number);
        if (svgImg && svgImg.complete && svgImg.naturalWidth > 0) {
          ctx.drawImage(svgImg, dx + 18, dy + 18, dw - 36, dh - 36);
        }

        // Animated flow progress pulse along top border of diagram
        ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
        ctx.fillRect(dx + 22, dy + 2, (dw - 44) * localFrac, 4);

        // Burned-in caption box
        const cx = isVertical ? 72 : pad;
        const cy = isVertical ? 1290 : 802;
        const cwid = isVertical ? 936 : barW;
        const chgt = isVertical ? 210 : 122;
        ctx.fillStyle = '#0b1628';
        ctx.strokeStyle = '#243c60';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(cx, cy, cwid, chgt, 16);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = `600 ${isVertical ? 40 : 34}px "Plus Jakarta Sans", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        const capLines = wrapCanvasText(ctx, caption, cwid - 80, 2);
        capLines.forEach((ln, idx) => {
          const base =
            capLines.length === 1
              ? cy + chgt / 2 + 12
              : cy + chgt / 2 - (isVertical ? 12 : 8) + idx * (isVertical ? 54 : 44);
          ctx.fillText(ln, cw / 2, base);
        });
        ctx.textAlign = 'left';

        ctx.fillStyle = '#64748b';
        ctx.font = `400 ${isVertical ? 22 : 20}px "JetBrains Mono", monospace`;
        ctx.fillText('Simplified for learning · Process Reel', pad, isVertical ? 1720 : 948);
      } else if (t < statsEnd) {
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
            const y = 430 + idx * 296;
            ctx.fillStyle = '#0b1628';
            ctx.strokeStyle = '#1e3558';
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
          });
        } else {
          const gap = 34;
          const cardW = (barW - gap * (cards.length - 1)) / cards.length;
          cards.forEach((stat, idx) => {
            const x = pad + idx * (cardW + gap);
            ctx.fillStyle = '#0b1628';
            ctx.strokeStyle = '#1e3558';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(x, 380, cardW, 410, 20);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#38bdf8';
            ctx.font = '700 64px "JetBrains Mono", monospace';
            ctx.fillText(stat.value, x + 36, 515);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '400 28px "JetBrains Mono", monospace';
            ctx.fillText(stat.unit ?? '', x + 36, 566);
            ctx.fillStyle = '#f1f5f9';
            ctx.font = '700 30px "Plus Jakarta Sans", system-ui, sans-serif';
            ctx.fillText(stat.label, x + 36, 638);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '400 24px "Plus Jakarta Sans", system-ui, sans-serif';
            wrapCanvasText(ctx, stat.caption, cardW - 72, 2).forEach((ln, ci) => {
              ctx.fillText(ln, x + 36, 690 + ci * 34);
            });
          });
        }
      } else {
        // Closing card
        ctx.strokeStyle = '#162b4a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cw / 2, ch / 2, isVertical ? 360 : 320, 0, Math.PI * 2);
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#38bdf8';
        ctx.font = `600 30px "JetBrains Mono", monospace`;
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
      }

      // Bottom progress bar
      ctx.fillStyle = '#172c4a';
      ctx.fillRect(pad, barY, barW, 6);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(pad, barY, barW * Math.min(1, t / duration), 6);
    },
    [ch, cw, duration, isVertical, reel, statsEnd, stepsEnd, titleEnd],
  );

  // Sync seek commands from parent step cards
  useEffect(() => {
    if (!seekTarget) return;
    timeRef.current = Math.max(0, Math.min(duration, seekTarget.time));
    setCurrentTime(timeRef.current);
    spokenKeyRef.current = '';
    drawFrame(timeRef.current);
    setIsPlaying(true);
  }, [drawFrame, duration, seekTarget]);

  // Initial paint
  useEffect(() => {
    const id = window.setTimeout(() => drawFrame(timeRef.current), 120);
    return () => window.clearTimeout(id);
  }, [drawFrame]);

  // Playback loop
  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      lastFrameRef.current = null;
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      return;
    }

    const tick = (now: number) => {
      if (lastFrameRef.current === null) lastFrameRef.current = now;
      const dt = (now - lastFrameRef.current) / 1000;
      lastFrameRef.current = now;
      const next = Math.min(duration, timeRef.current + dt);
      timeRef.current = next;
      setCurrentTime(next);
      onTimeUpdate?.(next);
      drawFrame(next);

      if (next < titleEnd) {
        speak('title', `Here is how a ${reel.title} works in sixty seconds.`);
      } else if (next < stepsEnd) {
        const s = reel.steps.find((st) => next >= st.startTime && next < st.endTime);
        if (s) speak(`step-${s.number}`, s.narration);
      } else if (next < statsEnd) {
        speak(
          'stats',
          `Key numbers: ${reel.keyNumbers
            .slice(0, 2)
            .map((k) => `${k.value} ${k.unit ?? ''} ${k.label}`)
            .join(', ')}.`,
        );
      } else {
        speak('close', 'Name a machine you want explained next.');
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
  }, [drawFrame, duration, isPlaying, onTimeUpdate, reel, speak, statsEnd, stepsEnd, titleEnd]);

  const handleDownload = async () => {
    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined') return;
    setIsExporting(true);
    try {
      const stream = canvas.captureStream(20);
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm';
      const recorder = new MediaRecorder(stream, { mimeType: mime });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.start();

      // Capture a fast 12-second animated storyboard reel covering title, every step, stats, and close
      const totalExportSteps = 2 + reel.steps.length + 1 + 1;
      for (let i = 0; i < totalExportSteps; i++) {
        let t = 0;
        if (i === 0) t = 1;
        else if (i <= reel.steps.length) {
          const st = reel.steps[i - 1];
          t = i % 2 === 0 ? st.startTime + 0.5 : (st.startTime + st.endTime) * 0.6;
        } else if (i === reel.steps.length + 1) t = stepsEnd + 1.5;
        else t = duration - 1;
        drawFrame(t);
        await new Promise((r) => setTimeout(r, 900));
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
      drawFrame(timeRef.current);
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
              drawFrame(val);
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
                  if (next && 'speechSynthesis' in window) window.speechSynthesis.cancel();
                  return next;
                });
              }}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#243d63] text-slate-200 transition-colors hover:border-sky-400/60 hover:text-white"
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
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
