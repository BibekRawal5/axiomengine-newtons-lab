import { useState } from 'react';
import {
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  StepForward,
  Trash2,
} from 'lucide-react';
import type { SkinConfig } from '../data/skins';
import type { PhysicsParams, SimulationState } from '../physics/engine';

interface ControlPanelProps {
  skin: SkinConfig;
  params: PhysicsParams;
  state: SimulationState;
  isRunning: boolean;
  lockedForPrediction: boolean;
  hasGhost: boolean;
  onChangeParams: (patch: Partial<PhysicsParams>) => void;
  onTogglePlay: () => void;
  onStep: () => void;
  onReset: () => void;
  onSaveGhost: () => void;
  onClearGhost: () => void;
}

export function ControlPanel({
  skin,
  params,
  state,
  isRunning,
  lockedForPrediction,
  hasGhost,
  onChangeParams,
  onTogglePlay,
  onStep,
  onReset,
  onSaveGhost,
  onClearGhost,
}: ControlPanelProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const fMin = -250;
  const fMax = 250;
  const fSMax = state.staticMaxFriction;
  const posNotchPct = Math.min(100, Math.max(0, ((fSMax - fMin) / (fMax - fMin)) * 100));
  const negNotchPct = Math.min(100, Math.max(0, ((-fSMax - fMin) / (fMax - fMin)) * 100));

  const worldName = skin.id === 'lunar_rover' ? 'the Moon' : 'Earth';
  const weightN = params.mass * params.gravity;

  const presets = [
    {
      label: 'Just below grip',
      patch: { appliedForce: Math.round(Math.max(10, Math.min(240, fSMax * 0.8)) / 5) * 5 },
    },
    {
      label: 'Break free',
      patch: { appliedForce: Math.round(Math.max(30, Math.min(250, fSMax + 35)) / 5) * 5 },
    },
    {
      label: 'Coast (0 N)',
      patch: { appliedForce: 0 },
    },
    {
      label: 'Heavy 45 kg',
      patch: { mass: 45 },
    },
  ];

  return (
    <aside className="rounded-xl border border-line bg-surface p-4 flex flex-col gap-4 h-full">
      <div className="flex items-center justify-between border-b border-line pb-2.5">
        <div>
          <h2 className="font-serif text-lg font-medium text-ink leading-none">
            Try changing
          </h2>
          <p className="text-[11px] text-ink-subtle mt-1">
            Or drag the ↔ handle directly on the scene
          </p>
        </div>
        {lockedForPrediction && (
          <span className="rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/70 px-2 py-0.5 text-[11px] font-medium text-amber-900 dark:text-amber-200">
            Locked
          </span>
        )}
      </div>

      {/* Primary Controls */}
      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <label htmlFor="slider-force" className="font-semibold text-ink flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-vec-applied inline-block" />
              <span>{skin.id === 'lunar_rover' ? 'Thruster push' : 'Push force'}</span>
            </label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={lockedForPrediction}
                onClick={() => onChangeParams({ appliedForce: Math.max(fMin, params.appliedForce - 10) })}
                aria-label="Decrease push force by 10 Newtons"
                className="w-6 h-6 inline-flex items-center justify-center rounded border border-line bg-surface-subtle text-xs font-mono font-bold text-ink hover:bg-surface-muted hover:border-line-strong disabled:opacity-40"
              >
                −
              </button>
              <span className="font-mono font-semibold text-vec-applied tabular-nums text-[12.5px] min-w-[64px] text-center">
                {params.appliedForce > 0 ? '→ ' : params.appliedForce < 0 ? '← ' : ''}
                {Math.abs(params.appliedForce).toFixed(0)} N
              </span>
              <button
                type="button"
                disabled={lockedForPrediction}
                onClick={() => onChangeParams({ appliedForce: Math.min(fMax, params.appliedForce + 10) })}
                aria-label="Increase push force by 10 Newtons"
                className="w-6 h-6 inline-flex items-center justify-center rounded border border-line bg-surface-subtle text-xs font-mono font-bold text-ink hover:bg-surface-muted hover:border-line-strong disabled:opacity-40"
              >
                +
              </button>
            </div>
          </div>
          <div className="relative flex items-center py-1.5">
            {fSMax <= fMax && (
              <>
                <span
                  aria-hidden="true"
                  title={`Breakaway threshold +${fSMax.toFixed(1)} N`}
                  className="pointer-events-none absolute top-1/2 -translate-y-1/2 w-[2.5px] h-4 bg-vec-friction rounded-full z-0"
                  style={{ left: `${posNotchPct}%` }}
                />
                <span
                  aria-hidden="true"
                  title={`Breakaway threshold -${fSMax.toFixed(1)} N`}
                  className="pointer-events-none absolute top-1/2 -translate-y-1/2 w-[2.5px] h-4 bg-vec-friction rounded-full z-0"
                  style={{ left: `${negNotchPct}%` }}
                />
              </>
            )}
            <input
              id="slider-force"
              type="range"
              min={fMin}
              max={fMax}
              step={5}
              disabled={lockedForPrediction}
              value={params.appliedForce}
              onChange={(e) => onChangeParams({ appliedForce: Number(e.target.value) })}
              className="lab-slider relative z-10"
              style={{ ['--slider-accent' as string]: 'var(--color-vec-applied)' }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-ink-subtle mt-1.5 tabular-nums">
            <span>← Left</span>
            <span className="text-red-700 dark:text-red-400 font-medium">
              Grip notch: {fSMax.toFixed(0)} N
            </span>
            <span>Right →</span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <label htmlFor="slider-mass" className="font-semibold text-ink">
              Object mass
            </label>
            <span className="font-mono font-semibold text-ink tabular-nums text-[13px]">
              {params.mass.toFixed(0)} kg
            </span>
          </div>
          <input
            id="slider-mass"
            type="range"
            min={5}
            max={50}
            step={1}
            disabled={lockedForPrediction}
            value={params.mass}
            onChange={(e) => onChangeParams({ mass: Number(e.target.value) })}
            className="lab-slider"
            style={{ ['--slider-accent' as string]: 'var(--color-ink)' }}
          />
          <div className="flex justify-between text-[11px] text-ink-subtle mt-1.5 tabular-nums">
            <span>5 kg</span>
            <span className="text-amber-800 dark:text-amber-400 font-medium">
              Weighs {weightN.toFixed(0)} N on {worldName}
            </span>
            <span>50 kg</span>
          </div>
        </div>
      </div>

      {/* Primary Play / Step / Reset Transport */}
      <div className="pt-2 border-t border-line grid grid-cols-[1fr_auto_auto] gap-2">
        <button
          type="button"
          disabled={lockedForPrediction}
          onClick={onTogglePlay}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-ink text-white px-3 py-2.5 text-sm font-medium hover:bg-[#1F2937] dark:bg-blue-600 dark:text-white dark:hover:bg-blue-500 disabled:opacity-45 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vec-applied focus-visible:ring-offset-1"
        >
          {isRunning ? (
            <>
              <Pause className="w-4 h-4" aria-hidden="true" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>{state.time > 0 ? 'Resume' : 'Run motion'}</span>
            </>
          )}
          <kbd className="hidden xl:inline-block ml-1 rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white/85">
            Space
          </kbd>
        </button>
        <button
          type="button"
          disabled={lockedForPrediction}
          onClick={onStep}
          title="Step forward 0.1 s"
          aria-label="Step forward 0.1 seconds"
          className="inline-flex items-center justify-center rounded-lg border border-line-strong bg-surface px-2.5 py-2 text-ink hover:bg-surface-muted disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <StepForward className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onReset}
          title="Reset simulation"
          aria-label="Reset simulation"
          className="inline-flex items-center justify-center rounded-lg border border-line-strong bg-surface px-2.5 py-2 text-ink hover:bg-surface-muted"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Collapsible Surface Grip & Presets */}
      <div className="pt-2 border-t border-line mt-auto">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          aria-expanded={showAdvanced}
          className="w-full flex items-center justify-between gap-2 text-left text-xs font-medium text-ink-muted hover:text-ink py-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vec-applied"
        >
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            Surface grip &amp; presets (μₛ, μₖ)
          </span>
          {showAdvanced ? (
            <ChevronUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
        </button>

        {showAdvanced && (
          <div className="mt-2.5 space-y-3 rounded-lg bg-surface-subtle border border-line p-3">
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <label htmlFor="slider-mus" className="font-medium text-ink flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-vec-friction inline-block" />
                  Starting grip (μₛ)
                </label>
                <span className="font-mono font-semibold text-vec-friction tabular-nums">
                  {params.muStatic.toFixed(2)}
                </span>
              </div>
              <input
                id="slider-mus"
                type="range"
                min={0}
                max={1.0}
                step={0.01}
                disabled={lockedForPrediction}
                value={params.muStatic}
                onChange={(e) => {
                  const nextS = Number(e.target.value);
                  onChangeParams({
                    muStatic: nextS,
                    muKinetic: Math.min(params.muKinetic, nextS),
                  });
                }}
                className="lab-slider"
                style={{ ['--slider-accent' as string]: '#DC2626' }}
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <label htmlFor="slider-muk" className="font-medium text-ink">
                  Sliding drag (μₖ ≤ μₛ)
                </label>
                <span className="font-mono font-semibold text-ink tabular-nums">
                  {params.muKinetic.toFixed(2)}
                </span>
              </div>
              <input
                id="slider-muk"
                type="range"
                min={0}
                max={Math.max(0, params.muStatic)}
                step={0.01}
                disabled={lockedForPrediction}
                value={Math.min(params.muKinetic, params.muStatic)}
                onChange={(e) => onChangeParams({ muKinetic: Number(e.target.value) })}
                className="lab-slider"
                style={{ ['--slider-accent' as string]: '#991B1B' }}
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                disabled={state.time <= 0.05}
                onClick={onSaveGhost}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md border border-line-strong bg-surface px-2 py-1.5 text-[11.5px] font-medium text-ink-muted hover:text-ink disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
                Save compare curve
              </button>
              {hasGhost && (
                <button
                  type="button"
                  onClick={onClearGhost}
                  title="Clear compare curve"
                  aria-label="Clear compare curve"
                  className="inline-flex items-center justify-center rounded-md border border-line-strong bg-surface px-2 py-1.5 text-ink-muted hover:text-red-700 dark:hover:text-red-400"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {!lockedForPrediction && (
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                {presets.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onChangeParams(preset.patch)}
                    className="rounded-md border border-line bg-surface px-2 py-1 text-[11px] font-medium text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors text-center"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
