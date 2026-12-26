import { ArrowRight, Play, Sparkles, Square, Volume2 } from 'lucide-react';
import { NEWTON_LAWS, type LawId, type LawLesson } from '../data/laws';
import type { VoiceClipId } from '../hooks/useVoiceGuide';

interface LearnPanelProps {
  activeLawId: LawId;
  playingId: VoiceClipId | null;
  onSelectLaw: (id: LawId) => void;
  onRunDemo: (lesson: LawLesson) => void;
  onGoToChallenges: () => void;
  onToggleVoice: (id: VoiceClipId) => void;
}

/**
 * Compact, scannable 3-Law strip designed so the illustrated simulation canvas
 * remains prominent above the fold on both laptops and mobile screens.
 */
export function LearnPanel({
  activeLawId,
  playingId,
  onSelectLaw,
  onRunDemo,
  onGoToChallenges,
  onToggleVoice,
}: LearnPanelProps) {
  const lesson = NEWTON_LAWS.find((l) => l.id === activeLawId) ?? NEWTON_LAWS[0];
  const nextIdx = NEWTON_LAWS.findIndex((l) => l.id === lesson.id) + 1;
  const nextLesson = nextIdx < NEWTON_LAWS.length ? NEWTON_LAWS[nextIdx] : null;
  const lawAudioId: VoiceClipId =
    lesson.id === 'first' ? 'law-first' : lesson.id === 'second' ? 'law-second' : 'law-third';
  const isLawPlaying = playingId === lawAudioId;

  return (
    <section
      aria-label="Learn Newton's three laws in plain English"
      className="rounded-xl border border-line bg-surface overflow-hidden"
    >
      {/* Slim 3-Law Tab Strip */}
      <div
        role="tablist"
        aria-label="Choose a law to explore"
        className="grid grid-cols-3 border-b border-line bg-surface-subtle"
      >
        {NEWTON_LAWS.map((item) => {
          const active = item.id === lesson.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectLaw(item.id)}
              className={`px-2.5 sm:px-4 py-2 text-left transition-colors border-r last:border-r-0 border-line focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-vec-applied ${
                active
                  ? 'bg-surface text-ink shadow-[inset_0_-2.5px_0_var(--color-vec-applied)]'
                  : 'text-ink-muted hover:text-ink hover:bg-surface-muted'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10.5px] font-mono font-semibold text-vec-applied">
                  Law {item.number}
                </span>
                <span className="hidden lg:inline text-[10px] font-mono text-ink-subtle">
                  {item.formulaBadge}
                </span>
              </div>
              <div className="text-xs sm:text-[13px] font-semibold text-ink leading-tight">
                <span className="sm:hidden">
                  {item.number === 1 ? 'Inertia' : item.number === 2 ? 'F = m·a' : 'Pairs'}
                </span>
                <span className="hidden sm:inline">{item.title}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Compact Plain-English Explanation + One-Click Live Demo */}
      <div className="px-4 py-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5 max-w-[78ch]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h2 className="font-serif text-lg sm:text-[21px] font-medium text-ink leading-tight">
              {lesson.title}
            </h2>
            <button
              type="button"
              onClick={() => onToggleVoice(lawAudioId)}
              aria-pressed={isLawPlaying}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                isLawPlaying
                  ? 'border-red-300 bg-red-600 text-white hover:bg-red-700'
                  : 'border-line-strong bg-surface-subtle text-ink hover:bg-surface-muted'
              }`}
              title={`Listen to a simple explanation of ${lesson.title}`}
            >
              {isLawPlaying ? (
                <>
                  <Square className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3 h-3 text-vec-applied" aria-hidden="true" />
                  <span>Listen</span>
                </>
              )}
            </button>
            <span className="text-xs sm:text-[13px] text-ink-muted">
              {lesson.tagline}
            </span>
          </div>
          <p className="text-[12.5px] sm:text-[13px] text-ink leading-relaxed">
            {lesson.coreIdea}
          </p>
          <p className="text-[11.5px] text-ink-muted flex items-start gap-1.5 leading-snug">
            <Sparkles className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <strong className="font-medium text-ink">Everyday analogy:</strong> {lesson.analogy}
            </span>
          </p>
        </div>

        <div className="flex flex-row lg:flex-col gap-2 shrink-0 lg:w-56">
          <button
            type="button"
            onClick={() => onRunDemo(lesson)}
            className="flex-1 lg:flex-none inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1D4ED8] text-white px-3.5 py-2 text-xs sm:text-[13px] font-medium hover:bg-[#1E40AF] dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors shadow-[0_1px_2px_rgba(29,78,216,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vec-applied focus-visible:ring-offset-1"
          >
            <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            <span>{lesson.actionLabel}</span>
          </button>

          {nextLesson ? (
            <button
              type="button"
              onClick={() => {
                onSelectLaw(nextLesson.id);
                onRunDemo(nextLesson);
              }}
              className="hidden sm:inline-flex items-center justify-center gap-1 rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-[11.5px] font-medium text-ink hover:bg-surface-subtle transition-colors"
            >
              <span>Next: {nextLesson.title}</span>
              <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onGoToChallenges}
              className="hidden sm:inline-flex items-center justify-center gap-1 rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-[11.5px] font-medium text-ink hover:bg-surface-subtle transition-colors"
            >
              <span>Try 3 Challenges</span>
              <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
