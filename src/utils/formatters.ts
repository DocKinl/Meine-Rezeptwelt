import { Recipe, Ingredient, RecipeStep } from '../types/recipe';

export function getAverageRating(ratings: number[]): { avg: number; formatted: string; count: number } {
  if (!ratings || ratings.length === 0) {
    return { avg: 0, formatted: '–', count: 0 };
  }
  const sum = ratings.reduce((acc, v) => acc + v, 0);
  const avg = sum / ratings.length;
  return {
    avg,
    formatted: `${avg.toFixed(1).replace('.', ',')} / 5`,
    count: ratings.length,
  };
}

/**
 * Total estimated duration of a recipe summed from all step timers (in seconds).
 */
export function getTotalTimerSeconds(recipe: Recipe): number {
  return recipe.steps.reduce((sum, step) => {
    if (step.timerSec && step.timerSec > 0) {
      return sum + step.timerSec;
    }
    return sum;
  }, 0);
}

/**
 * Formats seconds into readable German duration string (e.g. "16 Std. 35 Min." or "25 Min.").
 */
export function formatTotalDuration(totalSec: number): string {
  if (!totalSec || totalSec <= 0) return 'Ohne Timer';
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = Math.floor(totalSec % 60);

  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours} Std.`);
  if (minutes > 0) parts.push(`${minutes} Min.`);
  if (hours === 0 && minutes === 0 && seconds > 0) parts.push(`${seconds} Sek.`);
  return parts.join(' ');
}

/**
 * Formats milliseconds into crisp kitchen countdown string (HH:MM:SS or MM:SS).
 */
export function formatCountdownMs(ms: number): string {
  const safeMs = Math.max(0, ms);
  const totalSec = Math.ceil(safeMs / 1000);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

/**
 * Formats a scaled ingredient amount cleanly in German locale (comma decimal separator).
 * Values with amount === 0 (like "n.B.") stay unchanged.
 */
export function formatScaledAmount(amount: number, baseServings: number, targetServings: number): string {
  if (amount === 0) return '';
  const safeBase = baseServings > 0 ? baseServings : 1;
  const scaled = (amount * targetServings) / safeBase;
  const rounded = Math.round(scaled * 100) / 100;

  if (Number.isInteger(rounded)) {
    return String(rounded);
  }
  // Keep 1 decimal if clean, otherwise max 2
  const oneDecimal = Math.round(rounded * 10) / 10;
  const formatted = Math.abs(rounded - oneDecimal) < 0.005
    ? oneDecimal.toFixed(1)
    : rounded.toFixed(2).replace(/0$/, '');

  return formatted.replace('.', ',');
}

/**
 * Converts seconds to { hours, minutes, seconds } for the editor.
 */
export function splitSeconds(totalSec: number | null): { hours: number; minutes: number; seconds: number } {
  if (!totalSec || totalSec <= 0) {
    return { hours: 0, minutes: 0, seconds: 0 };
  }
  return {
    hours: Math.floor(totalSec / 3600),
    minutes: Math.floor((totalSec % 3600) / 60),
    seconds: Math.floor(totalSec % 60),
  };
}

/**
 * Generates a URL/storage-safe slug ID from a recipe title.
 */
export function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return base || `rezept-${Date.now()}`;
}

export interface ValidationResult {
  valid: boolean;
  recipes?: Recipe[];
  error?: string;
}

/**
 * Validates pasted/uploaded JSON string against the exact recipe schema.
 * Accepts either a single Recipe object or an array of Recipe objects.
 */
export function parseAndValidateRecipesJson(raw: string): ValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: 'Bitte füge zuerst einen JSON-Text ein.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unbekannter Syntaxfehler';
    return {
      valid: false,
      error: `Ungültiges JSON-Format. Bitte prüfe Kommas, Klammern und Anführungszeichen. (${msg})`,
    };
  }

  const list = Array.isArray(parsed) ? parsed : [parsed];
  if (list.length === 0) {
    return { valid: false, error: 'Die JSON-Liste ist leer. Mindestens ein Rezept wird benötigt.' };
  }

  const validated: Recipe[] = [];

  for (let i = 0; i < list.length; i++) {
    const item = list[i] as Record<string, unknown>;
    const label = `Rezept #${i + 1}`;

    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { valid: false, error: `${label}: Muss ein JSON-Objekt sein.` };
    }
    if (typeof item.id !== 'string' || !item.id.trim()) {
      return { valid: false, error: `${label}: Das Feld "id" fehlt oder ist kein Text.` };
    }
    if (typeof item.title !== 'string' || !item.title.trim()) {
      return { valid: false, error: `${label} ("${item.id}"): Das Feld "title" fehlt oder ist leer.` };
    }
    if (typeof item.subtitle !== 'string') {
      item.subtitle = '';
    }
    if (typeof item.baseServings !== 'number' || !Number.isFinite(item.baseServings) || item.baseServings <= 0) {
      return {
        valid: false,
        error: `${label} ("${item.title}"): "baseServings" muss eine positive Zahl sein.`,
      };
    }
    if (typeof item.servingsLabel !== 'string' || !item.servingsLabel.trim()) {
      return {
        valid: false,
        error: `${label} ("${item.title}"): Das Feld "servingsLabel" fehlt (z. B. "Stück" oder "Portionen").`,
      };
    }
    if (typeof item.prepMode !== 'string') {
      item.prepMode = 'Von Hand';
    }
    if (!Array.isArray(item.ingredients) || item.ingredients.length === 0) {
      return {
        valid: false,
        error: `${label} ("${item.title}"): "ingredients" muss eine nicht-leere Liste sein.`,
      };
    }

    const ingredients: Ingredient[] = [];
    for (let j = 0; j < item.ingredients.length; j++) {
      const ing = item.ingredients[j] as Record<string, unknown>;
      if (!ing || typeof ing !== 'object') {
        return { valid: false, error: `${label} – Zutat #${j + 1}: Ungültiges Objekt.` };
      }
      if (typeof ing.name !== 'string' || !ing.name.trim()) {
        return { valid: false, error: `${label} – Zutat #${j + 1}: "name" fehlt.` };
      }
      if (typeof ing.amount !== 'number' || !Number.isFinite(ing.amount) || ing.amount < 0) {
        return {
          valid: false,
          error: `${label} – Zutat "${ing.name}": "amount" muss eine Zahl ≥ 0 sein (0 für "n.B.").`,
        };
      }
      if (typeof ing.unit !== 'string') {
        return { valid: false, error: `${label} – Zutat "${ing.name}": "unit" muss ein Text sein.` };
      }
      const cleanIng: Ingredient = {
        name: ing.name.trim(),
        amount: ing.amount,
        unit: ing.unit.trim(),
      };
      if (typeof ing.note === 'string' && ing.note.trim()) cleanIng.note = ing.note.trim();
      if (typeof ing.optional === 'boolean') cleanIng.optional = ing.optional;
      ingredients.push(cleanIng);
    }

    if (!Array.isArray(item.steps) || item.steps.length === 0) {
      return {
        valid: false,
        error: `${label} ("${item.title}"): "steps" muss mindestens einen Schritt enthalten.`,
      };
    }

    const steps: RecipeStep[] = [];
    const seenStepIds = new Set<number>();
    for (let k = 0; k < item.steps.length; k++) {
      const st = item.steps[k] as Record<string, unknown>;
      if (!st || typeof st !== 'object') {
        return { valid: false, error: `${label} – Schritt #${k + 1}: Ungültiges Objekt.` };
      }
      const stepId = typeof st.id === 'number' && Number.isFinite(st.id) ? st.id : k + 1;
      if (seenStepIds.has(stepId)) {
        return {
          valid: false,
          error: `${label} – Schritt #${k + 1}: Doppelte Schritt-ID (${stepId}). Jede ID im Rezept muss eindeutig sein.`,
        };
      }
      seenStepIds.add(stepId);

      if (typeof st.title !== 'string' || !st.title.trim()) {
        return { valid: false, error: `${label} – Schritt #${k + 1}: "title" fehlt.` };
      }
      if (typeof st.text !== 'string' || !st.text.trim()) {
        return { valid: false, error: `${label} – Schritt "${st.title}": "text" fehlt.` };
      }

      let timerSec: number | null = null;
      if (st.timerSec !== null && st.timerSec !== undefined) {
        if (typeof st.timerSec !== 'number' || !Number.isFinite(st.timerSec) || st.timerSec < 0) {
          return {
            valid: false,
            error: `${label} – Schritt "${st.title}": "timerSec" muss null oder eine Zahl ≥ 0 sein.`,
          };
        }
        timerSec = st.timerSec > 0 ? Math.round(st.timerSec) : null;
      }

      const cleanStep: RecipeStep = {
        id: stepId,
        icon: typeof st.icon === 'string' && st.icon.trim() ? st.icon.trim() : 'Utensils',
        title: st.title.trim(),
        text: st.text.trim(),
        timerSec,
      };
      if (typeof st.repeat === 'number' && Number.isFinite(st.repeat) && st.repeat > 1) {
        cleanStep.repeat = Math.round(st.repeat);
      }
      if (typeof st.imageUrl === 'string' && st.imageUrl.trim()) {
        cleanStep.imageUrl = st.imageUrl.trim();
      }
      if (typeof st.imageIsAiGenerated === 'boolean') {
        cleanStep.imageIsAiGenerated = st.imageIsAiGenerated;
      }
      if (typeof st.parallelGroup === 'string' && st.parallelGroup.trim()) {
        cleanStep.parallelGroup = st.parallelGroup.trim();
      }
      if (typeof st.parallelWith === 'number' && Number.isFinite(st.parallelWith)) {
        cleanStep.parallelWith = st.parallelWith;
      }
      steps.push(cleanStep);
    }

    const recipe: Recipe = {
      id: (item.id as string).trim(),
      title: (item.title as string).trim(),
      subtitle: typeof item.subtitle === 'string' ? item.subtitle.trim() : '',
      baseServings: item.baseServings as number,
      servingsLabel: (item.servingsLabel as string).trim(),
      prepMode: typeof item.prepMode === 'string' && item.prepMode.trim() ? item.prepMode.trim() : 'Von Hand',
      ingredients,
      steps,
    };
    if (Array.isArray(item.keywords)) {
      const cleanKeywords = Array.from(
        new Set(
          item.keywords
            .filter((k): k is string => typeof k === 'string')
            .map((k) => k.trim())
            .filter(Boolean),
        ),
      );
      if (cleanKeywords.length > 0) {
        recipe.keywords = cleanKeywords;
      }
    }
    if (Array.isArray(item.equipment)) {
      const cleanEquipment = Array.from(
        new Set(
          item.equipment
            .filter((eq): eq is string => typeof eq === 'string')
            .map((eq) => eq.trim())
            .filter(Boolean),
        ),
      );
      if (cleanEquipment.length > 0) {
        recipe.equipment = cleanEquipment;
      }
    }
    if (typeof item.imageUrl === 'string' && item.imageUrl.trim()) {
      recipe.imageUrl = item.imageUrl.trim();
    }
    if (typeof item.imageIsAiGenerated === 'boolean') {
      recipe.imageIsAiGenerated = item.imageIsAiGenerated;
    }
    if (item.adaptiveConfig && typeof item.adaptiveConfig === 'object' && !Array.isArray(item.adaptiveConfig)) {
      recipe.adaptiveConfig = item.adaptiveConfig as Recipe['adaptiveConfig'];
    }

    validated.push(recipe);
  }

  return { valid: true, recipes: validated };
}
