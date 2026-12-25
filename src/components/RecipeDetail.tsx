import { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Play,
  Minus,
  Plus,
  Check,
  Pencil,
  Trash2,
  ChefHat,
  Timer as TimerIcon,
  Eye,
  Heart,
  Star,
  Layers,
  SlidersHorizontal,
  RotateCcw,
  Wrench,
} from 'lucide-react';
import { ActiveTimer, Recipe, RecipeComment, RecipeStats } from '../types/recipe';
import { getRecipeCoverImage, isRecipeImageAiGenerated } from '../data/starterRecipes';
import { RecipeComments } from './RecipeComments';
import {
  formatCountdownMs,
  formatScaledAmount,
  formatTotalDuration,
  getAverageRating,
  getTotalTimerSeconds,
} from '../utils/formatters';
import { getStepIcon } from '../utils/icons';

interface RecipeDetailProps {
  recipe: Recipe;
  servings: number;
  onChangeServings: (next: number) => void;
  checkedIngredients: Set<number>;
  onToggleIngredient: (idx: number) => void;
  onBack: () => void;
  onStartCookMode: (stepIndex: number) => void;
  onStartWithQuestions?: () => void;
  isCreatorMode: boolean;
  onEdit: () => void;
  onDelete: () => void;
  comments: RecipeComment[];
  onAddComment: (text: string) => void;
  onUpdateComment: (commentId: string, text: string) => void;
  onDeleteComment: (commentId: string) => void;
  stats: RecipeStats;
  onToggleLike: () => void;
  onRate: (stars: number) => void;
  getTimerForStep: (recipeId: string, stepId: number) => ActiveTimer | undefined;
  getRemainingMs: (timer: ActiveTimer | undefined, fallbackSec: number | null) => number;
  hasAssistant: boolean;
  isAdapted: boolean;
  adaptiveSummary: string;
  onOpenAssistant: () => void;
  onResetAdaptive: () => void;
  hasPersonalEdit: boolean;
  onEditPersonal: () => void;
  onRestoreOriginal: () => void;
}

export function RecipeDetail({
  recipe,
  servings,
  onChangeServings,
  checkedIngredients,
  onToggleIngredient,
  onBack,
  onStartCookMode,
  onStartWithQuestions,
  isCreatorMode,
  onEdit,
  onDelete,
  comments,
  onAddComment,
  onUpdateComment,
  onDeleteComment,
  stats,
  onToggleLike,
  onRate,
  getTimerForStep,
  getRemainingMs,
  hasAssistant,
  isAdapted,
  adaptiveSummary,
  onOpenAssistant,
  onResetAdaptive,
  hasPersonalEdit,
  onEditPersonal,
  onRestoreOriginal,
}: RecipeDetailProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [checkedEquipment, setCheckedEquipment] = useState<Set<number>>(new Set());
  const [imgFailed, setImgFailed] = useState(false);
  const [hoverStar, setHoverStar] = useState<number | null>(null);
  const coverImage = getRecipeCoverImage(recipe);
  const isAiImage = isRecipeImageAiGenerated(recipe);
  const totalSec = getTotalTimerSeconds(recipe);
  const ratingInfo = getAverageRating(stats.ratings);
  const equipmentList = recipe.equipment ?? [];

  useEffect(() => {
    setImgFailed(false);
    setConfirmDelete(false);
    setConfirmRestore(false);
    setCheckedEquipment(new Set());
  }, [recipe.id]);

  const toggleEquipment = (idx: number) => {
    setCheckedEquipment((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) {
        next.delete(idx);
      } else {
        next.add(idx);
      }
      return next;
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-28 sm:pb-16">
      {/* Back + Secondary Actions */}
      <div className="flex items-center justify-between gap-4 mb-5">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3 -ml-2 rounded-xl flex items-center gap-1.5 text-sm font-medium text-[#1F1B16] hover:bg-[#F1EDE6] cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          Alle Rezepte
        </button>

        {isCreatorMode && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onEdit}
              className="min-h-[44px] px-4 rounded-xl bg-white border border-[#E2DDD3] hover:bg-[#F1EDE6] text-[#1F1B16] text-sm font-medium flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
            >
              <Pencil className="w-4 h-4" />
              Bearbeiten
            </button>

            {confirmDelete ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onDelete}
                  className="min-h-[44px] px-3.5 rounded-xl bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
                >
                  Wirklich löschen
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[44px] px-3 rounded-xl bg-[#F1EDE6] text-[#1F1B16] text-sm font-medium cursor-pointer"
                >
                  Nein
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="min-h-[44px] min-w-[44px] rounded-xl bg-white border border-[#E2DDD3] hover:bg-[#FEF2F2] hover:border-[#FECACA] hover:text-[#991B1B] text-[#5C554C] flex items-center justify-center cursor-pointer transition-colors"
                aria-label="Rezept löschen"
                title="Rezept löschen"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Hero Split */}
      <div className="bg-white rounded-3xl border border-[#E2DDD3] overflow-hidden mb-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 bg-[#EFEAE1] relative min-h-[220px] sm:min-h-[280px]">
            {coverImage && !imgFailed ? (
              <>
                <img
                  src={coverImage}
                  alt={recipe.title}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
                {isAiImage && (
                  <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-[2px] text-[11px] font-medium text-white/95 pointer-events-none">
                    KI-generiertes Bild
                  </span>
                )}
              </>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-8 text-[#6B6257] bg-gradient-to-br from-[#F1EDE6] to-[#E5DFD5]">
                <ChefHat className="w-12 h-12 opacity-60" />
                <span className="font-display text-lg text-center">{recipe.title}</span>
              </div>
            )}
          </div>

          <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-sm text-[#5C554C] mb-3">
                <span>{recipe.prepMode}</span>
                <span aria-hidden="true">·</span>
                <span>{formatTotalDuration(totalSec)}</span>
                <span aria-hidden="true">·</span>
                <span>{recipe.steps.length} Schritte</span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F1B16] leading-tight">
                {recipe.title}
              </h1>
              {recipe.subtitle && (
                <p className="text-base sm:text-lg text-[#5C554C] mt-2.5 leading-relaxed">
                  {recipe.subtitle}
                </p>
              )}

              {recipe.keywords && recipe.keywords.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5C554C] mt-4">
                  {recipe.keywords.map((kw, idx) => (
                    <span key={kw} className="inline-flex items-center gap-2">
                      {idx > 0 && <span aria-hidden="true">·</span>}
                      <span>{kw}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-4">
              {/* Interactive Stats Row: Like, 1-5 Star Rating, Views */}
              <div className="pt-4 border-t border-[#E9E4DB] space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onToggleLike}
                    className={`min-h-[44px] px-4 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors tabular-nums ${
                      stats.likedByMe
                        ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                        : 'bg-[#FAF8F5] border-[#E2DDD3] text-[#1F1B16] hover:bg-[#F1EDE6]'
                    }`}
                    aria-pressed={stats.likedByMe}
                  >
                    <Heart
                      className={`w-4 h-4 ${stats.likedByMe ? 'fill-[#B91C1C]' : ''}`}
                    />
                    <span>{stats.likes}</span>
                    <span>{stats.likedByMe ? 'Geliked' : 'Gefällt mir'}</span>
                  </button>

                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5C554C] tabular-nums px-2">
                    <Eye className="w-4 h-4" />
                    {stats.views} {stats.views === 1 ? 'Aufruf' : 'Aufrufe'}
                  </span>
                </div>

                {/* 1-5 Star Rating */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <div
                    className="flex items-center gap-0.5"
                    role="radiogroup"
                    aria-label="Rezept bewerten"
                    onMouseLeave={() => setHoverStar(null)}
                  >
                    {[1, 2, 3, 4, 5].map((star) => {
                      const active =
                        hoverStar !== null
                          ? star <= hoverStar
                          : stats.myRating !== null
                            ? star <= stats.myRating
                            : star <= Math.round(ratingInfo.avg);
                      return (
                        <button
                          key={star}
                          type="button"
                          onClick={() => onRate(star)}
                          onMouseEnter={() => setHoverStar(star)}
                          aria-label={`${star} von 5 Sternen`}
                          aria-checked={stats.myRating === star}
                          role="radio"
                          className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg hover:bg-[#FEF3C7]/60 cursor-pointer transition-colors"
                        >
                          <Star
                            className={`w-5 h-5 transition-colors ${
                              active
                                ? 'fill-[#D97706] text-[#D97706]'
                                : 'text-[#C8C0B4]'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-sm text-[#5C554C] tabular-nums">
                    {ratingInfo.count > 0 ? (
                      <>
                        <strong className="text-[#1F1B16]">{ratingInfo.formatted}</strong> (
                        {ratingInfo.count} {ratingInfo.count === 1 ? 'Bewertung' : 'Bewertungen'})
                      </>
                    ) : (
                      'Noch nicht bewertet'
                    )}
                  </span>
                </div>

                <p className="text-xs text-[#6B6257]">
                  Aufrufe, Likes und Bewertungen werden lokal auf diesem Gerät gespeichert.
                </p>
              </div>

              {(hasPersonalEdit || isAdapted) && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {hasPersonalEdit && (
                    <button
                      type="button"
                      onClick={onEditPersonal}
                      className="min-h-[34px] px-3 rounded-xl bg-[#EBF2ED] border border-[#C6DCCD] text-[#21442D] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#DAE8DE] transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Eigene Anpassung gespeichert
                    </button>
                  )}

                  {isAdapted && (
                    <button
                      type="button"
                      onClick={onOpenAssistant}
                      className="min-h-[34px] px-3 rounded-xl bg-[#EBF2ED] border border-[#C6DCCD] text-[#21442D] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#DAE8DE] transition-colors"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      {adaptiveSummary}
                    </button>
                  )}

                  {hasPersonalEdit ? (
                    confirmRestore ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmRestore(false);
                            onRestoreOriginal();
                          }}
                          className="min-h-[34px] px-3 rounded-xl bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs font-semibold cursor-pointer transition-colors"
                        >
                          Ja, wiederherstellen
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRestore(false)}
                          className="min-h-[34px] px-2.5 rounded-xl bg-[#F1EDE6] hover:bg-[#E2DDD3] text-[#1F1B16] text-xs font-medium cursor-pointer transition-colors"
                        >
                          Abbrechen
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmRestore(true)}
                        className="min-h-[34px] px-2.5 rounded-xl bg-[#F1EDE6] hover:bg-[#E2DDD3] text-[#1F1B16] text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Original wiederherstellen
                      </button>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={onResetAdaptive}
                      className="min-h-[34px] px-2.5 rounded-xl bg-[#F1EDE6] hover:bg-[#E2DDD3] text-[#1F1B16] text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Original wiederherstellen
                    </button>
                  )}
                </div>
              )}

              <div className="space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      onStartWithQuestions ? onStartWithQuestions() : onStartCookMode(0)
                    }
                    className="min-h-[56px] px-7 rounded-2xl bg-[#2D5A3D] hover:bg-[#21442D] text-white font-semibold text-base flex items-center justify-center gap-2.5 cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <Play className="w-5 h-5 fill-current" />
                    Kochmodus starten
                  </button>

                  {hasAssistant ? (
                    <button
                      type="button"
                      onClick={onOpenAssistant}
                      className="min-h-[56px] px-5 rounded-2xl border border-[#D4CEC3] bg-white hover:bg-[#F7F4EF] text-[#1F1B16] font-semibold text-base flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <SlidersHorizontal className="w-5 h-5 text-[#2D5A3D]" />
                      Rezept anpassen
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onEditPersonal}
                      className="min-h-[56px] px-5 rounded-2xl border border-[#D4CEC3] bg-white hover:bg-[#F7F4EF] text-[#1F1B16] font-semibold text-base flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <Pencil className="w-4 h-4 text-[#2D5A3D]" />
                      Rezept anpassen
                    </button>
                  )}
                </div>

                {hasAssistant && (
                  <div>
                    <button
                      type="button"
                      onClick={onEditPersonal}
                      className="min-h-[38px] px-2 -ml-2 rounded-lg text-sm font-medium text-[#5C554C] hover:text-[#1F1B16] hover:bg-[#F1EDE6] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#2D5A3D]" />
                      Zutaten & Schritte selbst anpassen
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Required Equipment / Utensils Overview (only if present on the recipe) */}
      {equipmentList.length > 0 && (
        <section className="bg-white rounded-3xl border border-[#E2DDD3] p-6 mb-8">
          <div className="flex items-center justify-between gap-4 pb-4 mb-4 border-b border-[#E9E4DB]">
            <div className="flex items-center gap-2.5 min-w-0">
              <Wrench className="w-5 h-5 text-[#2D5A3D] shrink-0" aria-hidden="true" />
              <h2 className="font-display text-2xl font-semibold text-[#1F1B16]">
                Benötigte Gegenstände
              </h2>
            </div>
            <span className="text-sm text-[#5C554C] tabular-nums shrink-0">
              {checkedEquipment.size}/{equipmentList.length} bereit
            </span>
          </div>

          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {equipmentList.map((item, idx) => {
              const isChecked = checkedEquipment.has(idx);
              return (
                <li key={`${item}-${idx}`}>
                  <button
                    type="button"
                    onClick={() => toggleEquipment(idx)}
                    className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left flex items-center gap-3 cursor-pointer transition-colors ${
                      isChecked
                        ? 'bg-[#FAF8F5] border-[#E9E4DB] text-[#8A8277]'
                        : 'bg-white border-[#E2DDD3] hover:bg-[#FAF8F5] hover:border-[#C2B9AA] text-[#1F1B16]'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                        isChecked
                          ? 'bg-[#2D5A3D] text-white'
                          : 'border-2 border-[#C8C0B4] bg-white'
                      }`}
                    >
                      {isChecked && <Check className="w-3 h-3 stroke-[2.5]" />}
                    </span>
                    <span className={`text-sm font-medium leading-snug ${isChecked ? 'line-through' : ''}`}>
                      {item}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Content Grid: Ingredients & Steps */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Ingredients Column */}
        <section className="lg:col-span-5">
          <div className="bg-white rounded-3xl border border-[#E2DDD3] p-6">
            <div className="flex items-center justify-between gap-4 pb-5 mb-2 border-b border-[#E9E4DB]">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#1F1B16]">Zutaten</h2>
                <p className="text-sm text-[#5C554C] tabular-nums mt-0.5">
                  Für {servings} {recipe.servingsLabel}
                  {servings !== recipe.baseServings && (
                    <button
                      type="button"
                      onClick={() => onChangeServings(recipe.baseServings)}
                      className="ml-2 text-[#2D5A3D] font-medium hover:underline cursor-pointer"
                    >
                      Zurücksetzen ({recipe.baseServings})
                    </button>
                  )}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onChangeServings(Math.max(1, servings - 1))}
                  disabled={servings <= 1}
                  className="min-w-[46px] min-h-[46px] rounded-xl bg-[#F1EDE6] hover:bg-[#E2DDD3] disabled:opacity-40 flex items-center justify-center text-[#1F1B16] cursor-pointer disabled:cursor-not-allowed transition-colors"
                  aria-label="Portionen verringern"
                >
                  <Minus className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => onChangeServings(Math.min(100, servings + 1))}
                  className="min-w-[46px] min-h-[46px] rounded-xl bg-[#2D5A3D] hover:bg-[#21442D] flex items-center justify-center text-white cursor-pointer transition-colors"
                  aria-label="Portionen erhöhen"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="divide-y divide-[#E9E4DB]/80">
              {recipe.ingredients.map((ing, idx) => {
                const isChecked = checkedIngredients.has(idx);
                const scaled = formatScaledAmount(ing.amount, recipe.baseServings, servings);
                const amountDisplay = ing.amount === 0 ? ing.unit : `${scaled} ${ing.unit}`.trim();

                return (
                  <button
                    key={`${ing.name}-${idx}`}
                    type="button"
                    onClick={() => onToggleIngredient(idx)}
                    className="w-full py-3.5 min-h-[52px] flex items-center gap-3 text-left cursor-pointer group"
                  >
                    <span
                      className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                        isChecked
                          ? 'bg-[#2D5A3D] text-white'
                          : 'border-2 border-[#C8C0B4] bg-white group-hover:border-[#2D5A3D]'
                      }`}
                    >
                      {isChecked && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </span>

                    <span className={`flex-1 min-w-0 ${isChecked ? 'line-through text-[#8A8277]' : 'text-[#1F1B16]'}`}>
                      <span className="font-medium text-base block leading-snug">
                        {ing.name}
                        {ing.optional && (
                          <span className="ml-1.5 text-xs font-normal text-[#5C554C]">(optional)</span>
                        )}
                      </span>
                      {ing.note && <span className="text-xs text-[#5C554C] block mt-0.5">{ing.note}</span>}
                    </span>

                    <span
                      className={`font-mono font-medium text-base tabular-nums shrink-0 ${
                        isChecked ? 'text-[#8A8277]' : 'text-[#1F1B16]'
                      }`}
                    >
                      {amountDisplay}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Steps Overview Column */}
        <section className="lg:col-span-7">
          <div className="bg-white rounded-3xl border border-[#E2DDD3] p-6">
            <div className="flex items-center justify-between gap-4 pb-5 mb-2 border-b border-[#E9E4DB]">
              <h2 className="font-display text-2xl font-semibold text-[#1F1B16]">Schritte</h2>
              <span className="text-sm text-[#5C554C]">Tippen zum Starten</span>
            </div>

            <div className="divide-y divide-[#E9E4DB]/80">
              {recipe.steps.map((step, idx) => {
                const StepIcon = getStepIcon(step.icon);
                const activeTimer = getTimerForStep(recipe.id, step.id);
                const remaining = getRemainingMs(activeTimer, step.timerSec);

                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => onStartCookMode(idx)}
                    className="w-full py-4 flex items-start gap-4 text-left hover:bg-[#FAF8F5] rounded-2xl px-2 -mx-2 transition-colors cursor-pointer group"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-[#EBF2ED] text-[#2D5A3D] flex items-center justify-center shrink-0 group-hover:bg-[#2D5A3D] group-hover:text-white transition-colors">
                      <StepIcon className="w-6 h-6 stroke-[1.75]" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                        <h3 className="font-semibold text-base text-[#1F1B16]">
                          <span className="text-[#5C554C] font-normal tabular-nums mr-1.5">
                            {idx + 1}.
                          </span>
                          {step.title}
                        </h3>
                        <span className="text-xs font-medium text-[#5C554C] tabular-nums shrink-0 flex items-center gap-2">
                          {(step.parallelGroup || step.parallelWith !== undefined) && (
                            <span className="inline-flex items-center gap-1 text-[#2D5A3D] font-semibold">
                              <Layers className="w-3.5 h-3.5" />
                              Parallel
                            </span>
                          )}
                          {activeTimer ? (
                            <span
                              className={`font-mono font-semibold flex items-center gap-1 ${
                                activeTimer.status === 'finished'
                                  ? 'text-[#B45309]'
                                  : 'text-[#2D5A3D]'
                              }`}
                            >
                              <TimerIcon className="w-3.5 h-3.5" />
                              {activeTimer.status === 'finished'
                                ? 'Fertig!'
                                : formatCountdownMs(remaining)}
                            </span>
                          ) : (
                            <>
                              {step.timerSec ? formatTotalDuration(step.timerSec) : ''}
                              {step.repeat && step.repeat > 1 ? ` · ${step.repeat}×` : ''}
                            </>
                          )}
                        </span>
                      </div>
                      <p className="text-sm text-[#5C554C] mt-1 leading-relaxed line-clamp-2">
                        {step.text}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Personal local comments / notes (visible for all users) */}
      <RecipeComments
        comments={comments}
        onAdd={onAddComment}
        onUpdate={onUpdateComment}
        onDelete={onDeleteComment}
      />

      {/* Mobile Sticky Bottom CTA */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 z-30 p-4 pb-safe bg-gradient-to-t from-[#FAF8F5] via-[#FAF8F5] to-transparent">
        <button
          type="button"
          onClick={() => (onStartWithQuestions ? onStartWithQuestions() : onStartCookMode(0))}
          className="w-full min-h-[56px] rounded-2xl bg-[#2D5A3D] hover:bg-[#21442D] text-white font-semibold text-base flex items-center justify-center gap-2.5 shadow-lg cursor-pointer"
        >
          <Play className="w-5 h-5 fill-current" />
          Kochmodus starten
        </button>
      </div>
    </div>
  );
}
