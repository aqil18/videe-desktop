# Metadata and sync

## What it does

Tags, notes and timestamps are saved as small JSON files inside the library folder. The sync client teammates already run carries them across, and Videe picks up incoming changes without a rescan.

## Rules

**Where metadata lives**

1. Every clip's metadata is in `<library root>/.metadata/<clip-id>.json`. This is one flat folder at the library root, even for clips in subfolders.
2. Library-wide settings are in `<library root>/.metadata/project.json`: project tags (`tags`) and tag templates (`tagTemplates`).
3. These files are the source of truth. The SQLite cache is only an index (see [library-and-scanning.md](library-and-scanning.md)).

**Clip sidecar format**

```json
{
  "id": "uuid",
  "filename": "name when last saved",
  "tags": ["string"],
  "markers": [{ "id": "uuid", "label": "string", "inSeconds": 12.5, "outSeconds": 12.5, "notes": "" }],
  "notes": "free text",
  "author": "OS username of the last person to save",
  "updatedAt": "ISO 8601 (UTC)",
  "contentHash": "optional, see library-and-scanning.md"
}
```

4. Every field except `id`, `filename` and `updatedAt` has a serde default, so files missing fields still load.
5. `contentHash` is written once, when the sidecar is created, and kept from then on.
6. A sidecar is only created when someone first edits a clip. An untagged clip has no sidecar, and that's normal, not an error.

**Saving**

7. Clip edits (tags, notes, timestamps) save automatically **1.5 s after the last change**. Every save sends the clip's whole record at once, so the backend never has to guess which fields were meant to stay unchanged.
8. The save status shows below the notes: *Editing… → Saving… → Saved*, or *Failed to save — edit again to retry*.
9. Switching clips never saves the clip being left based on the new clip's state. A skip flag absorbs the state reset and the async load of timestamps.
10. Each save stamps `author` (from `$USER`, then `$USERNAME`, then `"unknown"`) and `updatedAt`.
11. Saves are atomic: the file is written to `.<id>.json.tmp` and then renamed. `project.json` does the same with `.project.json.tmp`.

**Picking up teammates' changes**

12. While a library is open, `.metadata/` is watched. A changed sidecar updates that clip's cache row and sends `clip-metadata-changed` to the UI, which updates just that card.
13. A deleted sidecar clears the clip's tags and notes in the cache.
14. Changes to `project.json` are ignored by the watcher. A teammate's project tags and templates show up the next time the library is opened.
15. A sidecar for a clip that isn't in the cache yet (a new video and its sidecar arriving together) is ignored until the next scan.

## Engineering details

- **Waiting for sync clients**: after a filesystem event, the watcher waits 200 ms and then retries the read up to 6 times with exponential backoff (150 ms, doubling, capped at 5 s). It does this because sync clients, especially Drive's files-on-demand, briefly leave zero-byte or half-written files. A zero-byte file or invalid JSON means "not ready yet", not "corrupt".
- **Superseded events**: one save often fires several filesystem events. Each path has a generation counter, and a newer event cancels an older event's retry loop for the same path.
- **One watcher at a time**: `start_watching` replaces the previous watcher, and dropping the old one stops its thread. The watcher is non-recursive and only looks at `*.json` in `.metadata/`.
- **project.json is ignored by name** in the watcher. Otherwise it would be retried as a clip sidecar that fails to parse until the watcher gave up.
- **Order of `project.json` writes**: `save_project_tags` and `save_tag_templates` are sync commands, so Tauri runs them one at a time in call order. Each one reads the current file, changes its own field and writes it back, so neither overwrites the other's field.
- **`tagTemplates: null` and `[]` mean different things**: a missing field means the library never customised its templates, so the defaults apply. An empty list means the user deleted them all. See [tags.md](tags.md).

## Known limits

- **The last save wins, with no merging.** If two people edit the same clip at about the same time, whoever saves last overwrites the whole record, and the sync client may also create its own "conflicted copy" file.
- **The open clip doesn't update from outside.** The detail panel loads tags, notes and timestamps only when the selected clip changes. If a teammate's change arrives while you have that clip open, the card updates but the editor doesn't. Your next edit then saves your stale copy over theirs.
- **Timestamp changes from teammates** don't refresh the open player for the same reason. They show up when you reselect the clip.
- **`author` is only the OS username**, not a real identity.

## Key files

- `src-tauri/src/metadata.rs`: sidecar and `project.json` formats, atomic writes
- `src-tauri/src/watcher.rs`: watcher, retries, superseded events
- `src-tauri/src/lib.rs`: `save_clip_metadata`, `get_clip_markers`, project and template commands
- `src/components/ClipDetailPanel.tsx`: debounced autosave and save status
- `src/App.tsx`: the `clip-metadata-changed` listener
