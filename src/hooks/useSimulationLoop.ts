import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MAX_FRAME_DT,
  createInitialState,
  createInitialTelemetry,
  stepSimulation,
  type PhysicsParams,
  type SimulationState,
  type TelemetryPoint,
} from '../physics/engine';

const SAMPLE_INTERVAL = 1 / 30;
const MAX_HISTORY_SECONDS = 12;

export interface SimulationController {
  state: SimulationState;
  history: TelemetryPoint[];
  ghostTrace: TelemetryPoint[] | null;
  ghostLabel: string | null;
  isRunning: boolean;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  stepForward: (seconds?: number) => void;
  reset: (overrideParams?: PhysicsParams, initialVelocity?: number) => void;
  saveGhostTrace: (label?: string) => void;
  clearGhostTrace: () => void;
  setGhostFromTrace: (trace: TelemetryPoint[], label: string) => void;
}

export function useSimulationLoop(params: PhysicsParams): SimulationController {
  const paramsRef = useRef<PhysicsParams>(params);
  paramsRef.current = params;

  const stateRef = useRef<SimulationState>(createInitialState(params));
  const historyRef = useRef<TelemetryPoint[]>([createInitialTelemetry(stateRef.current)]);
  const lastSampleTimeRef = useRef<number>(0);

  const [state, setState] = useState<SimulationState>(stateRef.current);
  const [history, setHistory] = useState<TelemetryPoint[]>(historyRef.current);
  const [ghostTrace, setGhostTrace] = useState<TelemetryPoint[] | null>(null);
  const [ghostLabel, setGhostLabel] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState<boolean>(false);

  // When paused, immediately reflect live slider parameter changes in static/current force snapshot.
  useEffect(() => {
    if (!isRunning) {
      const refreshed = stepSimulation(stateRef.current, params, 0);
      stateRef.current = refreshed;
      setState(refreshed);
      if (historyRef.current.length === 1 && refreshed.time === 0) {
        const pt = createInitialTelemetry(refreshed);
        historyRef.current = [pt];
        setHistory([pt]);
      }
    }
  }, [params, isRunning]);

  const appendSample = useCallback((next: SimulationState, force = false) => {
    if (!force && next.time - lastSampleTimeRef.current < SAMPLE_INTERVAL - 1e-6) {
      return;
    }
    lastSampleTimeRef.current = next.time;
    const nextPt = createInitialTelemetry(next);
    const trimmed = historyRef.current
      .filter((pt) => next.time - pt.t <= MAX_HISTORY_SECONDS)
      .concat(nextPt);
    historyRef.current = trimmed;
    setHistory(trimmed);
  }, []);

  useEffect(() => {
    if (!isRunning) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, MAX_FRAME_DT);
      lastTs = now;
      if (dt > 0) {
        const next = stepSimulation(stateRef.current, paramsRef.current, dt);
        stateRef.current = next;
        setState(next);
        appendSample(next);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isRunning, appendSample]);

  const play = useCallback(() => setIsRunning(true), []);
  const pause = useCallback(() => setIsRunning(false), []);
  const togglePlay = useCallback(() => setIsRunning((prev) => !prev), []);

  const stepForward = useCallback(
    (seconds = 0.1) => {
      setIsRunning(false);
      let next = stateRef.current;
      const chunk = 0.025;
      let left = seconds;
      while (left > 1e-6) {
        const h = Math.min(chunk, left);
        next = stepSimulation(next, paramsRef.current, h);
        left -= h;
        appendSample(next, true);
      }
      stateRef.current = next;
      setState(next);
    },
    [appendSample],
  );

  const reset = useCallback((overrideParams?: PhysicsParams, initialVelocity = 0) => {
    setIsRunning(false);
    const p = overrideParams ?? paramsRef.current;
    const fresh = createInitialState(p, initialVelocity);
    stateRef.current = fresh;
    lastSampleTimeRef.current = 0;
    const pt = createInitialTelemetry(fresh);
    historyRef.current = [pt];
    setState(fresh);
    setHistory([pt]);
  }, []);

  const saveGhostTrace = useCallback((label = 'Previous run') => {
    if (historyRef.current.length > 1) {
      setGhostTrace([...historyRef.current]);
      setGhostLabel(label);
    }
  }, []);

  const clearGhostTrace = useCallback(() => {
    setGhostTrace(null);
    setGhostLabel(null);
  }, []);

  const setGhostFromTrace = useCallback((trace: TelemetryPoint[], label: string) => {
    setGhostTrace(trace);
    setGhostLabel(label);
  }, []);

  return {
    state,
    history,
    ghostTrace,
    ghostLabel,
    isRunning,
    play,
    pause,
    togglePlay,
    stepForward,
    reset,
    saveGhostTrace,
    clearGhostTrace,
    setGhostFromTrace,
  };
}
