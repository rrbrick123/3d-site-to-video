import { useState } from 'react';
import { CheckCircle2, AlertCircle, Send, ArrowRight } from 'lucide-react';

interface ContactPageProps {
  onGenerateNow: (machineName: string) => void;
}

export function ContactPage({ onGenerateNow }: ContactPageProps) {
  const [machineName, setMachineName] = useState('');
  const [details, setDetails] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedName, setSubmittedName] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (machineName.trim().length < 2) {
      setError('Please enter the name of a machine or process.');
      return;
    }

    setSubmitting(true);
    if (import.meta.env.VITE_STATIC_PAGES === 'true') {
      setSubmittedName(machineName.trim());
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch('/api/suggestions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          machineName: machineName.trim(),
          details: details.trim(),
          email: email.trim(),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; received?: string; error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not send your suggestion. Please check your entry.');
        return;
      }
      setSubmittedName(data.received || machineName.trim());
    } catch {
      setError('Could not reach the server. Please try again in a moment.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmittedName(null);
    setMachineName('');
    setDetails('');
    setEmail('');
    setError(null);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 sm:py-20">
      <p className="font-mono text-xs font-medium text-sky-400">Contact</p>
      <h1 className="font-display mt-3 text-balance text-3xl font-semibold tracking-tight text-white sm:text-5xl">
        Suggest a machine
      </h1>
      <p className="mt-4 text-base leading-relaxed text-slate-300">
        Have a mechanism, industrial system, or scientific cycle you would like featured in our
        examples gallery? Send it below.
      </p>

      {submittedName ? (
        <div className="mt-10 rounded-2xl border border-[#1c3152] bg-[#0b1628] p-8">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-sky-400" />
            <div>
              <h2 className="font-display text-xl font-semibold text-white">Suggestion received</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Thanks for suggesting <span className="font-medium text-white">{submittedName}</span>.
                No personal details are stored by this site. Want to see how it works right now?
              </p>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onGenerateNow(submittedName)}
              className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-lg bg-sky-400 px-5 text-sm font-semibold text-[#060d18] transition-colors hover:bg-sky-300"
            >
              <span>Make a video for it now</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex h-11 cursor-pointer items-center rounded-lg border border-[#243d63] px-5 text-sm font-medium text-slate-200 transition-colors hover:border-sky-400/60 hover:text-white"
            >
              Suggest another
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="mt-10 space-y-6 rounded-2xl border border-[#1c3152] bg-[#0b1628] p-6 sm:p-8"
        >
          <div>
            <label htmlFor="suggest-machine" className="block text-sm font-medium text-slate-100">
              Machine or process name
            </label>
            <input
              id="suggest-machine"
              type="text"
              required
              maxLength={100}
              value={machineName}
              onChange={(e) => setMachineName(e.target.value)}
              placeholder="e.g. Heat pump, MRI scanner, Steam locomotive"
              className="mt-2 h-12 w-full rounded-xl border border-[#243d63] bg-[#060d18] px-4 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20"
            />
          </div>

          <div>
            <label htmlFor="suggest-details" className="block text-sm font-medium text-slate-100">
              What part should we focus on? <span className="font-normal text-slate-500">(optional)</span>
            </label>
            <textarea
              id="suggest-details"
              rows={4}
              maxLength={500}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="e.g. Explain how the compressor and expansion valve move heat indoors."
              className="mt-2 w-full resize-y rounded-xl border border-[#243d63] bg-[#060d18] px-4 py-3 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20"
            />
          </div>

          <div>
            <label htmlFor="suggest-email" className="block text-sm font-medium text-slate-100">
              Email <span className="font-normal text-slate-500">(optional)</span>
            </label>
            <input
              id="suggest-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-2 h-12 w-full rounded-xl border border-[#243d63] bg-[#060d18] px-4 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20"
            />
          </div>

          {error && (
            <p className="flex items-center gap-2 text-sm text-amber-300" role="alert">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-sky-400 px-6 text-sm font-semibold text-[#060d18] transition-colors hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            <Send className="h-4 w-4" />
            <span>{submitting ? 'Sending...' : 'Send suggestion'}</span>
          </button>
        </form>
      )}
    </div>
  );
}
