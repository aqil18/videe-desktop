import type { ClipSummary } from "../types";
import { ClipCard } from "./ClipCard";

interface LibraryGridProps {
  clips: ClipSummary[];
  // Each clip's folder relative to the library root ("" for the root).
  clipFolders: Map<string, string>;
  emptyMessage: string;
  selectedIds: Set<string>;
  onSelect: (clip: ClipSummary) => void;
  onToggleSelect: (id: string) => void;
}

export function LibraryGrid({ clips, clipFolders, emptyMessage, selectedIds, onSelect, onToggleSelect }: LibraryGridProps) {
  if (clips.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-neutral-500">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="grid min-h-0 flex-1 auto-rows-max content-start grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-4 overflow-y-auto p-4">
      {clips.map((clip) => (
        <ClipCard
          key={clip.id}
          clip={clip}
          folder={clipFolders.get(clip.id) ?? ""}
          selected={selectedIds.has(clip.id)}
          onSelect={onSelect}
          onToggleSelect={onToggleSelect}
        />
      ))}
    </div>
  );
}
