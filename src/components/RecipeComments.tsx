import { useState } from 'react';
import { MessageSquarePlus, Pencil, Trash2, Check, X } from 'lucide-react';
import { RecipeComment } from '../types/recipe';

interface RecipeCommentsProps {
  comments: RecipeComment[];
  onAdd: (text: string) => void;
  onUpdate: (commentId: string, text: string) => void;
  onDelete: (commentId: string) => void;
}

function formatCommentDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('de-DE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function RecipeComments({
  comments,
  onAdd,
  onUpdate,
  onDelete,
}: RecipeCommentsProps) {
  const [draft, setDraft] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setDraft('');
  };

  const startEdit = (comment: RecipeComment) => {
    setEditingId(comment.id);
    setEditText(comment.text);
    setConfirmDeleteId(null);
  };

  const saveEdit = () => {
    if (!editingId) return;
    const trimmed = editText.trim();
    if (!trimmed) return;
    onUpdate(editingId, trimmed);
    setEditingId(null);
    setEditText('');
  };

  return (
    <section
      className="mt-8 bg-white rounded-3xl border border-[#E2DDD3] p-6 sm:p-8"
      aria-label="Persönliche Notizen und Kommentare"
    >
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 pb-5 mb-5 border-b border-[#E9E4DB]">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#1F1B16]">
            Eigene Notizen & Kommentare
          </h2>
          <p className="text-xs text-[#5C554C] mt-1">
            Kommentare werden lokal auf diesem Gerät gespeichert.
          </p>
        </div>
        {comments.length > 0 && (
          <span className="text-sm text-[#5C554C] tabular-nums shrink-0">
            {comments.length} {comments.length === 1 ? 'Eintrag' : 'Einträge'}
          </span>
        )}
      </div>

      {/* Add new comment form */}
      <form onSubmit={handleAddSubmit} className="space-y-3 mb-6">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={3}
          placeholder="z. B. „Mit 220 °C backen hat super geklappt“ oder „Etwas weniger Salz nehmen“..."
          className="w-full p-4 rounded-2xl bg-[#FAF8F5] border border-[#D4CEC3] text-base text-[#1F1B16] placeholder:text-[#8A8277] resize-y"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!draft.trim()}
            className="min-h-[48px] px-5 rounded-xl bg-[#2D5A3D] hover:bg-[#21442D] disabled:opacity-40 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed transition-colors"
          >
            <MessageSquarePlus className="w-4 h-4" />
            Notiz speichern
          </button>
        </div>
      </form>

      {/* Comments list */}
      {comments.length > 0 ? (
        <div className="divide-y divide-[#E9E4DB]">
          {comments.map((comment) => {
            const isEditing = editingId === comment.id;
            const isConfirmingDelete = confirmDeleteId === comment.id;

            return (
              <div key={comment.id} className="py-4 first:pt-1 last:pb-1">
                {isEditing ? (
                  <div className="space-y-2.5">
                    <textarea
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      rows={3}
                      autoFocus
                      className="w-full p-3.5 rounded-xl bg-[#FAF8F5] border border-[#2D5A3D] text-base text-[#1F1B16] resize-y"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditText('');
                        }}
                        className="min-h-[42px] px-4 rounded-xl bg-[#F1EDE6] hover:bg-[#E2DDD3] text-sm font-medium text-[#1F1B16] flex items-center gap-1.5 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                        Abbrechen
                      </button>
                      <button
                        type="button"
                        onClick={saveEdit}
                        disabled={!editText.trim()}
                        className="min-h-[42px] px-4 rounded-xl bg-[#2D5A3D] hover:bg-[#21442D] disabled:opacity-40 text-sm font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        Speichern
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-base text-[#1F1B16] leading-relaxed whitespace-pre-wrap break-words">
                        {comment.text}
                      </p>
                      <div className="text-xs text-[#5C554C] mt-1.5 tabular-nums">
                        {formatCommentDate(comment.updatedAt || comment.createdAt)}
                        {comment.updatedAt ? ' · bearbeitet' : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isConfirmingDelete ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onDelete(comment.id);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[40px] px-3 rounded-xl bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs font-semibold cursor-pointer"
                          >
                            Löschen
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[40px] px-3 rounded-xl bg-[#F1EDE6] text-[#1F1B16] text-xs font-medium cursor-pointer"
                          >
                            Nein
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => startEdit(comment)}
                            className="min-w-[40px] min-h-[40px] rounded-xl text-[#5C554C] hover:text-[#1F1B16] hover:bg-[#F1EDE6] flex items-center justify-center cursor-pointer transition-colors"
                            aria-label="Kommentar bearbeiten"
                            title="Bearbeiten"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(comment.id)}
                            className="min-w-[40px] min-h-[40px] rounded-xl text-[#5C554C] hover:text-[#991B1B] hover:bg-[#FEF2F2] flex items-center justify-center cursor-pointer transition-colors"
                            aria-label="Kommentar löschen"
                            title="Löschen"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-sm text-[#5C554C]">
          Noch keine Notizen vorhanden. Halte hier deine Back-Ergebnisse oder Anpassungen fest.
        </p>
      )}
    </section>
  );
}
