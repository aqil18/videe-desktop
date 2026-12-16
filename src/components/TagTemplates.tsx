import { useEffect, useRef, useState } from "react";
import type { TagTemplate } from "../types";
import { TagTemplatesDialog } from "./TagTemplatesDialog";

interface TagTemplatesProps {
  /** The project's tag list -- templates add to this, not to a clip. */
  tags: string[];
  onChange: (tags: string[]) => void;
  templates: TagTemplate[];
  onTemplatesChange: (templates: TagTemplate[]) => void;
  /** Every tag in use, offered while typing a template's tags. */
  existingTags: string[];
}

export function TagTemplates({ tags, onChange, templates, onTemplatesChange, existingTags }: TagTemplatesProps) {
  const [open, setOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // Case-insensitive so an existing "cinematic" isn't duplicated by "Cinematic".
  const existing = new Set(tags.map((t) => t.toLowerCase()));

  return (
    <div ref={containerRef} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex items-center gap-1.5 rounded-md border border-neutral-800 bg-neutral-900 px-2.5 py-1 text-xs text-neutral-300 transition hover:border-neutral-600 hover:text-neutral-100"
      >
        Tag Templates
        <span aria-hidden className={`transition-transform ${open ? "rotate-90" : ""}`}>
          ›
        </span>
      </button>

      {open && (
        <ul className="absolute left-0 top-full z-20 mt-1 flex w-48 flex-col gap-0.5 rounded-lg border border-neutral-800 bg-neutral-900 p-1 shadow-xl">
          {templates.length === 0 && (
            <li className="px-2 py-1 text-xs text-neutral-600">No templates yet</li>
          )}
          {templates.map((template, index) => {
            const missing = template.tags.filter((t) => !existing.has(t.toLowerCase()));
            return (
              <li key={`${template.name}-${index}`}>
                <button
                  onClick={() => onChange([...tags, ...missing])}
                  disabled={missing.length === 0}
                  title={template.tags.join(", ")}
                  className="w-full rounded px-2 py-1 text-left text-xs text-neutral-300 transition hover:bg-neutral-800 disabled:cursor-default disabled:text-neutral-600 disabled:hover:bg-transparent"
                >
                  + {template.name}
                </button>
              </li>
            );
          })}
          <li className="mt-0.5 border-t border-neutral-800 pt-1">
            <button
              onClick={() => {
                setOpen(false);
                setDialogOpen(true);
              }}
              className="w-full rounded px-2 py-1 text-left text-xs text-neutral-400 transition hover:bg-neutral-800 hover:text-neutral-100"
            >
              Add or edit tag templates…
            </button>
          </li>
        </ul>
      )}

      {dialogOpen && (
        <TagTemplatesDialog
          templates={templates}
          onTemplatesChange={onTemplatesChange}
          existingTags={existingTags}
          onClose={() => setDialogOpen(false)}
        />
      )}
    </div>
  );
}
