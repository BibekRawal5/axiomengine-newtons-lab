import { narrateLivePhysics } from '../data/laws';
import type { SkinConfig } from '../data/skins';
import type { PhysicsParams, SimulationState } from '../physics/engine';

interface LiveExplainerStripProps {
  params: PhysicsParams;
  state: SimulationState;
  skin: SkinConfig;
}

export function LiveExplainerStrip({ params, state, skin }: LiveExplainerStripProps) {
  const narration = narrateLivePhysics(params, state, skin);
  const fPush = Math.abs(params.appliedForce);
  const fGrip = Math.abs(state.frictionForce);
  const fBreak = state.staticMaxFriction;
  const maxBar = Math.max(fPush, fGrip, fBreak, 80) * 1.15;

  const pushPct = Math.min(100, (fPush / maxBar) * 100);
  const gripPct = Math.min(100, (fGrip / maxBar) * 100);
  const breakPct = Math.min(99, (fBreak / maxBar) * 100);

  const toneAccent: Record<typeof narration.tone, string> = {
    idle: 'border-l-slate-400',
    holding: 'border-l-amber-600',
    accelerating: 'border-l-blue-600',
    coasting: 'border-l-emerald-600',
    braking: 'border-l-red-600',
  };

  const badgeTone: Record<typeof narration.tone, string> = {
    idle: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
    holding: 'bg-amber-50 text-amber-900 dark:bg-amber-950/65 dark:text-amber-200',
    accelerating: 'bg-blue-50 text-blue-900 dark:bg-blue-950/65 dark:text-blue-200',
    coasting: 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/65 dark:text-emerald-200',
    braking: 'bg-red-50 text-red-900 dark:bg-red-950/65 dark:text-red-200',
  };

  return (
    <section
      aria-label="Plain-English explanation and force balance meter"
      aria-live="polite"
      className={`rounded-xl border border-line border-l-4 ${toneAccent[narration.tone]} bg-surface p-3.5 sm:px-4 sm:py-3.5 grid grid-cols-1 lg:grid-cols-[1.35fr_0.95fr] gap-3.5 lg:gap-6 items-center`}
    >
      {/* Plain-English Live Narrator */}
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badgeTone[narration.tone]}`}>
            Right now
          </span>
          <h3 className="text-sm font-semibold text-ink">
            {narration.headline}
          </h3>
        </div>
        <p className="text-[12.5px] sm:text-[13px] text-ink-muted leading-relaxed">
          {narration.body}
        </p>
      </div>

      {/* Intuitive Push vs. Grip Tug-of-War Meter */}
      <div className="space-y-2 border-t lg:border-t-0 lg:border-l border-line pt-2.5 lg:pt-0 lg:pl-5">
        <div className="flex items-center justify-between text-[11.5px]">
          <span className="font-semibold text-ink">Push vs. surface grip</span>
          <span className="text-ink-subtle font-mono text-[10.5px] tabular-nums">
            Breakaway at {fBreak.toFixed(0)} N
          </span>
        </div>

        {/* Push Bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] tabular-nums">
            <span className="text-vec-applied font-medium">Your push</span>
            <span className="font-mono font-semibold text-vec-applied">{fPush.toFixed(0)} N</span>
          </div>
          <div className="relative h-2.5 rounded-full bg-track overflow-visible">
            <div
              className="h-full rounded-full bg-vec-applied transition-all duration-150"
              style={{ width: `${pushPct}%` }}
            />
            {fBreak > 0.5 && (
              <span
                aria-hidden="true"
                title={`Static breakaway threshold: ${fBreak.toFixed(1)} N`}
                className="absolute -top-1 bottom-[-4px] w-[2px] bg-red-600 rounded-full"
                style={{ left: `${breakPct}%` }}
              />
            )}
          </div>
        </div>

        {/* Friction Grip Bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] tabular-nums">
            <span className="text-vec-friction font-medium">
              {state.regime === 'static' ? 'Static grip holding back' : 'Sliding friction resisting'}
            </span>
            <span className="font-mono font-semibold text-vec-friction">{fGrip.toFixed(1)} N</span>
          </div>
          <div className="relative h-2.5 rounded-full bg-track overflow-hidden">
            <div
              className="h-full rounded-full bg-vec-friction transition-all duration-150"
              style={{ width: `${gripPct}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
