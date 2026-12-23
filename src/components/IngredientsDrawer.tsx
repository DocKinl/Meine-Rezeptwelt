import { useEffect } from 'react';
import { X, Minus, Plus, Check, RotateCcw } from 'lucide-react';
import { Recipe } from '../types/recipe';
import { formatScaledAmount } from '../utils/formatters';

interface IngredientsDrawerProps {
  open: boolean;
  onClose: () => void;
  recipe: Recipe;
  servings: number;
  onChangeServings: (next: number) => void;
  checkedIndices: Set<number>;
  onToggleIngredient: (idx: number) => void;
  onResetChecks: () => void;
}

export function IngredientsDrawer({
  open,
  onClose,
  recipe,
  servings,
  onChangeServings,
  checkedIndices,
  onToggleIngredient,
  onResetChecks,
}: IngredientsDrawerProps) {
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
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Zutatenliste"
    >
      <div
        className="w-full sm:max-w-md max-h-[85vh] sm:max-h-full bg-[#FAF8F5] rounded-t-3xl sm:rounded-none sm:rounded-l-3xl shadow-2xl flex flex-col animate-sheet-up overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag handle */}
        <div className="sm:hidden w-10 h-1.5 bg-[#D4CEC3] rounded-full mx-auto mt-3 mb-1 shrink-0" />

        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E2DDD3] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-xl font-semibold text-[#1F1B16] truncate">
              Zutaten
            </h2>
            <p className="text-sm text-[#5C554C] truncate">{recipe.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#F1EDE6] hover:bg-[#E6E0D6] text-[#1F1B16] cursor-pointer transition-colors shrink-0"
            aria-label="Schließen"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Servings scaler */}
        <div className="px-5 py-4 bg-white border-b border-[#E2DDD3] flex items-center justify-between gap-4 shrink-0">
          <div>
            <div className="text-xs font-medium text-[#5C554C]">Portionen umrechnen</div>
            <div className="text-lg font-semibold text-[#1F1B16] tabular-nums">
              {servings} {recipe.servingsLabel}
              {servings !== recipe.baseServings && (
                <button
                  type="button"
                  onClick={() => onChangeServings(recipe.baseServings)}
                  className="ml-2 text-xs font-medium text-[#2D5A3D] hover:underline cursor-pointer"
                >
                  Basis ({recipe.baseServings})
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChangeServings(Math.max(1, servings - 1))}
              disabled={servings <= 1}
              className="min-w-[48px] min-h-[48px] rounded-xl bg-[#F1EDE6] hover:bg-[#E2DDD3] disabled:opacity-40 flex items-center justify-center text-[#1F1B16] cursor-pointer disabled:cursor-not-allowed transition-colors"
              aria-label="Portionen verringern"
            >
              <Minus className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => onChangeServings(Math.min(100, servings + 1))}
              className="min-w-[48px] min-h-[48px] rounded-xl bg-[#2D5A3D] hover:bg-[#21442D] flex items-center justify-center text-white cursor-pointer transition-colors"
              aria-label="Portionen erhöhen"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable ingredient checklist */}
        <div className="flex-1 overflow-y-auto px-5 py-3 divide-y divide-[#E2DDD3]/70">
          {recipe.ingredients.map((ing, idx) => {
            const isChecked = checkedIndices.has(idx);
            const scaledText = formatScaledAmount(ing.amount, recipe.baseServings, servings);
            const amountLabel = ing.amount === 0 ? ing.unit : `${scaledText} ${ing.unit}`.trim();

            return (
              <button
                key={`${ing.name}-${idx}`}
                type="button"
                onClick={() => onToggleIngredient(idx)}
                className="w-full py-3.5 min-h-[56px] flex items-center gap-3.5 text-left cursor-pointer group"
              >
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                    isChecked
                      ? 'bg-[#2D5A3D] text-white'
                      : 'border-2 border-[#C8C0B4] bg-white group-hover:border-[#2D5A3D]'
                  }`}
                >
                  {isChecked && <Check className="w-4 h-4 stroke-[2.5]" />}
                </span>

                <span className={`flex-1 min-w-0 ${isChecked ? 'line-through text-[#8A8277]' : 'text-[#1F1B16]'}`}>
                  <span className="font-medium text-base leading-snug block">
                    {ing.name}
                    {ing.optional && (
                      <span className="ml-1.5 text-xs font-normal text-[#5C554C]">(optional)</span>
                    )}
                  </span>
                  {ing.note && (
                    <span className="text-xs text-[#5C554C] block mt-0.5">{ing.note}</span>
                  )}
                </span>

                <span
                  className={`font-mono font-medium text-base tabular-nums shrink-0 ${
                    isChecked ? 'text-[#8A8277]' : 'text-[#1F1B16]'
                  }`}
                >
                  {amountLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* Footer actions */}
        <div className="px-5 py-4 pb-safe border-t border-[#E2DDD3] bg-white flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onResetChecks}
            disabled={checkedIndices.size === 0}
            className="min-h-[44px] px-3 flex items-center gap-2 text-sm font-medium text-[#5C554C] hover:text-[#1F1B16] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <RotateCcw className="w-4 h-4" />
            Auswahl löschen
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] px-6 rounded-xl bg-[#1F1B16] hover:bg-[#352F27] text-white font-semibold text-sm cursor-pointer transition-colors"
          >
            Fertig
          </button>
        </div>
      </div>
    </div>
  );
}
