import { useState } from 'react';
import { Play } from 'lucide-react';
import { EXAMPLE_MACHINES } from '../data/examples';

interface ExamplesPageProps {
  onSelectExample: (name: string) => void;
}

export function ExamplesPage({ onSelectExample }: ExamplesPageProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
      <div className="max-w-2xl">
        <p className="font-mono text-xs font-medium text-sky-400">Examples</p>
        <h1 className="font-display mt-3 text-balance text-3xl font-semibold tracking-tight text-white sm:text-5xl">
          Six machines built for 60 seconds
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-300">
          Pick any system below to generate its complete step-by-step script, labeled schematic
          diagrams, key numbers, and downloadable MP4 video.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2">
        {EXAMPLE_MACHINES.map((item) => (
          <article
            key={item.id}
            className="flex flex-col overflow-hidden rounded-2xl border border-[#1c3152] bg-[#0b1628]"
          >
            <div className="relative aspect-video w-full overflow-hidden border-b border-[#1c3152] bg-[#060d18]">
              {!failedImages[item.id] ? (
                <img
                  src={item.imageUrl}
                  alt={`${item.name} technical cutaway`}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedImages((prev) => ({ ...prev, [item.id]: true }))}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[#081222]">
                  <span className="font-display text-xl font-medium text-sky-300">{item.name}</span>
                </div>
              )}
            </div>

            <div className="flex flex-1 flex-col p-6">
              <div className="flex items-center justify-between gap-4 text-xs text-slate-400">
                <span>{item.category}</span>
                <span className="font-mono tabular-nums text-sky-300">
                  {item.primaryStatValue} {item.primaryStatUnit}
                </span>
              </div>
              <h2 className="font-display mt-2 text-2xl font-semibold text-white">{item.name}</h2>
              <p className="mt-1 font-mono text-xs font-medium text-sky-400">{item.actionChain}</p>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-300">{item.summary}</p>
              <p className="mt-4 text-xs text-slate-400">Key spec: {item.primaryStatCaption}</p>
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => onSelectExample(item.name)}
                  className="inline-flex h-11 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-sky-400 px-5 text-sm font-semibold text-[#060d18] transition-colors hover:bg-sky-300"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Make my video</span>
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
