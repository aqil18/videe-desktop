# Send to DaVinci Resolve

## What it does

Videe sends the selected clips straight into the project open in DaVinci Resolve. It imports the actual files, builds a new timeline from them and adds each timestamp as a marker. There's no EDL, so there's no conform step to go wrong.

## Rules

**Setup**

1. The **DaVinci Resolve** button in the header opens a panel with **Install Script** and **Test Connection**.
2. **Install Script** copies the bundled `Videe.lua` into Resolve's per-user Utility scripts folder. On macOS that's `~/Library/Application Support/Blackmagic Design/DaVinci Resolve/Fusion/Scripts/Utility/Videe.lua`. If Resolve's support folder doesn't exist, it shows an error instead of creating the folders, since that usually means Resolve isn't installed.
3. In Resolve, the user starts the script from *Workspace › Scripts › Utility › Videe*. It keeps running and listens for Videe.
4. **Test Connection** shows connected or not connected. It only checks whether the script answers.
5. **After updating Videe**, click Install Script again and re-run the script in Resolve. The new copy asks the running copy to exit and takes over. Restarting Resolve isn't enough, because the script runs in a `fuscript` process that keeps going after Resolve quits.

**Sending**

6. **Send to DaVinci** (in the export bar) needs a project open in Resolve.
7. Clips already in the Media Pool, matched by file path, are reused. Everything else is imported.
8. A new timeline named `Videe Export <ISO timestamp>` is created with the clips in order on V1.
9. Each timestamp becomes a **blue** marker named after its label. It's placed relative to where Resolve actually put its clip, so it doesn't matter what the timeline's start timecode or frame rate is.
10. Errors use plain language:
    - script not running → tells you how to start it
    - no project open
    - a file couldn't be imported (lists which ones)
    - "Timeline imported, but N of M timestamps couldn't be added"
    - a request that times out after 30 s
11. On success the export selection is cleared.

## Engineering details

- **Videe calls the script; nothing polls.** `Videe.lua` runs a tiny HTTP server on `127.0.0.1:51735`, and Videe sends a `POST` with a JSON body only when the user clicks something. There's no job queue and no polling on either side. This was deliberate: other Resolve-integrated apps traced their reliability bugs to polling and reconnect machinery.
- **The protocol** is `{"func": ...}` with one of three values: `Ping`, `Shutdown` (sent by a newly started copy to take over the port) and `CreateTimeline`. Replies are `{"ok": bool, "error"?: string}`.
- **Fields are flat strings**, because the script's JSON decoder only handles flat string fields:
  - `clips`: one absolute path per line. A path containing a line break is rejected rather than mangled.
  - `markers`: one marker per line, as `<1-based clip index>\t<seconds into the clip>\t<label>`. Tabs and control characters in labels become spaces.
- **Networking inside Resolve**: Resolve's LuaJIT has no networking library, so the script includes a copy of `ljsocket`, a pure LuaJIT FFI socket wrapper (MIT licence, header kept in the file).
- **Media Pool matching**: Resolve sometimes reports a normalised path (for example a resolved symlink), so after importing, the script falls back to matching by file name.
- **Old scripts**: an error from a copy that doesn't know `CreateTimeline` is turned into "reinstall the script" instead of showing Lua's message.

## Known limits

- Only macOS has been tested. The Windows and Linux install paths follow Blackmagic's documented layout but haven't been tried.
- Copies of the script from before the takeover handshake existed can't be asked to exit. The Resolve console says how to stop them by hand.
- Only timestamps go across. Tags and notes don't become clip metadata in Resolve.
- If something else is using port 51735, the script fails to bind and says so in Resolve's console.

## Key files

- `integrations/resolve/Videe.lua`: the in-Resolve server, Media Pool import, timeline and markers
- `src-tauri/src/resolve_bridge.rs`: client, encoding, error mapping, install paths
- `src-tauri/src/lib.rs`: `send_clips_to_resolve`, `resolve_*` commands
- `src/components/ResolvePanel.tsx`: the install and test connection panel
