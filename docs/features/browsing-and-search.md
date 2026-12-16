# Browsing and search

## What it does

You can narrow the grid in two separate ways: browse one folder at a time in the folder pane, or search and filter by tag across the whole library.

## Rules

**Folder pane**

1. The folder tree is **built from clip paths**, not read from disk. Only folders that contain a clip, directly or further down, appear.
2. The top row is **All clips** (the library root). Every folder shows a count of the clips in it and in all of its subfolders.
3. Folders are sorted by name in natural order ("Day 2" before "Day 10"), ignoring case.
4. Folders start expanded. Collapsing a folder only lasts for the session; folders that appear after a rescan show up expanded.
5. Choosing a folder shows the clips in that folder **and all of its subfolders**.
6. If a rescan removes the chosen folder, the view goes back to All clips.
7. The whole pane can be collapsed into a thin strip with « and expanded again with ». That choice is remembered (`videe.folderPaneCollapsed`). While collapsed, the strip shows the chosen folder's name vertically, so you can still tell the grid is narrowed.
8. The pane's width can be changed by dragging. See [layout.md](layout.md).

**Search and tag filters**

9. Search matches a clip if its **filename or any of its tags contains** the query, ignoring case. Spaces at the ends of the query are ignored.
10. Tag filters are toggled from the chips in the filter bar. With several active, a clip matches if it has **any** of them (OR).
11. Search and tag filters combine with AND: a clip must match the query and at least one active tag.
12. **Searching or filtering always covers the whole library**, whatever folder is chosen. While either is active, the chosen folder is shown dimmed and a note in the pane says matches come from all folders.
13. **Choosing a folder clears the search and tag filters.** Picking a folder means "browse this folder".
14. The grid's empty message depends on the situation: no videos in the library, nothing matches the search, or nothing in this folder.

**Grid and selection**

15. Each card shows the thumbnail, duration, filename, folder (relative to the library root, blank for the root), file size and tags.
16. Clicking a card opens it in the detail panel. The checkbox in its top-left corner adds it to the export selection instead.
17. The export selection is separate from the open clip, and it **stays when you change folder, search or filter**. The export bar shows the selected count and a Clear button.

## Engineering details

- Folder logic is pure and tested: `src/lib/folders.ts` (`relativeFolder`, `isInFolder`, `buildFolderTree`, `treeHasFolder`). Folder paths are relative to the library root, separated by `/`, and `""` is the root. Backslashes are normalised.
- All filtering happens in the frontend over the clip list already in memory (`filteredClips` in `App.tsx`). Nothing goes back to SQLite.
- The tag list in the filter bar (`allTags`) is the sorted union of every clip's tags and the project tags. It's also what tag autocomplete searches.

## Known limits

- Search doesn't look at notes or timestamp labels.
- The grid is always sorted by filename, ignoring case (from the cache query). There's no other sort order.
- There's no AND mode for tag filters, and no way to exclude a tag.
- The filter bar is hidden until the library has at least one clip.

## Key files

- `src/App.tsx`: search, tag filter and folder state, `filteredClips`
- `src/components/FolderTree.tsx`: the folder pane
- `src/lib/folders.ts`: building the tree and checking folder membership
- `src/components/FilterBar.tsx`: tag chips
- `src/components/LibraryGrid.tsx`, `src/components/ClipCard.tsx`: the grid
