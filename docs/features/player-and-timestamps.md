# Player and timestamps

## What it does

The detail panel plays the selected clip with a scrub bar beneath it. You can step one frame at a time and drop labelled timestamps, which are saved to the clip's sidecar and exported.

## Rules

**Playback and keys**

1. There are no native `<video controls>`. The scrub bar and Videe's own key handling are the only playback controls.
2. | Key | Action |
   |---|---|
   | **Space** | Play or pause. Holding it down doesn't keep toggling. |
   | **← / →** | Step one frame back or forward. Pauses first if playing. |
   | **T** | Drop a timestamp at the playhead. Holding it down drops only one. |
3. These keys do nothing while you're typing in an input or textarea, or holding ⌘, Ctrl or Alt.
4. The readout shows `HH:MM:SS:FF / total` and the current frame number, both at the clip's probed frame rate.
5. Clicking or dragging on the bar seeks.

**Timestamps**

6. A timestamp is a **point in time**, not a range. New ones are always written with `outSeconds == inSeconds`.
7. A new timestamp is labelled "Timestamp N", where N is the number of timestamps the clip had, plus one.
8. Each timestamp shows on the bar as a coloured marker and in the list under the player.
9. You can **drag** a marker on the bar to move it. The new position is saved when you let go.
10. The list is in **time order**, not the order timestamps were created. Each row has the timecode (click to jump there), an editable label and × to delete.
11. A timestamp's colour comes from its label (`colorForLabel`), so timestamps with the same label share a colour, matching tag chips.
12. Timestamps save with the rest of the clip, 1.5 s after the last change (see [metadata-and-sync.md](metadata-and-sync.md)).
13. **Older builds' ranges**: in/out ranges logged by older builds load as a point at their in-point. The `outSeconds` field stays in the format so older builds can still read new files.

## Engineering details

- **No real waveform (spec #3)**: wavesurfer.js runs the scrub bar but is given `peaks: [[0]]` and the probed duration. Without peaks it `fetch()`es and decodes the whole media file. For multi-GB footage that read the file into memory several times, partly on the Tauri main thread, and froze then crashed the app. Seeking, the playhead and the markers only need the duration. The full analysis is in `spec/3-video-opening-lag.md`. Real waveforms are deferred.
- **Markers wait for a real duration**: many MP4s report `video.duration = Infinity` until a seek happens. A wavesurfer region caches the total duration when it's created, so one created during that window stays stuck at 0. Markers are only added once the `<video>` element reports a finite duration (`hasSaneDuration`).
- **One component per clip**: `VideoScrubber` is keyed by `clip.id`, so switching clips remounts it rather than pointing one wavesurfer instance at new media. That's much less fragile.
- **Which side owns the data**: `ClipDetailPanel` owns `markers`. Changes flow down into wavesurfer regions. Only the `region-updated` event (fired at the end of a drag) flows back up, so the sync can't loop.
- **Frame stepping** uses `requestVideoFrameCallback` where it's available, and reads the time of the frame actually painted rather than the seek target. Where it isn't available (WebKitGTK) it falls back to `seeked`, and the UI shows "Approximate frame stepping".
- **Timecode matches export**: `formatFrameTimecode` and `frameNumber` in `src/lib/format.ts` copy the rounding and rollover in `export.rs::format_timecode` exactly, and a test checks they agree. The UI always shows non-drop-frame timecode from zero, not the clip's embedded timecode.
- **Markers aren't cached**: `get_clip_markers` reads them from the sidecar each time a clip is opened.

## Known limits

- Timestamps have a `notes` field in the format, but there's nowhere to edit it.
- There's no real audio waveform.
- The UI timecode starts at 00:00:00:00, so it won't match the source timecode an NLE shows for camera files with embedded time-of-day timecode.
- The frame rate is probed once per scan and falls back to 25 fps, so a variable-frame-rate clip can step inaccurately.

## Key files

- `src/components/VideoScrubber.tsx`: player, keys, frame stepping, marker sync
- `src/components/MarkerList.tsx`: the timestamp list
- `src/components/ClipDetailPanel.tsx`: owns the markers and saves them
- `src/lib/format.ts`: timecode formatting, matched with `export.rs`
