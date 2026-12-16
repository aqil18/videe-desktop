import { invoke } from "@tauri-apps/api/core";
import type { ClipSummary, Marker, SaveClipMetadataInput, TagTemplate } from "../types";

export function pickLibraryFolder(): Promise<string | null> {
  return invoke("pick_library_folder");
}

export function scanLibrary(libraryRoot: string): Promise<ClipSummary[]> {
  return invoke("scan_library", { libraryRoot });
}

export function getCachedLibrary(libraryRoot: string): Promise<ClipSummary[]> {
  return invoke("get_cached_library", { libraryRoot });
}

export function saveClipMetadata(input: SaveClipMetadataInput): Promise<ClipSummary> {
  return invoke("save_clip_metadata", { input });
}

// Starts (or restarts) the backend's `.metadata/` file watcher for this folder.
// Updates arrive as `clip-metadata-changed` events.
export function startWatching(libraryRoot: string): Promise<void> {
  return invoke("start_watching", { libraryRoot });
}

// The cache doesn't index markers, so they're read straight from the sidecar.
export function getClipMarkers(libraryRoot: string, id: string): Promise<Marker[]> {
  return invoke("get_clip_markers", { libraryRoot, id });
}

// Library-wide tag list (from tag templates), stored in .metadata/project.json.
export function getProjectTags(libraryRoot: string): Promise<string[]> {
  return invoke("get_project_tags", { libraryRoot });
}

export function saveProjectTags(libraryRoot: string, tags: string[]): Promise<void> {
  return invoke("save_project_tags", { libraryRoot, tags });
}

export function getTagTemplates(libraryRoot: string): Promise<TagTemplate[]> {
  return invoke("get_tag_templates", { libraryRoot });
}

export function saveTagTemplates(libraryRoot: string, templates: TagTemplate[]): Promise<void> {
  return invoke("save_tag_templates", { libraryRoot, templates });
}

export type ExportFormat = "csv" | "edl";

// Prompts for a save location and writes the export there. Resolves to the chosen
// path, or null if the user cancelled the save dialog.
export function exportClips(libraryRoot: string, clipIds: string[], format: ExportFormat): Promise<string | null> {
  return invoke("export_clips", { input: { libraryRoot, clipIds, format } });
}

// Pure status check for the DaVinci Resolve bridge -- true only if the
// Videe.lua script is actually running inside Resolve and reachable.
export function resolvePing(): Promise<boolean> {
  return invoke("resolve_ping");
}

// Path the bridge script is installed at, if it's been installed at all.
export function resolveScriptStatus(): Promise<string | null> {
  return invoke("resolve_script_status");
}

// Copies the bundled Videe.lua into Resolve's Utility scripts folder.
// Resolves to the installed path, or rejects with a user-facing message if
// Resolve's scripts folder wasn't found (e.g. Resolve isn't installed).
export function resolveInstallScript(): Promise<string> {
  return invoke("resolve_install_script");
}

// Builds an EDL from the selection and hands it to the running Videe.lua
// bridge to import as a new timeline, using the library folder to relink clips.
export function sendClipsToResolve(libraryRoot: string, clipIds: string[]): Promise<void> {
  return invoke("send_clips_to_resolve", { input: { libraryRoot, clipIds } });
}
