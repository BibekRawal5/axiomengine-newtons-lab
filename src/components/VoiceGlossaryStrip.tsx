import { useState } from 'react';
import { Play, Sparkles, Square, Volume2 } from 'lucide-react';
import { GLOSSARY_TERMS } from '../data/glossary';
import type { VoiceClipId } from '../hooks/useVoiceGuide';

interface VoiceGlossaryStripProps {
  playingId: VoiceClipId | null;
  onToggleVoice: (id: VoiceClipId) => void;
  onStopVoice: () => void;
}

export function VoiceGlossaryStrip({
  playingId,
  onToggleVoice,
  onStopVoice,
}: VoiceGlossaryStripProps) {
  const [activeTermId, setActiveTermId] = useState<string>(GLOSSARY_TERMS[0].id);
  const activeTerm = GLOSSARY_TERMS.find((t) => t.id === activeTermId) ?? GLOSSARY_TERMS[0];
  const isTermPlaying = playingId === activeTerm.audioId;

  return (
    <section
      aria-label="Simple physics word guide with voice explanations"
      className="rounded-xl border border-line bg-surface p-3.5 sm:p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Volume2 className="w-4 h-4 text-vec-applied shrink-0" aria-hidden="true" />
          <h2 className="text-xs sm:text-sm font-semibold text-ink">
            Simple physics guide <span className="font-normal text-ink-subtle">(tap any word to hear it)</span>
          </h2>
        </div>

        {playingId && (
          <button
            type="button"
            onClick={onStopVoice}
            className="inline-flex items-center gap-1.5 rounded-full border border-red-200 dark:border-red-800/70 bg-red-50 dark:bg-red-950/60 px-2.5 py-1 text-[11px] font-medium text-red-800 dark:text-red-200 hover:bg-red-100 dark:hover:bg-red-900/60"
          >
            <Square className="w-3 h-3 fill-current" aria-hidden="true" />
            Stop voice
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Choose a physics word to explain">
        {GLOSSARY_TERMS.map((term) => {
          const selected = term.id === activeTerm.id;
          const speaking = playingId === term.audioId;
          return (
            <button
              key={term.id}
              type="button"
              aria-pressed={selected}
              onClick={() => {
                setActiveTermId(term.id);
                onToggleVoice(term.audioId);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 min-h-[34px] text-xs font-medium transition-colors ${
                speaking
                  ? 'border-blue-500 bg-[#1D4ED8] text-white dark:bg-blue-600 shadow-sm'
                  : selected
                    ? 'border-line-strong bg-surface-muted text-ink'
                    : 'border-line bg-surface-subtle text-ink-muted hover:text-ink hover:border-line-strong'
              }`}
            >
              <Volume2
                className={`w-3.5 h-3.5 shrink-0 ${speaking ? 'text-white' : term.colorClass}`}
                aria-hidden="true"
              />
              <span>{term.label}</span>
              <span
                className={`font-mono text-[10px] ${speaking ? 'text-blue-100' : 'text-ink-subtle'}`}
              >
                {term.shortTag}
              </span>
            </button>
          );
        })}
      </div>

      <div
        aria-live="polite"
        className="rounded-lg border border-line bg-surface-subtle p-3 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3"
      >
        <div className="space-y-1.5">
          <p className="text-xs sm:text-[13px] text-ink leading-relaxed">
            <strong className="font-semibold text-ink">{activeTerm.label}: </strong>
            {activeTerm.simpleMeaning}
          </p>
          <p className="text-[11.5px] sm:text-xs text-ink-muted flex items-start gap-1.5 leading-snug">
            <Sparkles className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <strong className="font-medium text-ink">Try it now:</strong> {activeTerm.tryThis}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => onToggleVoice(activeTerm.audioId)}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 py-1.5 min-h-[36px] text-xs font-medium text-ink hover:bg-surface-muted shrink-0"
        >
          {isTermPlaying ? (
            <>
              <Square className="w-3 h-3 fill-current text-red-600 dark:text-red-400" aria-hidden="true" />
              Stop
            </>
          ) : (
            <>
              <Play className="w-3 h-3 fill-current text-vec-applied" aria-hidden="true" />
              Replay voice
            </>
          )}
        </button>
      </div>
    </section>
  );
}
