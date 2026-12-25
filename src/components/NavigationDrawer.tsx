import { useEffect } from 'react';
import { X, BookOpen, Heart, SlidersHorizontal, RotateCcw, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import geschmacksacheLogo from '../assets/images/geschmacksache_opt_spoon_leaf_1798207221609.jpg';

export type ListScope = 'all' | 'favorites';

interface NavigationDrawerProps {
  open: boolean;
  onClose: () => void;
  scope: ListScope;
  onSelectScope: (scope: ListScope) => void;
  totalCount: number;
  favoritesCount: number;
  filteredCount: number;
  allKeywords: string[];
  selectedKeywords: string[];
  onToggleKeyword: (keyword: string) => void;
  onResetFilters: () => void;
  onOpenAccount: () => void;
}

export function NavigationDrawer({
  open,
  onClose,
  scope,
  onSelectScope,
  totalCount,
  favoritesCount,
  filteredCount,
  allKeywords,
  selectedKeywords,
  onToggleKeyword,
  onResetFilters,
  onOpenAccount,
}: NavigationDrawerProps) {
  const { currentUser, authEnabled } = useAuth();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch justify-start bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Navigation und Filter"
    >
      <aside
        className="w-full max-w-[330px] h-full bg-[#FAF8F5] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-white border-b border-[#E2DDD3] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={geschmacksacheLogo}
              alt=""
              aria-hidden="true"
              className="w-7 h-7 rounded-lg object-cover border border-black/10 shrink-0"
            />
            <span className="font-display text-xl font-semibold text-[#1F1B16] truncate">
              Geschmacksache
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#F1EDE6] hover:bg-[#E2DDD3] flex items-center justify-center text-[#1F1B16] cursor-pointer transition-colors"
            aria-label="Menü schließen"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-7">
          {/* Primary Views: Rezepte / Favoriten */}
          <nav aria-label="Bereiche" className="space-y-1.5">
            <button
              type="button"
              onClick={() => {
                onSelectScope('all');
                onClose();
              }}
              className={`w-full min-h-[52px] px-4 rounded-2xl flex items-center justify-between gap-3 text-left text-base font-semibold transition-colors cursor-pointer ${
                scope === 'all'
                  ? 'bg-[#2D5A3D] text-white'
                  : 'text-[#1F1B16] hover:bg-[#F1EDE6]'
              }`}
            >
              <span className="flex items-center gap-3">
                <BookOpen className="w-5 h-5 shrink-0" />
                Rezepte
              </span>
              <span
                className={`font-mono text-sm tabular-nums ${
                  scope === 'all' ? 'text-white/90' : 'text-[#5C554C]'
                }`}
              >
                {totalCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectScope('favorites');
                onClose();
              }}
              className={`w-full min-h-[52px] px-4 rounded-2xl flex items-center justify-between gap-3 text-left text-base font-semibold transition-colors cursor-pointer ${
                scope === 'favorites'
                  ? 'bg-[#2D5A3D] text-white'
                  : 'text-[#1F1B16] hover:bg-[#F1EDE6]'
              }`}
            >
              <span className="flex items-center gap-3">
                <Heart
                  className={`w-5 h-5 shrink-0 ${
                    scope === 'favorites' ? 'fill-white text-white' : ''
                  }`}
                />
                Favoriten
              </span>
              <span
                className={`font-mono text-sm tabular-nums ${
                  scope === 'favorites' ? 'text-white/90' : 'text-[#5C554C]'
                }`}
              >
                {favoritesCount}
              </span>
            </button>
          </nav>

          {/* Keyword / Tag Filter Section */}
          <section className="pt-5 border-t border-[#E2DDD3]">
            <div className="flex items-center justify-between gap-2 px-1 mb-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#1F1B16]">
                <SlidersHorizontal className="w-4 h-4 text-[#5C554C]" />
                <span>Filter</span>
              </div>
              <span className="text-xs font-medium text-[#5C554C] tabular-nums">
                {filteredCount} {filteredCount === 1 ? 'Treffer' : 'Treffer'}
              </span>
            </div>

            {allKeywords.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {allKeywords.map((kw) => {
                  const active = selectedKeywords.some(
                    (sel) => sel.toLowerCase() === kw.toLowerCase(),
                  );
                  return (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => onToggleKeyword(kw)}
                      aria-pressed={active}
                      className={`min-h-[42px] px-3.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#2D5A3D] text-white'
                          : 'bg-white border border-[#E2DDD3] text-[#1F1B16] hover:bg-[#F1EDE6]'
                      }`}
                    >
                      {kw}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-[#5C554C] px-1">Keine Keywords vorhanden.</p>
            )}

            {(selectedKeywords.length > 0 || scope === 'favorites') && (
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-4 w-full min-h-[44px] px-4 rounded-xl bg-[#F1EDE6] hover:bg-[#E2DDD3] text-sm font-semibold text-[#1F1B16] flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Alle zurücksetzen
              </button>
            )}
          </section>

          {/* Prepared User Account / Login Entry */}
          <section className="pt-5 border-t border-[#E2DDD3]">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAccount();
              }}
              className="w-full min-h-[52px] px-4 rounded-2xl bg-white border border-[#E2DDD3] hover:bg-[#F1EDE6] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-3 min-w-0">
                <User className="w-5 h-5 text-[#2D5A3D] shrink-0" />
                <span className="min-w-0">
                  <span className="text-sm font-semibold text-[#1F1B16] block truncate">
                    {currentUser ? currentUser.displayName || currentUser.email : 'Anmelden / Konto'}
                  </span>
                  <span className="text-xs text-[#5C554C] block">
                    {currentUser
                      ? 'Angemeldet'
                      : authEnabled
                        ? 'Synchronisieren'
                        : 'Lokal · in Vorbereitung'}
                  </span>
                </span>
              </span>
            </button>
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 pb-safe border-t border-[#E2DDD3] bg-white shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[48px] rounded-xl bg-[#1F1B16] hover:bg-[#352F27] text-white font-semibold text-sm cursor-pointer transition-colors"
          >
            {filteredCount} {filteredCount === 1 ? 'Rezept' : 'Rezepte'} anzeigen
          </button>
        </div>
      </aside>
    </div>
  );
}
