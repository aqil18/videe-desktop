# Layout

## What it does

The main window has three columns: the folder pane, the clip grid and the clip detail panel. You can resize the two side panes by dragging, and collapse the folder pane.

## Rules

1. **Drag the border** between a side pane and the grid to resize it. The border lights up when you hover over it.
2. **Double-click** a border to go back to that pane's default width.
3. **Keyboard**: borders can be focused with Tab. **← / →** move them 16 px at a time.
4. Widths are **remembered after a restart**, in `localStorage` (`videe.folderPaneWidth`, `videe.detailPanelWidth`).
5. Width limits:

   | Pane | Default | Min | Max | Never wider than |
   |---|---|---|---|---|
   | Folder pane | 224 px | 160 px | 480 px | 35% of the window |
   | Detail panel | 420 px | 320 px | 1200 px | 65% of the window |

   The percentage caps stop a side pane from squeezing out the grid. When the window gets smaller, panes shrink to stay within them. The minimum always wins over the percentage.
6. A collapsed folder pane is a fixed 32 px strip with no resize border. Expanding it brings back its saved width.
7. The grid fills whatever space is left. Cards are at least 200 px wide, and the number of columns adjusts to the space.
8. The detail panel only appears when a clip is selected. Once open, it stays open until you change library folder.

## Engineering details

- `useResizableWidth(storageKey, defaultWidth, limits)` in `src/lib/resizable.ts` owns a pane's width. It clamps every update, saves the width, and clamps again when the window is resized. The pure `clampWidth` has a test in `resizable.test.ts`.
- `ResizeHandle` (`src/components/ResizeHandle.tsx`) is a 6 px wide strip with `role="separator"` positioned over the pane's border. The pane needs `position: relative`.
- **Dragging** uses pointer capture, so it keeps working when the pointer crosses the `<video>` element or leaves the window. While dragging, `body` gets `cursor: col-resize` and `user-select: none`, and both are cleared on pointer up, cancel or lost capture.
- `edge` (`"left"` or `"right"`) says which border of the pane the handle sits on. That decides whether dragging right makes the pane wider or narrower.
- The detail panel's handle sits **outside** its scrolling area, so the handle doesn't scroll away with the panel's contents.

## Known limits

- The detail panel can't be collapsed or closed. Changing library folder is the only thing that closes it.
- Widths are the same for every library, not saved per library.

## Key files

- `src/lib/resizable.ts`: width hook and clamping
- `src/components/ResizeHandle.tsx`: the drag strip
- `src/components/FolderTree.tsx`: folder pane width and collapse
- `src/components/ClipDetailPanel.tsx`: detail panel width
