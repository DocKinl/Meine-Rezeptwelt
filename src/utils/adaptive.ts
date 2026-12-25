import {
  AdaptiveSelection,
  Ingredient,
  Recipe,
  RecipeStep,
  SchedulePresetConfig,
  SchedulePresetKey,
  WorkflowMode,
  YeastType,
} from '../types/recipe';

const YEAST_NAME_REGEX = /(frisch\s*hefe|trocken\s*hefe|\bhefe\b)/i;
const YEAST_EXCLUDE_REGEX = /(hefe\s*flocken|hefe\s*extrakt)/i;

export function isYeastIngredient(ing: Ingredient): boolean {
  if (!ing.name) return false;
  if (YEAST_EXCLUDE_REGEX.test(ing.name)) return false;
  return YEAST_NAME_REGEX.test(ing.name);
}

/**
 * Returns true if the recipe configures yeast switching and/or schedule presets.
 */
export function hasYeastOrScheduleSupport(recipe: Recipe): boolean {
  const cfg = recipe.adaptiveConfig;
  if (!cfg) return false;
  const hasYeast = Boolean(cfg.supportsYeastSwitch && recipe.ingredients.some(isYeastIngredient));
  const hasSchedules = Boolean(cfg.schedulePresets && cfg.schedulePresets.length > 0);
  return hasYeast || hasSchedules;
}

/**
 * Every recipe supports the start/workflow question (Mise en Place vs. Direkt loskochen).
 */
export function hasAdaptiveSupport(_recipe: Recipe): boolean {
  return true;
}

export function getDefaultSelection(recipe: Recipe): AdaptiveSelection {
  const cfg = recipe.adaptiveConfig;
  const defaultSchedule: SchedulePresetKey =
    cfg?.defaultSchedule ||
    cfg?.schedulePresets?.[0]?.key ||
    'next-day';
  return {
    yeast: 'fresh',
    schedule: defaultSchedule,
    workflow: 'while-cooking',
  };
}

export function roundSmartAmount(val: number): number {
  if (val <= 0) return 0;
  // Keep 1 decimal place for small yeast amounts so 4 * (1/3) -> 1.3 g cleanly
  const rounded = Math.round(val * 10) / 10;
  return rounded > 0 ? rounded : 0.1;
}

export interface AdaptiveResult {
  recipe: Recipe;
  isAdapted: boolean;
  yeastChanged: boolean;
  scheduleChanged: boolean;
  workflowChanged: boolean;
  yeastAdjustedBySchedule: boolean;
  activePreset?: SchedulePresetConfig;
  summaryParts: string[];
  summaryLabel: string;
  omittedStepIds: number[];
  timerChangedStepIds: number[];
}

function buildMiseEnPlaceStep(recipe: Recipe, ingredients: Ingredient[]): RecipeStep {
  const parts: string[] = [];

  if (recipe.equipment && recipe.equipment.length > 0) {
    parts.push(`Utensilien bereitstellen: ${recipe.equipment.join(', ')}.`);
  }

  const requiredNames = ingredients
    .filter((ing) => !ing.optional && ing.name.trim())
    .map((ing) => ing.name.trim());
  const optionalNames = ingredients
    .filter((ing) => ing.optional && ing.name.trim())
    .map((ing) => ing.name.trim());

  if (requiredNames.length > 0) {
    parts.push(`Zutaten abwiegen & griffbereit stellen: ${requiredNames.join(', ')}.`);
  }
  if (optionalNames.length > 0) {
    parts.push(`Optional bereitlegen: ${optionalNames.join(', ')}.`);
  }

  parts.push(
    'Erst wenn alles abgewogen und griffbereit steht, mit dem nächsten Schritt starten – so arbeitest du entspannt ohne Hektik.',
  );

  return {
    id: 0,
    icon: 'Scale',
    title: 'Alles vorbereiten (Mise en Place)',
    text: parts.join('\n\n'),
    timerSec: null,
  };
}

/**
 * Pure transformation: returns a new Recipe instance adjusted for yeast type, schedule preset,
 * and workflow preference (Mise en Place vs. Direkt loskochen).
 * Never mutates the original recipe stored in localStorage.
 */
export function applyAdaptiveSelection(
  original: Recipe,
  selection: AdaptiveSelection | undefined,
): AdaptiveResult {
  const workflow: WorkflowMode = selection?.workflow ?? 'while-cooking';
  const workflowChanged = workflow === 'mise-en-place';
  const cfg = original.adaptiveConfig;
  const hasYeastOrSchedule = hasYeastOrScheduleSupport(original);

  if (!selection || (!hasYeastOrSchedule && !workflowChanged)) {
    return {
      recipe: original,
      isAdapted: false,
      yeastChanged: false,
      scheduleChanged: false,
      workflowChanged: false,
      yeastAdjustedBySchedule: false,
      summaryParts: [],
      summaryLabel: '',
      omittedStepIds: [],
      timerChangedStepIds: [],
    };
  }

  const defaultSel = getDefaultSelection(original);
  const canSwitchYeast = Boolean(
    hasYeastOrSchedule && cfg?.supportsYeastSwitch && original.ingredients.some(isYeastIngredient),
  );
  const yeast: YeastType = canSwitchYeast ? selection.yeast : 'fresh';
  const preset = hasYeastOrSchedule
    ? cfg?.schedulePresets?.find((p) => p.key === selection.schedule)
    : undefined;
  const defaultPresetKey = defaultSel.schedule;

  const yeastChanged = canSwitchYeast && yeast !== 'fresh';
  const scheduleChanged = Boolean(preset && preset.key !== defaultPresetKey);
  const isAdapted = yeastChanged || scheduleChanged || workflowChanged;

  if (!isAdapted) {
    return {
      recipe: original,
      isAdapted: false,
      yeastChanged: false,
      scheduleChanged: false,
      workflowChanged: false,
      yeastAdjustedBySchedule: false,
      activePreset: preset,
      summaryParts: [],
      summaryLabel: '',
      omittedStepIds: [],
      timerChangedStepIds: [],
    };
  }

  const dryRatio = cfg?.dryYeastRatio ?? 1 / 3;
  const scheduleYeastFactor = preset?.yeastFactor ?? 1;
  const yeastAdjustedBySchedule = Math.abs(scheduleYeastFactor - 1) > 0.001;

  // 1. Transform ingredients (never touch amount === 0)
  const nextIngredients: Ingredient[] =
    yeastChanged || yeastAdjustedBySchedule
      ? original.ingredients.map((ing) => {
          if (!isYeastIngredient(ing) || ing.amount === 0) return ing;

          let amount = ing.amount * scheduleYeastFactor;
          let name = ing.name;
          const notes: string[] = ing.note ? [ing.note] : [];

          if (yeast === 'dry') {
            amount = amount * dryRatio;
            name = ing.name.replace(/frisch\s*hefe/i, 'Trockenhefe');
            if (!/trockenhefe/i.test(name)) {
              name = 'Trockenhefe';
            }
            notes.push('ca. 1/3 statt Frischhefe');
          }

          if (yeastAdjustedBySchedule) {
            notes.push(
              scheduleYeastFactor < 1
                ? 'für lange Gare dezent reduziert'
                : 'für schnelle Gare erhöht',
            );
          }

          return {
            ...ing,
            name,
            amount: roundSmartAmount(amount),
            note: notes.length > 0 ? notes.join(' · ') : undefined,
          };
        })
      : original.ingredients;

  // 2. Transform steps (apply schedule overrides, omit steps, append dry yeast hint)
  const omittedStepIds: number[] = [];
  const timerChangedStepIds: number[] = [];
  let nextSteps: RecipeStep[];

  if (yeastChanged || scheduleChanged) {
    const overrideMap = new Map(
      (preset?.stepOverrides ?? []).map((ov) => [ov.stepId, ov]),
    );
    const tipStepIds = new Set(cfg?.yeastTipStepIds ?? []);
    const dryTip =
      cfg?.dryYeastTip ||
      'Hinweis (Trockenhefe): Trockenhefe direkt unter das Mehl mischen oder kurz in etwas lauwarmem Wasser aktivieren.';

    if (yeast === 'dry' && tipStepIds.size === 0) {
      const firstYeastStep = original.steps.find((s) => /hefe/i.test(`${s.title} ${s.text}`));
      if (firstYeastStep) tipStepIds.add(firstYeastStep.id);
    }

    nextSteps = [];
    for (const step of original.steps) {
      const ov = overrideMap.get(step.id);
      if (ov?.omit) {
        omittedStepIds.push(step.id);
        continue;
      }

      let updated: RecipeStep = { ...step };

      if (ov) {
        if (ov.title !== undefined) updated.title = ov.title;
        if (ov.text !== undefined) updated.text = ov.text;
        if (ov.icon !== undefined) updated.icon = ov.icon;
        if (ov.timerSec !== undefined) {
          if (updated.timerSec !== ov.timerSec) {
            timerChangedStepIds.push(step.id);
          }
          updated.timerSec = ov.timerSec;
        }
      }

      if (yeast === 'dry' && tipStepIds.has(step.id)) {
        updated.text = `${updated.text}\n\n${dryTip}`;
      }

      nextSteps.push(updated);
    }
  } else {
    nextSteps = original.steps;
  }

  // 3. Apply workflow mode: prepend a tailored Mise en Place step without renumbering existing IDs
  if (workflow === 'mise-en-place') {
    const prepStep = buildMiseEnPlaceStep(original, nextIngredients);
    nextSteps = [prepStep, ...nextSteps];
  }

  const summaryParts: string[] = [];
  if (canSwitchYeast && (yeastChanged || scheduleChanged)) {
    summaryParts.push(yeast === 'dry' ? 'Trockenhefe' : 'Frischhefe');
  }
  if (preset && (yeastChanged || scheduleChanged)) {
    summaryParts.push(preset.shortLabel);
  }
  if (workflow === 'mise-en-place') {
    summaryParts.push('Mise en Place');
  }

  const nextRecipe: Recipe = {
    ...original,
    ingredients: nextIngredients,
    steps: nextSteps,
  };

  return {
    recipe: nextRecipe,
    isAdapted: true,
    yeastChanged,
    scheduleChanged,
    workflowChanged,
    yeastAdjustedBySchedule,
    activePreset: preset,
    summaryParts,
    summaryLabel: summaryParts.join(' · '),
    omittedStepIds,
    timerChangedStepIds,
  };
}
