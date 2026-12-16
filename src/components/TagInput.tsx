import { useId, useState } from "react";
import { colorForLabel, withAlpha } from "../lib/color";
import { findExistingTag, matchTags } from "../lib/tags";

interface TagInputProps {
  tags: string[];
  onChange: (tags: string[]) => void;
  /** Offered as one-click additions (the project's tag list). */
  suggestions?: string[];
  /** Every tag already in use, matched against what's typed and listed below the box. */
  existingTags?: string[];
  placeholder?: string;
  autoFocus?: boolean;
}

export function TagInput({
  tags,
  onChange,
  suggestions = [],
  existingTags = [],
  placeholder = "Add tag…",
  autoFocus,
}: TagInputProps) {
  const [draft, setDraft] = useState("");
  // -1 = nothing highlighted, so Enter adds exactly what was typed.
  const [highlighted, setHighlighted] = useState(-1);
  const [listOpen, setListOpen] = useState(false);
  const listId = useId();

  const applied = new Set(tags.map((t) => t.toLowerCase()));
  const unapplied = suggestions.filter((s) => !applied.has(s.toLowerCase()));
  const matches = matchTags(draft, existingTags, tags);
  const trimmed = draft.trim();
  const isNewTag = trimmed !== "" && !findExistingTag(trimmed, existingTags) && !applied.has(trimmed.toLowerCase());
  const showList = listOpen && trimmed !== "" && (matches.length > 0 || isNewTag);

  function addTag(value: string) {
    setDraft("");
    setHighlighted(-1);
    const tag = findExistingTag(value, existingTags) ?? value.trim();
    if (tag && !applied.has(tag.toLowerCase())) {
      onChange([...tags, tag]);
    }
  }

  function removeTag(tag: string) {
    onChange(tags.filter((t) => t !== tag));
  }

  return (
    <div>
      <div className="relative">
        <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-neutral-800 bg-neutral-900 p-2 focus-within:border-neutral-600">
          {tags.map((tag) => {
            const color = colorForLabel(tag);
            return (
              <span
                key={tag}
                className="flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs text-neutral-200"
                style={{ backgroundColor: withAlpha(color, 0.15), border: `1px solid ${withAlpha(color, 0.45)}` }}
              >
                <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                {tag}
                <button
                  onClick={() => removeTag(tag)}
                  aria-label={`Remove tag ${tag}`}
                  className="-my-0.5 -mr-2 rounded-r-full py-0.5 pl-1 pr-2 text-neutral-500 opacity-0 transition hover:text-neutral-200 hover:opacity-100 focus-visible:opacity-100"
                >
                  ×
                </button>
              </span>
            );
          })}
          <input
            value={draft}
            autoFocus={autoFocus}
            role="combobox"
            aria-expanded={showList}
            aria-controls={listId}
            aria-autocomplete="list"
            onChange={(e) => {
              setDraft(e.currentTarget.value);
              setHighlighted(-1);
              setListOpen(true);
            }}
            onFocus={() => setListOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" && showList && matches.length > 0) {
                e.preventDefault();
                setHighlighted((h) => (h + 1) % matches.length);
              } else if (e.key === "ArrowUp" && showList && matches.length > 0) {
                e.preventDefault();
                setHighlighted((h) => (h <= 0 ? matches.length - 1 : h - 1));
              } else if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                addTag(showList && highlighted >= 0 ? matches[highlighted] : draft);
              } else if (e.key === "Tab" && showList && matches.length > 0 && trimmed !== "") {
                // Tab completes to the highlighted (or best) match.
                e.preventDefault();
                addTag(matches[Math.max(highlighted, 0)]);
              } else if (e.key === "Escape" && showList) {
                e.preventDefault();
                e.stopPropagation();
                setListOpen(false);
                setHighlighted(-1);
              } else if (e.key === "Backspace" && draft === "" && tags.length > 0) {
                removeTag(tags[tags.length - 1]);
              }
            }}
            onBlur={() => {
              setListOpen(false);
              addTag(draft);
            }}
            placeholder={placeholder}
            className="min-w-[80px] flex-1 bg-transparent text-xs text-neutral-100 outline-none placeholder:text-neutral-600"
          />
        </div>

        {showList && (
          <ul
            id={listId}
            role="listbox"
            className="absolute left-0 right-0 top-full z-30 mt-1 flex max-h-56 flex-col gap-0.5 overflow-y-auto rounded-lg border border-neutral-800 bg-neutral-900 p-1 shadow-xl"
          >
            {matches.length > 0 && (
              <li className="px-2 pb-0.5 pt-1 text-[10px] uppercase tracking-wide text-neutral-600">Existing tags</li>
            )}
            {matches.map((tag, i) => {
              const color = colorForLabel(tag);
              return (
                <li key={tag} role="option" aria-selected={i === highlighted}>
                  <button
                    // mousedown, not click: keeps focus in the input so its blur
                    // doesn't add the half-typed draft first.
                    onMouseDown={(e) => {
                      e.preventDefault();
                      addTag(tag);
                    }}
                    onMouseEnter={() => setHighlighted(i)}
                    className={`flex w-full items-center gap-2 rounded px-2 py-1 text-left text-xs transition ${
                      i === highlighted ? "bg-neutral-800 text-neutral-100" : "text-neutral-300"
                    }`}
                  >
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                    <HighlightedMatch text={tag} query={trimmed} />
                  </button>
                </li>
              );
            })}
            {isNewTag && (
              <li className={matches.length > 0 ? "mt-0.5 border-t border-neutral-800 pt-0.5" : ""}>
                <button
                  onMouseDown={(e) => {
                    e.preventDefault();
                    addTag(draft);
                  }}
                  className="w-full rounded px-2 py-1 text-left text-xs text-neutral-500 transition hover:bg-neutral-800 hover:text-neutral-200"
                >
                  + Create “{trimmed}”
                </button>
              </li>
            )}
          </ul>
        )}
      </div>

      {unapplied.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {unapplied.map((tag) => (
            <button
              key={tag}
              onClick={() => onChange([...tags, tag])}
              className="rounded-full border border-dashed border-neutral-700 px-2 py-0.5 text-xs text-neutral-500 transition hover:border-neutral-500 hover:text-neutral-200"
            >
              + {tag}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function HighlightedMatch({ text, query }: { text: string; query: string }) {
  const start = text.toLowerCase().indexOf(query.toLowerCase());
  if (start < 0 || !query) return <span>{text}</span>;
  const end = start + query.length;
  return (
    <span>
      {text.slice(0, start)}
      <span className="font-semibold text-neutral-100">{text.slice(start, end)}</span>
      {text.slice(end)}
    </span>
  );
}
