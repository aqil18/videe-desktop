import { useState } from "react";
import type { FolderNode } from "../lib/folders";
import { useResizableWidth } from "../lib/resizable";
import { ResizeHandle } from "./ResizeHandle";

interface FolderTreeProps {
  tree: FolderNode;
  selectedFolder: string;
  onSelectFolder: (folder: string) => void;
  // While a search or tag filter is active the grid covers every folder, so the
  // selection is shown as set aside rather than applied.
  isFilteringAllFolders: boolean;
}

const PANE_COLLAPSED_KEY = "videe.folderPaneCollapsed";
const PANE_WIDTH_KEY = "videe.folderPaneWidth";
const DEFAULT_PANE_WIDTH = 224;
const PANE_WIDTH_LIMITS = { min: 160, max: 480, maxWindowFraction: 0.35 };

function readPaneCollapsed(): boolean {
  try {
    return localStorage.getItem(PANE_COLLAPSED_KEY) === "1";
  } catch {
    return false;
  }
}

export function FolderTree({ tree, selectedFolder, onSelectFolder, isFilteringAllFolders }: FolderTreeProps) {
  const [isPaneCollapsed, setIsPaneCollapsed] = useState(readPaneCollapsed);
  const paneWidth = useResizableWidth(PANE_WIDTH_KEY, DEFAULT_PANE_WIDTH, PANE_WIDTH_LIMITS);

  function setPaneCollapsed(next: boolean) {
    setIsPaneCollapsed(next);
    try {
      localStorage.setItem(PANE_COLLAPSED_KEY, next ? "1" : "0");
    } catch {
      // Not remembered across restarts; the pane still toggles.
    }
  }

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

  if (isPaneCollapsed) {
    // The grid may still be narrowed to a folder, so name it here rather than
    // hiding that the view is filtered.
    const folderName = !isFilteringAllFolders && selectedFolder ? selectedFolder.split("/").pop() : null;
    return (
      <nav aria-label="Folders" className="flex w-8 shrink-0 flex-col items-center border-r border-neutral-800 pt-2">
        <button
          onClick={() => setPaneCollapsed(false)}
          aria-label="Show folders"
          aria-expanded={false}
          title="Show folders"
          className="flex h-6 w-6 items-center justify-center rounded-md text-neutral-500 transition hover:bg-neutral-900 hover:text-neutral-200"
        >
          »
        </button>
        {folderName && (
          <button
            onClick={() => setPaneCollapsed(false)}
            title={`Showing ${selectedFolder}`}
            className="mt-2 max-h-48 truncate text-[11px] text-neutral-400 [writing-mode:vertical-rl] hover:text-neutral-200"
          >
            {folderName}
          </button>
        )}
      </nav>
    );
  }

  return (
    <nav
      aria-label="Folders"
      className="relative flex shrink-0 flex-col border-r border-neutral-800"
      style={{ width: paneWidth.width }}
    >
      <ResizeHandle
        edge="right"
        width={paneWidth.width}
        onResize={paneWidth.setWidth}
        onReset={paneWidth.reset}
        label="Resize folder pane"
      />
      <div className="flex items-center justify-between pb-1 pl-3 pr-2 pt-2">
        <span className="text-[11px] font-medium uppercase tracking-wide text-neutral-500">Folders</span>
        <button
          onClick={() => setPaneCollapsed(true)}
          aria-label="Hide folders"
          aria-expanded={true}
          title="Hide folders"
          className="flex h-6 w-6 items-center justify-center rounded-md text-neutral-500 transition hover:bg-neutral-900 hover:text-neutral-200"
        >
          «
        </button>
      </div>
      {isFilteringAllFolders && (
        <div className="mx-2 mb-1 rounded-md bg-neutral-900 px-2 py-1.5 text-[11px] leading-snug text-neutral-400">
          Showing matches from all folders. Pick a folder to clear the filters and browse it.
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">{renderRow(tree, 0, "All clips")}</div>
    </nav>
  );
}
