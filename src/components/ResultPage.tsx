import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Download,
  RotateCcw,
  Volume2,
  VolumeX,
  Info,
} from 'lucide-react';
import type { ReelData } from '../types/reel';
import { StaticCanvasPlayer } from './StaticCanvasPlayer';

interface ResultPageProps {
  reel: ReelData;
  onTryAnother: () => void;
}

function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function ResultPage({ reel, onTryAnother }: ResultPageProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(reel.durationSeconds);
  const [staticSeek, setStaticSeek] = useState<{ time: number; seq: number } | null>(null);
  const seekSeqRef = useRef(0);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(reel.durationSeconds);
    setStaticSeek(null);
  }, [reel.id, reel.durationSeconds]);

  const togglePlay = async () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      try {
        await v.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    } else {
      v.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setIsMuted(v.muted);
  };

  const handleSeek = (targetSeconds: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(duration, targetSeconds));
    setCurrentTime(v.currentTime);
  };

  const handleJumpToStep = async (startTime: number) => {
    if (reel.staticMode) {
      seekSeqRef.current += 1;
      setCurrentTime(startTime);
      setStaticSeek({ time: startTime, seq: seekSeqRef.current });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = startTime;
    setCurrentTime(startTime);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    try {
      await v.play();
      setIsPlaying(true);
    } catch {
      // ignore autoplay blocks
    }
  };

  const activeStepNumber =
    reel.steps.find((s) => currentTime >= s.startTime && currentTime < s.endTime)?.number ?? null;

  const isVertical = reel.aspectRatio === '9:16';

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      {/* Header Row */}
      <div className="animate-fade-slide-up flex flex-wrap items-end justify-between gap-4 border-b border-[#1c3152] pb-8">
        <div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-slate-400">
            <span className="text-sky-400">{reel.category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {reel.width}×{reel.height} MP4
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{Math.round(reel.durationSeconds)}s</span>
          </div>
          <h1 className="font-display mt-2 text-3xl font-semibold tracking-tight text-white sm:text-5xl">
            {reel.title}
          </h1>
          <p className="mt-2 font-mono text-sm font-medium text-sky-400">{reel.actionChain}</p>
        </div>

        <button
          type="button"
          onClick={onTryAnother}
          className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-[#243d63] bg-[#0b1628] px-4 text-sm font-medium text-slate-100 transition-colors hover:border-sky-400/60 hover:text-white"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Try another</span>
        </button>
      </div>

      {/* Main Media + Summary Grid */}
      <section className="animate-fade-slide-up mt-10 grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
        {/* Video Player Column */}
        <div className={isVertical ? 'lg:col-span-5' : 'lg:col-span-7'}>
          {reel.staticMode ? (
            <StaticCanvasPlayer
              reel={reel}
              seekTarget={staticSeek}
              onTimeUpdate={setCurrentTime}
            />
          ) : (
            <div className="overflow-hidden rounded-2xl border border-[#1c3152] bg-[#0b1628]">
              <div
                className={`relative mx-auto w-full bg-[#060d18] ${
                  isVertical ? 'aspect-[9/16] max-h-[640px]' : 'aspect-video'
                }`}
              >
                <video
                  ref={videoRef}
                  src={reel.videoUrl}
                  playsInline
                  preload="metadata"
                  onClick={togglePlay}
                  onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                  onLoadedMetadata={(e) => {
                    if (Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) {
                      setDuration(e.currentTarget.duration);
                    }
                  }}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onEnded={() => setIsPlaying(false)}
                  className="h-full w-full cursor-pointer object-contain"
                />
              </div>

              {/* Player Controls Bar */}
              <div className="border-t border-[#1c3152] p-4">
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    aria-label="Video playback position"
                    min={0}
                    max={duration || reel.durationSeconds}
                    step={0.1}
                    value={currentTime}
                    onChange={(e) => handleSeek(parseFloat(e.target.value))}
                    className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-[#1a2f4f] accent-sky-400"
                  />
                  <span className="w-20 shrink-0 text-right font-mono text-xs tabular-nums text-slate-300">
                    {formatTime(currentTime)} / {formatTime(duration)}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={togglePlay}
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
                      aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                      onClick={toggleMute}
                      className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#243d63] text-slate-200 transition-colors hover:border-sky-400/60 hover:text-white"
                    >
                      {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                    </button>
                  </div>

                  <a
                    href={reel.downloadUrl}
                    download
                    className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-lg border border-[#243d63] bg-[#102038] px-4 text-sm font-medium text-white transition-colors hover:border-sky-400/70 hover:bg-[#162d4f]"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download MP4</span>
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Simplified for learning note */}
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#1c3152] bg-[#081222] px-4 py-3 text-xs leading-relaxed text-slate-300">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
            <p>{reel.simplifiedNote}</p>
          </div>

          {!reel.voiceoverIncluded && (
            <p className="mt-2 px-1 text-xs text-amber-300">
              Voiceover audio was temporarily unavailable for this render; burned-in captions are
              included throughout the video.
            </p>
          )}
        </div>

        {/* Short Answer + Key Numbers Column */}
        <div className={`space-y-8 ${isVertical ? 'lg:col-span-7' : 'lg:col-span-5'}`}>
          <div>
            <p className="font-mono text-xs font-medium text-sky-400">Short answer</p>
            <p className="mt-3 text-lg leading-relaxed text-slate-100">{reel.shortAnswer}</p>
          </div>

          {/* Key Numbers Spec Stat Cards */}
          <div>
            <p className="font-mono text-xs font-medium text-sky-400">Key numbers</p>
            <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {reel.keyNumbers.map((stat, idx) => (
                <div
                  key={`${stat.label}-${idx}`}
                  className="rounded-xl border border-[#1c3152] bg-[#0b1628] p-5"
                >
                  <p className="font-mono text-3xl font-semibold tabular-nums text-white">
                    {stat.value}
                    {stat.unit && (
                      <span className="ml-1.5 text-base font-normal text-sky-400">
                        {stat.unit}
                      </span>
                    )}
                  </p>
                  <p className="mt-2 text-sm font-semibold text-slate-100">{stat.label}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{stat.caption}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Scene Index */}
          <div className="border-t border-[#1c3152] pt-6">
            <p className="text-xs font-medium text-slate-400">Jump to a step in the video</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {reel.steps.map((step) => (
                <button
                  key={step.number}
                  type="button"
                  onClick={() => handleJumpToStep(step.startTime)}
                  className={`inline-flex h-9 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border px-3 text-xs font-medium transition-colors ${
                    activeStepNumber === step.number
                      ? 'border-sky-400 bg-[#132b4a] text-white'
                      : 'border-[#1c3152] bg-[#0b1628] text-slate-300 hover:border-sky-400/50 hover:text-white'
                  }`}
                >
                  <span className="font-mono tabular-nums text-sky-400">
                    {String(step.number).padStart(2, '0')}
                  </span>
                  <span>{step.actionLabel}</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {formatTime(step.startTime)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Step-by-Step Breakdown Section */}
      <section className="mt-16 border-t border-[#1c3152] pt-14">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-medium text-sky-400">Step-by-step breakdown</p>
          <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            {reel.actionChain}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            Select any step below to jump directly to its animated scene and caption inside the
            video player.
          </p>
        </div>

        <ol className="mt-10 space-y-8">
          {reel.steps.map((step) => {
            const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(step.diagramSvg)}`;
            const isActive = activeStepNumber === step.number;
            return (
              <li
                key={step.number}
                className={`animate-fade-slide-up grid grid-cols-1 items-center gap-6 rounded-2xl border p-5 transition-all duration-300 sm:p-7 lg:grid-cols-12 ${
                  isActive
                    ? 'border-sky-400/70 bg-[#0d1c34] shadow-[0_0_24px_rgba(56,189,248,0.12)]'
                    : 'border-[#1c3152] bg-[#0b1628] hover:border-[#2a4978]'
                }`}
              >
                <div className="lg:col-span-5">
                  <div className="flex items-center gap-3 font-mono text-xs">
                    <span className="font-semibold tabular-nums text-sky-400">
                      {String(step.number).padStart(2, '0')} · {step.actionLabel.toUpperCase()}
                    </span>
                    <span aria-hidden="true" className="text-slate-600">
                      /
                    </span>
                    <span className="tabular-nums text-slate-400">
                      {formatTime(step.startTime)}–{formatTime(step.endTime)}
                    </span>
                  </div>
                  <h3 className="font-display mt-2.5 text-2xl font-semibold text-white">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                    {step.explanation}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleJumpToStep(step.startTime)}
                    className="mt-5 inline-flex h-9 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-[#243d63] px-3.5 text-xs font-medium text-sky-300 transition-colors hover:border-sky-400 hover:text-white"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    <span>Watch step at {formatTime(step.startTime)}</span>
                  </button>
                </div>

                <div className="overflow-hidden rounded-xl border border-[#1c3152] bg-[#060d18] lg:col-span-7">
                  <img
                    src={svgDataUrl}
                    alt={`${step.title}: ${step.flowLabel}`}
                    className="aspect-[720/420] w-full object-contain"
                  />
                </div>
              </li>
            );
          })}
        </ol>

        {/* Bottom CTA */}
        <div className="mt-14 flex flex-col items-start justify-between gap-6 rounded-2xl border border-[#1c3152] bg-[#081222] p-8 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-2xl font-semibold text-white">
              Name a machine you want next
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Try an everyday appliance, industrial turbine, circuit, or natural cycle.
            </p>
          </div>
          <button
            type="button"
            onClick={onTryAnother}
            className="inline-flex h-12 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl bg-sky-400 px-6 text-sm font-semibold text-[#060d18] transition-colors hover:bg-sky-300"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Try another machine</span>
          </button>
        </div>
      </section>
    </div>
  );
}
