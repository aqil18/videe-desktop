# Tags

## What it does

You can tag clips. A library also keeps its own list of project tags, which you can add to in one click from tag templates. As you type a tag, existing tags that match are listed so you can pick one instead of making a near-duplicate.

## Two kinds of tag

| | Clip tags | Project tags |
|---|---|---|
| What | Tags applied to one clip | The library's own list of tags to offer, applied to no clip |
| Stored in | The clip's sidecar, `tags` | `.metadata/project.json`, `tags` |
| Added by | The clip's tag box | Tag templates |
| Shown | On clip cards, in the detail panel, in the filter bar | As dashed "+ tag" chips under the clip tag box, and in the filter bar |

The filter bar shows the **union** of both, sorted.

## Rules

**Adding tags to a clip**

1. Type in the tag box and press **Enter** or **,** to add the tag. Leaving the box (blur) also adds what you typed.
2. **Backspace** in an empty box removes the last tag. Hovering a tag shows **×** to remove it.
3. A clip can't have the same tag twice, ignoring case.
4. Dashed "+ tag" chips under the box add a project tag in one click. Only project tags not already on the clip are shown.

**Autocomplete**

5. Once you start typing, a list of **existing tags** appears below the box. It searches every tag in the library: all tags on any clip, plus the project tags.
6. A tag matches if it **contains** what you typed, ignoring case. Tags that start with your text come first, then the rest in alphabetical order. Tags already on the clip are left out, case-insensitive duplicates are merged, and at most 8 are shown.
7. The matching part of each tag is shown in bold.
8. **↑ / ↓** move through the list. **Enter** adds the highlighted tag, or the typed text if nothing is highlighted. **Tab** completes to the highlighted tag, or the first one if nothing is highlighted. **Esc** closes the list. Clicking a tag adds it.
9. Nothing is highlighted at first, so Enter adds exactly what you typed.
10. **Reuse existing casing**: if what you type equals an existing tag ignoring case, the existing spelling is used. Typing "wide" when "Wide" exists adds "Wide".
11. When what you typed isn't an existing tag, the last row is **+ Create "…"**.

**Project tags and the filter bar**

12. Hovering a project tag in the filter bar shows **×**, which removes it from the project list. Tags that only exist on clips don't have one.
13. If removing a project tag leaves no clip using it, any active filter on that tag is turned off too. Otherwise the grid could end up empty with no chip left to clear the filter.

**Tag templates**

14. **Tag Templates** in the filter bar opens a menu with one row per template. Clicking a row adds the template's tags to the **project tag list**, not to a clip.
15. Only missing tags are added, compared ignoring case. A template whose tags are all already present is greyed out.
16. Hovering a template row shows its tags as a tooltip.
17. The last row in the menu, **Add or edit tag templates…**, opens the template manager popup.

**Template manager**

18. The list screen shows every template with its name and tags, plus **Edit** and **Delete** on each one and **+ New tag template** at the bottom.
19. **Delete** needs a second click on **Confirm delete**. Clicking anywhere else cancels it.
20. **New** and **Edit** open the same screen: a name box, a tag box (with the same autocomplete over existing tags) and **Save** / **Cancel**.
21. A template can only be saved if:
    - the name isn't blank (spaces are trimmed),
    - no other template has the same name, ignoring case,
    - it has at least one tag.

    The validation message appears only after the first Save attempt.
22. Changes save to `project.json` immediately, on every Save or Delete.
23. **Esc** on the edit screen goes back to the list. On the list screen it closes the popup. Clicking outside the popup closes it.
24. A library that has never saved templates shows the defaults: *Types of shots* (Cinematic, Opening, Wide, Closing, Over the shoulder) and *Good or bad shots* (Good shot, Bad shot, Needs review). Once a library saves its templates, its list is the only list, even if it's empty.

## Engineering details

- **Defaults live in Rust** (`metadata::default_tag_templates`). `get_tag_templates` returns them when `tagTemplates` is missing from `project.json`. `ProjectSettings.tag_templates` is an `Option` and isn't written when it's `None`, so an older `project.json` stays exactly as it was until the user saves templates.
- **Matching logic** lives in `src/lib/tags.ts` (`matchTags`, `findExistingTag`) with tests in `tags.test.ts`.
- **List clicks use `mousedown` with `preventDefault`**, so focus stays in the input. Otherwise the input's blur would add the half-typed text before the click lands.
- **Esc in the autocomplete stops propagation**, so closing the list doesn't also close the template popup.
- **Templates are matched by their position in the list**, not by an id. Names are unique, which keeps that unambiguous within the popup.
- **Colours**: every tag chip uses `colorForLabel(tag)`. The colour comes from a hash of the trimmed, lowercased label, so "Wide" and "wide" get the same colour.

## Known limits

- **Filters and search compare tags exactly.** Clips tagged before autocomplete existed may have case variants ("wide" and "Wide") that show as separate filter chips.
- **A tag can't be renamed or merged** across clips.
- **The project tag list can't be edited directly.** Tags only get in through templates, and only leave through the filter bar's ×.
- **Template edits from teammates** appear only after reopening the library, because `project.json` isn't watched.
- **Template order is creation order**, and there's no way to reorder.

## Key files

- `src/components/TagInput.tsx`: clip tag box and autocomplete (also used in the template editor)
- `src/components/TagTemplates.tsx`: the filter bar's template menu
- `src/components/TagTemplatesDialog.tsx`: the template list and editor screens
- `src/components/FilterBar.tsx`: tag chips and project tag removal
- `src/lib/tags.ts`: matching helpers
- `src-tauri/src/metadata.rs`: `ProjectSettings`, `TagTemplate`, default templates
- `src/App.tsx`: `projectTags`, `tagTemplates`, `allTags`, orphaned filter cleanup
