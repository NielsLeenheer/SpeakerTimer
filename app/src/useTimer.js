import { useState, useEffect, useCallback, useRef } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { getStage } from './colors';

const STORAGE_KEY = 'speaker_timer_v1';
const WAKE_TAG = 'speaker-timer';
const THRESHOLDS = { yellow: 0.5, orange: 0.2, red: 0.1 };

async function loadPersistedState() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function persistState(state) {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

export function useTimer() {
  const [phase, setPhase] = useState('setup');
  const [totalMs, setTotalMsState] = useState(15 * 60_000);
  const [segments, setSegmentsState] = useState([]);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [loaded, setLoaded] = useState(false);

  // Refs for use in stable callbacks (avoid stale closures)
  const phaseRef = useRef('setup');
  const startTimestampRef = useRef(null);
  const accRef = useRef(0);
  const totalMsRef = useRef(15 * 60_000);
  const segmentsRef = useRef([]);
  const persistTimer = useRef(null);

  // Keep refs in sync with state
  useEffect(() => { totalMsRef.current = totalMs; }, [totalMs]);
  useEffect(() => { segmentsRef.current = segments; }, [segments]);

  const computeElapsed = useCallback(
    () =>
      startTimestampRef.current
        ? accRef.current + (Date.now() - startTimestampRef.current)
        : accRef.current,
    []
  );

  const schedulePersist = useCallback(() => {
    clearTimeout(persistTimer.current);
    persistTimer.current = setTimeout(() => {
      persistState({
        phase: phaseRef.current,
        totalMs: totalMsRef.current,
        segments: segmentsRef.current,
        accumulatedMs: accRef.current,
        startTimestamp: startTimestampRef.current,
      });
    }, 200);
  }, []);

  // ── Restore from AsyncStorage on mount ──────────────────────
  useEffect(() => {
    loadPersistedState().then((saved) => {
      if (saved) {
        const tm = saved.totalMs ?? 15 * 60_000;
        const segs = saved.segments ?? [];
        totalMsRef.current = tm;
        segmentsRef.current = segs;
        setTotalMsState(tm);
        setSegmentsState(segs);

        if (saved.phase === 'running' && saved.startTimestamp) {
          accRef.current = saved.accumulatedMs ?? 0;
          startTimestampRef.current = saved.startTimestamp;
          phaseRef.current = 'running';
          setElapsedMs(computeElapsed());
          setPhase('running');
        } else if (saved.phase === 'paused') {
          accRef.current = saved.accumulatedMs ?? 0;
          phaseRef.current = 'paused';
          setElapsedMs(accRef.current);
          setPhase('paused');
        }
      }
      setLoaded(true);
    });
  }, []);

  // ── Tick interval ────────────────────────────────────────────
  useEffect(() => {
    if (phase !== 'running') return;
    const id = setInterval(() => setElapsedMs(computeElapsed()), 100);
    return () => clearInterval(id);
  }, [phase, computeElapsed]);

  // ── AppState foreground recovery ─────────────────────────────
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active' && phaseRef.current === 'running') {
        setElapsedMs(computeElapsed());
      }
    });
    return () => sub.remove();
  }, [computeElapsed]);

  // ── Keep-awake ───────────────────────────────────────────────
  useEffect(() => {
    if (phase === 'running') {
      activateKeepAwakeAsync(WAKE_TAG).catch(() => {});
    } else {
      deactivateKeepAwake(WAKE_TAG);
    }
  }, [phase]);

  // ── Actions (all use refs, so no stale closure issues) ───────
  const start = useCallback(() => {
    accRef.current = 0;
    startTimestampRef.current = Date.now();
    phaseRef.current = 'running';
    setElapsedMs(0);
    setPhase('running');
    schedulePersist();
  }, [schedulePersist]);

  const pause = useCallback(() => {
    accRef.current = computeElapsed();
    startTimestampRef.current = null;
    phaseRef.current = 'paused';
    setElapsedMs(accRef.current);
    setPhase('paused');
    schedulePersist();
  }, [computeElapsed, schedulePersist]);

  const resume = useCallback(() => {
    startTimestampRef.current = Date.now();
    phaseRef.current = 'running';
    setPhase('running');
    schedulePersist();
  }, [schedulePersist]);

  const reset = useCallback(() => {
    accRef.current = 0;
    startTimestampRef.current = null;
    phaseRef.current = 'setup';
    setElapsedMs(0);
    setPhase('setup');
    schedulePersist();
  }, [schedulePersist]);

  const setTotalMs = useCallback((ms) => {
    totalMsRef.current = ms;
    setTotalMsState(ms);
    schedulePersist();
  }, [schedulePersist]);

  const setSegments = useCallback((segs) => {
    segmentsRef.current = segs;
    setSegmentsState(segs);
    schedulePersist();
  }, [schedulePersist]);

  const remainingMs = totalMs - elapsedMs;
  const stage = getStage(remainingMs, totalMs, THRESHOLDS);

  return {
    phase,
    totalMs,
    setTotalMs,
    segments,
    setSegments,
    elapsedMs,
    remainingMs,
    stage,
    isOvertime: remainingMs <= 0,
    thresholds: THRESHOLDS,
    start,
    pause,
    resume,
    reset,
    loaded,
  };
}
