import { useState, useEffect } from 'react';
import { X, User, LogOut, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
}

export function AccountModal({ open, onClose }: AccountModalProps) {
  const { authEnabled, currentUser, isLoading, login, register, logout } = useAuth();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setFeedback(null);
    setPassword('');
  }, [open, tab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const result =
      tab === 'login'
        ? await login(email.trim(), password)
        : await register(email.trim(), password, displayName.trim() || undefined);

    if (result.ok) {
      onClose();
    } else if (result.message) {
      setFeedback(result.message);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Anmelden oder Konto"
    >
      <div
        className="w-full sm:max-w-md bg-[#FAF8F5] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-white border-b border-[#E2DDD3] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <User className="w-5 h-5 text-[#2D5A3D]" />
            <h2 className="font-display text-xl font-semibold text-[#1F1B16]">
              {currentUser ? 'Mein Konto' : 'Anmelden / Konto'}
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
          {currentUser ? (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-white border border-[#E2DDD3]">
                <div className="text-sm font-semibold text-[#1F1B16]">
                  {currentUser.displayName || 'Angemeldetes Konto'}
                </div>
                <div className="text-sm text-[#5C554C] mt-0.5">{currentUser.email}</div>
              </div>

              <button
                type="button"
                onClick={async () => {
                  await logout();
                  onClose();
                }}
                disabled={isLoading}
                className="w-full min-h-[48px] px-5 rounded-xl bg-[#1F1B16] hover:bg-[#352F27] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <LogOut className="w-4 h-4" />
                Abmelden
              </button>
            </div>
          ) : (
            <>
              {!authEnabled && (
                <div className="p-4 rounded-2xl bg-[#EBF2ED] border border-[#C6DCCD] text-[#21442D] text-sm leading-relaxed flex items-start gap-2.5">
                  <Info className="w-5 h-5 shrink-0 mt-0.5 text-[#2D5A3D]" />
                  <span>
                    Die Benutzeranmeldung befindet sich aktuell in Vorbereitung. Deine Favoriten,
                    Kommentare und Bewertungen werden bis dahin lokal auf diesem Gerät gespeichert.
                  </span>
                </div>
              )}

              {/* Segmented Tabs: Anmelden / Registrieren */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFEAE1] rounded-xl">
                <button
                  type="button"
                  onClick={() => setTab('login')}
                  className={`min-h-[42px] rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                    tab === 'login'
                      ? 'bg-white text-[#1F1B16] shadow-sm'
                      : 'text-[#5C554C] hover:text-[#1F1B16]'
                  }`}
                >
                  Anmelden
                </button>
                <button
                  type="button"
                  onClick={() => setTab('register')}
                  className={`min-h-[42px] rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                    tab === 'register'
                      ? 'bg-white text-[#1F1B16] shadow-sm'
                      : 'text-[#5C554C] hover:text-[#1F1B16]'
                  }`}
                >
                  Registrieren
                </button>
              </div>

              {feedback && (
                <div className="p-3.5 rounded-2xl bg-white border border-[#E2DDD3] text-sm text-[#1F1B16] leading-relaxed">
                  {feedback}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5">
                {tab === 'register' && (
                  <label className="block">
                    <span className="text-sm font-medium text-[#1F1B16] block mb-1.5">
                      Name (optional)
                    </span>
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Dein Name"
                      disabled={!authEnabled}
                      className="w-full min-h-[48px] px-4 rounded-xl bg-white border border-[#D4CEC3] text-base text-[#1F1B16] disabled:bg-[#F5F2EC] disabled:text-[#8A8277]"
                    />
                  </label>
                )}

                <label className="block">
                  <span className="text-sm font-medium text-[#1F1B16] block mb-1.5">E-Mail</span>
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@beispiel.de"
                    disabled={!authEnabled}
                    className="w-full min-h-[48px] px-4 rounded-xl bg-white border border-[#D4CEC3] text-base text-[#1F1B16] disabled:bg-[#F5F2EC] disabled:text-[#8A8277]"
                  />
                </label>

                <label className="block">
                  <span className="text-sm font-medium text-[#1F1B16] block mb-1.5">Passwort</span>
                  <input
                    type="password"
                    autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    disabled={!authEnabled}
                    className="w-full min-h-[48px] px-4 rounded-xl bg-white border border-[#D4CEC3] text-base text-[#1F1B16] disabled:bg-[#F5F2EC] disabled:text-[#8A8277]"
                  />
                </label>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[48px] px-5 rounded-xl bg-[#F1EDE6] hover:bg-[#E2DDD3] text-sm font-semibold text-[#1F1B16] cursor-pointer"
                  >
                    Schließen
                  </button>
                  <button
                    type="submit"
                    disabled={!authEnabled || isLoading}
                    className="min-h-[48px] px-6 rounded-xl bg-[#2D5A3D] hover:bg-[#21442D] disabled:opacity-45 text-sm font-semibold text-white cursor-pointer disabled:cursor-not-allowed"
                  >
                    {tab === 'login' ? 'Anmelden' : 'Konto anlegen'}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
