import { BellRing, Pause, Play, X, VolumeX, Timer as TimerIcon } from 'lucide-react';
import { ActiveTimer } from '../types/recipe';
import { formatCountdownMs } from '../utils/formatters';

interface StickyTimerBarProps {
  timers: ActiveTimer[];
  getRemainingMs: (timer: ActiveTimer, fallbackSec: number | null) => number;
  onJumpToTimer: (timer: ActiveTimer) => void;
  onPause: (key: string) => void;
  onResume: (timer: ActiveTimer) => void;
  onDismiss: (key: string) => void;
  onSilence: (key: string) => void;
}

export function StickyTimerBar({
  timers,
  getRemainingMs,
  onJumpToTimer,
  onPause,
  onResume,
  onDismiss,
  onSilence,
}: StickyTimerBarProps) {
  if (timers.length === 0) return null;

  // Sort: finished first, then running by soonest to finish, then paused
  const sorted = [...timers].sort((a, b) => {
    const rank = (t: ActiveTimer) => (t.status === 'finished' ? 0 : t.status === 'running' ? 1 : 2);
    const diff = rank(a) - rank(b);
    if (diff !== 0) return diff;
    return getRemainingMs(a, a.durationSec) - getRemainingMs(b, b.durationSec);
  });

  return (
    <div
      className="sticky top-0 z-50 bg-[#1F1B16] text-white border-b border-white/10 shadow-md pt-safe"
      role="region"
      aria-label="Aktive Timer"
    >
      <div className="max-w-6xl mx-auto px-3 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
        {sorted.map((timer) => {
          const remaining = getRemainingMs(timer, timer.durationSec);
          const isFinished = timer.status === 'finished';
          const isRunning = timer.status === 'running';

          return (
            <div
              key={timer.key}
              className={`flex items-center gap-1 rounded-xl shrink-0 transition-colors ${
                isFinished && !timer.silenced
                  ? 'animate-timer-finished'
                  : isFinished
                    ? 'bg-[#B45309] text-white'
                    : isRunning
                      ? 'bg-[#2D5A3D] text-white'
                      : 'bg-white/12 text-white border border-white/15'
              }`}
            >
              <button
                type="button"
                onClick={() => onJumpToTimer(timer)}
                className="flex items-center gap-2.5 pl-3 pr-2 py-2 min-h-[40px] text-left cursor-pointer rounded-l-xl hover:bg-black/15 transition-colors whitespace-nowrap"
                title={`Zu „${timer.recipeTitle} – ${timer.stepTitle}“ springen`}
              >
                {isFinished ? (
                  <BellRing className="w-4 h-4 shrink-0" />
                ) : (
                  <TimerIcon className="w-4 h-4 shrink-0 opacity-90" />
                )}
                <span className="font-mono font-semibold text-sm tabular-nums leading-none">
                  {isFinished ? 'Fertig!' : formatCountdownMs(remaining)}
                </span>
                <span className="text-xs opacity-90 max-w-[140px] sm:max-w-[210px] truncate leading-none">
                  {timer.stepTitle}
                  <span className="hidden sm:inline opacity-75"> · {timer.recipeTitle}</span>
                </span>
              </button>

              <div className="flex items-center pr-1.5 gap-0.5">
                {isFinished ? (
                  <>
                    {!timer.silenced && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSilence(timer.key);
                        }}
                        className="p-2 min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg hover:bg-black/20 cursor-pointer"
                        aria-label="Alarmton stoppen"
                        title="Alarmton stoppen"
                      >
                        <VolumeX className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDismiss(timer.key);
                      }}
                      className="p-2 min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg hover:bg-black/20 cursor-pointer"
                      aria-label="Timer schließen"
                      title="Fertig / Schließen"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </>
                ) : isRunning ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPause(timer.key);
                    }}
                    className="p-2 min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg hover:bg-black/20 cursor-pointer"
                    aria-label="Timer pausieren"
                    title="Pausieren"
                  >
                    <Pause className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onResume(timer);
                      }}
                      className="p-2 min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg hover:bg-black/20 cursor-pointer"
                      aria-label="Timer fortsetzen"
                      title="Fortsetzen"
                    >
                      <Play className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDismiss(timer.key);
                      }}
                      className="p-2 min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg hover:bg-black/20 cursor-pointer"
                      aria-label="Timer entfernen"
                      title="Zurücksetzen"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
