import { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  ChevronDown,
  ChevronUp,
  AlertCircle,
} from 'lucide-react';
import { Ingredient, Recipe, RecipeStep } from '../types/recipe';
import { STEP_ICON_OPTIONS, getStepIcon } from '../utils/icons';
import { slugifyTitle, splitSeconds } from '../utils/formatters';

interface RecipeEditorModalProps {
  open: boolean;
  initialRecipe: Recipe | null; // null = create new
  existingIds: string[];
  mode?: 'creator' | 'personal';
  onClose: () => void;
  onSave: (recipe: Recipe) => void;
}

interface DraftStep {
  id: number;
  icon: string;
  title: string;
  text: string;
  hours: string;
  minutes: string;
  seconds: string;
  repeat: string;
  imageUrl: string;
  parallelGroup?: string;
  parallelWith?: number;
}

interface DraftIngredient {
  name: string;
  amount: string;
  unit: string;
  note: string;
  optional: boolean;
}

function toDraftStep(step: RecipeStep): DraftStep {
  const { hours, minutes, seconds } = splitSeconds(step.timerSec);
  return {
    id: step.id,
    icon: step.icon || 'Utensils',
    title: step.title,
    text: step.text,
    hours: hours > 0 ? String(hours) : '',
    minutes: minutes > 0 ? String(minutes) : '',
    seconds: seconds > 0 ? String(seconds) : '',
    repeat: step.repeat && step.repeat > 1 ? String(step.repeat) : '',
    imageUrl: step.imageUrl || '',
    parallelGroup: step.parallelGroup,
    parallelWith: step.parallelWith,
  };
}

function toDraftIngredient(ing: Ingredient): DraftIngredient {
  return {
    name: ing.name,
    amount: String(ing.amount),
    unit: ing.unit,
    note: ing.note || '',
    optional: Boolean(ing.optional),
  };
}

export function RecipeEditorModal({
  open,
  initialRecipe,
  existingIds,
  mode = 'creator',
  onClose,
  onSave,
}: RecipeEditorModalProps) {
  const isPersonal = mode === 'personal';
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [baseServings, setBaseServings] = useState('4');
  const [servingsLabel, setServingsLabel] = useState('Stück');
  const [prepMode, setPrepMode] = useState('Von Hand');
  const [keywordsText, setKeywordsText] = useState('');
  const [equipmentText, setEquipmentText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageIsAiGenerated, setImageIsAiGenerated] = useState(false);
  const [ingredients, setIngredients] = useState<DraftIngredient[]>([]);
  const [steps, setSteps] = useState<DraftStep[]>([]);
  const [openIconPickerIdx, setOpenIconPickerIdx] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setOpenIconPickerIdx(null);

    if (initialRecipe) {
      setTitle(initialRecipe.title);
      setSubtitle(initialRecipe.subtitle);
      setBaseServings(String(initialRecipe.baseServings));
      setServingsLabel(initialRecipe.servingsLabel);
      setPrepMode(initialRecipe.prepMode);
      setKeywordsText((initialRecipe.keywords ?? []).join(', '));
      setEquipmentText((initialRecipe.equipment ?? []).join(', '));
      setImageUrl(initialRecipe.imageUrl || '');
      setImageIsAiGenerated(Boolean(initialRecipe.imageIsAiGenerated));
      setIngredients(initialRecipe.ingredients.map(toDraftIngredient));
      setSteps(initialRecipe.steps.map(toDraftStep));
    } else {
      setTitle('');
      setSubtitle('');
      setBaseServings('4');
      setServingsLabel('Stück');
      setPrepMode('Von Hand');
      setKeywordsText('');
      setEquipmentText('');
      setImageUrl('');
      setImageIsAiGenerated(false);
      setIngredients([{ name: '', amount: '', unit: 'g', note: '', optional: false }]);
      setSteps([
        {
          id: 1,
          icon: 'Utensils',
          title: '',
          text: '',
          hours: '',
          minutes: '',
          seconds: '',
          repeat: '',
          imageUrl: '',
        },
      ]);
    }
  }, [open, initialRecipe]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const updateIngredient = (idx: number, patch: Partial<DraftIngredient>) => {
    setIngredients((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const addIngredient = () => {
    setIngredients((prev) => [...prev, { name: '', amount: '', unit: 'g', note: '', optional: false }]);
  };

  const removeIngredient = (idx: number) => {
    setIngredients((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateStep = (idx: number, patch: Partial<DraftStep>) => {
    setSteps((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const addStep = () => {
    const maxId = steps.reduce((m, s) => Math.max(m, s.id), 0);
    setSteps((prev) => [
      ...prev,
      {
        id: maxId + 1,
        icon: 'Utensils',
        title: '',
        text: '',
        hours: '',
        minutes: '',
        seconds: '',
        repeat: '',
        imageUrl: '',
      },
    ]);
  };

  const removeStep = (idx: number) => {
    setSteps((prev) => prev.filter((_, i) => i !== idx));
    if (openIconPickerIdx === idx) setOpenIconPickerIdx(null);
  };

  const moveStep = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= steps.length) return;
    setSteps((prev) => {
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[target];
      next[target] = temp;
      return next;
    });
    setOpenIconPickerIdx(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Bitte gib einen Rezepttitel ein.');
      return;
    }

    const parsedServings = Number(baseServings.replace(',', '.'));
    if (!Number.isFinite(parsedServings) || parsedServings <= 0) {
      setError('Die Basis-Portionszahl muss größer als 0 sein.');
      return;
    }

    const cleanIngredients: Ingredient[] = [];
    for (let i = 0; i < ingredients.length; i++) {
      const ing = ingredients[i];
      if (!ing.name.trim()) continue;
      const amtRaw = ing.amount.trim().replace(',', '.');
      const amt = amtRaw === '' ? 0 : Number(amtRaw);
      if (!Number.isFinite(amt) || amt < 0) {
        setError(`Zutat "${ing.name}": Bitte eine gültige Menge (Zahl ≥ 0) eingeben.`);
        return;
      }
      const obj: Ingredient = {
        name: ing.name.trim(),
        amount: amt,
        unit: ing.unit.trim() || (amt === 0 ? 'n.B.' : ''),
      };
      if (ing.note.trim()) obj.note = ing.note.trim();
      if (ing.optional) obj.optional = true;
      cleanIngredients.push(obj);
    }

    if (cleanIngredients.length === 0) {
      setError('Bitte füge mindestens eine Zutat hinzu.');
      return;
    }

    const cleanSteps: RecipeStep[] = [];
    const seenIds = new Set<number>();
    let nextFallbackId = 1;

    for (let i = 0; i < steps.length; i++) {
      const st = steps[i];
      if (!st.title.trim() && !st.text.trim()) continue;
      if (!st.title.trim()) {
        setError(`Schritt #${i + 1}: Bitte einen Titel angeben.`);
        return;
      }
      if (!st.text.trim()) {
        setError(`Schritt "${st.title}": Bitte eine Beschreibung angeben.`);
        return;
      }

      const h = Math.max(0, Number(st.hours) || 0);
      const m = Math.max(0, Number(st.minutes) || 0);
      const s = Math.max(0, Number(st.seconds) || 0);
      const totalSec = Math.round(h * 3600 + m * 60 + s);

      let stepId = st.id;
      while (seenIds.has(stepId)) {
        stepId = nextFallbackId++;
      }
      seenIds.add(stepId);

      const obj: RecipeStep = {
        id: stepId,
        icon: st.icon || 'Utensils',
        title: st.title.trim(),
        text: st.text.trim(),
        timerSec: totalSec > 0 ? totalSec : null,
      };

      const rep = Math.round(Number(st.repeat) || 0);
      if (rep > 1) obj.repeat = rep;
      if (st.imageUrl.trim()) obj.imageUrl = st.imageUrl.trim();
      if (st.parallelGroup) obj.parallelGroup = st.parallelGroup;
      if (typeof st.parallelWith === 'number') obj.parallelWith = st.parallelWith;
      cleanSteps.push(obj);
    }

    if (cleanSteps.length === 0) {
      setError('Bitte füge mindestens einen Zubereitungsschritt hinzu.');
      return;
    }

    let id = initialRecipe?.id;
    if (!id) {
      const baseSlug = slugifyTitle(cleanTitle);
      id = baseSlug;
      let counter = 2;
      while (existingIds.includes(id)) {
        id = `${baseSlug}-${counter++}`;
      }
    }

    const cleanKeywords = Array.from(
      new Set(
        keywordsText
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean),
      ),
    );

    const cleanEquipment = Array.from(
      new Set(
        equipmentText
          .split(',')
          .map((eq) => eq.trim())
          .filter(Boolean),
      ),
    );

    const saved: Recipe = {
      id,
      title: cleanTitle,
      subtitle: subtitle.trim(),
      baseServings: parsedServings,
      servingsLabel: servingsLabel.trim() || 'Portionen',
      prepMode: prepMode.trim() || 'Von Hand',
      ingredients: cleanIngredients,
      steps: cleanSteps,
    };
    if (cleanKeywords.length > 0) {
      saved.keywords = cleanKeywords;
    }
    if (cleanEquipment.length > 0) {
      saved.equipment = cleanEquipment;
    }
    if (imageUrl.trim()) {
      saved.imageUrl = imageUrl.trim();
    }
    if (imageIsAiGenerated) {
      saved.imageIsAiGenerated = true;
    } else if (initialRecipe?.imageIsAiGenerated === true) {
      saved.imageIsAiGenerated = false;
    }
    if (initialRecipe?.adaptiveConfig) {
      saved.adaptiveConfig = initialRecipe.adaptiveConfig;
    }

    onSave(saved);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={
        isPersonal ? 'Eigene Anpassung' : initialRecipe ? 'Rezept bearbeiten' : 'Neues Rezept'
      }
    >
      <form
        onSubmit={handleSubmit}
        className="w-full sm:max-w-3xl max-h-[94vh] bg-[#FAF8F5] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-white border-b border-[#E2DDD3] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-semibold text-[#1F1B16]">
              {isPersonal ? 'Eigene Anpassung' : initialRecipe ? 'Rezept bearbeiten' : 'Neues Rezept'}
            </h2>
            {isPersonal && initialRecipe && (
              <p className="text-xs text-[#5C554C] truncate mt-0.5">{initialRecipe.title}</p>
            )}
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

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-6 space-y-8">
          {isPersonal && (
            <div className="p-4 rounded-2xl bg-[#EBF2ED] border border-[#C6DCCD] text-[#21442D] text-sm leading-relaxed">
              Deine Änderungen werden lokal auf diesem Gerät gespeichert. Das ursprüngliche Rezept
              bleibt unverändert und kann jederzeit wiederhergestellt werden.
            </div>
          )}

          {error && (
            <div className="p-4 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm font-medium flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Basisdaten */}
          <section className="space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#1F1B16]">Grunddaten</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block sm:col-span-2">
                <span className="text-sm font-medium text-[#1F1B16] block mb-1.5">Titel *</span>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="z. B. Bauernbrot aus dem Topf"
                  className="w-full min-h-[48px] px-4 rounded-xl bg-white border border-[#D4CEC3] text-[#1F1B16] text-base"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="text-sm font-medium text-[#1F1B16] block mb-1.5">Kurzbeschreibung</span>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="z. B. Saftige Krume, kräftige Kruste"
                  className="w-full min-h-[48px] px-4 rounded-xl bg-white border border-[#D4CEC3] text-[#1F1B16] text-base"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-[#1F1B16] block mb-1.5">Basis-Menge *</span>
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={baseServings}
                  onChange={(e) => setBaseServings(e.target.value)}
                  className="w-full min-h-[48px] px-4 rounded-xl bg-white border border-[#D4CEC3] text-[#1F1B16] text-base tabular-nums"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-[#1F1B16] block mb-1.5">Einheit (Label)</span>
                <input
                  type="text"
                  value={servingsLabel}
                  onChange={(e) => setServingsLabel(e.target.value)}
                  placeholder="Stück, Portionen, Teiglinge..."
                  className="w-full min-h-[48px] px-4 rounded-xl bg-white border border-[#D4CEC3] text-[#1F1B16] text-base"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-[#1F1B16] block mb-1.5">Zubereitungsart</span>
                <input
                  type="text"
                  value={prepMode}
                  onChange={(e) => setPrepMode(e.target.value)}
                  placeholder="Von Hand, Küchenmaschine, Ofen..."
                  className="w-full min-h-[48px] px-4 rounded-xl bg-white border border-[#D4CEC3] text-[#1F1B16] text-base"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-[#1F1B16] block mb-1.5">
                  Titelbild-URL (optional)
                </span>
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://... oder /src/assets/..."
                  className="w-full min-h-[48px] px-4 rounded-xl bg-white border border-[#D4CEC3] text-[#1F1B16] text-base"
                />
                <span className="mt-2 flex items-center gap-2 text-xs text-[#5C554C] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={imageIsAiGenerated}
                    onChange={(e) => setImageIsAiGenerated(e.target.checked)}
                    className="w-4 h-4 accent-[#2D5A3D] rounded cursor-pointer"
                  />
                  Dieses Bild wurde mit KI erstellt
                </span>
              </label>

              <label className="block sm:col-span-2">
                <span className="text-sm font-medium text-[#1F1B16] block mb-1.5">
                  Keywords / Tags (optional, durch Komma trennen)
                </span>
                <input
                  type="text"
                  value={keywordsText}
                  onChange={(e) => setKeywordsText(e.target.value)}
                  placeholder="z. B. Brot, Backstahl, Von Hand, Kalte Gare"
                  className="w-full min-h-[48px] px-4 rounded-xl bg-white border border-[#D4CEC3] text-[#1F1B16] text-base"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="text-sm font-medium text-[#1F1B16] block mb-1.5">
                  Benötigte Gegenstände (optional, durch Komma trennen)
                </span>
                <input
                  type="text"
                  value={equipmentText}
                  onChange={(e) => setEquipmentText(e.target.value)}
                  placeholder="z. B. Große Schüssel, Handrührgerät, Backpapier"
                  className="w-full min-h-[48px] px-4 rounded-xl bg-white border border-[#D4CEC3] text-[#1F1B16] text-base"
                />
              </label>
            </div>
          </section>

          {/* Zutaten */}
          <section className="space-y-3 pt-4 border-t border-[#E2DDD3]">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-lg font-semibold text-[#1F1B16]">Zutaten</h3>
              <button
                type="button"
                onClick={addIngredient}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#EBF2ED] hover:bg-[#DAE8DE] text-[#2D5A3D] text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Zutat
              </button>
            </div>

            <div className="space-y-3">
              {ingredients.map((ing, idx) => (
                <div
                  key={idx}
                  className="p-3.5 bg-white rounded-2xl border border-[#E2DDD3] space-y-2.5"
                >
                  <div className="grid grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={ing.name}
                      onChange={(e) => updateIngredient(idx, { name: e.target.value })}
                      placeholder="Zutat"
                      className="col-span-12 sm:col-span-5 min-h-[44px] px-3 rounded-xl border border-[#D4CEC3] text-sm"
                    />
                    <input
                      type="text"
                      inputMode="decimal"
                      value={ing.amount}
                      onChange={(e) => updateIngredient(idx, { amount: e.target.value })}
                      placeholder="0 = n.B."
                      className="col-span-5 sm:col-span-3 min-h-[44px] px-3 rounded-xl border border-[#D4CEC3] text-sm font-mono tabular-nums"
                    />
                    <input
                      type="text"
                      value={ing.unit}
                      onChange={(e) => updateIngredient(idx, { unit: e.target.value })}
                      placeholder="g / ml / EL"
                      className="col-span-5 sm:col-span-3 min-h-[44px] px-3 rounded-xl border border-[#D4CEC3] text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => removeIngredient(idx)}
                      className="col-span-2 sm:col-span-1 min-h-[44px] rounded-xl text-[#5C554C] hover:text-[#991B1B] hover:bg-[#FEF2F2] flex items-center justify-center cursor-pointer"
                      aria-label="Zutat entfernen"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      type="text"
                      value={ing.note}
                      onChange={(e) => updateIngredient(idx, { note: e.target.value })}
                      placeholder="Notiz (optional, z. B. kalt)"
                      className="flex-1 min-w-[160px] min-h-[40px] px-3 rounded-xl border border-[#E2DDD3] bg-[#FAF8F5] text-xs"
                    />
                    <label className="flex items-center gap-2 text-xs font-medium text-[#5C554C] cursor-pointer min-h-[40px] px-1">
                      <input
                        type="checkbox"
                        checked={ing.optional}
                        onChange={(e) => updateIngredient(idx, { optional: e.target.checked })}
                        className="w-4 h-4 accent-[#2D5A3D] rounded"
                      />
                      Optional
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Schritte */}
          <section className="space-y-3 pt-4 border-t border-[#E2DDD3]">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-lg font-semibold text-[#1F1B16]">Schritte</h3>
              <button
                type="button"
                onClick={addStep}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#EBF2ED] hover:bg-[#DAE8DE] text-[#2D5A3D] text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Schritt
              </button>
            </div>

            <div className="space-y-4">
              {steps.map((st, idx) => {
                const SelectedIcon = getStepIcon(st.icon);
                const pickerOpen = openIconPickerIdx === idx;

                return (
                  <div
                    key={`${st.id}-${idx}`}
                    className="p-4 bg-white rounded-2xl border border-[#E2DDD3] space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#5C554C] tabular-nums">
                        Schritt {idx + 1}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveStep(idx, -1)}
                          disabled={idx === 0}
                          className="min-w-[36px] min-h-[36px] rounded-lg hover:bg-[#F1EDE6] disabled:opacity-30 flex items-center justify-center cursor-pointer"
                          aria-label="Nach oben"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveStep(idx, 1)}
                          disabled={idx === steps.length - 1}
                          className="min-w-[36px] min-h-[36px] rounded-lg hover:bg-[#F1EDE6] disabled:opacity-30 flex items-center justify-center cursor-pointer"
                          aria-label="Nach unten"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeStep(idx)}
                          className="min-w-[36px] min-h-[36px] rounded-lg text-[#5C554C] hover:text-[#991B1B] hover:bg-[#FEF2F2] flex items-center justify-center cursor-pointer"
                          aria-label="Schritt entfernen"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setOpenIconPickerIdx(pickerOpen ? null : idx)}
                        className="min-h-[48px] px-3 rounded-xl bg-[#EBF2ED] text-[#2D5A3D] flex items-center gap-1.5 cursor-pointer shrink-0"
                        title="Symbol wählen"
                      >
                        <SelectedIcon className="w-5 h-5" />
                        {pickerOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>

                      <input
                        type="text"
                        value={st.title}
                        onChange={(e) => updateStep(idx, { title: e.target.value })}
                        placeholder="Schritt-Titel, z. B. Teig falten"
                        className="flex-1 min-h-[48px] px-3.5 rounded-xl border border-[#D4CEC3] text-sm font-medium"
                      />
                    </div>

                    {/* Visual Icon Picker */}
                    {pickerOpen && (
                      <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 p-2.5 bg-[#FAF8F5] rounded-xl border border-[#E2DDD3]">
                        {STEP_ICON_OPTIONS.map((opt) => {
                          const OptIcon = opt.component;
                          const isSelected = st.icon === opt.name;
                          return (
                            <button
                              key={opt.name}
                              type="button"
                              onClick={() => {
                                updateStep(idx, { icon: opt.name });
                                setOpenIconPickerIdx(null);
                              }}
                              className={`p-2 rounded-xl flex flex-col items-center gap-1 text-center cursor-pointer transition-colors ${
                                isSelected
                                  ? 'bg-[#2D5A3D] text-white'
                                  : 'bg-white hover:bg-[#EBF2ED] text-[#1F1B16]'
                              }`}
                            >
                              <OptIcon className="w-5 h-5" />
                              <span className="text-[10px] leading-tight line-clamp-1">{opt.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <textarea
                      value={st.text}
                      onChange={(e) => updateStep(idx, { text: e.target.value })}
                      rows={3}
                      placeholder="Anweisung für diesen Schritt..."
                      className="w-full p-3.5 rounded-xl border border-[#D4CEC3] text-sm leading-relaxed resize-y"
                    />

                    {/* Timer (Std / Min / Sek) + Repeat */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <label className="block">
                        <span className="text-xs text-[#5C554C] block mb-1">Timer Std.</span>
                        <input
                          type="number"
                          min="0"
                          value={st.hours}
                          onChange={(e) => updateStep(idx, { hours: e.target.value })}
                          placeholder="0"
                          className="w-full min-h-[42px] px-3 rounded-xl border border-[#D4CEC3] text-sm font-mono tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs text-[#5C554C] block mb-1">Timer Min.</span>
                        <input
                          type="number"
                          min="0"
                          value={st.minutes}
                          onChange={(e) => updateStep(idx, { minutes: e.target.value })}
                          placeholder="0"
                          className="w-full min-h-[42px] px-3 rounded-xl border border-[#D4CEC3] text-sm font-mono tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs text-[#5C554C] block mb-1">Timer Sek.</span>
                        <input
                          type="number"
                          min="0"
                          max="59"
                          value={st.seconds}
                          onChange={(e) => updateStep(idx, { seconds: e.target.value })}
                          placeholder="0"
                          className="w-full min-h-[42px] px-3 rounded-xl border border-[#D4CEC3] text-sm font-mono tabular-nums"
                        />
                      </label>
                      <label className="block">
                        <span className="text-xs text-[#5C554C] block mb-1">Durchgänge</span>
                        <input
                          type="number"
                          min="0"
                          value={st.repeat}
                          onChange={(e) => updateStep(idx, { repeat: e.target.value })}
                          placeholder="optional"
                          className="w-full min-h-[42px] px-3 rounded-xl border border-[#D4CEC3] text-sm font-mono tabular-nums"
                        />
                      </label>
                    </div>

                    <input
                      type="url"
                      value={st.imageUrl}
                      onChange={(e) => updateStep(idx, { imageUrl: e.target.value })}
                      placeholder="Optionales Schritt-Bild (URL)"
                      className="w-full min-h-[40px] px-3 rounded-xl border border-[#E2DDD3] bg-[#FAF8F5] text-xs"
                    />
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-4 pb-safe bg-white border-t border-[#E2DDD3] flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] px-5 rounded-xl bg-[#F1EDE6] hover:bg-[#E2DDD3] text-[#1F1B16] font-semibold text-sm cursor-pointer"
          >
            Abbrechen
          </button>
          <button
            type="submit"
            className="min-h-[48px] px-6 rounded-xl bg-[#2D5A3D] hover:bg-[#21442D] text-white font-semibold text-sm cursor-pointer"
          >
            {isPersonal ? 'Änderungen speichern' : 'Speichern'}
          </button>
        </div>
      </form>
    </div>
  );
}
