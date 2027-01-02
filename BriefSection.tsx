import { Check, ChevronDown, Pencil, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { STATUS_META, itemDisplayContent } from "@/lib/brief";
import type { ClassifiedItem, ItemStatus } from "@/types";

interface ItemRowProps {
  item: ClassifiedItem;
  onSave: (next: ClassifiedItem) => void;
  onDelete: () => void;
}

const STATUS_OPTIONS: ItemStatus[] = ["CONFIRMED", "UNCLEAR", "MISSING"];

function ItemRow({ item, onSave, onDelete }: ItemRowProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.content);
  const [draftField, setDraftField] = useState(item.field);
  const [draftNote, setDraftNote] = useState(item.note ?? "");
  const [draftStatus, setDraftStatus] = useState<ItemStatus>(item.status);
  const meta = STATUS_META[item.status];

  function startEdit() {
    setDraft(item.status === "MISSING" ? "" : item.content);
    setDraftField(item.field);
    setDraftNote(item.note ?? "");
    setDraftStatus(item.status);
    setEditing(true);
  }

  function save() {
    const nextContent = draft.trim();
    const resolvedStatus: ItemStatus =
      draftStatus === "MISSING" && nextContent && nextContent.toLowerCase() !== "to be confirmed"
        ? "UNCLEAR"
        : draftStatus;
    onSave({
      ...item,
      field: draftField.trim() || item.field,
      content: resolvedStatus === "MISSING" ? "To be confirmed" : nextContent || item.content,
      status: resolvedStatus,
      quote: resolvedStatus === "MISSING" ? null : item.quote,
      note: draftNote.trim() || null,
    });
    setEditing(false);
  }

  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-4 transition hover:border-slate-200">
      {!editing ? (
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dot}`} aria-hidden />
            <span className="text-sm font-semibold leading-snug text-slate-800">{item.field}</span>
            <span
              title={meta.hint}
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ring-1 ${meta.chip}`}
            >
              {meta.label}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={startEdit}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-800"
            >
              <Pencil className="h-3 w-3" />
              Edit
            </button>
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Remove ${item.field}`}
              className="inline-flex items-center rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          <input
            value={draftField}
            onChange={(e) => setDraftField(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-800 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200"
            aria-label="Field name"
            placeholder="Field name"
          />
          <div className="flex flex-wrap gap-1.5">
            {STATUS_OPTIONS.map((status) => {
              const sMeta = STATUS_META[status];
              const active = draftStatus === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setDraftStatus(status)}
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 transition ${
                    active ? sMeta.chip : "bg-white text-slate-500 ring-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {sMeta.label}
                </button>
              );
            })}
          </div>
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) save();
              if (e.key === "Escape") setEditing(false);
            }}
            rows={3}
            placeholder="Enter confirmed detail or leave empty if still missing…"
            autoFocus
            className="w-full resize-y rounded-lg border border-teal-300 bg-white p-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-200"
          />
          <input
            value={draftNote}
            onChange={(e) => setDraftNote(e.target.value)}
            placeholder="Optional note (e.g. client confirmed on call)"
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-teal-300 focus:outline-none focus:ring-2 focus:ring-teal-200"
          />
          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={save}
              className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-700"
            >
              <Check className="h-3.5 w-3.5" />
              Save
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-800"
            >
              <X className="h-3.5 w-3.5" />
              Cancel
            </button>
          </div>
        </div>
      )}

      {!editing && (
        <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{itemDisplayContent(item)}</p>
      )}

      {!editing && item.quote && (
        <p className="mt-2 border-l-2 border-teal-400 pl-3 text-xs italic leading-relaxed text-teal-800">
          Quote: &ldquo;{item.quote}&rdquo;
        </p>
      )}
      {!editing && item.note && (
        <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{item.note}</p>
      )}
    </div>
  );
}

interface SectionProps {
  label: string;
  description: string;
  items: ClassifiedItem[];
  onChange: (items: ClassifiedItem[]) => void;
}

export function BriefSection({ label, description, items, onChange }: SectionProps) {
  const [open, setOpen] = useState(true);
  const [adding, setAdding] = useState(false);
  const [newField, setNewField] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newStatus, setNewStatus] = useState<ItemStatus>("CONFIRMED");

  function handleAdd() {
    const field = newField.trim();
    const content = newContent.trim();
    if (!field && !content) return;
    onChange([
      ...items,
      {
        field: field || "Detail",
        content: newStatus === "MISSING" ? "To be confirmed" : content || "To be confirmed",
        status: newStatus,
        quote: null,
        note: "Added manually while editing brief.",
      },
    ]);
    setNewField("");
    setNewContent("");
    setNewStatus("CONFIRMED");
    setAdding(false);
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-slate-50"
      >
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wide text-navy-900">{label}</h3>
          <p className="mt-0.5 text-xs text-slate-500">{description}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
            {items.length}
          </span>
          <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
        </div>
      </button>
      {open && (
        <div className="space-y-3 border-t border-slate-100 px-5 py-4">
          {items.length === 0 ? (
            <p className="text-sm italic text-slate-400">Nothing identified in the request.</p>
          ) : (
            items.map((item, i) => (
              <ItemRow
                key={`${item.field}-${i}`}
                item={item}
                onSave={(next) => {
                  const copy = [...items];
                  copy[i] = next;
                  onChange(copy);
                }}
                onDelete={() => {
                  onChange(items.filter((_, idx) => idx !== i));
                }}
              />
            ))
          )}

          {adding ? (
            <div className="space-y-2 rounded-xl border border-dashed border-teal-300 bg-teal-50/40 p-3.5">
              <div className="flex flex-wrap gap-1.5">
                {STATUS_OPTIONS.map((status) => {
                  const sMeta = STATUS_META[status];
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setNewStatus(status)}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 transition ${
                        newStatus === status
                          ? sMeta.chip
                          : "bg-white text-slate-500 ring-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {sMeta.label}
                    </button>
                  );
                })}
              </div>
              <input
                value={newField}
                onChange={(e) => setNewField(e.target.value)}
                placeholder="Field label (e.g. Browser support)"
                className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200"
              />
              {newStatus !== "MISSING" && (
                <textarea
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  rows={2}
                  placeholder="Detail confirmed with client…"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-200"
                />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAdd}
                  className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-700"
                >
                  Add item
                </button>
                <button
                  type="button"
                  onClick={() => setAdding(false)}
                  className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-200/70"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-teal-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Add item
            </button>
          )}
        </div>
      )}
    </section>
  );
}
