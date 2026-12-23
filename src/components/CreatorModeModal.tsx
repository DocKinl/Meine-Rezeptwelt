import { useState, useEffect } from 'react';
import { X, Lock, Unlock, AlertCircle } from 'lucide-react';

interface CreatorModeModalProps {
  open: boolean;
  isCreatorMode: boolean;
  onClose: () => void;
  onUnlock: (pinInput: string) => string | null;
  onLock: () => void;
}

export function CreatorModeModal({
  open,
  isCreatorMode,
  onClose,
  onUnlock,
  onLock,
}: CreatorModeModalProps) {
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setPinInput('');
    setError(null);
  }, [open, isCreatorMode]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const err = onUnlock(pinInput.trim());
    if (err) {
      setError(err);
      setPinInput('');
      return;
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Ersteller-Modus"
    >
      <div
        className="w-full sm:max-w-md bg-[#FAF8F5] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-white border-b border-[#E2DDD3] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            {isCreatorMode ? (
              <Unlock className="w-5 h-5 text-[#2D5A3D]" />
            ) : (
              <Lock className="w-5 h-5 text-[#5C554C]" />
            )}
            <h2 className="font-display text-xl font-semibold text-[#1F1B16]">
              Ersteller-Modus
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#F1EDE6] hover:bg-[#E2DDD3] flex items-center justify-center text-[#1F1B16] cursor-pointer"
            aria-label="Schließen"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 pb-safe space-y-5">
          {error && (
            <div
              className="p-3.5 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm font-medium flex items-start gap-2"
              role="alert"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {!isCreatorMode ? (
            <form onSubmit={handleUnlockSubmit} className="space-y-4">
              <p className="text-sm text-[#5C554C] leading-relaxed">
                Bitte gib die Ersteller-PIN ein, um Rezepte anzulegen, zu bearbeiten oder JSON-Daten
                zu importieren und exportieren.
              </p>

              <label className="block">
                <span className="text-sm font-medium text-[#1F1B16] block mb-1.5">PIN</span>
                <input
                  type="password"
                  inputMode="numeric"
                  autoComplete="off"
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="••••"
                  autoFocus
                  className="w-full min-h-[52px] px-4 rounded-xl bg-white border border-[#D4CEC3] text-lg font-mono tracking-[0.25em] text-[#1F1B16]"
                />
              </label>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[48px] px-5 rounded-xl bg-[#F1EDE6] hover:bg-[#E2DDD3] text-sm font-semibold text-[#1F1B16] cursor-pointer"
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  disabled={!pinInput.trim()}
                  className="min-h-[48px] px-6 rounded-xl bg-[#2D5A3D] hover:bg-[#21442D] disabled:opacity-45 text-sm font-semibold text-white cursor-pointer disabled:cursor-not-allowed"
                >
                  Entsperren
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-[#EBF2ED] text-[#21442D] text-sm leading-relaxed">
                Der Ersteller-Modus ist für diese Sitzung <strong>entsperrt</strong>. Bearbeiten-,
                Neu- und JSON-Aktionen sind aktuell sichtbar.
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[48px] px-5 rounded-xl bg-[#F1EDE6] hover:bg-[#E2DDD3] text-sm font-semibold text-[#1F1B16] cursor-pointer"
                >
                  Schließen
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onLock();
                    onClose();
                  }}
                  className="min-h-[48px] px-5 rounded-xl bg-[#1F1B16] hover:bg-[#352F27] text-sm font-semibold text-white flex items-center gap-2 cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  Ersteller-Modus sperren
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
