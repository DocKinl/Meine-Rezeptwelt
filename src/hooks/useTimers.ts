import { useState, useEffect, useCallback, useRef } from 'react';
import { ActiveTimer, Recipe, RecipeStep } from '../types/recipe';
import { playKitchenChime, unlockAudio } from '../utils/audio';

const TIMERS_STORAGE_KEY = 'dominics_rezeptwelt_timers_v1';

export function makeTimerKey(recipeId: string, stepId: number): string {
  return `${recipeId}::${stepId}`;
}

function loadStoredTimers(): ActiveTimer[] {
  try {
    const raw = localStorage.getItem(TIMERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const now = Date.now();
    return parsed
      .filter((t): t is ActiveTimer => Boolean(t && t.key && t.recipeId && typeof t.durationSec === 'number'))
      .map((t) => {
        if (t.status === 'running' && typeof t.endTimeMs === 'number') {
          const remaining = t.endTimeMs - now;
          if (remaining <= 0) {
            return {
              ...t,
              remainingMs: 0,
              endTimeMs: null,
              status: 'finished' as const,
              finishedAtMs: t.endTimeMs,
              silenced: false,
            };
          }
          return { ...t, remainingMs: remaining };
        }
        return t;
      });
  } catch {
    return [];
  }
}

export function useTimers() {
  const [timers, setTimers] = useState<ActiveTimer[]>(() => loadStoredTimers());
  const [, setTick] = useState(0);
  const lastChimeRef = useRef<Record<string, number>>({});

  // Persist timers whenever list changes
  useEffect(() => {
    try {
      localStorage.setItem(TIMERS_STORAGE_KEY, JSON.stringify(timers));
    } catch {
      // Ignore quota errors
    }
  }, [timers]);

  const checkTimers = useCallback(() => {
    const now = Date.now();
    let shouldPlayChime = false;
    let changed = false;

    setTimers((prev) => {
      const next = prev.map((t) => {
        if (t.status === 'running' && t.endTimeMs !== null) {
          const remaining = t.endTimeMs - now;
          if (remaining <= 0) {
            changed = true;
            shouldPlayChime = true;
            lastChimeRef.current[t.key] = now;
            return {
              ...t,
              remainingMs: 0,
              endTimeMs: null,
              status: 'finished' as const,
              silenced: false,
              finishedAtMs: now,
            };
          }
          return t;
        }
        if (t.status === 'finished' && !t.silenced) {
          const lastPlayed = lastChimeRef.current[t.key] ?? 0;
          if (now - lastPlayed >= 5500) {
            lastChimeRef.current[t.key] = now;
            shouldPlayChime = true;
          }
        }
        return t;
      });
      return changed ? next : prev;
    });

    if (shouldPlayChime) {
      playKitchenChime();
    }

    setTick((n) => (n + 1) % 1000000);
  }, []);

  const hasActiveOrFinished = timers.some(
    (t) => t.status === 'running' || (t.status === 'finished' && !t.silenced),
  );

  // Interval polling + visibilitychange sync for rock-solid background accuracy
  useEffect(() => {
    if (!hasActiveOrFinished) return;

    const interval = window.setInterval(checkTimers, 250);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkTimers();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onVisibility);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onVisibility);
    };
  }, [hasActiveOrFinished, checkTimers]);

  const startOrResumeTimer = useCallback((recipe: Recipe, step: RecipeStep, stepIndex: number) => {
    if (!step.timerSec || step.timerSec <= 0) return;
    unlockAudio();
    const key = makeTimerKey(recipe.id, step.id);
    const now = Date.now();

    setTimers((prev) => {
      const existing = prev.find((t) => t.key === key);
      if (existing) {
        if (existing.status === 'running') return prev;
        const baseRemaining =
          existing.status === 'finished' || existing.remainingMs <= 0
            ? step.timerSec! * 1000
            : existing.remainingMs;
        return prev.map((t) =>
          t.key === key
            ? {
                ...t,
                recipeTitle: recipe.title,
                stepTitle: step.title,
                stepIndex,
                durationSec: step.timerSec!,
                remainingMs: baseRemaining,
                endTimeMs: now + baseRemaining,
                status: 'running' as const,
                silenced: false,
                finishedAtMs: undefined,
              }
            : t,
        );
      }
      const durationMs = step.timerSec! * 1000;
      return [
        ...prev,
        {
          key,
          recipeId: recipe.id,
          recipeTitle: recipe.title,
          stepId: step.id,
          stepIndex,
          stepTitle: step.title,
          durationSec: step.timerSec!,
          remainingMs: durationMs,
          endTimeMs: now + durationMs,
          status: 'running' as const,
          silenced: false,
        },
      ];
    });
  }, []);

  const pauseTimer = useCallback((key: string) => {
    const now = Date.now();
    setTimers((prev) =>
      prev.map((t) => {
        if (t.key !== key || t.status !== 'running') return t;
        const remaining = t.endTimeMs !== null ? Math.max(0, t.endTimeMs - now) : t.remainingMs;
        return {
          ...t,
          remainingMs: remaining,
          endTimeMs: null,
          status: remaining <= 0 ? ('finished' as const) : ('paused' as const),
        };
      }),
    );
  }, []);

  const resetTimer = useCallback((key: string) => {
    delete lastChimeRef.current[key];
    setTimers((prev) => prev.filter((t) => t.key !== key));
  }, []);

  const silenceTimer = useCallback((key: string) => {
    setTimers((prev) =>
      prev.map((t) => (t.key === key ? { ...t, silenced: true } : t)),
    );
  }, []);

  const silenceAllFinished = useCallback(() => {
    setTimers((prev) =>
      prev.map((t) => (t.status === 'finished' ? { ...t, silenced: true } : t)),
    );
  }, []);

  const getTimerForStep = useCallback(
    (recipeId: string, stepId: number): ActiveTimer | undefined => {
      const key = makeTimerKey(recipeId, stepId);
      return timers.find((t) => t.key === key);
    },
    [timers],
  );

  const getRemainingMs = useCallback((timer: ActiveTimer | undefined, fallbackSec: number | null): number => {
    if (!timer) return (fallbackSec ?? 0) * 1000;
    if (timer.status === 'running' && timer.endTimeMs !== null) {
      return Math.max(0, timer.endTimeMs - Date.now());
    }
    return Math.max(0, timer.remainingMs);
  }, []);

  // Remove orphaned timers when recipes change
  const syncWithRecipes = useCallback((recipes: Recipe[]) => {
    const recipeMap = new Map(recipes.map((r) => [r.id, r]));
    setTimers((prev) =>
      prev
        .filter((t) => {
          const r = recipeMap.get(t.recipeId);
          if (!r) return false;
          return r.steps.some((s) => s.id === t.stepId);
        })
        .map((t) => {
          const r = recipeMap.get(t.recipeId)!;
          const idx = r.steps.findIndex((s) => s.id === t.stepId);
          const s = r.steps[idx];
          return {
            ...t,
            recipeTitle: r.title,
            stepTitle: s.title,
            stepIndex: idx,
          };
        }),
    );
  }, []);

  return {
    timers,
    startOrResumeTimer,
    pauseTimer,
    resetTimer,
    silenceTimer,
    silenceAllFinished,
    getTimerForStep,
    getRemainingMs,
    syncWithRecipes,
  };
}
