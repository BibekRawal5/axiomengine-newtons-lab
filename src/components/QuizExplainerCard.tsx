import { Play, Sparkles, Square, Volume2 } from 'lucide-react';
import type { ChallengeVariant } from '../data/challenges';
import type { VoiceClipId } from '../hooks/useVoiceGuide';

interface QuizExplainerCardProps {
  challenge: ChallengeVariant;
  playingId: VoiceClipId | null;
  onToggleVoice: (id: VoiceClipId) => void;
}

/**
 * Friendly, kid-readable "Why it works" explanation placed directly beneath
 * the simulation stage so learners can read, listen, and immediately move
 * the sliders while the voice guides them.
 */
export function QuizExplainerCard({
  challenge,
  playingId,
  onToggleVoice,
}: QuizExplainerCardProps) {
  const isPlaying = playingId === challenge.explainAudioId;

  return (
    <section
      id="quiz-explainer-bottom"
      aria-label="Simple explanation of why it works"
      className="rounded-xl border border-line border-l-4 border-l-emerald-600 dark:border-l-emerald-400 bg-surface p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-900 dark:text-emerald-200">
            Simple explanation
          </span>
          <h3 className="font-serif text-lg font-medium text-ink leading-tight">
            Why it works
          </h3>
        </div>

        <button
          type="button"
          onClick={() => onToggleVoice(challenge.explainAudioId)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 min-h-[36px] text-xs font-medium transition-colors ${
            isPlaying
              ? 'bg-red-600 text-white hover:bg-red-700'
              : 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF] dark:bg-blue-600 dark:hover:bg-blue-500'
          }`}
        >
          {isPlaying ? (
            <>
              <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span>Stop voice</span>
            </>
          ) : (
            <>
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Listen to explanation</span>
            </>
          )}
        </button>
      </div>

      <p className="text-[13.5px] sm:text-sm text-ink leading-relaxed max-w-[78ch]">
        {challenge.explainSimple}
      </p>

      <div className="rounded-lg border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/40 px-3.5 py-2.5 flex items-start justify-between gap-3">
        <p className="text-xs sm:text-[13px] text-ink leading-snug flex items-start gap-2">
          <Sparkles className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong className="font-semibold text-amber-950 dark:text-amber-200">Try it yourself! </strong>
            {challenge.tryExperiment}
          </span>
        </p>
        {!isPlaying && (
          <button
            type="button"
            onClick={() => onToggleVoice(challenge.explainAudioId)}
            aria-label="Play explanation voice"
            className="hidden sm:inline-flex items-center gap-1 rounded-md border border-amber-300 dark:border-amber-700 bg-surface px-2.5 py-1 text-[11px] font-medium text-ink hover:bg-surface-muted shrink-0"
          >
            <Play className="w-3 h-3 fill-current text-vec-applied" aria-hidden="true" />
            Hear
          </button>
        )}
      </div>

      <p className="border-t border-line pt-2 text-[11.5px] font-mono text-ink-subtle leading-relaxed">
        <strong className="font-sans font-medium text-ink-muted">Exact math: </strong>
        {challenge.explainSummary}
      </p>
    </section>
  );
}
