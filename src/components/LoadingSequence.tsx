import { Check, AlertTriangle, ArrowLeft, RotateCcw, Loader2 } from 'lucide-react';
import type { JobStatusResponse } from '../types/reel';

interface LoadingSequenceProps {
  query: string;
  jobStatus: JobStatusResponse | null;
  onSelectSuggestion: (suggestion: string) => void;
  onBack: () => void;
  onRetry: () => void;
}

export function LoadingSequence({
  query,
  jobStatus,
  onSelectSuggestion,
  onBack,
  onRetry,
}: LoadingSequenceProps) {
  const isError = jobStatus?.status === 'error';
  const isUnrecognized = jobStatus?.status === 'unrecognized';
  const stages = jobStatus?.stages || [
    { id: 'research', label: 'Researching the process', progress: 20, status: 'active' },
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
  const overall = jobStatus?.overallProgress ?? 6;

  if (isUnrecognized || isError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="rounded-2xl border border-[#243d63] bg-[#0b1628] p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-amber-400" />
            <div>
              <h1 className="font-display text-2xl font-semibold text-white">
                {isUnrecognized
                  ? `We couldn't recognize "${query}"`
                  : 'Something interrupted video creation'}
              </h1>
              <p className="mt-2 text-base leading-relaxed text-slate-300">
                {jobStatus?.errorMessage ||
                  'Please try entering a clear machine, device, or natural process name.'}
              </p>
            </div>
          </div>

          {jobStatus?.suggestions && jobStatus.suggestions.length > 0 && (
            <div className="mt-6 border-t border-[#1c3152] pt-6">
              <p className="text-sm font-medium text-slate-300">Try one of these instead:</p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {jobStatus.suggestions.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => onSelectSuggestion(item)}
                    className="h-10 cursor-pointer whitespace-nowrap rounded-lg border border-[#243d63] bg-[#102038] px-4 text-sm font-medium text-sky-300 transition-colors hover:border-sky-400 hover:text-white"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg bg-sky-400 px-5 text-sm font-semibold text-[#060d18] transition-colors hover:bg-sky-300"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Try another name</span>
            </button>
            {isError && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg border border-[#243d63] px-5 text-sm font-medium text-slate-200 transition-colors hover:border-sky-400/60 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Retry</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="blueprint-grid">
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="rounded-2xl border border-[#1c3152] bg-[#0b1628] p-6 sm:p-10">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <p className="font-mono text-xs font-medium text-sky-400">Building your 60s reel</p>
              <h1 className="font-display mt-2 text-2xl font-semibold text-white sm:text-3xl">
                {query}
              </h1>
            </div>
            <p className="font-mono text-3xl font-semibold tabular-nums text-sky-400">
              {overall}%
            </p>
          </div>

          {/* Overall progress bar */}
          <div className="mt-6 h-2 w-full overflow-hidden rounded-full bg-[#132540]">
            <div
              className="h-full rounded-full bg-sky-400 transition-[width] duration-300 ease-out"
              style={{ width: `${Math.max(4, overall)}%` }}
            />
          </div>

          {/* 5 Explicit Stages */}
          <ol className="mt-8 divide-y divide-[#172a47]">
            {stages.map((st, idx) => {
              const isDone = st.status === 'done';
              const isActive = st.status === 'active';
              return (
                <li key={st.id} className="flex items-center justify-between gap-4 py-4">
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                        isDone
                          ? 'border-sky-400 bg-sky-400 text-[#060d18]'
                          : isActive
                            ? 'border-sky-400 bg-[#0f2642] text-sky-300'
                            : 'border-[#243d63] bg-[#081222] text-slate-500'
                      }`}
                    >
                      {isDone ? (
                        <Check className="h-4 w-4 stroke-[2.5]" />
                      ) : isActive ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <span className="font-mono tabular-nums">{idx + 1}</span>
                      )}
                    </span>
                    <span
                      className={`text-sm font-medium sm:text-base ${
                        isDone
                          ? 'text-slate-200'
                          : isActive
                            ? 'text-white'
                            : 'text-slate-500'
                      }`}
                    >
                      {st.label}
                    </span>
                  </div>

                  <span
                    className={`shrink-0 font-mono text-xs tabular-nums ${
                      isDone
                        ? 'text-sky-400'
                        : isActive
                          ? 'text-sky-300'
                          : 'text-slate-600'
                    }`}
                  >
                    {isDone ? 'Done' : isActive ? `${st.progress}%` : 'Waiting'}
                  </span>
                </li>
              );
            })}
          </ol>

          <p className="mt-6 text-xs leading-relaxed text-slate-400">
            All scripting, diagram rendering, voiceover, and MP4 encoding run on the server so your
            browser stays light. Typical runtime is 20–40 seconds.
          </p>
        </div>
      </div>
    </div>
  );
}
