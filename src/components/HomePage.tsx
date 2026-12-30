import { useRef, useState } from 'react';
import { ArrowRight, Play, AlertCircle } from 'lucide-react';
import { EXAMPLE_MACHINES } from '../data/examples';
import type { AspectRatio } from '../types/reel';

interface HomePageProps {
  query: string;
  aspectRatio: AspectRatio;
  onQueryChange: (val: string) => void;
  onAspectRatioChange: (ratio: AspectRatio) => void;
  onSubmit: (customQuery?: string) => void;
  onViewAllExamples: () => void;
  inputError?: string | null;
  focusTrigger: number;
}

export function HomePage({
  query,
  aspectRatio,
  onQueryChange,
  onAspectRatioChange,
  onSubmit,
  onViewAllExamples,
  inputError,
  focusTrigger,
}: HomePageProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const lastFocusRef = useRef(focusTrigger);
  if (focusTrigger !== lastFocusRef.current) {
    lastFocusRef.current = focusTrigger;
    setTimeout(() => inputRef.current?.focus(), 60);
  }

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <div className="blueprint-grid">
      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pt-16 pb-16 sm:px-6 sm:pt-24 sm:pb-20">
        <div className="max-w-3xl">
          <p className="font-mono text-xs font-medium tracking-wider text-sky-400">
            60-second step-by-step explainers
          </p>
          <h1 className="font-display mt-4 text-balance text-4xl font-semibold tracking-tight text-white sm:text-6xl sm:leading-[1.08]">
            Enter any machine or process.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Get a clear plain-language overview, labeled step-by-step diagrams, and a downloadable
            60-second MP4 video with voiceover and burned-in captions.
          </p>
        </div>

        {/* Input & Format Control */}
        <form onSubmit={handleFormSubmit} className="mt-10 max-w-3xl">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
            <label htmlFor="process-query" className="sr-only">
              Machine or process name
            </label>
            <input
              ref={inputRef}
              id="process-query"
              type="text"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="e.g. Jet engine, Espresso machine, Water cycle"
              maxLength={120}
              autoComplete="off"
              className="h-14 flex-1 rounded-xl border border-[#243d63] bg-[#0b1628] px-4 text-base text-white placeholder:text-slate-500 transition-colors focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20"
            />
            <button
              type="submit"
              className="inline-flex h-14 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-sky-400 px-6 text-sm font-semibold text-[#060d18] transition-colors hover:bg-sky-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
            >
              <span>Make my video</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {inputError && (
            <p className="mt-3 flex items-center gap-2 text-sm text-amber-300" role="alert">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{inputError}</span>
            </p>
          )}

          {/* Video Format Segmented Control + Quiet Specs */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div
              className="inline-flex items-center gap-1 rounded-lg border border-[#1c3152] bg-[#0b1628] p-1"
              role="group"
              aria-label="Video aspect ratio"
            >
              <button
                type="button"
                onClick={() => onAspectRatioChange('9:16')}
                className={`cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  aspectRatio === '9:16'
                    ? 'bg-[#172c4a] text-sky-300'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                9:16 Vertical (1080×1920)
              </button>
              <button
                type="button"
                onClick={() => onAspectRatioChange('16:9')}
                className={`cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  aspectRatio === '16:9'
                    ? 'bg-[#172c4a] text-sky-300'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                16:9 Landscape (1920×1080)
              </button>
            </div>

            <div className="flex items-center gap-2 font-mono text-xs text-slate-400">
              <span>58–60 sec MP4</span>
              <span aria-hidden="true">·</span>
              <span>Captions + voiceover</span>
            </div>
          </div>
        </form>

        {/* 6 Clickable Example Chips */}
        <div className="mt-8">
          <p className="text-xs font-medium text-slate-400">Try an example</p>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {EXAMPLE_MACHINES.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => {
                  onQueryChange(ex.name);
                  onSubmit(ex.name);
                }}
                className="inline-flex h-10 cursor-pointer items-center whitespace-nowrap rounded-lg border border-[#1c3152] bg-[#0b1628] px-4 text-sm font-medium text-slate-200 transition-colors hover:border-sky-400/60 hover:bg-[#102038] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
              >
                {ex.chipLabel}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Flagship Spec Strip */}
      <section className="border-y border-[#1c3152] bg-[#081222]">
        <div className="mx-auto grid max-w-6xl grid-cols-2 divide-x divide-[#1c3152] md:grid-cols-4">
          <div className="px-4 py-6 sm:px-6">
            <p className="font-mono text-2xl font-semibold tabular-nums text-white sm:text-3xl">
              58–60<span className="ml-1 text-sm font-normal text-sky-400">sec</span>
            </p>
            <p className="mt-1 text-xs text-slate-400">Exact Shorts & Reels runtime</p>
          </div>
          <div className="px-4 py-6 sm:px-6">
            <p className="font-mono text-2xl font-semibold tabular-nums text-white sm:text-3xl">
              4–6<span className="ml-1 text-sm font-normal text-sky-400">steps</span>
            </p>
            <p className="mt-1 text-xs text-slate-400">Numbered visual breakdown</p>
          </div>
          <div className="border-t border-[#1c3152] px-4 py-6 sm:px-6 md:border-t-0">
            <p className="font-mono text-2xl font-semibold tabular-nums text-white sm:text-3xl">
              1080<span className="ml-1 text-sm font-normal text-sky-400">p</span>
            </p>
            <p className="mt-1 text-xs text-slate-400">Vertical or widescreen MP4</p>
          </div>
          <div className="border-t border-[#1c3152] px-4 py-6 sm:px-6 md:border-t-0">
            <p className="font-mono text-2xl font-semibold tabular-nums text-white sm:text-3xl">
              0<span className="ml-1 text-sm font-normal text-sky-400">accounts</span>
            </p>
            <p className="mt-1 text-xs text-slate-400">No login or profile tracking</p>
          </div>
        </div>
      </section>

      {/* Featured Examples Cutaway Grid */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Popular machines to explain
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Select any cutaway below to generate its step-by-step script, diagrams, and 60-second
              video.
            </p>
          </div>
          <button
            type="button"
            onClick={onViewAllExamples}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-sm font-medium text-sky-400 transition-colors hover:text-sky-300"
          >
            <span>See all examples</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {EXAMPLE_MACHINES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onQueryChange(item.name);
                onSubmit(item.name);
              }}
              className="group flex flex-col overflow-hidden rounded-xl border border-[#1c3152] bg-[#0b1628] text-left transition-colors hover:border-sky-400/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 cursor-pointer"
            >
              <div className="relative aspect-video w-full overflow-hidden border-b border-[#1c3152] bg-[#060d18]">
                {!failedImages[item.id] ? (
                  <img
                    src={item.imageUrl}
                    alt={`${item.name} technical cutaway`}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedImages((prev) => ({ ...prev, [item.id]: true }))}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#0a172b] px-4 text-center">
                    <span className="font-display text-lg font-medium text-sky-300">
                      {item.name}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span>{item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-sky-300">
                    {item.primaryStatValue} {item.primaryStatUnit}
                  </span>
                </div>
                <h3 className="font-display mt-2 text-lg font-semibold text-white">
                  {item.name}
                </h3>
                <p className="mt-1 font-mono text-xs font-medium text-sky-400">
                  {item.actionChain}
                </p>
                <p className="mt-3 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-400">
                  {item.summary}
                </p>
                <div className="mt-4 flex items-center gap-2 text-sm font-medium text-slate-200 transition-colors group-hover:text-sky-300">
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Make 60s reel</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
