import { useState, useEffect, useMemo } from 'react';
import { X, SlidersHorizontal, RotateCcw, BookmarkPlus, Check, Play } from 'lucide-react';
import {
  AdaptiveSelection,
  Recipe,
  SchedulePresetKey,
  WorkflowMode,
  YeastType,
} from '../types/recipe';
import {
  applyAdaptiveSelection,
  getDefaultSelection,
  isYeastIngredient,
} from '../utils/adaptive';
import { formatScaledAmount, formatTotalDuration, getTotalTimerSeconds } from '../utils/formatters';

interface RecipeAssistantModalProps {
  open: boolean;
  recipe: Recipe; // Always pass the base recipe (original or user's personal edit)
  servings: number;
  currentSelection: AdaptiveSelection;
  mode?: 'configure' | 'start';
  onClose: () => void;
  onApply: (selection: AdaptiveSelection) => void;
  onReset: () => void;
  onSaveAsVariant: (adaptedRecipe: Recipe, summaryLabel: string) => void;
}

export function RecipeAssistantModal({
  open,
  recipe,
  servings,
  currentSelection,
  mode = 'configure',
  onClose,
  onApply,
  onReset,
  onSaveAsVariant,
}: RecipeAssistantModalProps) {
  const [draft, setDraft] = useState<AdaptiveSelection>(currentSelection);

  useEffect(() => {
    if (open) {
      setDraft({
        ...currentSelection,
        workflow: currentSelection.workflow ?? 'while-cooking',
      });
    }
  }, [open, currentSelection]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const preview = useMemo(() => applyAdaptiveSelection(recipe, draft), [recipe, draft]);
  const defaultSel = useMemo(() => getDefaultSelection(recipe), [recipe]);
  const isDraftDefault =
    draft.yeast === defaultSel.yeast &&
    draft.schedule === defaultSel.schedule &&
    (draft.workflow ?? 'while-cooking') === 'while-cooking';

  if (!open) return null;

  const cfg = recipe.adaptiveConfig;
  const canSwitchYeast = Boolean(
    cfg?.supportsYeastSwitch && recipe.ingredients.some(isYeastIngredient),
  );
  const presets = cfg?.schedulePresets ?? [];
  const previewYeast = preview.recipe.ingredients.find(isYeastIngredient);
  const previewTotalSec = getTotalTimerSeconds(preview.recipe);
  const isStartMode = mode === 'start';

  // Sequential question numbering regardless of which options a recipe supports
  let questionNumber = 1;
  const yeastQuestionNo = canSwitchYeast ? questionNumber++ : null;
  const scheduleQuestionNo = presets.length > 0 ? questionNumber++ : null;
  const workflowQuestionNo = questionNumber++;

  const activeWorkflow: WorkflowMode = draft.workflow ?? 'while-cooking';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={isStartMode ? 'Kochmodus vorbereiten' : 'Rezept anpassen'}
    >
      <div
        className="w-full sm:max-w-xl max-h-[92vh] bg-[#FAF8F5] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-white border-b border-[#E2DDD3] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <SlidersHorizontal className="w-5 h-5 text-[#2D5A3D] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-xl font-semibold text-[#1F1B16] truncate">
                {isStartMode ? 'Wie möchtest du heute kochen?' : 'Rezept anpassen'}
              </h2>
              <p className="text-xs text-[#5C554C] truncate">{recipe.title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#F1EDE6] hover:bg-[#E2DDD3] flex items-center justify-center text-[#1F1B16] cursor-pointer shrink-0"
            aria-label="Schließen"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Questions Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-6">
          {/* Frage: Hefeart */}
          {canSwitchYeast && yeastQuestionNo !== null && (
            <section className="space-y-3">
              <h3 className="text-base font-semibold text-[#1F1B16]">
                {yeastQuestionNo}. Welche Hefe verwendest du?
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(
                  [
                    {
                      key: 'fresh' as YeastType,
                      title: 'Frische Hefe',
                      subtitle: 'Basiswert aus dem Rezept',
                    },
                    {
                      key: 'dry' as YeastType,
                      title: 'Trockenhefe',
                      subtitle: 'Automatisch ca. 1/3 der Menge',
                    },
                  ] as const
                ).map((opt) => {
                  const active = draft.yeast === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, yeast: opt.key }))}
                      aria-pressed={active}
                      className={`min-h-[68px] p-4 rounded-2xl border text-left transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                        active
                          ? 'bg-[#EBF2ED] border-[#2D5A3D] text-[#1F1B16]'
                          : 'bg-white border-[#E2DDD3] hover:bg-[#F7F4EF] text-[#1F1B16]'
                      }`}
                    >
                      <div>
                        <span className="font-semibold text-sm block">{opt.title}</span>
                        <span className="text-xs text-[#5C554C] block mt-0.5">{opt.subtitle}</span>
                      </div>
                      {active && <Check className="w-4 h-4 text-[#2D5A3D] shrink-0 mt-0.5" />}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Frage: Zeitplan / Gare-Strategie */}
          {presets.length > 0 && scheduleQuestionNo !== null && (
            <section className="space-y-3">
              <h3 className="text-base font-semibold text-[#1F1B16]">
                {scheduleQuestionNo}. Wann möchtest du essen / backen?
              </h3>

              <div className="space-y-2.5">
                {presets.map((preset) => {
                  const active = draft.schedule === preset.key;
                  const adjustsYeast =
                    preset.yeastFactor !== undefined && Math.abs(preset.yeastFactor - 1) > 0.001;

                  return (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          schedule: preset.key as SchedulePresetKey,
                        }))
                      }
                      aria-pressed={active}
                      className={`w-full p-4 rounded-2xl border text-left transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                        active
                          ? 'bg-[#EBF2ED] border-[#2D5A3D] text-[#1F1B16]'
                          : 'bg-white border-[#E2DDD3] hover:bg-[#F7F4EF] text-[#1F1B16]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-sm flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span>{preset.label}</span>
                          {adjustsYeast && (
                            <span className="text-xs font-medium text-[#2D5A3D]">
                              · Hefe angepasst
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#5C554C] mt-1 leading-relaxed">
                          {preset.description}
                        </p>
                      </div>
                      {active && <Check className="w-4 h-4 text-[#2D5A3D] shrink-0 mt-0.5" />}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Frage: Arbeitsweise (für alle Rezepte!) */}
          <section className="space-y-3">
            <h3 className="text-base font-semibold text-[#1F1B16]">
              {workflowQuestionNo > 1 ? `${workflowQuestionNo}. ` : ''}Wie möchtest du vorgehen?
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(
                [
                  {
                    key: 'mise-en-place' as WorkflowMode,
                    title: 'Erst alles vorbereiten',
                    subtitle:
                      'Mise en Place: Zutaten abwiegen & Utensilien griffbereit stellen, bevor Schritt 1 startet.',
                  },
                  {
                    key: 'while-cooking' as WorkflowMode,
                    title: 'Direkt loskochen',
                    subtitle:
                      'Schritt für Schritt: Du bereitest alles immer dann vor, wenn es gebraucht wird.',
                  },
                ] as const
              ).map((opt) => {
                const active = activeWorkflow === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, workflow: opt.key }))}
                    aria-pressed={active}
                    className={`min-h-[82px] p-4 rounded-2xl border text-left transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                      active
                        ? 'bg-[#EBF2ED] border-[#2D5A3D] text-[#1F1B16]'
                        : 'bg-white border-[#E2DDD3] hover:bg-[#F7F4EF] text-[#1F1B16]'
                    }`}
                  >
                    <div>
                      <span className="font-semibold text-sm block">{opt.title}</span>
                      <span className="text-xs text-[#5C554C] block mt-1 leading-relaxed">
                        {opt.subtitle}
                      </span>
                    </div>
                    {active && <Check className="w-4 h-4 text-[#2D5A3D] shrink-0 mt-0.5" />}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Live Summary Preview */}
          <section className="p-4 rounded-2xl bg-white border border-[#E2DDD3] space-y-2">
            <div className="text-xs font-semibold text-[#5C554C]">
              Vorschau für {servings} {recipe.servingsLabel}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-[#1F1B16]">
              <span>
                {previewYeast ? (
                  <>
                    <strong>{previewYeast.name}:</strong>{' '}
                    <span className="font-mono tabular-nums">
                      {formatScaledAmount(previewYeast.amount, recipe.baseServings, servings)}{' '}
                      {previewYeast.unit}
                    </span>
                  </>
                ) : activeWorkflow === 'mise-en-place' ? (
                  'Inkl. Vorbereitungs-Schritt zu Beginn'
                ) : (
                  'Direkt mit Schritt 1 starten'
                )}
              </span>
              <span className="text-xs text-[#5C554C] tabular-nums">
                {preview.recipe.steps.length} Schritte · {formatTotalDuration(previewTotalSec)}
              </span>
            </div>
            {preview.workflowChanged && (
              <p className="text-xs text-[#2D5A3D]">
                Ein eigener Schritt <strong>„Alles vorbereiten (Mise en Place)“</strong> mit deinen
                Zutaten und Utensilien wird an den Anfang gesetzt.
              </p>
            )}
            {preview.omittedStepIds.length > 0 && (
              <p className="text-xs text-[#2D5A3D]">
                Nicht benötigte Kühlschrank-/Akklimatisieren-Schritte werden automatisch
                ausgeblendet.
              </p>
            )}
            <p className="text-xs text-[#6B6257]">
              Das Original-Rezept bleibt unverändert. Deine Auswahl wird lokal auf diesem Gerät
              gespeichert und kann jederzeit zurückgesetzt werden.
            </p>
          </section>
        </div>

        {/* Footer Actions */}
        <div className="px-5 sm:px-6 py-4 pb-safe bg-white border-t border-[#E2DDD3] space-y-2.5 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {!isDraftDefault ? (
              <button
                type="button"
                onClick={() => {
                  onReset();
                  onClose();
                }}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#F1EDE6] hover:bg-[#E2DDD3] text-sm font-medium text-[#1F1B16] flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Zurücksetzen
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2 ml-auto">
              {preview.isAdapted && (
                <button
                  type="button"
                  onClick={() => {
                    onSaveAsVariant(preview.recipe, preview.summaryLabel);
                    onClose();
                  }}
                  className="min-h-[48px] px-4 rounded-xl border border-[#D4CEC3] bg-white hover:bg-[#F7F4EF] text-sm font-semibold text-[#1F1B16] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <BookmarkPlus className="w-4 h-4 text-[#2D5A3D]" />
                  <span className="hidden sm:inline">Als Variante speichern</span>
                  <span className="sm:hidden">Variante</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onApply(draft);
                  onClose();
                }}
                className="min-h-[48px] px-6 rounded-xl bg-[#2D5A3D] hover:bg-[#21442D] text-sm font-semibold text-white cursor-pointer whitespace-nowrap inline-flex items-center gap-2"
              >
                {isStartMode && <Play className="w-4 h-4 fill-current" />}
                {isStartMode ? 'Kochmodus starten' : 'Anwenden'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
