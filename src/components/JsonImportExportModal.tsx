import { useState, useEffect, useRef } from 'react';
import {
  X,
  Copy,
  Download,
  Upload,
  Check,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import { Recipe } from '../types/recipe';
import { parseAndValidateRecipesJson } from '../utils/formatters';

interface JsonImportExportModalProps {
  open: boolean;
  initialTab: 'import' | 'export';
  recipes: Recipe[];
  onClose: () => void;
  onImport: (incoming: Recipe[], mode: 'merge' | 'replace') => void;
  onResetDefaults: () => void;
}

export function JsonImportExportModal({
  open,
  initialTab,
  recipes,
  onClose,
  onImport,
  onResetDefaults,
}: JsonImportExportModalProps) {
  const [tab, setTab] = useState<'import' | 'export'>(initialTab);
  const [pasteText, setPasteText] = useState('');
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setError(null);
    setCopied(false);
    setConfirmReset(false);
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const exportedJson = JSON.stringify(recipes, null, 2);

  const handleImportSubmit = () => {
    setError(null);
    const result = parseAndValidateRecipesJson(pasteText);
    if (!result.valid || !result.recipes) {
      setError(result.error || 'Import fehlgeschlagen.');
      return;
    }
    onImport(result.recipes, importMode);
    setPasteText('');
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPasteText(reader.result);
        setError(null);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportedJson);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setError('Kopieren nicht möglich – bitte markiere den Text manuell.');
    }
  };

  const handleDownload = () => {
    const blob = new Blob([exportedJson], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dominics-rezeptwelt-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="JSON Import und Export"
    >
      <div
        className="w-full sm:max-w-2xl max-h-[90vh] bg-[#FAF8F5] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-white border-b border-[#E2DDD3] flex items-center justify-between gap-4 shrink-0">
          <h2 className="font-display text-2xl font-semibold text-[#1F1B16]">
            Rezepte als JSON
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#F1EDE6] hover:bg-[#E2DDD3] flex items-center justify-center text-[#1F1B16] cursor-pointer"
            aria-label="Schließen"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Tab Switch */}
        <div className="px-5 sm:px-6 pt-4 shrink-0">
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFEAE1] rounded-xl">
            <button
              type="button"
              onClick={() => {
                setTab('import');
                setError(null);
              }}
              className={`min-h-[44px] rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                tab === 'import'
                  ? 'bg-white text-[#1F1B16] shadow-sm'
                  : 'text-[#5C554C] hover:text-[#1F1B16]'
              }`}
            >
              JSON importieren
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('export');
                setError(null);
              }}
              className={`min-h-[44px] rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                tab === 'export'
                  ? 'bg-white text-[#1F1B16] shadow-sm'
                  : 'text-[#5C554C] hover:text-[#1F1B16]'
              }`}
            >
              JSON exportieren
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
          {error && (
            <div className="p-4 rounded-2xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm font-medium flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {tab === 'import' ? (
            <>
              <p className="text-sm text-[#5C554C] leading-relaxed">
                Füge ein einzelnes Rezept-Objekt oder eine Liste (<code>[...]</code>) im bekannten
                JSON-Format ein – oder lade eine <code>.json</code>-Datei hoch.
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[44px] px-4 rounded-xl bg-white border border-[#D4CEC3] hover:bg-[#F1EDE6] text-sm font-medium text-[#1F1B16] flex items-center gap-2 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  Datei auswählen
                </button>

                <div className="flex items-center gap-1 p-1 bg-[#EFEAE1] rounded-xl ml-auto">
                  <button
                    type="button"
                    onClick={() => setImportMode('merge')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      importMode === 'merge'
                        ? 'bg-white text-[#1F1B16] shadow-sm'
                        : 'text-[#5C554C]'
                    }`}
                  >
                    Ergänzen
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode('replace')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      importMode === 'replace'
                        ? 'bg-white text-[#1F1B16] shadow-sm'
                        : 'text-[#5C554C]'
                    }`}
                  >
                    Ersetzen
                  </button>
                </div>
              </div>

              <textarea
                value={pasteText}
                onChange={(e) => {
                  setPasteText(e.target.value);
                  if (error) setError(null);
                }}
                rows={10}
                placeholder='{"id": "mein-rezept", "title": "...", ...}'
                className="w-full p-4 rounded-2xl bg-white border border-[#D4CEC3] font-mono text-xs sm:text-sm leading-relaxed text-[#1F1B16] resize-y"
                spellCheck={false}
              />

              <div className="pt-2 flex items-center justify-between gap-3 flex-wrap">
                {confirmReset ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-[#991B1B]">
                      Alle eigenen Änderungen löschen?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onResetDefaults();
                        onClose();
                      }}
                      className="min-h-[38px] px-3 rounded-lg bg-[#991B1B] text-white text-xs font-semibold cursor-pointer"
                    >
                      Ja, zurücksetzen
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="min-h-[38px] px-3 rounded-lg bg-[#F1EDE6] text-[#1F1B16] text-xs font-medium cursor-pointer"
                    >
                      Abbrechen
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="min-h-[40px] text-xs font-medium text-[#5C554C] hover:text-[#1F1B16] flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Start-Rezepte wiederherstellen
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleImportSubmit}
                  className="min-h-[48px] px-6 rounded-xl bg-[#2D5A3D] hover:bg-[#21442D] text-white font-semibold text-sm cursor-pointer ml-auto"
                >
                  Importieren
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-sm text-[#5C554C]">
                Aktuell <strong className="text-[#1F1B16] tabular-nums">{recipes.length}</strong>{' '}
                {recipes.length === 1 ? 'Rezept' : 'Rezepte'} gespeichert. Kopiere den JSON-Text oder
                lade die Datei als Backup herunter.
              </p>

              <textarea
                readOnly
                value={exportedJson}
                rows={11}
                className="w-full p-4 rounded-2xl bg-white border border-[#D4CEC3] font-mono text-xs leading-relaxed text-[#1F1B16] resize-none"
              />

              <div className="pt-2 pb-safe flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="min-h-[48px] px-5 rounded-xl bg-[#F1EDE6] hover:bg-[#E2DDD3] text-[#1F1B16] font-semibold text-sm flex items-center gap-2 cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4 text-[#2D5A3D]" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Kopiert!' : 'Kopieren'}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="min-h-[48px] px-5 rounded-xl bg-[#2D5A3D] hover:bg-[#21442D] text-white font-semibold text-sm flex items-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Als .json speichern
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
