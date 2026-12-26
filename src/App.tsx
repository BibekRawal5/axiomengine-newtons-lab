import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Eye, EyeOff, Layers, Moon, MoveUpRight, PlayCircle, Sparkles, Square, Sun, Volume2 } from 'lucide-react';
import {
  generateChallengeVariant,
  type ChallengeId,
  type VectorId,
} from './data/challenges';
import { NEWTON_LAWS, type LawId, type LawLesson } from './data/laws';
import { SKIN_LIST, SKINS, type SkinId } from './data/skins';
import {
  createInitialState,
  createInitialTelemetry,
  stepSimulation,
  type PhysicsParams,
  type TelemetryPoint,
} from './physics/engine';
import { buildProblemIR } from './physics/ir';
import {
  diagnoseChallengeSubmission,
  type DiagnosisResult,
  type SocraticAction,
} from './physics/misconceptions';
import { useSimulationLoop } from './hooks/useSimulationLoop';
import { useVoiceGuide } from './hooks/useVoiceGuide';
import { LearnPanel } from './components/LearnPanel';
import { LiveExplainerStrip } from './components/LiveExplainerStrip';
import { SimulationCanvas } from './components/SimulationCanvas';
import { ControlPanel } from './components/ControlPanel';
import { EquationBar } from './components/EquationBar';
import { TelemetryCharts } from './components/TelemetryCharts';
import { ChallengePanel } from './components/ChallengePanel';
import { QuizExplainerCard } from './components/QuizExplainerCard';
import { VoiceGlossaryStrip } from './components/VoiceGlossaryStrip';
import { IrInspectorDrawer } from './components/IrInspectorDrawer';
import { LiveAiModal } from './components/LiveAiModal';

type AppMode = 'learn' | 'sandbox' | 'challenges';

function simulateReferenceTrace(params: PhysicsParams, durationSec = 4.0): TelemetryPoint[] {
  const pts: TelemetryPoint[] = [];
  let s = createInitialState(params);
  pts.push(createInitialTelemetry(s));
  const step = 1 / 30;
  while (s.time < durationSec - 1e-6) {
    s = stepSimulation(s, params, step);
    pts.push(createInitialTelemetry(s));
  }
  return pts;
}

export default function App() {
  const [mode, setMode] = useState<AppMode>('learn');
  const [activeLawId, setActiveLawId] = useState<LawId>('second');
  const [skinId, setSkinId] = useState<SkinId>('warehouse_crate');
  const [params, setParams] = useState<PhysicsParams>(() => ({
    appliedForce: SKINS.warehouse_crate.defaultAppliedForce,
    mass: SKINS.warehouse_crate.defaultMass,
    muStatic: SKINS.warehouse_crate.defaultMuStatic,
    muKinetic: SKINS.warehouse_crate.defaultMuKinetic,
    gravity: SKINS.warehouse_crate.gravity,
  }));

  const [showVectors, setShowVectors] = useState(true);
  const [fbdIsolation, setFbdIsolation] = useState(false);
  const [showThirdLaw, setShowThirdLaw] = useState(false);
  const [liveAiOpen, setLiveAiOpen] = useState(false);
  const [showMathDetails, setShowMathDetails] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false,
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('newtonslab-theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors in private contexts
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#0B1120' : '#F7F6F2');
  }, [isDark]);

  // Challenge POE state
  const [challengeId, setChallengeId] = useState<ChallengeId>('will_it_budge');
  const [challengeSeeds, setChallengeSeeds] = useState<Record<ChallengeId, number>>({
    will_it_budge: 101,
    double_the_mass: 101,
    earth_vs_moon: 101,
  });
  const [completedChallenges, setCompletedChallenges] = useState<ChallengeId[]>([]);
  const [stage, setStage] = useState<'predict' | 'observe' | 'explain'>('predict');
  const [motionChoice, setMotionChoice] = useState<'static' | 'kinetic' | null>(null);
  const [numericInput, setNumericInput] = useState('');
  const [diagnosis, setDiagnosis] = useState<DiagnosisResult | null>(null);
  const [revealedRungs, setRevealedRungs] = useState(0);
  const [predictedAccelLine, setPredictedAccelLine] = useState<number | null>(null);

  const skin = SKINS[skinId];
  const activeChallenge = useMemo(
    () => (mode === 'challenges' ? generateChallengeVariant(challengeId, challengeSeeds[challengeId]) : null),
    [mode, challengeId, challengeSeeds],
  );

  const sim = useSimulationLoop(params);
  const voice = useVoiceGuide();

  const highlightVectors: VectorId[] =
    mode === 'challenges' && stage !== 'predict' && diagnosis && revealedRungs >= 1
      ? diagnosis.highlightVectors
      : [];

  const handlePatchParams = useCallback((patch: Partial<PhysicsParams>) => {
    setParams((prev) => {
      const next = { ...prev, ...patch };
      if (next.muKinetic > next.muStatic) next.muKinetic = next.muStatic;
      return next;
    });
  }, []);

  const isPredictionLocked = mode === 'challenges' && stage === 'predict';

  const handleSwitchSkin = useCallback(
    (nextSkinId: SkinId) => {
      const nextSkin = SKINS[nextSkinId];
      const nextParams: PhysicsParams = {
        ...params,
        gravity: nextSkin.gravity,
        ...(mode !== 'challenges'
          ? {
              muStatic: nextSkin.defaultMuStatic,
              muKinetic: nextSkin.defaultMuKinetic,
              appliedForce: nextSkin.defaultAppliedForce,
            }
          : {}),
      };
      setSkinId(nextSkinId);
      setParams(nextParams);
      sim.reset(nextParams);
    },
    [mode, params, sim],
  );

  // Desktop keyboard shortcuts (ignored when typing inside form fields or modal)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (liveAiOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.code === 'Space' && !isPredictionLocked) {
        e.preventDefault();
        sim.togglePlay();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        sim.reset();
      } else if (e.key === 'ArrowRight' && !isPredictionLocked) {
        e.preventDefault();
        handlePatchParams({ appliedForce: Math.min(250, Math.round((params.appliedForce + 10) / 5) * 5) });
      } else if (e.key === 'ArrowLeft' && !isPredictionLocked) {
        e.preventDefault();
        handlePatchParams({ appliedForce: Math.max(-250, Math.round((params.appliedForce - 10) / 5) * 5) });
      } else if (e.key === '1') {
        handleSwitchSkin('warehouse_crate');
      } else if (e.key === '2') {
        handleSwitchSkin('lunar_rover');
      } else if (e.key === '3') {
        handleSwitchSkin('ice_sled');
      } else if (e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        setIsDark((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [liveAiOpen, isPredictionLocked, sim, params.appliedForce, handlePatchParams, handleSwitchSkin]);

  const handleRunLawDemo = useCallback(
    (lesson: LawLesson) => {
      setActiveLawId(lesson.id);
      setSkinId(lesson.demo.skinId);
      setParams(lesson.demo.params);
      setShowVectors(true);
      setFbdIsolation(lesson.demo.fbdIsolation);
      setShowThirdLaw(lesson.demo.showThirdLaw);
      setPredictedAccelLine(null);

      if (lesson.demo.ghostParams && lesson.demo.ghostLabel) {
        sim.setGhostFromTrace(
          simulateReferenceTrace(lesson.demo.ghostParams, 4.0),
          lesson.demo.ghostLabel,
        );
      } else {
        sim.clearGhostTrace();
      }

      sim.reset(lesson.demo.params, lesson.demo.initialVelocity ?? 0);
      window.setTimeout(() => sim.play(), 60);
    },
    [sim],
  );

  const handleSelectLaw = useCallback(
    (id: LawId) => {
      setActiveLawId(id);
      const lesson = NEWTON_LAWS.find((l) => l.id === id);
      if (!lesson) return;
      setSkinId(lesson.demo.skinId);
      setParams(lesson.demo.params);
      setShowVectors(true);
      setFbdIsolation(lesson.demo.fbdIsolation);
      setShowThirdLaw(lesson.demo.showThirdLaw);
      if (lesson.demo.ghostParams && lesson.demo.ghostLabel) {
        sim.setGhostFromTrace(
          simulateReferenceTrace(lesson.demo.ghostParams, 4.0),
          lesson.demo.ghostLabel,
        );
      } else {
        sim.clearGhostTrace();
      }
      sim.reset(lesson.demo.params, lesson.demo.initialVelocity ?? 0);
    },
    [sim],
  );

  const loadChallenge = useCallback(
    (id: ChallengeId, seed: number) => {
      const variant = generateChallengeVariant(id, seed);
      setChallengeId(id);
      setSkinId(variant.skinId);
      setParams(variant.params);
      setShowVectors(true);
      setStage('predict');
      setMotionChoice(null);
      setNumericInput('');
      setDiagnosis(null);
      setRevealedRungs(0);
      setPredictedAccelLine(null);
      sim.reset(variant.params);

      if (id === 'double_the_mass' && variant.baselineMass) {
        const baselineParams: PhysicsParams = { ...variant.params, mass: variant.baselineMass };
        sim.setGhostFromTrace(
          simulateReferenceTrace(baselineParams, 4.0),
          `Baseline m₁ = ${variant.baselineMass} kg (a₁ = ${variant.baselineAcceleration?.toFixed(2)} m/s²)`,
        );
      } else {
        sim.clearGhostTrace();
      }
    },
    [sim],
  );

  const handleModeChange = (nextMode: AppMode) => {
    setMode(nextMode);
    if (nextMode === 'challenges') {
      loadChallenge(challengeId, challengeSeeds[challengeId]);
    } else if (nextMode === 'learn') {
      handleSelectLaw(activeLawId);
    } else {
      setDiagnosis(null);
      setRevealedRungs(0);
      setPredictedAccelLine(null);
      sim.clearGhostTrace();
      const s = SKINS[skinId];
      const fresh: PhysicsParams = {
        appliedForce: s.defaultAppliedForce,
        mass: s.defaultMass,
        muStatic: s.defaultMuStatic,
        muKinetic: s.defaultMuKinetic,
        gravity: s.gravity,
      };
      setParams(fresh);
      sim.reset(fresh);
    }
  };

  const handleNewVariant = () => {
    const nextSeed = challengeSeeds[challengeId] + 37;
    setChallengeSeeds((prev) => ({ ...prev, [challengeId]: nextSeed }));
    loadChallenge(challengeId, nextSeed);
  };

  const handleSubmitPrediction = () => {
    if (!activeChallenge) return;
    const numericVal = Number(numericInput);
    if (!Number.isFinite(numericVal)) return;

    const result = diagnoseChallengeSubmission(
      activeChallenge,
      numericVal,
      motionChoice ?? undefined,
    );
    setDiagnosis(result);
    setStage('observe');
    setRevealedRungs(result.isCorrect ? 1 : 2);
    if (result.isCorrect && !completedChallenges.includes(activeChallenge.id)) {
      setCompletedChallenges((prev) => [...prev, activeChallenge.id]);
    }

    if (activeChallenge.id === 'double_the_mass' || activeChallenge.id === 'will_it_budge') {
      setPredictedAccelLine(numericVal);
    } else {
      setPredictedAccelLine(null);
    }

    setShowVectors(true);
    setShowMathDetails(true);
    sim.reset(activeChallenge.params);
    window.setTimeout(() => sim.play(), 80);
  };

  const handleSocraticAction = (action: SocraticAction) => {
    if (action.type === 'toggle_fbd') {
      setShowVectors(true);
      setFbdIsolation((v) => !v);
    } else if (action.type === 'switch_skin' && action.skinId) {
      const nextSkin = SKINS[action.skinId];
      setSkinId(action.skinId);
      const nextParams: PhysicsParams = {
        ...params,
        gravity: nextSkin.gravity,
        muStatic: nextSkin.defaultMuStatic,
        muKinetic: nextSkin.defaultMuKinetic,
      };
      sim.saveGhostTrace(`${skin.shortName} run`);
      setParams(nextParams);
      sim.reset(nextParams);
      window.setTimeout(() => sim.play(), 60);
    } else if (action.type === 'set_force' && action.force !== undefined) {
      const nextParams: PhysicsParams = { ...params, appliedForce: action.force };
      sim.saveGhostTrace(`Before (${params.appliedForce.toFixed(0)} N)`);
      setParams(nextParams);
      sim.reset(nextParams);
      window.setTimeout(() => sim.play(), 60);
    }
  };

  const ir = useMemo(
    () => buildProblemIR(params, skin, sim.state, activeChallenge, challengeSeeds[challengeId]),
    [params, skin, sim.state, activeChallenge, challengeSeeds, challengeId],
  );

  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* Clean Editorial Header */}
      <header className="border-b border-line bg-surface/95 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-baseline gap-2.5">
            <h1 className="font-serif text-[22px] sm:text-[26px] font-medium tracking-tight text-ink leading-none">
              Newton’s Lab
            </h1>
            <span className="hidden md:inline text-xs text-ink-subtle">
              Interactive motion studio
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <nav
              aria-label="Workspace mode"
              className="inline-flex rounded-lg border border-line bg-surface-muted p-0.5"
            >
              {(
                [
                  { id: 'learn' as const, label: 'Learn' },
                  { id: 'sandbox' as const, label: 'Sandbox' },
                ]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleModeChange(tab.id)}
                  className={`rounded-md px-2.5 sm:px-3 py-1.5 min-h-[34px] text-xs font-medium ${
                    mode === tab.id
                      ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                      : 'text-ink-muted hover:text-ink hover:bg-surface/60'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleModeChange('challenges')}
                className={`rounded-md px-2.5 sm:px-3 py-1.5 min-h-[34px] text-xs font-medium inline-flex items-center gap-1.5 ${
                  mode === 'challenges'
                    ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                    : 'text-ink-muted hover:text-ink hover:bg-surface/60'
                }`}
              >
                <span>Quiz</span>
                <span className="rounded-full bg-indigo-50 dark:bg-indigo-950/65 text-vec-net px-1.5 py-0 font-mono text-[10.5px] tabular-nums">
                  {completedChallenges.length}/3
                </span>
              </button>
            </nav>

            <div
              role="group"
              aria-label="Choose world scenario"
              className="inline-flex rounded-lg border border-line bg-surface-muted p-0.5"
            >
              {SKIN_LIST.map((s) => {
                const active = skinId === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSwitchSkin(s.id)}
                    aria-pressed={active}
                    className={`rounded-md px-2.5 py-1.5 min-h-[34px] text-xs font-medium ${
                      active
                        ? 'bg-ink text-white dark:bg-blue-600 dark:text-white shadow-sm'
                        : 'text-ink-muted hover:text-ink hover:bg-surface/60'
                    }`}
                  >
                    {s.shortName}
                  </button>
                );
              })}
            </div>

            <a
              href="./demo.html"
              className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-2.5 py-1.5 min-h-[36px] text-xs font-medium text-ink hover:bg-surface-subtle hover:border-ink-subtle"
              title="Watch the 90-second annotated walkthrough video"
            >
              <PlayCircle className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              <span className="hidden sm:inline">90s demo</span>
            </a>

            <button
              type="button"
              onClick={() => setLiveAiOpen(true)}
              aria-label="Open optional Live AI Tutor"
              className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-2.5 py-1.5 min-h-[36px] text-xs font-medium text-ink hover:bg-surface-subtle hover:border-ink-subtle"
            >
              <Sparkles className="w-3.5 h-3.5 text-vec-applied" aria-hidden="true" />
              <span className="hidden lg:inline">AI tutor</span>
            </button>

            <button
              type="button"
              onClick={() => setIsDark((v) => !v)}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-pressed={isDark}
              title={isDark ? 'Light mode (D)' : 'Dark mode (D)'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-2.5 py-1.5 min-h-[36px] text-xs font-medium text-ink hover:bg-surface-subtle hover:border-ink-subtle"
            >
              {isDark ? (
                <Sun className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1360px] mx-auto px-4 sm:px-6 py-3.5 space-y-3.5">
        {mode === 'learn' && (
          <LearnPanel
            activeLawId={activeLawId}
            playingId={voice.playingId}
            onSelectLaw={handleSelectLaw}
            onRunDemo={handleRunLawDemo}
            onGoToChallenges={() => handleModeChange('challenges')}
            onToggleVoice={voice.toggle}
          />
        )}

        {mode === 'sandbox' && (
          <div className="rounded-xl border border-line bg-surface px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
            <p className="text-xs sm:text-[13px] text-ink">
              <strong className="font-semibold">Experiment freely!</strong>{' '}
              <span className="text-ink-muted">
                Slide the <strong className="text-ink font-medium">Push force</strong> or <strong className="text-ink font-medium">Object mass</strong> bar, switch worlds, and hit <strong className="text-ink font-medium">Run motion</strong> to see what happens.
              </span>
            </p>
            <button
              type="button"
              onClick={() => voice.toggle('sandbox-guide')}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 min-h-[34px] text-xs font-medium shrink-0 transition-colors ${
                voice.playingId === 'sandbox-guide'
                  ? 'border-red-300 bg-red-600 text-white hover:bg-red-700'
                  : 'border-line-strong bg-surface-subtle text-ink hover:bg-surface-muted'
              }`}
            >
              {voice.playingId === 'sandbox-guide' ? (
                <>
                  <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                  <span>Stop guide</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-vec-applied" aria-hidden="true" />
                  <span>Voice guide</span>
                </>
              )}
            </button>
          </div>
        )}

        {mode === 'challenges' && activeChallenge && (
          <ChallengePanel
            activeChallenge={activeChallenge}
            completedIds={completedChallenges}
            stage={stage}
            motionChoice={motionChoice}
            numericInput={numericInput}
            diagnosis={diagnosis}
            revealedRungs={revealedRungs}
            onSelectChallenge={(id) => loadChallenge(id, challengeSeeds[id])}
            onNewVariant={handleNewVariant}
            onChangeMotionChoice={setMotionChoice}
            onChangeNumericInput={setNumericInput}
            onSubmitPrediction={handleSubmitPrediction}
            onAdvanceStage={setStage}
            onRevealNextRung={() => setRevealedRungs((r) => Math.min(3, r + 1))}
            onExecuteSocraticAction={handleSocraticAction}
          />
        )}

        {/* Primary Stage + Simplified Controls */}
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_316px] gap-4 items-stretch">
          <div className="flex flex-col gap-2.5 min-w-0">
            <SimulationCanvas
              skin={skin}
              params={params}
              state={sim.state}
              showVectors={showVectors}
              fbdIsolation={fbdIsolation}
              showThirdLaw={showThirdLaw}
              highlightVectors={highlightVectors}
              isRunning={sim.isRunning}
              isDark={isDark}
              lockedForPrediction={mode === 'challenges' && stage === 'predict'}
              onDragForce={(f) => handlePatchParams({ appliedForce: f })}
            />

            {/* Crisp Scene View Toolbar right beneath the canvas */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowVectors((v) => !v)}
                  aria-pressed={showVectors}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    showVectors
                      ? 'bg-surface text-ink border-line-strong shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                      : 'bg-surface-muted text-ink-muted border-line hover:text-ink'
                  }`}
                >
                  {showVectors ? (
                    <MoveUpRight className="w-3.5 h-3.5 text-vec-applied" aria-hidden="true" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  Force arrows
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowVectors(true);
                    setFbdIsolation((v) => !v);
                  }}
                  aria-pressed={fbdIsolation}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    fbdIsolation
                      ? 'bg-ink text-white border-ink dark:bg-blue-600 dark:text-white dark:border-blue-500'
                      : 'bg-surface text-ink-muted border-line hover:text-ink'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  Pure FBD view
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowVectors(true);
                    setShowThirdLaw((v) => !v);
                  }}
                  aria-pressed={showThirdLaw}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    showThirdLaw
                      ? 'bg-slate-800 text-white border-slate-800 dark:bg-blue-600 dark:text-white dark:border-blue-500'
                      : 'bg-surface text-ink-muted border-line hover:text-ink'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                  3rd Law pairs
                </button>
              </div>
              <span className="text-[11px] text-ink-subtle hidden sm:inline">
                Arrows sit outside the {skin.objectName} for clear viewing
              </span>
            </div>

            <LiveExplainerStrip params={params} state={sim.state} skin={skin} />
          </div>

          <ControlPanel
            skin={skin}
            params={params}
            state={sim.state}
            isRunning={sim.isRunning}
            lockedForPrediction={mode === 'challenges' && stage === 'predict'}
            hasGhost={sim.ghostTrace !== null}
            onChangeParams={handlePatchParams}
            onTogglePlay={sim.togglePlay}
            onStep={() => sim.stepForward(0.1)}
            onReset={() => sim.reset()}
            onSaveGhost={() =>
              sim.saveGhostTrace(`${skin.shortName} · m=${params.mass} kg, F=${params.appliedForce} N`)
            }
            onClearGhost={sim.clearGhostTrace}
          />
        </div>

        {/* Friendly Simple Quiz Explanation placed right below the stage so kids can experiment while listening */}
        {mode === 'challenges' && activeChallenge && stage !== 'predict' && diagnosis && (
          <QuizExplainerCard
            challenge={activeChallenge}
            playingId={voice.playingId}
            onToggleVoice={voice.toggle}
          />
        )}

        {/* Simple Interactive Physics Word Guide with Voice Explanations */}
        <VoiceGlossaryStrip
          playingId={voice.playingId}
          onToggleVoice={voice.toggle}
          onStopVoice={voice.stop}
        />

        {/* Collapsible Math Equations & Motion Graphs */}
        <section className="space-y-3">
          <button
            type="button"
            onClick={() => setShowMathDetails((v) => !v)}
            aria-expanded={showMathDetails}
            className="w-full rounded-xl border border-line bg-surface px-4 py-2.5 flex items-center justify-between text-left hover:bg-surface-subtle transition-colors"
          >
            <span className="text-sm font-medium text-ink">
              Equations &amp; live motion graphs <span className="text-xs font-normal text-ink-subtle ml-1">(for deeper inspection)</span>
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted shrink-0">
              {showMathDetails ? 'Hide' : 'Show'}
              {showMathDetails ? (
                <ChevronUp className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              )}
            </span>
          </button>

          {showMathDetails && (
            <div className="space-y-3">
              <EquationBar params={params} state={sim.state} />
              <TelemetryCharts
                history={sim.history}
                ghostTrace={sim.ghostTrace}
                ghostLabel={sim.ghostLabel}
                breakawayTime={sim.state.breakawayTime}
                isDark={isDark}
                predictedAccel={predictedAccelLine}
                predictedAccelLabel={
                  predictedAccelLine !== null ? `Predicted: ${predictedAccelLine.toFixed(2)} m/s²` : undefined
                }
              />
            </div>
          )}
        </section>

        <IrInspectorDrawer ir={ir} />
      </main>

      <footer className="max-w-[1360px] mx-auto px-4 sm:px-6 py-5 text-xs text-ink-subtle flex flex-wrap items-center justify-between gap-2">
        <span>
          Interactive proof of concept for <strong className="text-ink-muted">AxiomEngine</strong> - turning static engineering Math &amp; Physics problems into visual, guided labs.
        </span>
        <span className="font-mono text-[11px]">
          <span className="hidden md:inline">Space: Play/Pause · R: Reset · ←/→: Push · 1–3: World · D: Theme · </span>
          Touch &amp; keyboard friendly
        </span>
      </footer>

      <LiveAiModal open={liveAiOpen} onClose={() => setLiveAiOpen(false)} ir={ir} />
    </div>
  );
}
