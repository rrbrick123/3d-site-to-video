interface AboutPageProps {
  onStartNew: () => void;
}

const PIPELINE_STEPS = [
  {
    number: '01',
    title: 'Research and validation',
    body: 'Each submitted name is checked to confirm it refers to a real machine, device, or natural process. Unrecognized inputs return a plain-language message with similar suggestions.',
  },
  {
    number: '02',
    title: 'Fact-constrained 60-second script',
    body: 'The script breaks the mechanism into 4 to 6 numbered steps, pairing a single action verb with a tight plain-language explanation and verified operating numbers.',
  },
  {
    number: '03',
    title: 'Labeled vector schematics',
    body: 'Each step maps to a crisp, high-contrast blueprint diagram with directional flow arrows and component callouts rendered at exact output resolution.',
  },
  {
    number: '04',
    title: 'Voiceover and burned-in captions',
    body: 'Narration audio is synthesized per scene on the server and timed proportionally with readable two-beat captions directly embedded in the frame.',
  },
  {
    number: '05',
    title: 'Server-side MP4 encoding',
    body: 'All scenes, captions, progress bar, and AAC voiceover are assembled into an H.264 MP4 file between 58 and 60 seconds long so your browser stays fast and light.',
  },
];

export function AboutPage({ onStartNew }: AboutPageProps) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-20">
      <p className="font-mono text-xs font-medium text-sky-400">About</p>
      <h1 className="font-display mt-3 text-balance text-3xl font-semibold tracking-tight text-white sm:text-5xl">
        How Process Reel turns complex machines into 60 seconds
      </h1>
      <p className="mt-5 text-base leading-relaxed text-slate-300 sm:text-lg">
        Process Reel is built for anyone who wants to understand how things actually work without
        wading through textbook chapters. Enter a machine, circuit, appliance, or natural cycle and
        get a structured step-by-step explainer paired with a ready-to-share vertical or widescreen
        video.
      </p>

      {/* Video Spec Grid */}
      <section className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-[#1c3152] bg-[#0b1628] p-5">
          <p className="font-mono text-2xl font-semibold tabular-nums text-white">1080×1920</p>
          <p className="mt-1 text-xs text-slate-400">Default vertical Shorts/Reels format</p>
        </div>
        <div className="rounded-xl border border-[#1c3152] bg-[#0b1628] p-5">
          <p className="font-mono text-2xl font-semibold tabular-nums text-white">1920×1080</p>
          <p className="mt-1 text-xs text-slate-400">Optional widescreen landscape format</p>
        </div>
        <div className="rounded-xl border border-[#1c3152] bg-[#0b1628] p-5">
          <p className="font-mono text-2xl font-semibold tabular-nums text-white">58–60s</p>
          <p className="mt-1 text-xs text-slate-400">Exact duration cap, never over 1 min</p>
        </div>
        <div className="rounded-xl border border-[#1c3152] bg-[#0b1628] p-5">
          <p className="font-mono text-2xl font-semibold tabular-nums text-white">H.264</p>
          <p className="mt-1 text-xs text-slate-400">Fast-start MP4 with AAC audio</p>
        </div>
      </section>

      {/* Pipeline */}
      <section className="mt-14 border-t border-[#1c3152] pt-12">
        <h2 className="font-display text-2xl font-semibold text-white">How every video is built</h2>
        <ol className="mt-6 divide-y divide-[#1c3152]">
          {PIPELINE_STEPS.map((item) => (
            <li key={item.number} className="flex flex-col gap-2 py-6 sm:flex-row sm:gap-8">
              <span className="font-mono text-sm font-semibold tabular-nums text-sky-400 sm:w-12 sm:shrink-0">
                {item.number}
              </span>
              <div>
                <h3 className="font-display text-lg font-semibold text-white">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{item.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Accuracy & Simplified for learning */}
      <section className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-[#1c3152] bg-[#0b1628] p-6">
          <h2 className="font-display text-xl font-semibold text-white">How content is checked</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Prompts enforce real-world physical accuracy, standard SI units, and conservative
            ranges for operating temperatures, speeds, and efficiencies. Every result page displays
            a <span className="font-medium text-white">Simplified for learning</span> note naming
            what real-world complexity (sensors, tolerances, secondary losses) was left out for
            clarity.
          </p>
        </div>

        <div className="rounded-2xl border border-[#1c3152] bg-[#0b1628] p-6">
          <h2 className="font-display text-xl font-semibold text-white">Privacy by default</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Process Reel requires no account and stores nothing about you. Temporary video files
            are kept strictly to stream and download your generated MP4, then automatically removed
            from the server after two hours.
          </p>
        </div>
      </section>

      <div className="mt-12">
        <button
          type="button"
          onClick={onStartNew}
          className="inline-flex h-12 cursor-pointer items-center rounded-xl bg-sky-400 px-6 text-sm font-semibold text-[#060d18] transition-colors hover:bg-sky-300"
        >
          Make your first video
        </button>
      </div>
    </div>
  );
}
