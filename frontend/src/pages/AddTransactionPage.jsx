import { useState } from 'react';
import { ArrowRight, Mic, MicOff, RotateCcw, Sparkles } from 'lucide-react';
import NoticeBanner from '../components/NoticeBanner';
import { EXAMPLE_STATEMENTS } from '../data/sampleData';

export default function AddTransactionPage({ onProcessStatement }) {
  const [statement, setStatement] = useState('');
  const [voiceNoticeVisible, setVoiceNoticeVisible] = useState(false);

  const handleMicClick = () => {
    setVoiceNoticeVisible(true);
  };

  const handleExampleClick = (exampleText) => {
    setStatement(exampleText);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onProcessStatement(statement.trim());
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Add Transaction
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Speak or type a Hindi / Hinglish sales note to prepare an entry for review.
        </p>
      </div>

      <NoticeBanner tone="amber" title="Frontend Preview — AI & Voice Not Connected Yet">
        Voice recognition and Gemini AI parsing will be added in the next phase. Clicking{' '}
        <strong>Process</strong> opens the confirmation screen where you can enter or review details manually.
      </NoticeBanner>

      {/* Large Microphone Card */}
      <section className="card-surface flex flex-col items-center px-6 py-8 text-center sm:py-10">
        <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
          <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
          Voice Input — Coming Soon
        </span>

        <button
          type="button"
          onClick={handleMicClick}
          className="group relative flex h-28 w-28 items-center justify-center rounded-full border-4 border-emerald-100 bg-emerald-600 text-white shadow-lg shadow-emerald-600/20 transition-transform hover:scale-[1.03] hover:bg-emerald-700 active:scale-95 sm:h-32 sm:w-32"
          aria-label="Voice input coming soon"
        >
          <Mic className="h-12 w-12 sm:h-14 sm:w-14" aria-hidden="true" />
        </button>

        <p className="mt-5 text-base font-bold text-slate-900">
          Tap to speak your hisaab
        </p>
        <p className="mt-1 max-w-md text-sm text-slate-500">
          Hindi, Hinglish, and English voice capture is planned for the backend phase.
        </p>

        {voiceNoticeVisible && (
          <div className="mt-5 w-full max-w-lg rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-left text-sm text-emerald-900">
            <p className="font-bold">Microphone is not active yet</p>
            <p className="mt-0.5 text-xs leading-relaxed text-emerald-800">
              Speech recognition has not been implemented in this frontend-only build. Please type your Hindi or Hinglish statement in the box below, then click <strong>Process</strong>.
            </p>
          </div>
        )}
      </section>

      {/* Text Input Card */}
      <form onSubmit={handleSubmit} className="card-surface space-y-5 p-5 sm:p-7">
        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="statement-input"
              className="text-base font-bold text-slate-900"
            >
              Type Hindi / Hinglish statement
            </label>
            {statement && (
              <button
                type="button"
                onClick={() => setStatement('')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </button>
            )}
          </div>

          <textarea
            id="statement-input"
            rows={4}
            value={statement}
            onChange={(e) => setStatement(e.target.value)}
            placeholder="Pooja ne 4000 ki saree kharidi, 3000 diye aur 1000 baaki hain."
            className="mt-3 w-full rounded-xl border border-slate-300 bg-slate-50/50 px-4 py-3.5 text-base leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
          />

          <p className="mt-2 text-xs text-slate-500">
            Example:{' '}
            <span className="font-medium text-slate-700">
              &ldquo;{EXAMPLE_STATEMENTS[0]}&rdquo;
            </span>
          </p>
        </div>

        {/* Quick Example Chips */}
        <div>
          <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">
            Quick sample sentences
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {EXAMPLE_STATEMENTS.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => handleExampleClick(example)}
                className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2 text-left text-xs font-medium text-emerald-900 transition-colors hover:border-emerald-300 hover:bg-emerald-100"
              >
                {example}
              </button>
            ))}
          </div>
        </div>

        {/* Primary Action */}
        <div className="flex flex-col gap-3 border-t border-[#edf2ee] pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            Future Gemini API integration will auto-fill the next screen.
          </p>

          <button
            type="submit"
            className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-7 text-base font-bold text-white shadow-sm transition-colors hover:bg-emerald-700 active:bg-emerald-800 sm:w-auto"
          >
            <span>Process</span>
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </form>
    </div>
  );
}
