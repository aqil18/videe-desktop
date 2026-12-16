import { useEffect, useState } from "react";
import { colorForLabel, withAlpha } from "../lib/color";
import type { TagTemplate } from "../types";
import { TagInput } from "./TagInput";

interface TagTemplatesDialogProps {
  templates: TagTemplate[];
  onTemplatesChange: (templates: TagTemplate[]) => void;
  /** Every tag in use, offered as you type a template's tags. */
  existingTags: string[];
  onClose: () => void;
}

// null index = creating a new template.
type Screen = { kind: "list" } | { kind: "edit"; index: number | null };

export function TagTemplatesDialog({ templates, onTemplatesChange, existingTags, onClose }: TagTemplatesDialogProps) {
  const [screen, setScreen] = useState<Screen>({ kind: "list" });

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (screen.kind === "edit") setScreen({ kind: "list" });
      else onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [screen, onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tag-templates-title"
        className="flex max-h-full w-full max-w-md flex-col rounded-xl border border-neutral-800 bg-neutral-950 shadow-2xl"
      >
        {screen.kind === "list" ? (
          <TemplateList
            templates={templates}
            onEdit={(index) => setScreen({ kind: "edit", index })}
            onCreate={() => setScreen({ kind: "edit", index: null })}
            onDelete={(index) => onTemplatesChange(templates.filter((_, i) => i !== index))}
            onClose={onClose}
          />
        ) : (
          <TemplateEditor
            key={screen.index ?? "new"}
            initial={screen.index === null ? null : templates[screen.index]}
            otherNames={templates.filter((_, i) => i !== screen.index).map((t) => t.name)}
            existingTags={existingTags}
            onBack={() => setScreen({ kind: "list" })}
            onSave={(template) => {
              const next =
                screen.index === null
                  ? [...templates, template]
                  : templates.map((t, i) => (i === screen.index ? template : t));
              onTemplatesChange(next);
              setScreen({ kind: "list" });
            }}
          />
        )}
      </div>
    </div>
  );
}

function TemplateList({
  templates,
  onEdit,
  onCreate,
  onDelete,
  onClose,
}: {
  templates: TagTemplate[];
  onEdit: (index: number) => void;
  onCreate: () => void;
  onDelete: (index: number) => void;
  onClose: () => void;
}) {
  // Deleting takes a second click on the same row, so a stray click can't lose a template.
  const [confirmingDelete, setConfirmingDelete] = useState<number | null>(null);

  return (
    <>
      <DialogHeader title="Tag templates" onClose={onClose} />

      <div className="flex-1 overflow-y-auto px-4 pb-2">
        {templates.length === 0 ? (
          <p className="py-6 text-center text-xs text-neutral-500">No tag templates yet.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {templates.map((template, index) => (
              <li
                key={`${template.name}-${index}`}
                className="group rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  <span className="flex-1 truncate text-xs font-medium text-neutral-100">{template.name}</span>
                  <button
                    onClick={() => onEdit(index)}
                    className="rounded px-1.5 py-0.5 text-xs text-neutral-400 transition hover:bg-neutral-800 hover:text-neutral-100"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      if (confirmingDelete === index) {
                        onDelete(index);
                        setConfirmingDelete(null);
                      } else {
                        setConfirmingDelete(index);
                      }
                    }}
                    onBlur={() => setConfirmingDelete((c) => (c === index ? null : c))}
                    className={`rounded px-1.5 py-0.5 text-xs transition ${
                      confirmingDelete === index
                        ? "bg-red-950 text-red-300 hover:bg-red-900"
                        : "text-neutral-500 hover:bg-neutral-800 hover:text-red-300"
                    }`}
                  >
                    {confirmingDelete === index ? "Confirm delete" : "Delete"}
                  </button>
                </div>
                {template.tags.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {template.tags.map((tag) => (
                      <TagChip key={tag} tag={tag} />
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="border-t border-neutral-800 px-4 py-3">
        <button
          onClick={onCreate}
          className="w-full rounded-md bg-neutral-100 px-3 py-1.5 text-xs font-medium text-neutral-900 transition hover:bg-white"
        >
          + New tag template
        </button>
      </div>
    </>
  );
}

function TemplateEditor({
  initial,
  otherNames,
  existingTags,
  onBack,
  onSave,
}: {
  initial: TagTemplate | null;
  otherNames: string[];
  existingTags: string[];
  onBack: () => void;
  onSave: (template: TagTemplate) => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [tags, setTags] = useState<string[]>(initial?.tags ?? []);
  const [triedSave, setTriedSave] = useState(false);

  const trimmedName = name.trim();
  const nameTaken = otherNames.some((n) => n.toLowerCase() === trimmedName.toLowerCase());
  const error = !trimmedName
    ? "Give the template a name."
    : nameTaken
      ? "A template with this name already exists."
      : tags.length === 0
        ? "Add at least one tag."
        : null;

  function save() {
    setTriedSave(true);
    if (error) return;
    onSave({ name: trimmedName, tags });
  }

  return (
    <>
      <DialogHeader title={initial ? "Edit tag template" : "New tag template"} onBack={onBack} />

      <form
        className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pb-3"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <div>
          <label htmlFor="tag-template-name" className="mb-1.5 block text-xs font-medium text-neutral-400">
            Template name
          </label>
          <input
            id="tag-template-name"
            value={name}
            autoFocus
            onChange={(e) => setName(e.currentTarget.value)}
            placeholder="e.g. Types of shots"
            className="w-full rounded-md border border-neutral-800 bg-neutral-900 px-2 py-1.5 text-xs text-neutral-100 outline-none placeholder:text-neutral-600 focus:border-neutral-600"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-neutral-400">Tags</label>
          {/* Its Enter adds a tag (preventDefault), so it never submits the form. */}
          <TagInput tags={tags} onChange={setTags} existingTags={existingTags} placeholder="Type a tag and press Enter…" />
        </div>

        {triedSave && error && <p className="text-xs text-red-400">{error}</p>}
      </form>

      <div className="flex justify-end gap-2 border-t border-neutral-800 px-4 py-3">
        <button
          onClick={onBack}
          className="rounded-md px-3 py-1.5 text-xs text-neutral-400 transition hover:bg-neutral-800 hover:text-neutral-100"
        >
          Cancel
        </button>
        <button
          onClick={save}
          className="rounded-md bg-neutral-100 px-3 py-1.5 text-xs font-medium text-neutral-900 transition hover:bg-white"
        >
          Save
        </button>
      </div>
    </>
  );
}

function DialogHeader({ title, onClose, onBack }: { title: string; onClose?: () => void; onBack?: () => void }) {
  return (
    <div className="flex items-center gap-2 px-4 py-3">
      {onBack && (
        <button
          onClick={onBack}
          aria-label="Back to tag templates"
          className="-ml-1 rounded px-1.5 text-sm text-neutral-400 transition hover:bg-neutral-800 hover:text-neutral-100"
        >
          ‹
        </button>
      )}
      <h2 id="tag-templates-title" className="flex-1 text-sm font-medium text-neutral-100">
        {title}
      </h2>
      {onClose && (
        <button
          onClick={onClose}
          aria-label="Close"
          className="rounded px-1.5 text-sm text-neutral-500 transition hover:bg-neutral-800 hover:text-neutral-100"
        >
          ×
        </button>
      )}
    </div>
  );
}

function TagChip({ tag }: { tag: string }) {
  const color = colorForLabel(tag);
  return (
    <span
      className="flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] text-neutral-300"
      style={{ backgroundColor: withAlpha(color, 0.12), border: `1px solid ${withAlpha(color, 0.35)}` }}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
      {tag}
    </span>
  );
}
