import { convertFileSrc } from "@tauri-apps/api/core";
import { useEffect, useRef, useState } from "react";
import { getClipMarkers, saveClipMetadata } from "../lib/api";
import type { ClipSummary, Marker } from "../types";
import { useResizableWidth } from "../lib/resizable";
import { MarkerList } from "./MarkerList";
import { ResizeHandle } from "./ResizeHandle";
import { TagInput } from "./TagInput";
import { VideoScrubber, type VideoScrubberHandle } from "./VideoScrubber";

const SAVE_DEBOUNCE_MS = 1500;
const PANEL_WIDTH_KEY = "videe.detailPanelWidth";
const DEFAULT_PANEL_WIDTH = 420;
const PANEL_WIDTH_LIMITS = { min: 320, max: 1200, maxWindowFraction: 0.65 };

interface ClipDetailPanelProps {
  clip: ClipSummary;
  libraryRoot: string;
  onSaved: (clip: ClipSummary) => void;
  projectTags: string[];
  /** Every tag in the library, offered as you type a new one. */
  allTags: string[];
}

type SaveStatus = "idle" | "pending" | "saving" | "saved" | "error";

export function ClipDetailPanel({ clip, libraryRoot, onSaved, projectTags, allTags }: ClipDetailPanelProps) {
  const [tags, setTags] = useState(clip.tags);
  const [notes, setNotes] = useState(clip.notes);
  const [markers, setMarkers] = useState<Marker[]>([]);
  const [status, setStatus] = useState<SaveStatus>("idle");
  const skipNextSave = useRef(true);
  const scrubberRef = useRef<VideoScrubberHandle>(null);
  const panelWidth = useResizableWidth(PANEL_WIDTH_KEY, DEFAULT_PANEL_WIDTH, PANEL_WIDTH_LIMITS);

  // Switching clips: sync local state from the newly selected clip without
  // triggering a save of the clip we just navigated away from. Markers aren't
  // part of ClipSummary (the cache doesn't index them), so they're fetched
  // separately straight from the sidecar.
  useEffect(() => {
    setTags(clip.tags);
    setNotes(clip.notes);
    setMarkers([]);
    setStatus("idle");
    skipNextSave.current = true;

    let cancelled = false;
    getClipMarkers(libraryRoot, clip.id).then((fetched) => {
      if (cancelled) return;
      skipNextSave.current = true;
      setMarkers(fetched);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clip.id]);

  useEffect(() => {
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    setStatus("pending");
    const timer = setTimeout(async () => {
      setStatus("saving");
      try {
        const updated = await saveClipMetadata({
          libraryRoot,
          id: clip.id,
          filename: clip.filename,
          contentHash: clip.contentHash,
          tags,
          notes,
          markers,
        });
        onSaved(updated);
        setStatus("saved");
      } catch (e) {
        console.error(e);
        setStatus("error");
      }
    }, SAVE_DEBOUNCE_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tags, notes, markers]);

  return (
    // The handle sits outside the scrolling element so it stays put while the panel scrolls.
    <aside className="relative flex shrink-0 border-l border-neutral-800" style={{ width: panelWidth.width }}>
      <ResizeHandle
        edge="left"
        width={panelWidth.width}
        onResize={panelWidth.setWidth}
        onReset={panelWidth.reset}
        label="Resize clip panel"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
        <div>
          <h2 className="truncate text-sm font-medium text-neutral-100" title={clip.filename}>
            {clip.filename}
          </h2>
          <p className="mt-1 truncate text-xs text-neutral-500" title={clip.path}>
            {clip.path}
          </p>
        </div>

        <VideoScrubber
          key={clip.id}
          ref={scrubberRef}
          src={convertFileSrc(clip.path)}
          fps={clip.fps}
          duration={clip.duration}
          markers={markers}
          onMarkersChange={setMarkers}
        />

        <div>
          <label className="mb-1.5 block text-xs font-medium text-neutral-400">Timestamps</label>
          <MarkerList
            markers={markers}
            fps={clip.fps}
            onChange={setMarkers}
            onSeek={(t) => scrubberRef.current?.seek(t)}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-neutral-400">Tags</label>
          <TagInput tags={tags} onChange={setTags} suggestions={projectTags} existingTags={allTags} />
        </div>

        <div className="flex flex-1 flex-col">
          <label className="mb-1.5 block text-xs font-medium text-neutral-400">Notes</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.currentTarget.value)}
            placeholder="Freeform notes about this clip…"
            className="min-h-[120px] flex-1 resize-none rounded-md border border-neutral-800 bg-neutral-900 p-2 text-xs text-neutral-100 outline-none placeholder:text-neutral-600 focus:border-neutral-600"
          />
        </div>

        <SaveStatusLabel status={status} />
      </div>
    </aside>
  );
}

function SaveStatusLabel({ status }: { status: SaveStatus }) {
  switch (status) {
    case "pending":
      return <p className="text-xs text-neutral-600">Editing…</p>;
    case "saving":
      return <p className="text-xs text-neutral-500">Saving…</p>;
    case "saved":
      return <p className="text-xs text-emerald-600">Saved</p>;
    case "error":
      return <p className="text-xs text-red-500">Failed to save — edit again to retry</p>;
    default:
      return null;
  }
}
