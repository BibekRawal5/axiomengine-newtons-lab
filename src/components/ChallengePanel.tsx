import { CheckCircle2, Compass, Lightbulb, RefreshCw, Sparkles } from 'lucide-react';
import { CHALLENGE_ORDER, type ChallengeId, type ChallengeVariant } from '../data/challenges';
import type { DiagnosisResult, SocraticAction } from '../physics/misconceptions';

interface ChallengePanelProps {
  activeChallenge: ChallengeVariant;
  completedIds: ChallengeId[];
  stage: 'predict' | 'observe' | 'explain';
  motionChoice: 'static' | 'kinetic' | null;
  numericInput: string;
  diagnosis: DiagnosisResult | null;
  revealedRungs: number;
  onSelectChallenge: (id: ChallengeId) => void;
  onNewVariant: () => void;
  onChangeMotionChoice: (choice: 'static' | 'kinetic') => void;
  onChangeNumericInput: (val: string) => void;
  onSubmitPrediction: () => void;
  onAdvanceStage: (stage: 'predict' | 'observe' | 'explain') => void;
  onRevealNextRung: () => void;
  onExecuteSocraticAction: (action: SocraticAction) => void;
}

export function ChallengePanel({
  activeChallenge,
  completedIds,
  stage,
  motionChoice,
  numericInput,
  diagnosis,
  revealedRungs,
  onSelectChallenge,
  onNewVariant,
  onChangeMotionChoice,
  onChangeNumericInput,
  onSubmitPrediction,
  onAdvanceStage,
  onRevealNextRung,
  onExecuteSocraticAction,
}: ChallengePanelProps) {
  const canLock =
    numericInput.trim() !== '' &&
    Number.isFinite(Number(numericInput)) &&
    (activeChallenge.id !== 'will_it_budge' || motionChoice !== null);

  return (
    <section
      aria-label="Predict-Observe-Explain Socratic Challenge"
      className="rounded-lg border border-line bg-surface p-4 space-y-4"
    >
      {/* Challenge selector strip */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between border-b border-line pb-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Choose challenge">
          {CHALLENGE_ORDER.map((id, idx) => {
            const selected = id === activeChallenge.id;
            const done = completedIds.includes(id);
            const labels: Record<ChallengeId, string> = {
              will_it_budge: '1. Will it budge?',
              double_the_mass: '2. Double the mass',
              earth_vs_moon: '3. Earth vs. Moon',
            };
            return (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={selected}
                onClick={() => onSelectChallenge(id)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vec-applied ${
                  selected
                    ? 'bg-ink text-white border-ink dark:bg-blue-600 dark:text-white dark:border-blue-500'
                    : 'bg-surface-subtle text-ink-muted border-line hover:text-ink hover:bg-surface-muted'
                }`}
              >
                {done && (
                  <CheckCircle2
                    className={`w-3.5 h-3.5 ${selected ? 'text-emerald-300' : 'text-emerald-600 dark:text-emerald-400'}`}
                    aria-hidden="true"
                  />
                )}
                <span>{labels[id] ?? `Challenge ${idx + 1}`}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11.5px] font-mono text-ink-subtle tabular-nums">
            Seed #{activeChallenge.seed}
          </span>
          <button
            type="button"
            onClick={onNewVariant}
            className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vec-applied"
            title="Generate fresh invariant-valid numbers (anti-memorization)"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            New variant
          </button>
        </div>
      </div>

      {/* Stage indicator (sequence is genuinely ordered: Predict → Observe → Explain) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-xl font-medium text-ink leading-snug">
            {activeChallenge.title}
          </h2>
          <p className="text-xs text-ink-subtle mt-0.5">{activeChallenge.lawFocus}</p>
        </div>
        <ol className="flex items-center gap-1 text-xs font-medium" aria-label="POE progress">
          {(['predict', 'observe', 'explain'] as const).map((s, i) => {
            const active = stage === s;
            const label = s.charAt(0).toUpperCase() + s.slice(1);
            return (
              <li key={s} className="flex items-center gap-1">
                {i > 0 && <span className="text-line-strong">/</span>}
                <button
                  type="button"
                  disabled={s !== 'predict' && !diagnosis}
                  onClick={() => onAdvanceStage(s)}
                  className={`rounded px-2 py-0.5 transition-colors disabled:opacity-40 ${
                    active ? 'bg-indigo-50 dark:bg-indigo-950/65 text-vec-net font-semibold' : 'text-ink-subtle hover:text-ink'
                  }`}
                >
                  {i + 1}. {label}
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Scenario Prompt */}
      <p className="text-sm text-ink leading-relaxed max-w-[76ch]">
        {activeChallenge.prompt}
      </p>

      {/* Setup Summary Strip */}
      <div className="rounded-md bg-surface-subtle border border-line px-3 py-2 font-mono text-xs text-ink-muted tabular-nums">
        {activeChallenge.setupSummary}
      </div>

      {/* PREDICT STAGE */}
      {stage === 'predict' && (
        <div className="space-y-3 pt-1">
          {activeChallenge.id === 'will_it_budge' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                { id: 'static' as const, label: 'Stays at rest (static equilibrium)' },
                { id: 'kinetic' as const, label: 'Breaks away and accelerates' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeMotionChoice(opt.id)}
                  aria-pressed={motionChoice === opt.id}
                  className={`rounded-md border px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vec-applied ${
                    motionChoice === opt.id
                      ? 'border-vec-applied bg-blue-50 dark:bg-blue-950/60 text-blue-950 dark:text-blue-100'
                      : 'border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1 max-w-xs">
              <label htmlFor="prediction-input" className="block text-xs font-medium text-ink mb-1">
                {activeChallenge.answerLabel} ({activeChallenge.answerUnit})
              </label>
              <div className="relative">
                <input
                  id="prediction-input"
                  type="number"
                  step="any"
                  value={numericInput}
                  onChange={(e) => onChangeNumericInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && canLock) onSubmitPrediction();
                  }}
                  placeholder={
                    activeChallenge.id === 'double_the_mass'
                      ? `e.g. ${((activeChallenge.baselineAcceleration ?? 5) / 2).toFixed(2)}`
                      : activeChallenge.id === 'earth_vs_moon'
                        ? 'Enter thrust in N'
                        : '0.00'
                  }
                  className="w-full rounded-md border border-line-strong bg-surface px-3 py-2 pr-12 font-mono text-sm tabular-nums text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vec-applied"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-ink-subtle">
                  {activeChallenge.answerUnit}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={!canLock}
              onClick={onSubmitPrediction}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#1D4ED8] text-white px-4 py-2 text-sm font-medium hover:bg-[#1E40AF] dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-45 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vec-applied focus-visible:ring-offset-1"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              Lock prediction & run simulation
            </button>
          </div>
          <p className="text-[11.5px] text-ink-subtle">
            Prediction locks before simulation runs; revealing any gap between intuition and physics directly on the graphs above.
          </p>
        </div>
      )}

      {/* OBSERVE / EXPLAIN STAGES with Misconception Diagnosis + 3-Rung Socratic Ladder */}
      {stage !== 'predict' && diagnosis && (
        <div
          aria-live="polite"
          className={`rounded-lg border p-3.5 space-y-3 ${
            diagnosis.isCorrect
              ? 'bg-emerald-50/70 dark:bg-emerald-950/45 border-emerald-200 dark:border-emerald-800/70'
              : 'bg-amber-50/70 dark:bg-amber-950/45 border-amber-200 dark:border-amber-800/70'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-ink">{diagnosis.headline}</h3>
                {!diagnosis.isCorrect && (
                  <span className="rounded bg-surface/90 border border-amber-300 dark:border-amber-700 px-1.5 py-0.5 font-mono text-[10.5px] text-amber-900 dark:text-amber-200">
                    {diagnosis.code}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-[13px] text-ink-muted mt-1 leading-relaxed max-w-[74ch]">
                {diagnosis.summary}
              </p>
            </div>

            <div className="rounded-md bg-surface border border-line px-2.5 py-1.5 font-mono text-xs tabular-nums shrink-0">
              <div className="text-ink-subtle">
                Yours: <strong className="text-ink">{diagnosis.userValue.toFixed(2)} {diagnosis.unit}</strong>
              </div>
              <div className="text-ink-subtle">
                True: <strong className="text-emerald-800 dark:text-emerald-300">{diagnosis.expectedValue.toFixed(2)} {diagnosis.unit}</strong>
              </div>
            </div>
          </div>

          {/* 3-Rung Socratic Escalation Ladder */}
          <div className="space-y-2 border-t border-black/10 dark:border-white/10 pt-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Lightbulb className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                Socratic hint ladder ({revealedRungs}/3)
              </span>
              <div className="flex items-center gap-2">
                {revealedRungs < 3 && (
                  <button
                    type="button"
                    onClick={onRevealNextRung}
                    className="rounded-md border border-line-strong bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface-muted"
                  >
                    Reveal hint {revealedRungs + 1}
                  </button>
                )}
                {!diagnosis.isCorrect && (
                  <button
                    type="button"
                    onClick={() => onAdvanceStage('predict')}
                    className="rounded-md border border-line-strong bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface-muted"
                  >
                    Revise prediction
                  </button>
                )}
                {stage === 'observe' && (
                  <button
                    type="button"
                    onClick={() => onAdvanceStage('explain')}
                    className="rounded-md bg-ink text-white dark:bg-blue-600 dark:hover:bg-blue-500 px-2.5 py-1 text-xs font-medium hover:bg-[#1F2937]"
                  >
                    See explanation
                  </button>
                )}
              </div>
            </div>

            {revealedRungs >= 1 && (
              <div className="rounded-md bg-surface/90 border border-line px-3 py-2 text-xs text-ink">
                <span className="font-semibold text-vec-applied">Hint 1 (Visual cue): </span>
                {diagnosis.rung1Visual}
              </div>
            )}
            {revealedRungs >= 2 && (
              <div className="rounded-md bg-surface/90 border border-line px-3 py-2 text-xs text-ink">
                <span className="font-semibold text-vec-net">Hint 2 (Guided question): </span>
                {diagnosis.rung2Question}
              </div>
            )}
            {revealedRungs >= 3 && (
              <div className="rounded-md bg-surface/90 border border-line px-3 py-2 text-xs text-ink flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <span>
                  <span className="font-semibold text-emerald-800 dark:text-emerald-300">Hint 3 (Counterexample): </span>
                  {diagnosis.rung3Prompt}
                </span>
                <button
                  type="button"
                  onClick={() => onExecuteSocraticAction(diagnosis.rung3Action)}
                  className="inline-flex items-center justify-center gap-1 rounded-md bg-emerald-700 text-white px-2.5 py-1 text-xs font-medium hover:bg-emerald-800 shrink-0"
                >
                  <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                  {diagnosis.rung3Action.label}
                </button>
              </div>
            )}
          </div>

          {/* EXPLAIN SYNTHESIS */}
          {stage === 'explain' && (
            <div className="rounded-md bg-surface border border-line px-3 py-2.5 text-xs sm:text-[13px] text-ink leading-relaxed">
              <strong className="font-semibold text-ink">Why it works: </strong>
              {activeChallenge.explainSummary}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
