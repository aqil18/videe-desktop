import { listen } from "@tauri-apps/api/event";
import { useEffect, useMemo, useState } from "react";
import { ClipDetailPanel } from "./components/ClipDetailPanel";
import { FilterBar } from "./components/FilterBar";
import { FolderTree } from "./components/FolderTree";
import { LibraryGrid } from "./components/LibraryGrid";
import { ResolvePanel } from "./components/ResolvePanel";
import {
  exportClips,
  getCachedLibrary,
  getProjectTags,
  getTagTemplates,
  pickLibraryFolder,
  saveProjectTags,
  saveTagTemplates,
  scanLibrary,
  sendClipsToResolve,
  startWatching,
  type ExportFormat,
} from "./lib/api";
import { buildFolderTree, isInFolder, relativeFolder, treeHasFolder } from "./lib/folders";
import type { ClipSummary, TagTemplate } from "./types";

const LAST_LIBRARY_ROOT_KEY = "videe.lastLibraryRoot";

function App() {
  const [libraryRoot, setLibraryRoot] = useState<string | null>(() =>
    localStorage.getItem(LAST_LIBRARY_ROOT_KEY),
  );
  const [clips, setClips] = useState<ClipSummary[]>([]);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTags, setActiveTags] = useState<Set<string>>(new Set());
  // Folder chosen in the folder pane, relative to the library root ("" = all clips).
  const [selectedFolder, setSelectedFolder] = useState("");
  const [selectedForExport, setSelectedForExport] = useState<Set<string>>(new Set());
  const [isExporting, setIsExporting] = useState(false);
  const [isSendingToResolve, setIsSendingToResolve] = useState(false);
  const [isResolvePanelOpen, setIsResolvePanelOpen] = useState(false);
  const [projectTags, setProjectTags] = useState<string[]>([]);
  const [tagTemplates, setTagTemplates] = useState<TagTemplate[]>([]);

  useEffect(() => {
    if (!libraryRoot) return;

    let cancelled = false;
    getCachedLibrary(libraryRoot)
      .then((cached) => {
        if (!cancelled) setClips(cached);
      })
      .catch(() => {
        // No cache yet for this folder; the scan below will populate it.
      });

    runScan(libraryRoot).then(() => {
      if (cancelled) return;
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [libraryRoot]);

  useEffect(() => {
    if (!libraryRoot) return;
    let cancelled = false;
    getProjectTags(libraryRoot)
      .then((tags) => {
        if (!cancelled) setProjectTags(tags);
      })
      .catch((e) => console.error("failed to load project tags:", e));
    getTagTemplates(libraryRoot)
      .then((templates) => {
        if (!cancelled) setTagTemplates(templates);
      })
      .catch((e) => console.error("failed to load tag templates:", e));
    return () => {
      cancelled = true;
    };
  }, [libraryRoot]);

  // Picks up tags/notes a teammate's sync client drops into .metadata/ without
  // requiring a manual rescan.
  useEffect(() => {
    if (!libraryRoot) return;

    let cancelled = false;
    let unlisten: (() => void) | undefined;

    listen<ClipSummary>("clip-metadata-changed", (event) => {
      handleClipSaved(event.payload);
    }).then((fn) => {
      if (cancelled) fn();
      else unlisten = fn;
    });

    startWatching(libraryRoot).catch((e) => console.error("failed to start metadata watcher:", e));

    return () => {
      cancelled = true;
      unlisten?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [libraryRoot]);

  async function runScan(root: string) {
    setIsScanning(true);
    setError(null);
    try {
      const scanned = await scanLibrary(root);
      setClips(scanned);
    } catch (e) {
      setError(String(e));
    } finally {
      setIsScanning(false);
    }
  }

  async function handlePickFolder() {
    const picked = await pickLibraryFolder();
    if (!picked) return;
    localStorage.setItem(LAST_LIBRARY_ROOT_KEY, picked);
    setSelectedClipId(null);
    setClips([]);
    setSearchQuery("");
    setActiveTags(new Set());
    setSelectedFolder("");
    setSelectedForExport(new Set());
    setProjectTags([]);
    setTagTemplates([]);
    setLibraryRoot(picked);
  }

  function updateProjectTags(next: string[]) {
    if (!libraryRoot) return;
    setProjectTags(next);
    // A removed project tag that no clip uses vanishes from the filter bar, so an
    // active filter on it would leave the grid empty with no chip to switch it off.
    const nextSet = new Set(next);
    const orphaned = projectTags.filter((t) => !nextSet.has(t) && !clipTags.has(t));
    if (orphaned.length > 0) {
      setActiveTags((prev) => {
        const updated = new Set(prev);
        orphaned.forEach((t) => updated.delete(t));
        return updated;
      });
    }
    saveProjectTags(libraryRoot, next).catch((e) => setError(`Failed to save project tags: ${e}`));
  }

  function updateTagTemplates(next: TagTemplate[]) {
    if (!libraryRoot) return;
    setTagTemplates(next);
    saveTagTemplates(libraryRoot, next).catch((e) => setError(`Failed to save tag templates: ${e}`));
  }

  function handleClipSaved(updated: ClipSummary) {
    setClips((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  }

  function toggleTagFilter(tag: string) {
    setActiveTags((prev) => {
      const next = new Set(prev);
      if (next.has(tag)) next.delete(tag);
      else next.add(tag);
      return next;
    });
  }

  // Picking a folder means "browse this folder", so it drops any search or tag
  // filter, which would otherwise keep the grid showing every folder.
  function selectFolder(folder: string) {
    setSelectedFolder(folder);
    setSearchQuery("");
    setActiveTags(new Set());
  }

  function toggleClipForExport(id: string) {
    setSelectedForExport((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleExport(format: ExportFormat) {
    if (!libraryRoot || selectedForExport.size === 0) return;
    setIsExporting(true);
    setError(null);
    try {
      const savedPath = await exportClips(libraryRoot, Array.from(selectedForExport), format);
      if (savedPath) setSelectedForExport(new Set());
    } catch (e) {
      setError(String(e));
    } finally {
      setIsExporting(false);
    }
  }

  async function handleSendToResolve() {
    if (!libraryRoot || selectedForExport.size === 0) return;
    setIsSendingToResolve(true);
    setError(null);
    try {
      await sendClipsToResolve(libraryRoot, Array.from(selectedForExport));
      setSelectedForExport(new Set());
    } catch (e) {
      setError(String(e));
    } finally {
      setIsSendingToResolve(false);
    }
  }

  const clipTags = useMemo(() => {
    const set = new Set<string>();
    clips.forEach((c) => c.tags.forEach((t) => set.add(t)));
    return set;
  }, [clips]);

  const allTags = useMemo(
    () => Array.from(new Set([...clipTags, ...projectTags])).sort(),
    [clipTags, projectTags],
  );

  const clipFolders = useMemo(() => {
    const map = new Map<string, string>();
    if (libraryRoot) clips.forEach((c) => map.set(c.id, relativeFolder(c.path, libraryRoot)));
    return map;
  }, [clips, libraryRoot]);

  const folderTree = useMemo(() => buildFolderTree(Array.from(clipFolders.values())), [clipFolders]);

  // A rescan can remove the selected folder; fall back to all clips rather than an
  // empty grid with nothing highlighted in the pane.
  const effectiveFolder = treeHasFolder(folderTree, selectedFolder) ? selectedFolder : "";

  const trimmedQuery = searchQuery.trim().toLowerCase();
  // Searching or tag filtering always covers the whole library, whatever folder is selected.
  const isFilteringAllFolders = trimmedQuery !== "" || activeTags.size > 0;

  const filteredClips = useMemo(() => {
    const q = trimmedQuery;
    return clips.filter((c) => {
      if (!isFilteringAllFolders) return isInFolder(clipFolders.get(c.id) ?? "", effectiveFolder);
      const matchesQuery =
        !q || c.filename.toLowerCase().includes(q) || c.tags.some((t) => t.toLowerCase().includes(q));
      const matchesTags = activeTags.size === 0 || c.tags.some((t) => activeTags.has(t));
      return matchesQuery && matchesTags;
    });
  }, [clips, clipFolders, trimmedQuery, activeTags, isFilteringAllFolders, effectiveFolder]);

  const selectedClip = clips.find((c) => c.id === selectedClipId) ?? null;

  return (
    <div className="flex h-screen flex-col bg-neutral-950 text-neutral-100">
      <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 border-b border-neutral-800 px-4 py-3">
        <h1 className="text-sm font-semibold tracking-wide text-neutral-300">Videe</h1>
        {libraryRoot && clips.length > 0 ? (
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.currentTarget.value)}
            placeholder="Search filename or tag…"
            aria-label="Search clips"
            className="w-80 max-w-[40vw] rounded-md border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-sm text-neutral-100 outline-none placeholder:text-neutral-600 focus:border-neutral-600"
          />
        ) : (
          <div />
        )}
        <div className="flex items-center justify-end gap-2">
          {isScanning && <span className="text-xs text-neutral-500">Scanning…</span>}
          <button
            onClick={handlePickFolder}
            title={libraryRoot ?? undefined}
            className="rounded-md bg-neutral-800 px-3 py-1.5 text-sm text-neutral-100 transition hover:bg-neutral-700"
          >
            {libraryRoot ? "Change folder" : "Select folder"}
          </button>
          {libraryRoot && (
            <button
              onClick={() => runScan(libraryRoot)}
              disabled={isScanning}
              className="rounded-md bg-neutral-800 px-3 py-1.5 text-sm text-neutral-100 transition hover:bg-neutral-700 disabled:opacity-50"
            >
              Rescan
            </button>
          )}
          <div className="relative">
            <button
              onClick={() => setIsResolvePanelOpen((open) => !open)}
              className="rounded-md bg-neutral-800 px-3 py-1.5 text-sm text-neutral-100 transition hover:bg-neutral-700"
            >
              DaVinci Resolve
            </button>
            {isResolvePanelOpen && <ResolvePanel onClose={() => setIsResolvePanelOpen(false)} />}
          </div>
        </div>
      </header>

      {error && (
        <div className="border-b border-red-900 bg-red-950/50 px-4 py-2 text-xs text-red-300">
          {error}
        </div>
      )}

      {libraryRoot && clips.length > 0 && (
        <FilterBar
          allTags={allTags}
          activeTags={activeTags}
          onToggleTag={toggleTagFilter}
          projectTags={projectTags}
          onProjectTagsChange={updateProjectTags}
          tagTemplates={tagTemplates}
          onTagTemplatesChange={updateTagTemplates}
        />
      )}

      {selectedForExport.size > 0 && (
        <div className="flex items-center gap-3 border-b border-neutral-800 bg-neutral-900/60 px-4 py-2">
          <span className="text-xs text-neutral-400">{selectedForExport.size} selected</span>
          <button
            onClick={() => handleExport("csv")}
            disabled={isExporting}
            className="rounded-md bg-neutral-800 px-3 py-1 text-xs text-neutral-100 transition hover:bg-neutral-700 disabled:opacity-50"
          >
            Export CSV
          </button>
          <button
            onClick={() => handleExport("edl")}
            disabled={isExporting}
            className="rounded-md bg-neutral-800 px-3 py-1 text-xs text-neutral-100 transition hover:bg-neutral-700 disabled:opacity-50"
          >
            Export EDL
          </button>
          <button
            onClick={handleSendToResolve}
            disabled={isSendingToResolve}
            className="rounded-md bg-neutral-800 px-3 py-1 text-xs text-neutral-100 transition hover:bg-neutral-700 disabled:opacity-50"
          >
            {isSendingToResolve ? "Sending…" : "Send to DaVinci"}
          </button>
          <button
            onClick={() => setSelectedForExport(new Set())}
            className="text-xs text-neutral-500 transition hover:text-neutral-300"
          >
            Clear
          </button>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        {libraryRoot && clips.length > 0 && (
          <FolderTree
            tree={folderTree}
            selectedFolder={effectiveFolder}
            onSelectFolder={selectFolder}
            isFilteringAllFolders={isFilteringAllFolders}
          />
        )}

        {libraryRoot ? (
          <LibraryGrid
            clips={filteredClips}
            clipFolders={clipFolders}
            emptyMessage={
              clips.length === 0
                ? "No video files found in this folder."
                : isFilteringAllFolders
                  ? "No clips in any folder match this search."
                  : "No clips in this folder."
            }
            selectedIds={selectedForExport}
            onSelect={(clip) => setSelectedClipId(clip.id)}
            onToggleSelect={toggleClipForExport}
          />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-neutral-500">
            <p className="text-sm">Select a folder that's already synced by Drive or Dropbox.</p>
            <button
              onClick={handlePickFolder}
              className="rounded-md bg-neutral-800 px-4 py-2 text-sm text-neutral-100 transition hover:bg-neutral-700"
            >
              Select folder
            </button>
          </div>
        )}

        {selectedClip && libraryRoot && (
          <ClipDetailPanel
            clip={selectedClip}
            libraryRoot={libraryRoot}
            onSaved={handleClipSaved}
            projectTags={projectTags}
            allTags={allTags}
          />
        )}
      </div>
    </div>
  );
}

export default App;
