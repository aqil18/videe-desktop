# Library and scanning

## What it does

You choose a folder that a sync client already keeps in sync. Videe finds every video file below it, matches each file to its sidecar, generates a thumbnail, probes duration and frame rate, and shows the clips as a grid.

## Rules

**Opening a library**

1. The last library folder is saved in `localStorage` (`videe.lastLibraryRoot`) and reopens on launch.
2. On open, the cached listing is shown right away (`get_cached_library`), and then a full scan runs in the background (`scan_library`). The grid never waits for the scan if there's a cache.
3. Choosing a different folder resets all view state: selection, search, tag filters, chosen folder, export selection, project tags and tag templates.
4. A scan only runs on open and when the user clicks **Rescan**. Video files added to the folder later don't appear until the next scan, because the watcher only watches `.metadata/` (see [metadata-and-sync.md](metadata-and-sync.md)).

**What counts as a clip**

5. Files with the extensions `mp4`, `mov`, `mxf` or `avi`, case-insensitive. Nothing else is listed.
6. Any path with a component that starts with `.` is skipped. That covers hidden files, `.metadata/` and dot-folders.
7. A file the scanner can't read (permissions, a vanished placeholder) is silently left out.

**Clip identity**

Every clip has a UUID, which is also its sidecar's filename. On each scan, the id for a file is chosen in this order:

8. The id the cache already holds for this exact path, so rescans keep the same id.
9. Otherwise, the sidecar whose `filename` equals the file's name.
10. Otherwise, the sidecar whose `contentHash` equals the file's hash. This links a renamed file back to its tags.
11. Otherwise, a new UUID.

Filename comes first because that's what teammates see and talk about. The hash is a fallback for renames, not the source of truth.

**Clips that disappear**

12. Cache rows for files that are no longer on disk are deleted after each scan (`prune_missing`). Their sidecars are left alone.

## Engineering details

- **Content hash**: SHA-256 of the file's first 4 MB plus its size in bytes. Hashing whole multi-GB masters on every scan would be far too slow. It's a cheap fingerprint, not a uniqueness guarantee.
- **Thumbnails**: one frame at 1s, scaled to 320 px wide, saved as `<app local data>/thumbnails/<clip-id>.jpg`. A thumbnail is generated only if that file doesn't exist yet. If generation fails, the error is logged and the card shows "no preview".
- **Probing**: every scan runs ffprobe twice per file, once for duration and once for frame rate. A failed duration probe gives `null` (the card shows `--:--`). Frame rate never fails: if ffprobe returns nothing usable (no video stream, `0/0`), it falls back to `FALLBACK_FPS = 25`.
- **ffmpeg and ffprobe** are bundled as Tauri sidecar binaries and built from source by `npm run setup:ffmpeg` (`scripts/build-ffmpeg.sh`). The build is static and LGPL-only, and depends only on macOS system libraries, so the DMG runs on Macs without Homebrew. The reasoning is in `spec/17-static-ffmpeg-sidecars.md`.
- **Cache**: one SQLite table, `clips`, unique on `(library_root, path)`, so several libraries share one database. Tags are stored as a JSON string. Markers are not cached; they're always read from the sidecar. Schema changes use best-effort `ALTER TABLE` migrations (see the `fps` column in `cache.rs`).
- **Scan reconciliation**: the scan reads every sidecar up front (`read_all_metadata`), so a fresh cache on a new machine starts with teammates' tags and notes instead of blank clips.
- **Asset access**: the webview loads thumbnails and video through Tauri's asset protocol with `scope: ["**"]` and `csp: null`. That's broad, but it's needed because the library can be anywhere on disk.

## Known limits

- **Scans are slow on big libraries.** Every file is re-hashed and probed twice on every scan, even when nothing has changed. Skipping files whose size and mtime match the cache would be the obvious fix.
- **Same-named files share a sidecar on a fresh machine.** `find_match` compares only the filename, not the folder. Two `IMG_0001.MOV` files in different folders will both match the first sidecar found until each has a cached id. On the machine that tagged them this doesn't happen, because cached ids are tied to paths.
- **A dot-folder in the library path hides everything.** The hidden-path check looks at the absolute path, so a library inside a dot-folder (for example `~/.something/footage`) shows no clips.
- **No way to remove orphaned sidecars.** Sidecars for deleted footage stay in `.metadata/` for good.

## Key files

- `src-tauri/src/scanner.rs`: file discovery and the content hash
- `src-tauri/src/lib.rs`: `scan_library`, `get_cached_library`
- `src-tauri/src/metadata.rs`: `read_all_metadata`, `find_match`
- `src-tauri/src/cache.rs`: SQLite schema and queries
- `src-tauri/src/ffmpeg.rs`: thumbnails and probing
- `src/App.tsx`: opening a library, loading cache then scan, folder switching
