import { useState } from "react";
import type { FolderNode } from "../lib/folders";

interface FolderTreeProps {
  tree: FolderNode;
  selectedFolder: string;
  onSelectFolder: (folder: string) => void;
  // While a search or tag filter is active the grid covers every folder, so the
  // selection is shown as set aside rather than applied.
  isFilteringAllFolders: boolean;
}

export function FolderTree({ tree, selectedFolder, onSelectFolder, isFilteringAllFolders }: FolderTreeProps) {
  // Tracks collapsed folders (not expanded ones) so folders appear open by default,
  // including ones that show up after a rescan.
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  function toggleCollapsed(path: string) {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }

  function renderRow(node: FolderNode, depth: number, label: string) {
    const hasChildren = node.children.length > 0;
    const isCollapsed = collapsed.has(node.path);
    const isSelected = node.path === selectedFolder;
    const highlight = isSelected
      ? isFilteringAllFolders
        ? "bg-neutral-800/50 text-neutral-400"
        : "bg-neutral-800 text-neutral-100"
      : "text-neutral-400 hover:bg-neutral-900 hover:text-neutral-200";

    return (
      <div key={node.path || "/"}>
        <div
          className={`flex items-center rounded-md text-xs transition ${highlight}`}
          style={{ paddingLeft: `${depth * 12 + 4}px` }}
        >
          {hasChildren && node.path !== "" ? (
            <button
              onClick={() => toggleCollapsed(node.path)}
              aria-label={isCollapsed ? `Expand ${label}` : `Collapse ${label}`}
              aria-expanded={!isCollapsed}
              className="flex h-5 w-4 shrink-0 items-center justify-center text-neutral-500 hover:text-neutral-200"
            >
              <span className={`inline-block text-[9px] transition-transform ${isCollapsed ? "" : "rotate-90"}`}>▶</span>
            </button>
          ) : (
            <span className="w-4 shrink-0" />
          )}
          <button
            onClick={() => onSelectFolder(node.path)}
            aria-current={isSelected ? "true" : undefined}
            title={node.path || label}
            className="flex min-w-0 flex-1 items-center justify-between gap-2 py-1 pr-2 text-left"
          >
            <span className="truncate">{label}</span>
            <span className="shrink-0 tabular-nums text-neutral-600">{node.clipCount}</span>
          </button>
        </div>
        {hasChildren && !isCollapsed && node.children.map((child) => renderRow(child, depth + 1, child.name))}
      </div>
    );
  }

  return (
    <nav aria-label="Folders" className="flex w-56 shrink-0 flex-col border-r border-neutral-800">
      <div className="px-3 pb-1 pt-3 text-[11px] font-medium uppercase tracking-wide text-neutral-500">Folders</div>
      {isFilteringAllFolders && (
        <div className="mx-2 mb-1 rounded-md bg-neutral-900 px-2 py-1.5 text-[11px] leading-snug text-neutral-400">
          Showing matches from all folders. Pick a folder to clear the filters and browse it.
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">{renderRow(tree, 0, "All clips")}</div>
    </nav>
  );
}
