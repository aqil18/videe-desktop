# Videe features

One page per core feature. Each page has the same sections:

- **What it does**: the feature in a sentence or two.
- **Rules**: the behaviour we've settled on. Treat these as the spec. If you change one, update the page in the same PR.
- **Engineering details**: how it's built, and the decisions that aren't obvious from the code.
- **Known limits**: gaps we know about and haven't fixed yet.
- **Key files**: where to start reading.

| Feature | Page |
|---|---|
| Opening a folder, scanning, clip identity, the cache | [library-and-scanning.md](library-and-scanning.md) |
| Sidecar files, autosave, picking up teammates' changes | [metadata-and-sync.md](metadata-and-sync.md) |
| Clip tags, project tags, autocomplete, tag templates | [tags.md](tags.md) |
| Folder pane, search, tag filters | [browsing-and-search.md](browsing-and-search.md) |
| Video player, frame stepping, timestamps | [player-and-timestamps.md](player-and-timestamps.md) |
| CSV and EDL export | [export.md](export.md) |
| Send to DaVinci Resolve | [davinci-resolve.md](davinci-resolve.md) |
| Window layout: resizable and collapsible panes | [layout.md](layout.md) |

## Principles that apply everywhere

These cut across every feature. A change that breaks one of them needs a deliberate decision, not just a code review.

1. **Local-first, no server.** Videe never uploads footage or metadata and has no accounts. Collaboration happens because the library folder is already synced by Google Drive, Dropbox or a similar client.
2. **Files in the synced folder are the source of truth.** Everything a teammate should see lives in `<library>/.metadata/`: one JSON sidecar per clip plus `project.json`.
3. **The SQLite cache can always be rebuilt.** `cache.sqlite` lives in the app's local data directory and never in the synced folder. Deleting it loses nothing: the next scan rebuilds it from disk and the sidecars.
4. **Writes are atomic.** Sidecars and `project.json` are written to a hidden temp file and then renamed into place, so a sync client never uploads a half-written file.
5. **Expect what sync clients do.** Files can show up as zero-byte placeholders, arrive late, or be renamed. Code that reads synced files retries or skips files it can't parse; it never treats them as fatal errors.
6. **Stay compatible with older builds.** Sidecar fields are only ever added. New fields are optional with serde defaults, and old shapes still load. For example, the old in/out marker ranges load as point timestamps.
7. **Videe only adds metadata files.** It never renames, moves or rewrites footage.
8. **macOS on Apple Silicon is the only supported platform.** Code for other platforms exists in places (Resolve script paths, a WebKitGTK feature check), but nobody has tested it.

## Conventions

- Tauri commands live in `src-tauri/src/lib.rs`, with thin typed wrappers in `src/lib/api.ts`. The Rust structs use camelCase on the wire.
- Commands that do read-modify-write on `project.json` are sync, not `async`. Tauri runs sync commands one at a time in call order, so two quick edits can't race.
- The same label always gets the same colour, through `colorForLabel` in `src/lib/color.ts`, which hashes the label into a fixed 8-colour palette. Tags, timestamps and waveform regions all use it.
- Pure logic goes in `src/lib/*.ts` with a vitest test beside it. Rust tests sit inline in `#[cfg(test)]` modules.
- Design specs for larger changes live in `spec/`. These feature pages describe what is built; `spec/` records why particular approaches were chosen.
