import type { PhysicsParams, SimulationState } from '../physics/engine';

interface EquationBarProps {
  params: PhysicsParams;
  state: SimulationState;
}

export function EquationBar({ params, state }: EquationBarProps) {
  const fApp = params.appliedForce;
  const fFric = state.frictionForce;
  const fNet = state.netForce;
  const accel = state.acceleration;

  const regimeMeta =
    state.regime === 'static'
      ? {
          label: 'Static equilibrium',
          detail: `|F_app| ≤ ${state.staticMaxFriction.toFixed(1)} N`,
          badgeClass: 'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800/70',
        }
      : state.regime === 'cruising'
        ? {
            label: 'Constant velocity',
            detail: 'ΣF ≈ 0 (1st Law)',
            badgeClass: 'bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800/70',
          }
        : {
            label: 'Kinetic sliding',
            detail: `fₖ = μₖ·N = ${state.kineticFrictionMag.toFixed(1)} N`,
            badgeClass: 'bg-blue-50 text-blue-900 border-blue-200 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-800/70',
          };

  const signStr = fFric >= 0 ? '+' : '−';

  return (
    <section
      aria-label="Live Newton's second law equation"
      className="rounded-lg border border-line bg-surface px-3.5 py-2.5 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between"
    >
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 font-mono text-[12.5px] sm:text-[13px] tabular-nums text-ink">
        <span className="text-ink-subtle font-sans text-[11.5px] font-medium mr-1">
          ΣF<sub>x</sub>:
        </span>
        <span className="font-semibold text-vec-net">
          F<sub>net</sub>
        </span>
        <span className="text-ink-subtle">=</span>
        <span className="text-vec-applied font-medium">
          {fApp.toFixed(1)}
        </span>
        <span className="text-ink-subtle">{signStr}</span>
        <span className="text-vec-friction font-medium">
          {Math.abs(fFric).toFixed(1)}
        </span>
        <span className="text-ink-subtle">=</span>
        <span className="font-semibold text-vec-net">
          {fNet.toFixed(1)} N
        </span>
        <span className="text-ink-subtle mx-0.5">→</span>
        <span className="text-ink-muted">
          a = {fNet.toFixed(1)}/{params.mass.toFixed(0)} =
        </span>
        <span className="rounded bg-indigo-50 dark:bg-indigo-950/60 px-1.5 py-0.5 font-semibold text-vec-net whitespace-nowrap">
          {accel.toFixed(2)} m/s²
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 text-[11.5px] tabular-nums shrink-0">
        <span className="font-mono text-ink-muted whitespace-nowrap">
          <span className="text-vec-normal font-medium">N</span>=<span className="text-vec-weight font-medium">W</span>={state.normalForce.toFixed(0)} N
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-medium whitespace-nowrap ${regimeMeta.badgeClass}`}
        >
          <span>{regimeMeta.label}</span>
          <span className="font-mono text-[10.5px] opacity-80 hidden sm:inline">
            {regimeMeta.detail}
          </span>
        </span>
      </div>
    </section>
  );
}
