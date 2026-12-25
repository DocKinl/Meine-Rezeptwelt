import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Search,
  Plus,
  Upload,
  Download,
  X,
  Check,
  Lock,
  Unlock,
  Menu,
  Heart,
} from 'lucide-react';
import {
  ActiveTimer,
  AdaptiveSelection,
  Recipe,
  RecipeComment,
  RecipeStats,
} from './types/recipe';
import { STARTER_RECIPES, getRecipeCoverImage } from './data/starterRecipes';
import { useTimers, makeTimerKey } from './hooks/useTimers';
import { StickyTimerBar } from './components/StickyTimerBar';
import { RecipeCard } from './components/RecipeCard';
import { RecipeDetail } from './components/RecipeDetail';
import { CookMode } from './components/CookMode';
import { IngredientsDrawer } from './components/IngredientsDrawer';
import { RecipeEditorModal } from './components/RecipeEditorModal';
import { JsonImportExportModal } from './components/JsonImportExportModal';
import { CreatorModeModal } from './components/CreatorModeModal';
import { NavigationDrawer, type ListScope } from './components/NavigationDrawer';
import { AccountModal } from './components/AccountModal';
import { RecipeAssistantModal } from './components/RecipeAssistantModal';
import geschmacksacheLogo from './assets/images/geschmacksache_opt_spoon_leaf_1798207221609.jpg';
import { CREATOR_PIN } from './config/appConfig';
import {
  applyAdaptiveSelection,
  getDefaultSelection,
  hasAdaptiveSupport,
} from './utils/adaptive';
import { slugifyTitle } from './utils/formatters';

const RECIPES_STORAGE_KEY = 'geschmacksache_recipes_v1';
const REPEATS_STORAGE_KEY = 'geschmacksache_repeats_v1';
const COMMENTS_STORAGE_KEY = 'geschmacksache_comments_v1';
const STATS_STORAGE_KEY = 'geschmacksache_stats_v1';
const CREATOR_SESSION_KEY = 'geschmacksache_creator_session_v1';
const ADAPTIVE_STORAGE_KEY = 'geschmacksache_adaptive_v1';
const PERSONAL_EDITS_STORAGE_KEY = 'geschmacksache_personal_edits_v1';

const OLD_CIABATTA_STEP4_TEXT =
  '30–60 Min bei Raumtemperatur anspringen lassen, dann abgedeckt im Kühlschrank reifen lassen.';
const NEW_CIABATTA_STEP4_TEXT = 'Abgedeckt im Kühlschrank reifen lassen.';

const EMPTY_STATS: RecipeStats = {
  views: 0,
  likes: 0,
  likedByMe: false,
  ratings: [],
  myRating: null,
};

type ViewState =
  | { name: 'list' }
  | { name: 'detail'; recipeId: string }
  | { name: 'cook'; recipeId: string; stepIndex: number };

function migrateStarterRecipe(recipe: Recipe, starter: Recipe): Recipe {
  let updated = recipe;

  // Backfill keywords if missing on starter recipe
  if (updated.keywords === undefined && starter.keywords) {
    updated = { ...updated, keywords: [...starter.keywords] };
  }

  // Backfill equipment if missing on starter recipe
  if (updated.equipment === undefined && starter.equipment) {
    updated = { ...updated, equipment: [...starter.equipment] };
  }

  // Backfill AI image flag if missing on starter recipe
  if (updated.imageIsAiGenerated === undefined && starter.imageIsAiGenerated !== undefined) {
    updated = { ...updated, imageIsAiGenerated: starter.imageIsAiGenerated };
  }

  // Backfill adaptiveConfig if missing on starter recipe
  if (!updated.adaptiveConfig && starter.adaptiveConfig) {
    updated = { ...updated, adaptiveConfig: starter.adaptiveConfig };
  }

  // Migrate Ciabatta step 4 text & new parallel step order for steps 6, 7, 8
  if (updated.id === 'ciabatta-broetchen-backstahl') {
    let stepsChanged = false;
    let nextSteps = updated.steps.map((s) => {
      if (s.id === 4 && s.text.trim() === OLD_CIABATTA_STEP4_TEXT) {
        stepsChanged = true;
        return { ...s, text: NEW_CIABATTA_STEP4_TEXT };
      }
      return s;
    });

    const step6Idx = nextSteps.findIndex((s) => s.id === 6);
    const step7Idx = nextSteps.findIndex((s) => s.id === 7);
    const step8Idx = nextSteps.findIndex((s) => s.id === 8);

    const hasOldOrder =
      step6Idx >= 0 &&
      step7Idx >= 0 &&
      step8Idx >= 0 &&
      nextSteps[step6Idx].title === 'Abstechen & Formen' &&
      nextSteps[step7Idx].title === 'Stückgare' &&
      nextSteps[step8Idx].title === 'Backstahl vorheizen';

    const hasOldParallelLink = nextSteps.some(
      (s) => s.parallelGroup === 'gare-und-vorheizen',
    );

    if (hasOldOrder || hasOldParallelLink) {
      const starter6 = starter.steps.find((s) => s.id === 6);
      const starter7 = starter.steps.find((s) => s.id === 7);
      const starter8 = starter.steps.find((s) => s.id === 8);

      if (starter6 && starter7 && starter8) {
        nextSteps = nextSteps.map((s) => {
          if (s.id === 6) return { ...starter6 };
          if (s.id === 7) return { ...starter7 };
          if (s.id === 8) return { ...starter8 };
          return s;
        });
        stepsChanged = true;
      }
    }

    if (stepsChanged) {
      updated = { ...updated, steps: nextSteps };
    }
  }

  return updated;
}

const PIZZA_SAUCE_MIGRATION_KEY = 'geschmacksache_migrated_pizzasosse_v1';
const BUTTER_COOKIES_MIGRATION_KEY = 'geschmacksache_migrated_butterplaetzchen_v1';

function loadRecipes(): Recipe[] {
  try {
    const raw = localStorage.getItem(RECIPES_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(PIZZA_SAUCE_MIGRATION_KEY, '1');
      localStorage.setItem(BUTTER_COOKIES_MIGRATION_KEY, '1');
      return STARTER_RECIPES;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      const starterMap = new Map(STARTER_RECIPES.map((r) => [r.id, r]));
      const migrated = parsed.map((r: Recipe) => {
        const starter = starterMap.get(r.id);
        return starter ? migrateStarterRecipe(r, starter) : r;
      });

      const alreadyMigratedSauce = localStorage.getItem(PIZZA_SAUCE_MIGRATION_KEY) === '1';
      if (!alreadyMigratedSauce) {
        const hasPizzaSauce = migrated.some((r) =>
          /pizza\s*-?\s*(soß|soss|sauce)|tomaten\s*-?\s*(soß|soss|sauce)/i.test(`${r.id} ${r.title}`),
        );
        if (!hasPizzaSauce) {
          const sauceStarter = starterMap.get('klassische-pizzasosse');
          if (sauceStarter) {
            migrated.push(sauceStarter);
          }
        }
        localStorage.setItem(PIZZA_SAUCE_MIGRATION_KEY, '1');
      }

      const alreadyMigratedCookies = localStorage.getItem(BUTTER_COOKIES_MIGRATION_KEY) === '1';
      if (!alreadyMigratedCookies) {
        const hasCookies = migrated.some((r) => r.id === 'butterplaetzchen-verzierung');
        if (!hasCookies) {
          const cookieStarter = starterMap.get('butterplaetzchen-verzierung');
          if (cookieStarter) {
            migrated.push(cookieStarter);
          }
        }
        localStorage.setItem(BUTTER_COOKIES_MIGRATION_KEY, '1');
      }

      return migrated;
    }
    return STARTER_RECIPES;
  } catch {
    return STARTER_RECIPES;
  }
}

function loadRepeats(): Record<string, number> {
  try {
    const raw = localStorage.getItem(REPEATS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function loadComments(): Record<string, RecipeComment[]> {
  try {
    const raw = localStorage.getItem(COMMENTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function loadStats(): Record<string, RecipeStats> {
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function loadCreatorModeSession(): boolean {
  try {
    return sessionStorage.getItem(CREATOR_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function loadAdaptiveSelections(): Record<string, AdaptiveSelection> {
  try {
    const raw = localStorage.getItem(ADAPTIVE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function loadPersonalEdits(): Record<string, Recipe> {
  try {
    const raw = localStorage.getItem(PERSONAL_EDITS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export default function App() {
  const [recipes, setRecipes] = useState<Recipe[]>(() => loadRecipes());
  const [view, setView] = useState<ViewState>({ name: 'list' });
  const [listScope, setListScope] = useState<ListScope>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedKeywords, setSelectedKeywords] = useState<string[]>([]);
  const [navDrawerOpen, setNavDrawerOpen] = useState(false);

  // Per-recipe selected servings, checked ingredients, repeats, comments, stats, and session adaptive choices
  const [servingsByRecipe, setServingsByRecipe] = useState<Record<string, number>>({});
  const [checkedByRecipe, setCheckedByRecipe] = useState<Record<string, number[]>>({});
  const [completedRepeats, setCompletedRepeats] = useState<Record<string, number>>(() => loadRepeats());
  const [commentsByRecipe, setCommentsByRecipe] = useState<Record<string, RecipeComment[]>>(() =>
    loadComments(),
  );
  const [statsByRecipe, setStatsByRecipe] = useState<Record<string, RecipeStats>>(() =>
    loadStats(),
  );
  const [adaptiveByRecipe, setAdaptiveByRecipe] = useState<Record<string, AdaptiveSelection>>(() =>
    loadAdaptiveSelections(),
  );
  const [personalEditsByRecipe, setPersonalEditsByRecipe] = useState<Record<string, Recipe>>(() =>
    loadPersonalEdits(),
  );

  // Creator Mode (PIN-protected, stored solely for the current browser session)
  const [isCreatorMode, setIsCreatorMode] = useState<boolean>(() => loadCreatorModeSession());
  const [creatorModalOpen, setCreatorModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantMode, setAssistantMode] = useState<'configure' | 'start'>('configure');

  // Modals / Drawers
  const [ingredientsOpen, setIngredientsOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorMode, setEditorMode] = useState<'creator' | 'personal'>('creator');
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [jsonModal, setJsonModal] = useState<{ open: boolean; tab: 'import' | 'export' }>({
    open: false,
    tab: 'import',
  });

  // Subtle toast notification
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Support URL parameter ?admin=1 to open Creator Mode prompt
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('admin') === '1') {
        if (!isCreatorMode) {
          setCreatorModalOpen(true);
        }
        params.delete('admin');
        const nextSearch = params.toString();
        const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', nextUrl);
      }
    } catch {
      // Ignore URL parsing errors
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist app data
  useEffect(() => {
    try {
      localStorage.setItem(RECIPES_STORAGE_KEY, JSON.stringify(recipes));
    } catch {
      // Ignore quota errors
    }
  }, [recipes]);

  useEffect(() => {
    try {
      localStorage.setItem(REPEATS_STORAGE_KEY, JSON.stringify(completedRepeats));
    } catch {
      // Ignore quota errors
    }
  }, [completedRepeats]);

  useEffect(() => {
    try {
      localStorage.setItem(COMMENTS_STORAGE_KEY, JSON.stringify(commentsByRecipe));
    } catch {
      // Ignore quota errors
    }
  }, [commentsByRecipe]);

  useEffect(() => {
    try {
      localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(statsByRecipe));
    } catch {
      // Ignore quota errors
    }
  }, [statsByRecipe]);

  useEffect(() => {
    try {
      if (isCreatorMode) {
        sessionStorage.setItem(CREATOR_SESSION_KEY, '1');
      } else {
        sessionStorage.removeItem(CREATOR_SESSION_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [isCreatorMode]);

  useEffect(() => {
    try {
      localStorage.setItem(ADAPTIVE_STORAGE_KEY, JSON.stringify(adaptiveByRecipe));
    } catch {
      // Ignore storage errors
    }
  }, [adaptiveByRecipe]);

  useEffect(() => {
    try {
      localStorage.setItem(PERSONAL_EDITS_STORAGE_KEY, JSON.stringify(personalEditsByRecipe));
    } catch {
      // Ignore storage errors
    }
  }, [personalEditsByRecipe]);

  const {
    timers,
    startOrResumeTimer,
    pauseTimer,
    resetTimer,
    silenceTimer,
    getTimerForStep,
    getRemainingMs,
    syncWithRecipes,
  } = useTimers();

  // Layer 1: Personal edits override the displayed base without altering original recipes
  const baseWithPersonalEdits = useMemo(
    () => recipes.map((r) => personalEditsByRecipe[r.id] ?? r),
    [recipes, personalEditsByRecipe],
  );

  // Layer 2: Dynamic assistant adaptation (yeast/schedule) on top of the base recipe
  const effectiveRecipes = useMemo(
    () =>
      baseWithPersonalEdits.map((r) => {
        const sel = adaptiveByRecipe[r.id];
        return sel && hasAdaptiveSupport(r) ? applyAdaptiveSelection(r, sel).recipe : r;
      }),
    [baseWithPersonalEdits, adaptiveByRecipe],
  );

  useEffect(() => {
    syncWithRecipes(effectiveRecipes);
  }, [effectiveRecipes, syncWithRecipes]);

  const activeRecipe = useMemo(() => {
    if (view.name === 'list') return null;
    return recipes.find((r) => r.id === view.recipeId) || null;
  }, [recipes, view]);

  const activePersonalBase = useMemo(() => {
    if (!activeRecipe) return null;
    return personalEditsByRecipe[activeRecipe.id] ?? activeRecipe;
  }, [activeRecipe, personalEditsByRecipe]);

  const activeHasPersonalEdit = Boolean(activeRecipe && personalEditsByRecipe[activeRecipe.id]);

  const activeAdaptive = useMemo(() => {
    if (!activePersonalBase) return null;
    const selection =
      adaptiveByRecipe[activePersonalBase.id] ?? getDefaultSelection(activePersonalBase);
    return {
      selection,
      hasAssistant: hasAdaptiveSupport(activePersonalBase),
      ...applyAdaptiveSelection(activePersonalBase, selection),
    };
  }, [activePersonalBase, adaptiveByRecipe]);

  const effectiveActiveRecipe = activeAdaptive?.recipe ?? activePersonalBase;

  useEffect(() => {
    if (view.name !== 'list' && !activeRecipe) {
      setView({ name: 'list' });
    }
  }, [view.name, activeRecipe]);

  const getStats = useCallback(
    (recipeId: string): RecipeStats => statsByRecipe[recipeId] ?? EMPTY_STATS,
    [statsByRecipe],
  );

  // Favorites count
  const favoritesCount = useMemo(
    () => recipes.filter((r) => statsByRecipe[r.id]?.likedByMe).length,
    [recipes, statsByRecipe],
  );

  // Collect all unique keywords across all effective recipes for the drawer filter
  const allKeywords = useMemo(() => {
    const map = new Map<string, string>();
    effectiveRecipes.forEach((r) => {
      (r.keywords ?? []).forEach((kw) => {
        const trimmed = kw.trim();
        if (!trimmed) return;
        const lower = trimmed.toLowerCase();
        if (!map.has(lower)) {
          map.set(lower, trimmed);
        }
      });
    });
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b, 'de'));
  }, [effectiveRecipes]);

  useEffect(() => {
    const validLower = new Set(allKeywords.map((k) => k.toLowerCase()));
    setSelectedKeywords((prev) => {
      const next = prev.filter((k) => validLower.has(k.toLowerCase()));
      return next.length === prev.length ? prev : next;
    });
  }, [allKeywords]);

  const toggleKeyword = (keyword: string) => {
    setSelectedKeywords((prev) => {
      const exists = prev.some((k) => k.toLowerCase() === keyword.toLowerCase());
      if (exists) {
        return prev.filter((k) => k.toLowerCase() !== keyword.toLowerCase());
      }
      return [...prev, keyword];
    });
    if (view.name !== 'list') {
      setView({ name: 'list' });
    }
  };

  const resetAllFilters = () => {
    setSelectedKeywords([]);
    setListScope('all');
    setSearchQuery('');
  };

  const filteredRecipes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const selectedLower = selectedKeywords.map((k) => k.toLowerCase());

    return effectiveRecipes.filter((r) => {
      // Scope filter (All vs Favorites)
      if (listScope === 'favorites' && !statsByRecipe[r.id]?.likedByMe) {
        return false;
      }

      const recipeKeywordsLower = (r.keywords ?? []).map((k) => k.toLowerCase());

      // Keyword filter (all selected keywords must match)
      if (selectedLower.length > 0) {
        const matchesAll = selectedLower.every((sel) => recipeKeywordsLower.includes(sel));
        if (!matchesAll) return false;
      }

      // Text search
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.subtitle.toLowerCase().includes(q) ||
        r.prepMode.toLowerCase().includes(q) ||
        recipeKeywordsLower.some((kw) => kw.includes(q)) ||
        r.ingredients.some((ing) => ing.name.toLowerCase().includes(q))
      );
    });
  }, [effectiveRecipes, searchQuery, selectedKeywords, listScope, statsByRecipe]);

  // Open recipe detail and increment view count once per opening
  const handleOpenRecipe = (recipeId: string) => {
    setStatsByRecipe((prev) => {
      const current = prev[recipeId] ?? EMPTY_STATS;
      return {
        ...prev,
        [recipeId]: {
          ...current,
          views: current.views + 1,
        },
      };
    });
    setView({ name: 'detail', recipeId });
    window.scrollTo({ top: 0 });
  };

  const handleToggleLike = (recipeId: string) => {
    setStatsByRecipe((prev) => {
      const current = prev[recipeId] ?? EMPTY_STATS;
      const nextLiked = !current.likedByMe;
      return {
        ...prev,
        [recipeId]: {
          ...current,
          likedByMe: nextLiked,
          likes: Math.max(0, current.likes + (nextLiked ? 1 : -1)),
        },
      };
    });
  };

  const handleRateRecipe = (recipeId: string, stars: number) => {
    setStatsByRecipe((prev) => {
      const current = prev[recipeId] ?? EMPTY_STATS;
      let nextRatings = [...current.ratings];

      if (current.myRating !== null) {
        // Replace previous user rating so changing rating doesn't duplicate
        const idx = nextRatings.lastIndexOf(current.myRating);
        if (idx >= 0) {
          nextRatings[idx] = stars;
        } else {
          nextRatings.push(stars);
        }
      } else {
        nextRatings.push(stars);
      }

      return {
        ...prev,
        [recipeId]: {
          ...current,
          ratings: nextRatings,
          myRating: stars,
        },
      };
    });
    showToast(`Mit ${stars} ${stars === 1 ? 'Stern' : 'Sternen'} bewertet`);
  };

  const getServings = (recipe: Recipe) => servingsByRecipe[recipe.id] ?? recipe.baseServings;
  const setServings = (recipeId: string, next: number) => {
    setServingsByRecipe((prev) => ({ ...prev, [recipeId]: next }));
  };

  const getCheckedSet = (recipeId: string) => new Set(checkedByRecipe[recipeId] ?? []);
  const toggleIngredient = (recipeId: string, idx: number) => {
    setCheckedByRecipe((prev) => {
      const current = new Set(prev[recipeId] ?? []);
      if (current.has(idx)) current.delete(idx);
      else current.add(idx);
      return { ...prev, [recipeId]: Array.from(current) };
    });
  };
  const resetIngredientChecks = (recipeId: string) => {
    setCheckedByRecipe((prev) => ({ ...prev, [recipeId]: [] }));
  };

  const toggleRepeatRound = (recipeId: string, stepId: number, round: number) => {
    const key = `${recipeId}::${stepId}`;
    setCompletedRepeats((prev) => {
      const current = prev[key] ?? 0;
      const next = round === current ? round - 1 : round;
      return { ...prev, [key]: Math.max(0, next) };
    });
  };

  // Comments CRUD per recipe ID
  const handleAddComment = (recipeId: string, text: string) => {
    const newComment: RecipeComment = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text,
      createdAt: new Date().toISOString(),
    };
    setCommentsByRecipe((prev) => ({
      ...prev,
      [recipeId]: [newComment, ...(prev[recipeId] ?? [])],
    }));
    showToast('Notiz gespeichert');
  };

  const handleUpdateComment = (recipeId: string, commentId: string, text: string) => {
    setCommentsByRecipe((prev) => ({
      ...prev,
      [recipeId]: (prev[recipeId] ?? []).map((c) =>
        c.id === commentId ? { ...c, text, updatedAt: new Date().toISOString() } : c,
      ),
    }));
    showToast('Notiz aktualisiert');
  };

  const handleDeleteComment = (recipeId: string, commentId: string) => {
    setCommentsByRecipe((prev) => ({
      ...prev,
      [recipeId]: (prev[recipeId] ?? []).filter((c) => c.id !== commentId),
    }));
    showToast('Notiz gelöscht');
  };

  // Creator Mode handlers (uses centralized CREATOR_PIN)
  const handleUnlockCreatorMode = (pinInput: string): string | null => {
    if (pinInput !== CREATOR_PIN) {
      return 'Falsche PIN. Bitte versuche es erneut.';
    }
    setIsCreatorMode(true);
    showToast('Ersteller-Modus entsperrt');
    return null;
  };

  const handleLockCreatorMode = () => {
    setIsCreatorMode(false);
    if (editorMode === 'creator') {
      setEditorOpen(false);
      setEditingRecipe(null);
    }
    setJsonModal((prev) => ({ ...prev, open: false }));
    showToast('Ersteller-Modus gesperrt');
  };

  const clearStaleTimersForAdaptation = (
    baseRecipe: Recipe,
    prevSelection: AdaptiveSelection | undefined,
    nextSelection: AdaptiveSelection | undefined,
  ): number => {
    const prevSteps = applyAdaptiveSelection(baseRecipe, prevSelection).recipe.steps;
    const nextSteps = applyAdaptiveSelection(baseRecipe, nextSelection).recipe.steps;
    const nextById = new Map(nextSteps.map((s) => [s.id, s]));

    let cleared = 0;
    timers
      .filter((t) => t.recipeId === baseRecipe.id)
      .forEach((t) => {
        const prevStep = prevSteps.find((s) => s.id === t.stepId);
        const nextStep = nextById.get(t.stepId);
        if (!nextStep || !nextStep.timerSec || (prevStep && prevStep.timerSec !== nextStep.timerSec)) {
          resetTimer(makeTimerKey(baseRecipe.id, t.stepId));
          cleared++;
        }
      });

    // If currently in Cook Mode, keep the user anchored on the same stepId (or clamp cleanly)
    if (view.name === 'cook' && view.recipeId === baseRecipe.id) {
      const currentStep = prevSteps[Math.min(view.stepIndex, prevSteps.length - 1)];
      const nextIdx = currentStep ? nextSteps.findIndex((s) => s.id === currentStep.id) : 0;
      setView({
        name: 'cook',
        recipeId: baseRecipe.id,
        stepIndex: nextIdx >= 0 ? nextIdx : Math.max(0, Math.min(view.stepIndex, nextSteps.length - 1)),
      });
    }

    return cleared;
  };

  const handleApplyAdaptive = (recipe: Recipe, nextSel: AdaptiveSelection) => {
    const prevSel = adaptiveByRecipe[recipe.id];
    const cleared = clearStaleTimersForAdaptation(recipe, prevSel, nextSel);
    setAdaptiveByRecipe((prev) => ({ ...prev, [recipe.id]: nextSel }));
    const res = applyAdaptiveSelection(recipe, nextSel);
    if (cleared > 0) {
      showToast(
        `Angepasst (${res.summaryLabel}) · ${cleared} alter Timer zurückgesetzt`,
      );
    } else if (res.isAdapted) {
      showToast(`Angepasst: ${res.summaryLabel}`);
    } else {
      showToast('Original-Rezept aktiv');
    }
  };

  const handleResetAdaptive = (recipe: Recipe) => {
    const prevSel = adaptiveByRecipe[recipe.id];
    const defaultSel = getDefaultSelection(recipe);
    const cleared = clearStaleTimersForAdaptation(recipe, prevSel, defaultSel);
    setAdaptiveByRecipe((prev) => {
      const next = { ...prev };
      delete next[recipe.id];
      return next;
    });
    if (cleared > 0) {
      showToast('Original-Rezept wiederhergestellt · alter Timer zurückgesetzt');
    } else {
      showToast('Original-Rezept wiederhergestellt');
    }
  };

  const handleSaveAdaptiveVariant = (
    baseRecipe: Recipe,
    adaptedRecipe: Recipe,
    summaryLabel: string,
  ) => {
    const existingIds = new Set(recipes.map((r) => r.id));
    const baseSlug = slugifyTitle(`${baseRecipe.title}-${summaryLabel}`);
    let id = baseSlug;
    let counter = 2;
    while (existingIds.has(id)) {
      id = `${baseSlug}-${counter++}`;
    }

    // Renumber steps strictly 1..N (e.g. if Mise en Place step id=0 was prepended) while keeping parallelWith links valid
    const hasZeroId = adaptedRecipe.steps.some((s) => s.id <= 0);
    const idMap = new Map<number, number>();
    const normalizedSteps = hasZeroId
      ? adaptedRecipe.steps.map((s, idx) => {
          const nextId = idx + 1;
          idMap.set(s.id, nextId);
          return s;
        }).map((s) => ({
          ...s,
          id: idMap.get(s.id) ?? s.id,
          ...(typeof s.parallelWith === 'number'
            ? { parallelWith: idMap.get(s.parallelWith) ?? s.parallelWith }
            : {}),
        }))
      : adaptedRecipe.steps;

    const cover = getRecipeCoverImage(baseRecipe);
    const variant: Recipe = {
      ...adaptedRecipe,
      steps: normalizedSteps,
      id,
      title: `${baseRecipe.title} (${summaryLabel})`,
      imageUrl: cover,
      imageIsAiGenerated: baseRecipe.imageIsAiGenerated,
      // Omit adaptiveConfig on saved snapshot variant so its converted values stay exact
      adaptiveConfig: undefined,
    };

    setRecipes((prev) => [variant, ...prev]);
    // Reset adaptive override on original so original stays pristine
    setAdaptiveByRecipe((prev) => {
      const next = { ...prev };
      delete next[baseRecipe.id];
      return next;
    });
    setView({ name: 'detail', recipeId: variant.id });
    showToast(`Variante „${variant.title}“ gespeichert`);
  };

  const handleJumpToTimer = (timer: ActiveTimer) => {
    const recipe = effectiveRecipes.find((r) => r.id === timer.recipeId);
    if (!recipe) return;
    const stepIdx = recipe.steps.findIndex((s) => s.id === timer.stepId);
    setView({
      name: 'cook',
      recipeId: recipe.id,
      stepIndex: stepIdx >= 0 ? stepIdx : 0,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResumeFromBar = (timer: ActiveTimer) => {
    const recipe = effectiveRecipes.find((r) => r.id === timer.recipeId);
    if (!recipe) return;
    const idx = recipe.steps.findIndex((s) => s.id === timer.stepId);
    if (idx < 0) return;
    startOrResumeTimer(recipe, recipe.steps[idx], idx);
  };

  const handleSaveRecipe = (saved: Recipe) => {
    setRecipes((prev) => {
      const exists = prev.some((r) => r.id === saved.id);
      if (exists) {
        return prev.map((r) => (r.id === saved.id ? saved : r));
      }
      return [saved, ...prev];
    });
    setEditorOpen(false);
    setEditingRecipe(null);
    setView({ name: 'detail', recipeId: saved.id });
    showToast(`„${saved.title}“ gespeichert`);
  };

  const handleSavePersonalEdit = (originalRecipe: Recipe, saved: Recipe) => {
    const prevEffective =
      effectiveRecipes.find((r) => r.id === originalRecipe.id) ?? originalRecipe;
    const nextById = new Map(saved.steps.map((s) => [s.id, s]));

    let cleared = 0;
    timers
      .filter((t) => t.recipeId === originalRecipe.id)
      .forEach((t) => {
        const prevStep = prevEffective.steps.find((s) => s.id === t.stepId);
        const nextStep = nextById.get(t.stepId);
        if (
          !nextStep ||
          !nextStep.timerSec ||
          (prevStep && prevStep.timerSec !== nextStep.timerSec)
        ) {
          resetTimer(makeTimerKey(originalRecipe.id, t.stepId));
          cleared++;
        }
      });

    const override: Recipe = {
      ...saved,
      id: originalRecipe.id,
      adaptiveConfig: originalRecipe.adaptiveConfig,
    };
    setPersonalEditsByRecipe((prev) => ({
      ...prev,
      [originalRecipe.id]: override,
    }));
    setEditorOpen(false);
    setEditingRecipe(null);
    showToast(
      cleared > 0
        ? 'Eigene Anpassung gespeichert · alter Timer zurückgesetzt'
        : 'Eigene Anpassung gespeichert',
    );
  };

  const handleRestoreOriginalRecipe = (originalRecipe: Recipe) => {
    const prevEffective =
      effectiveRecipes.find((r) => r.id === originalRecipe.id) ?? originalRecipe;
    const nextById = new Map(originalRecipe.steps.map((s) => [s.id, s]));

    let cleared = 0;
    timers
      .filter((t) => t.recipeId === originalRecipe.id)
      .forEach((t) => {
        const prevStep = prevEffective.steps.find((s) => s.id === t.stepId);
        const nextStep = nextById.get(t.stepId);
        if (
          !nextStep ||
          !nextStep.timerSec ||
          (prevStep && prevStep.timerSec !== nextStep.timerSec)
        ) {
          resetTimer(makeTimerKey(originalRecipe.id, t.stepId));
          cleared++;
        }
      });

    setPersonalEditsByRecipe((prev) => {
      const next = { ...prev };
      delete next[originalRecipe.id];
      return next;
    });
    setAdaptiveByRecipe((prev) => {
      const next = { ...prev };
      delete next[originalRecipe.id];
      return next;
    });

    if (view.name === 'cook' && view.recipeId === originalRecipe.id) {
      setView({
        name: 'cook',
        recipeId: originalRecipe.id,
        stepIndex: Math.max(0, Math.min(view.stepIndex, originalRecipe.steps.length - 1)),
      });
    }

    showToast(
      cleared > 0
        ? 'Original-Rezept wiederhergestellt · alter Timer zurückgesetzt'
        : 'Original-Rezept wiederhergestellt',
    );
  };

  const handleDeleteRecipe = (recipe: Recipe) => {
    setRecipes((prev) => prev.filter((r) => r.id !== recipe.id));
    setPersonalEditsByRecipe((prev) => {
      const next = { ...prev };
      delete next[recipe.id];
      return next;
    });
    setAdaptiveByRecipe((prev) => {
      const next = { ...prev };
      delete next[recipe.id];
      return next;
    });
    setView({ name: 'list' });
    showToast(`„${recipe.title}“ gelöscht`);
  };

  const handleImportRecipes = (incoming: Recipe[], mode: 'merge' | 'replace') => {
    if (mode === 'replace') {
      setRecipes(incoming);
      setPersonalEditsByRecipe({});
      setAdaptiveByRecipe({});
      setView({ name: 'list' });
      showToast(`${incoming.length} Rezept${incoming.length === 1 ? '' : 'e'} geladen`);
      return;
    }

    setRecipes((prev) => {
      const map = new Map(prev.map((r) => [r.id, r]));
      incoming.forEach((r) => map.set(r.id, r));
      return Array.from(map.values());
    });
    showToast(`${incoming.length} Rezept${incoming.length === 1 ? '' : 'e'} importiert`);
  };

  const handleResetDefaults = () => {
    setRecipes(STARTER_RECIPES);
    setPersonalEditsByRecipe({});
    setAdaptiveByRecipe({});
    setCompletedRepeats({});
    setView({ name: 'list' });
    showToast('Start-Rezepte wiederhergestellt');
  };

  const hasStickyTimerBar = timers.length > 0;
  const hasActiveFilter =
    Boolean(searchQuery.trim()) || selectedKeywords.length > 0 || listScope === 'favorites';

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1F1B16] flex flex-col">
      {/* Always-visible Sticky Timer Bar when at least one timer is active/paused/finished */}
      <StickyTimerBar
        timers={timers}
        getRemainingMs={getRemainingMs}
        onJumpToTimer={handleJumpToTimer}
        onPause={pauseTimer}
        onResume={handleResumeFromBar}
        onDismiss={resetTimer}
        onSilence={silenceTimer}
      />

      {/* Main Header with Hamburger Menu Icon top-left */}
      {view.name !== 'cook' && (
        <header className="border-b border-[#E2DDD3] bg-[#FAF8F5]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
            <div className="flex items-center gap-2 min-w-0 shrink-0">
              <button
                type="button"
                onClick={() => setNavDrawerOpen(true)}
                className="min-w-[44px] min-h-[44px] -ml-2 rounded-xl flex items-center justify-center text-[#1F1B16] hover:bg-[#F1EDE6] cursor-pointer transition-colors relative shrink-0"
                aria-label="Menü öffnen"
              >
                <Menu className="w-6 h-6" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setListScope('all');
                  setView({ name: 'list' });
                }}
                className="flex items-center gap-2.5 font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#1F1B16] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <img
                  src={geschmacksacheLogo}
                  alt=""
                  aria-hidden="true"
                  className="w-8 h-8 rounded-lg object-cover border border-black/10 shrink-0"
                />
                <span>Geschmacksache</span>
              </button>
            </div>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5C554C]">
              <button
                type="button"
                onClick={() => {
                  setListScope('all');
                  setView({ name: 'list' });
                }}
                className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  view.name === 'list' && listScope === 'all'
                    ? 'text-[#1F1B16] font-semibold'
                    : 'hover:text-[#1F1B16]'
                }`}
              >
                Rezepte
              </button>
              <button
                type="button"
                onClick={() => {
                  setListScope('favorites');
                  setView({ name: 'list' });
                }}
                className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  view.name === 'list' && listScope === 'favorites'
                    ? 'text-[#1F1B16] font-semibold'
                    : 'hover:text-[#1F1B16]'
                }`}
              >
                Favoriten
              </button>
              {isCreatorMode && (
                <>
                  <button
                    type="button"
                    onClick={() => setJsonModal({ open: true, tab: 'import' })}
                    className="hover:text-[#1F1B16] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Importieren
                  </button>
                  <button
                    type="button"
                    onClick={() => setJsonModal({ open: true, tab: 'export' })}
                    className="hover:text-[#1F1B16] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Exportieren
                  </button>
                </>
              )}
            </nav>

            {isCreatorMode ? (
              <button
                type="button"
                onClick={() => {
                  setEditingRecipe(null);
                  setEditorOpen(true);
                }}
                className="min-h-[42px] px-4 rounded-xl bg-[#2D5A3D] hover:bg-[#21442D] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Neues Rezept</span>
                <span className="sm:hidden">Neu</span>
              </button>
            ) : (
              <div className="w-[44px] shrink-0 hidden md:block" aria-hidden="true" />
            )}
          </div>
        </header>
      )}

      {/* Views */}
      {view.name === 'list' && (
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-8 pb-12">
          {/* Editorial Intro + Search Toolbar */}
          <div className="mb-6 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div>
              {listScope !== 'favorites' && (
                <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.16em] text-[#2D5A3D] mb-2">
                  Deine Küche · Deine Rezepte · Dein Geschmack
                </p>
              )}
              <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#1F1B16] leading-tight">
                {listScope === 'favorites' ? 'Deine Favoriten' : 'Kochen ist Geschmacksache.'}
              </h1>
              <p className="text-base sm:text-lg text-[#5C554C] mt-2.5 max-w-[54ch]">
                {listScope === 'favorites'
                  ? 'Alle Rezepte, die du mit einem Herz markiert hast.'
                  : 'Finde Inspiration. Passe Rezepte an. Koche auf deine Art.'}
              </p>
            </div>

            <div className="w-full lg:w-[380px] shrink-0">
              <div className="relative">
                <Search className="w-5 h-5 text-[#5C554C] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rezept, Zutat oder Tag suchen..."
                  aria-label="Rezept, Zutat oder Tag suchen"
                  className="w-full min-h-[50px] pl-12 pr-10 rounded-2xl bg-white border border-[#D4CEC3] text-base text-[#1F1B16] placeholder:text-[#8A8277]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="w-8 h-8 flex items-center justify-center rounded-lg text-[#5C554C] hover:bg-[#F1EDE6] absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                    aria-label="Suche löschen"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Count + Discreet Active Filter Chip + Creator-only JSON Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-[#E2DDD3]">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-sm font-medium text-[#5C554C] tabular-nums">
                {filteredRecipes.length}{' '}
                {filteredRecipes.length === 1 ? 'Rezept' : 'Rezepte'}
                {searchQuery ? ` für „${searchQuery}“` : ''}
              </span>

              {listScope === 'favorites' && (
                <button
                  type="button"
                  onClick={() => setListScope('all')}
                  className="min-h-[30px] px-2.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#FEE2E2] transition-colors"
                >
                  <Heart className="w-3 h-3 fill-[#B91C1C]" />
                  Favoriten
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              {selectedKeywords.map((kw) => (
                <button
                  key={kw}
                  type="button"
                  onClick={() => toggleKeyword(kw)}
                  className="min-h-[30px] px-2.5 rounded-lg bg-[#EBF2ED] border border-[#C6DCCD] text-[#21442D] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#DAE8DE] transition-colors"
                >
                  Filter aktiv: {kw}
                  <X className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>

            {isCreatorMode && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setJsonModal({ open: true, tab: 'import' })}
                  className="min-h-[42px] px-3.5 rounded-xl bg-white border border-[#E2DDD3] hover:bg-[#F1EDE6] text-[#1F1B16] text-sm font-medium flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
                >
                  <Upload className="w-4 h-4 text-[#5C554C]" />
                  JSON importieren
                </button>
                <button
                  type="button"
                  onClick={() => setJsonModal({ open: true, tab: 'export' })}
                  className="min-h-[42px] px-3.5 rounded-xl bg-white border border-[#E2DDD3] hover:bg-[#F1EDE6] text-[#1F1B16] text-sm font-medium flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors"
                >
                  <Download className="w-4 h-4 text-[#5C554C]" />
                  JSON exportieren
                </button>
              </div>
            )}
          </div>

          {/* Recipe Grid */}
          {filteredRecipes.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredRecipes.map((recipe) => {
                const orig = recipes.find((r) => r.id === recipe.id);
                const hasEdit = Boolean(personalEditsByRecipe[recipe.id]);
                const hasAdapt =
                  Boolean(adaptiveByRecipe[recipe.id]) &&
                  Boolean(orig && applyAdaptiveSelection(personalEditsByRecipe[recipe.id] ?? orig, adaptiveByRecipe[recipe.id]).isAdapted);
                return (
                  <RecipeCard
                    key={recipe.id}
                    recipe={recipe}
                    stats={getStats(recipe.id)}
                    activeTimers={timers.filter((t) => t.recipeId === recipe.id)}
                    isCustomized={hasEdit || hasAdapt}
                    onOpen={() => handleOpenRecipe(recipe.id)}
                    onToggleLike={() => handleToggleLike(recipe.id)}
                  />
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-[#E2DDD3] p-12 text-center">
              {listScope === 'favorites' && favoritesCount === 0 ? (
                <>
                  <Heart className="w-10 h-10 text-[#C8C0B4] mx-auto mb-3" />
                  <p className="font-display text-2xl font-semibold text-[#1F1B16]">
                    Noch keine Favoriten markiert
                  </p>
                  <p className="text-sm text-[#5C554C] mt-2">
                    Tippe bei einem Rezept auf das Herz-Symbol, um es hier schnell wiederzufinden.
                  </p>
                  <button
                    type="button"
                    onClick={() => setListScope('all')}
                    className="mt-5 min-h-[46px] px-5 rounded-xl bg-[#2D5A3D] hover:bg-[#21442D] text-sm font-semibold text-white cursor-pointer"
                  >
                    Alle Rezepte anzeigen
                  </button>
                </>
              ) : (
                <>
                  <p className="font-display text-2xl font-semibold text-[#1F1B16]">
                    Kein Rezept gefunden
                  </p>
                  <p className="text-sm text-[#5C554C] mt-2">
                    {hasActiveFilter
                      ? 'Versuche einen anderen Suchbegriff oder hebe die Filterauswahl auf.'
                      : 'Aktuell sind keine Rezepte vorhanden.'}
                  </p>
                  {hasActiveFilter && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="mt-5 min-h-[46px] px-5 rounded-xl bg-[#F1EDE6] hover:bg-[#E2DDD3] text-sm font-semibold text-[#1F1B16] cursor-pointer"
                    >
                      Filter zurücksetzen
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </main>
      )}

      {view.name === 'detail' &&
        activeRecipe &&
        activePersonalBase &&
        effectiveActiveRecipe &&
        activeAdaptive && (
          <main className="flex-1">
            <RecipeDetail
              recipe={effectiveActiveRecipe}
              servings={getServings(activeRecipe)}
              onChangeServings={(next) => setServings(activeRecipe.id, next)}
              checkedIngredients={getCheckedSet(activeRecipe.id)}
              onToggleIngredient={(idx) => toggleIngredient(activeRecipe.id, idx)}
              onBack={() => setView({ name: 'list' })}
              onStartCookMode={(stepIdx) => {
                setView({ name: 'cook', recipeId: activeRecipe.id, stepIndex: stepIdx });
                window.scrollTo({ top: 0 });
              }}
              onStartWithQuestions={() => {
                setAssistantMode('start');
                setAssistantOpen(true);
              }}
              isCreatorMode={isCreatorMode}
              onEdit={() => {
                setEditorMode('creator');
                setEditingRecipe(activeRecipe);
                setEditorOpen(true);
              }}
              onDelete={() => handleDeleteRecipe(activeRecipe)}
              comments={commentsByRecipe[activeRecipe.id] ?? []}
              onAddComment={(text) => handleAddComment(activeRecipe.id, text)}
              onUpdateComment={(commentId, text) =>
                handleUpdateComment(activeRecipe.id, commentId, text)
              }
              onDeleteComment={(commentId) => handleDeleteComment(activeRecipe.id, commentId)}
              stats={getStats(activeRecipe.id)}
              onToggleLike={() => handleToggleLike(activeRecipe.id)}
              onRate={(stars) => handleRateRecipe(activeRecipe.id, stars)}
              getTimerForStep={getTimerForStep}
              getRemainingMs={getRemainingMs}
              hasAssistant={activeAdaptive.hasAssistant}
              isAdapted={activeAdaptive.isAdapted}
              adaptiveSummary={activeAdaptive.summaryLabel}
              onOpenAssistant={() => {
                setAssistantMode('configure');
                setAssistantOpen(true);
              }}
              onResetAdaptive={() => handleResetAdaptive(activePersonalBase)}
              hasPersonalEdit={activeHasPersonalEdit}
              onEditPersonal={() => {
                setEditorMode('personal');
                setEditingRecipe(activePersonalBase);
                setEditorOpen(true);
              }}
              onRestoreOriginal={() => handleRestoreOriginalRecipe(activeRecipe)}
            />
          </main>
        )}

      {view.name === 'cook' && activeRecipe && effectiveActiveRecipe && activeAdaptive && (
        <CookMode
          recipe={effectiveActiveRecipe}
          stepIndex={view.stepIndex}
          onChangeStep={(nextIdx) => {
            setView({ name: 'cook', recipeId: activeRecipe.id, stepIndex: nextIdx });
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onExit={() => {
            setView({ name: 'detail', recipeId: activeRecipe.id });
            window.scrollTo({ top: 0 });
          }}
          onOpenIngredients={() => setIngredientsOpen(true)}
          getTimerForStep={getTimerForStep}
          getRemainingMs={getRemainingMs}
          onStartTimer={startOrResumeTimer}
          onPauseTimer={pauseTimer}
          onResetTimer={resetTimer}
          onSilenceTimer={silenceTimer}
          completedRepeats={completedRepeats}
          onToggleRepeat={toggleRepeatRound}
          hasStickyTimerBar={hasStickyTimerBar}
          hasAssistant={activeAdaptive.hasAssistant}
          isAdapted={activeAdaptive.isAdapted}
          adaptiveSummary={activeAdaptive.summaryLabel}
          onOpenAssistant={() => {
            setAssistantMode('configure');
            setAssistantOpen(true);
          }}
          onResetAdaptive={() =>
            handleResetAdaptive(activePersonalBase ?? activeRecipe)
          }
        />
      )}

      {/* Quiet Footer with discreet Creator Mode lock toggle */}
      {view.name !== 'cook' && (
        <footer className="mt-auto border-t border-[#E2DDD3] bg-[#FAF8F5]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between gap-4 text-xs text-[#6B6257]">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={geschmacksacheLogo}
                alt=""
                aria-hidden="true"
                className="w-6 h-6 rounded-md object-cover border border-black/10 shrink-0"
              />
              <div className="min-w-0">
                <span className="font-semibold text-[#1F1B16] block leading-tight">
                  Geschmacksache
                </span>
                <span className="hidden sm:block text-[10px] uppercase tracking-[0.12em] text-[#6B6257] mt-0.5 truncate">
                  Deine Küche · Deine Rezepte · Dein Geschmack
                </span>
              </div>
            </div>

            {isCreatorMode ? (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-[#2D5A3D] font-medium">
                  <Unlock className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Ersteller-Modus aktiv</span>
                </span>
                <button
                  type="button"
                  onClick={handleLockCreatorMode}
                  className="min-h-[34px] px-3 rounded-lg bg-[#F1EDE6] hover:bg-[#E2DDD3] text-[#1F1B16] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Ersteller-Modus sperren
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setCreatorModalOpen(true)}
                className="min-h-[36px] px-2.5 rounded-lg hover:bg-[#F1EDE6] hover:text-[#1F1B16] flex items-center gap-1.5 transition-colors cursor-pointer"
                aria-label="Ersteller-Modus öffnen"
                title="Ersteller-Modus"
              >
                <Lock className="w-3.5 h-3.5 opacity-60" />
              </button>
            )}
          </div>
        </footer>
      )}

      {/* Left-Side Slide-Over Navigation Drawer */}
      <NavigationDrawer
        open={navDrawerOpen}
        onClose={() => setNavDrawerOpen(false)}
        scope={listScope}
        onSelectScope={(nextScope) => {
          setListScope(nextScope);
          setView({ name: 'list' });
        }}
        totalCount={recipes.length}
        favoritesCount={favoritesCount}
        filteredCount={filteredRecipes.length}
        allKeywords={allKeywords}
        selectedKeywords={selectedKeywords}
        onToggleKeyword={toggleKeyword}
        onResetFilters={resetAllFilters}
        onOpenAccount={() => setAccountModalOpen(true)}
      />

      {/* Prepared Account / Login Modal */}
      <AccountModal open={accountModalOpen} onClose={() => setAccountModalOpen(false)} />

      {/* Ingredients Drawer (in Cook Mode – uses adapted ingredients) */}
      {activeRecipe && effectiveActiveRecipe && (
        <IngredientsDrawer
          open={ingredientsOpen}
          onClose={() => setIngredientsOpen(false)}
          recipe={effectiveActiveRecipe}
          servings={getServings(activeRecipe)}
          onChangeServings={(next) => setServings(activeRecipe.id, next)}
          checkedIndices={getCheckedSet(activeRecipe.id)}
          onToggleIngredient={(idx) => toggleIngredient(activeRecipe.id, idx)}
          onResetChecks={() => resetIngredientChecks(activeRecipe.id)}
        />
      )}

      {/* Dynamic Recipe Assistant / Pre-Cook Start Modal */}
      {activeRecipe && activePersonalBase && activeAdaptive && (
        <RecipeAssistantModal
          open={assistantOpen}
          mode={assistantMode}
          recipe={activePersonalBase}
          servings={getServings(activeRecipe)}
          currentSelection={activeAdaptive.selection}
          onClose={() => setAssistantOpen(false)}
          onApply={(nextSel) => {
            handleApplyAdaptive(activePersonalBase, nextSel);
            if (assistantMode === 'start') {
              setView({ name: 'cook', recipeId: activeRecipe.id, stepIndex: 0 });
              window.scrollTo({ top: 0 });
            }
          }}
          onReset={() => handleResetAdaptive(activePersonalBase)}
          onSaveAsVariant={(adapted, label) =>
            handleSaveAdaptiveVariant(activePersonalBase, adapted, label)
          }
        />
      )}

      {/* Creator Mode PIN Modal */}
      <CreatorModeModal
        open={creatorModalOpen}
        isCreatorMode={isCreatorMode}
        onClose={() => setCreatorModalOpen(false)}
        onUnlock={handleUnlockCreatorMode}
        onLock={handleLockCreatorMode}
      />

      {/* Recipe Editor Modal (creator mode for base/new recipes, personal mode for local overrides) */}
      {(editorMode === 'personal' || isCreatorMode) && (
        <RecipeEditorModal
          open={editorOpen}
          mode={editorMode}
          initialRecipe={editingRecipe}
          existingIds={recipes.map((r) => r.id)}
          onClose={() => {
            setEditorOpen(false);
            setEditingRecipe(null);
          }}
          onSave={(saved) => {
            if (editorMode === 'personal' && activeRecipe) {
              handleSavePersonalEdit(activeRecipe, saved);
            } else {
              handleSaveRecipe(saved);
            }
          }}
        />
      )}

      {/* JSON Import / Export Modal (only reachable in Creator Mode) */}
      {isCreatorMode && (
        <JsonImportExportModal
          open={jsonModal.open}
          initialTab={jsonModal.tab}
          recipes={recipes}
          onClose={() => setJsonModal((prev) => ({ ...prev, open: false }))}
          onImport={handleImportRecipes}
          onResetDefaults={handleResetDefaults}
        />
      )}

      {/* Quiet Toast Feedback */}
      {toast && (
        <div
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] px-5 py-3 rounded-2xl bg-[#1F1B16] text-white text-sm font-medium shadow-xl flex items-center gap-2 whitespace-nowrap pointer-events-none"
          role="status"
          aria-live="polite"
        >
          <Check className="w-4 h-4 text-[#86EFAC]" />
          {toast}
        </div>
      )}
    </div>
  );
}
