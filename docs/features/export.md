# Export

## What it does

You can export the selected clips as a CSV shot log, or as a CMX3600 EDL that imports into Premiere or Resolve as an assembled timeline.

## Rules

**General**

1. Select clips with the checkbox on each card. An export bar appears with **Export CSV**, **Export EDL**, **Send to DaVinci** (see [davinci-resolve.md](davinci-resolve.md)) and **Clear**.
2. A native save dialog asks where to put the file. The suggested names are `videe-export.csv` and `videe-export.edl`.
3. After a successful export the selection is cleared. Cancelling the dialog keeps it.
4. Clips are exported sorted by filename, ignoring case, not in the order you selected them.

**CSV**

5. The columns are `filename,tags,timestamp,label`. Tags are joined with `;`.
6. There's **one row per timestamp**. A clip with no timestamps still gets one row with the timestamp columns empty, so every selected clip appears.
7. Timestamps are written as `HH:MM:SS.mmm`, which doesn't depend on frame rate.
8. Fields are quoted following standard CSV rules when they contain commas, quotes or line breaks.

**EDL**

9. There's **one event per clip**, covering the whole clip. Events are placed back-to-back on a record timeline starting at **01:00:00:00**.
10. **Source timecode starts at the clip's embedded timecode**, read with ffprobe at export time from the container or a `tmcd` stream. iPhone and camera files record time-of-day timecode. If the source timecode is wrong, the NLE conforms against the wrong frames and shows Media Offline even though it found the file.
11. Drop-frame source timecode (29.97 or 59.94) is written with `;`. The record side is always non-drop-frame.
12. **The record side uses one frame rate**: the most common one in the selection, with the first one winning a tie. Set the NLE project to that rate before importing.
13. Reel names are at most 8 characters, made from the filename stem with only letters, digits and `_`, in upper case (so `IMG_1628.MOV` becomes `IMG_1628`). They're **made unique** with a number suffix, so two clips never share a truncated reel name.
14. Each event has `* FROM CLIP NAME:` and, if the clip has tags, `* TAGS:` comments.
15. If the length of any clip is still unknown after re-probing, the export **fails with a message naming those clips** rather than writing a zero-length event.

**Timestamps in an EDL export**

16. If any selected clip has timestamps, a second file, **`<name>.markers.edl`**, is written beside the EDL in Resolve's timeline-marker format. Import it in Resolve with *Timeline › Import › Timeline Markers from EDL*.
17. Its marker positions are on the same record timeline as the main EDL, so they line up. Markers are blue (`ResolveColorBlue`), the same as Send to DaVinci, and at least one frame long.

**What we deliberately don't do**

18. **No FCPXML.** Its resource and timecode format is easy to get subtly wrong, and a file that silently fails to import is worse than a simpler format that imports correctly.

## Engineering details

- `build_export_rows` in `lib.rs` turns cache rows and sidecar markers into `ExportRow`s, with timestamps sorted by time. CSV, EDL and Send to DaVinci all share it.
- `prepare_edl_rows` runs only for EDL export. It probes each clip's start timecode and re-probes the duration of any clip the scan couldn't measure.
- Timecode maths is in `export.rs`. The timebase is the frame rate rounded to a whole number (29.97 counts at 30, 23.976 at 24). Drop-frame skips frame labels only at timebase 30 and 60. An embedded timecode that can't be parsed is logged and treated as zero.
- `format_timecode` has a twin in `src/lib/format.ts`, and both sides have tests that keep them in step.

## Known limits

- Every event uses the whole clip. There's no way to export a sub-range.
- The record timeline has one frame rate, so clips at other rates still need the NLE to handle them.
- The CSV has no notes column, and no timecode column at the clip's frame rate.
- Timestamp `notes` aren't exported to CSV.

## Key files

- `src-tauri/src/export.rs`: CSV, EDL and marker EDL builders, timecode maths
- `src-tauri/src/lib.rs`: `export_clips`, `build_export_rows`, `prepare_edl_rows`
- `src-tauri/src/ffmpeg.rs`: `probe_start_timecode`, `probe_duration_seconds`
- `src/App.tsx`: the export bar and selection handling
