/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Navbar } from './components/Navbar';
import { HomePage } from './components/HomePage';
import { LoadingSequence } from './components/LoadingSequence';
import { ResultPage } from './components/ResultPage';
import { ExamplesPage } from './components/ExamplesPage';
import { AboutPage } from './components/AboutPage';
import { ContactPage } from './components/ContactPage';
import { resolveStaticReelForAnyTopic } from './data/staticResearch';
import type { AppPage, AspectRatio, JobStatusResponse, ReelData } from './types/reel';

const IS_STATIC_PAGES = import.meta.env.VITE_STATIC_PAGES === 'true';

export default function App() {
  const [currentPage, setCurrentPage] = useState<AppPage>('home');
  const [query, setQuery] = useState('');
  const [activeJobQuery, setActiveJobQuery] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('9:16');
  const [inputError, setInputError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [jobStatus, setJobStatus] = useState<JobStatusResponse | null>(null);
  const [completedReel, setCompletedReel] = useState<ReelData | null>(null);
  const [focusTrigger, setFocusTrigger] = useState(0);

  const pollTimerRef = useRef<number | null>(null);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopPolling();
  }, [stopPolling]);

  const pollJob = useCallback(
    async (jobId: string) => {
      try {
        const res = await fetch(`/api/reels/${encodeURIComponent(jobId)}/status`);
        const data = (await res.json()) as JobStatusResponse & { error?: string };

        if (!res.ok) {
          setJobStatus({
            jobId,
            status: 'error',
            stage: 'research',
            stageLabel: 'Error',
            overallProgress: 0,
            stages: [],
            errorMessage: data.error || 'Could not check video progress. Please try again.',
          });
          setIsGenerating(false);
          return;
        }

        setJobStatus(data);

        if (data.status === 'completed' && data.reel) {
          setCompletedReel(data.reel);
          setIsGenerating(false);
          setCurrentPage('result');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }

        if (data.status === 'unrecognized' || data.status === 'error') {
          setIsGenerating(false);
          return;
        }

        pollTimerRef.current = window.setTimeout(() => {
          void pollJob(jobId);
        }, 900);
      } catch {
        setJobStatus({
          jobId,
          status: 'error',
          stage: 'research',
          stageLabel: 'Error',
          overallProgress: 0,
          stages: [],
          errorMessage: 'Connection interrupted while building your video. Please retry.',
        });
        setIsGenerating(false);
      }
    },
    [],
  );

  const startGeneration = useCallback(
    async (customQuery?: string) => {
      const target = (customQuery ?? query).trim();
      if (target.length < 2) {
        setInputError('Please enter a machine or process name (for example, "Jet engine").');
        return;
      }

      stopPolling();
      setInputError(null);
      setQuery(target);
      setActiveJobQuery(target);
      setCompletedReel(null);
      setIsGenerating(true);
      setCurrentPage('home');
      setJobStatus({
        jobId: 'starting',
        status: 'running',
        stage: 'research',
        stageLabel: 'Researching the process',
        overallProgress: 5,
        stages: [
          { id: 'research', label: 'Researching the process', progress: 20, status: 'active' },
          {
            id: 'script',
            label: 'Writing a 60-second script split into 4 to 6 steps',
            progress: 0,
            status: 'pending',
          },
          {
            id: 'visuals',
            label: 'Creating visuals for each step',
            progress: 0,
            status: 'pending',
          },
          {
            id: 'voiceover',
            label: 'Adding voiceover and captions',
            progress: 0,
            status: 'pending',
          },
          { id: 'render', label: 'Rendering the video', progress: 0, status: 'pending' },
        ],
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });

      if (IS_STATIC_PAGES) {
        const stageOrder: Array<{ id: JobStatusResponse['stage']; label: string; pct: number }> = [
          { id: 'research', label: 'Researching the process', pct: 22 },
          { id: 'script', label: 'Writing a 60-second script split into 4 to 6 steps', pct: 44 },
          { id: 'visuals', label: 'Creating visuals for each step', pct: 68 },
          { id: 'voiceover', label: 'Adding voiceover and captions', pct: 86 },
          { id: 'render', label: 'Rendering the video', pct: 100 },
        ];

        const lookupPromise = resolveStaticReelForAnyTopic(target, aspectRatio);

        // Stage 1 active while resolving topic
        setJobStatus({
          jobId: 'static-job',
          status: 'running',
          stage: 'research',
          stageLabel: stageOrder[0].label,
          overallProgress: 18,
          stages: stageOrder.map((st, idx) => ({
            id: st.id,
            label: st.label,
            progress: idx === 0 ? 45 : 0,
            status: idx === 0 ? 'active' : 'pending',
          })),
        });

        const resolved = await lookupPromise;
        if (resolved.status !== 'ok' || !resolved.reel) {
          setJobStatus({
            jobId: 'static-unrecognized',
            status: 'unrecognized',
            stage: 'research',
            stageLabel: 'Researching the process',
            overallProgress: 100,
            stages: [
              { id: 'research', label: 'Researching the process', progress: 100, status: 'error' },
            ],
            errorMessage:
              resolved.errorMessage ||
              `We couldn't find clear information for "${target}". Try another machine or process name.`,
            suggestions: resolved.suggestions,
          });
          setIsGenerating(false);
          return;
        }

        const staticReel = resolved.reel;
        for (let i = 1; i < stageOrder.length; i++) {
          const cur = stageOrder[i];
          setJobStatus({
            jobId: staticReel.id,
            status: 'running',
            stage: cur.id,
            stageLabel: cur.label,
            overallProgress: cur.pct,
            stages: stageOrder.map((st, idx) => ({
              id: st.id,
              label: st.label,
              progress: idx < i ? 100 : idx === i ? 70 : 0,
              status: idx < i ? 'done' : idx === i ? 'active' : 'pending',
            })),
          });
          await new Promise((r) => setTimeout(r, 220));
        }

        setCompletedReel(staticReel);
        setIsGenerating(false);
        setJobStatus(null);
        setCurrentPage('result');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      try {
        const res = await fetch('/api/reels', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: target, aspectRatio }),
        });
        const data = (await res.json()) as { jobId?: string; error?: string };

        if (!res.ok || !data.jobId) {
          setJobStatus({
            jobId: 'error',
            status: 'error',
            stage: 'research',
            stageLabel: 'Error',
            overallProgress: 0,
            stages: [],
            errorMessage:
              data.error || 'Could not start video generation. Please try again in a moment.',
          });
          setIsGenerating(false);
          return;
        }

        pollTimerRef.current = window.setTimeout(() => {
          void pollJob(data.jobId!);
        }, 700);
      } catch {
        setJobStatus({
          jobId: 'error',
          status: 'error',
          stage: 'research',
          stageLabel: 'Error',
          overallProgress: 0,
          stages: [],
          errorMessage: 'Could not reach the server. Please check your connection and try again.',
        });
        setIsGenerating(false);
      }
    },
    [aspectRatio, pollJob, query, stopPolling],
  );

  const handleNavigate = (page: AppPage) => {
    stopPolling();
    setIsGenerating(false);
    if (page !== 'result') {
      setJobStatus(null);
    }
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTryAnother = () => {
    stopPolling();
    setIsGenerating(false);
    setJobStatus(null);
    setCompletedReel(null);
    setQuery('');
    setInputError(null);
    setCurrentPage('home');
    setFocusTrigger((n) => n + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showLoadingView =
    currentPage === 'home' && (isGenerating || (jobStatus !== null && jobStatus.status !== 'completed'));

  return (
    <div className="flex min-h-screen flex-col bg-[#060d18] text-slate-100">
      <Navbar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        onStartNew={handleTryAnother}
      />

      <main className="flex-1">
        {showLoadingView ? (
          <LoadingSequence
            query={activeJobQuery}
            jobStatus={jobStatus}
            onSelectSuggestion={(suggestion) => void startGeneration(suggestion)}
            onBack={handleTryAnother}
            onRetry={() => void startGeneration(activeJobQuery)}
          />
        ) : currentPage === 'result' && completedReel ? (
          <ResultPage reel={completedReel} onTryAnother={handleTryAnother} />
        ) : currentPage === 'examples' ? (
          <ExamplesPage onSelectExample={(name) => void startGeneration(name)} />
        ) : currentPage === 'about' ? (
          <AboutPage onStartNew={handleTryAnother} />
        ) : currentPage === 'contact' ? (
          <ContactPage onGenerateNow={(name) => void startGeneration(name)} />
        ) : (
          <HomePage
            query={query}
            aspectRatio={aspectRatio}
            onQueryChange={(val) => {
              setQuery(val);
              if (inputError) setInputError(null);
            }}
            onAspectRatioChange={setAspectRatio}
            onSubmit={startGeneration}
            onViewAllExamples={() => handleNavigate('examples')}
            inputError={inputError}
            focusTrigger={focusTrigger}
          />
        )}
      </main>

      <footer className="border-t border-[#1c3152] bg-[#060d18]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-slate-400 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-2">
            <span className="font-display text-sm font-semibold text-slate-200">Process Reel</span>
            <span aria-hidden="true">·</span>
            <span>60-second explainers simplified for learning</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => handleNavigate('home')}
              className="cursor-pointer transition-colors hover:text-white"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('examples')}
              className="cursor-pointer transition-colors hover:text-white"
            >
              Examples
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('about')}
              className="cursor-pointer transition-colors hover:text-white"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('contact')}
              className="cursor-pointer transition-colors hover:text-white"
            >
              Contact
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
