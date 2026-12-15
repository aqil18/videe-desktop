// Folder helpers for the folder pane. Folders are derived from clip paths rather
// than read from disk, so only folders that (somewhere below them) hold a clip
// show up. Folder paths are relative to the library root, "/"-separated, with ""
// meaning the root itself.

export interface FolderNode {
  path: string;
  name: string;
  // Clips in this folder plus every folder below it.
  clipCount: number;
  children: FolderNode[];
}

function normalize(p: string): string {
  return p.replace(/\\/g, "/").replace(/\/+$/, "");
}

// The folder a clip sits in, relative to the library root ("" for the root).
// A path outside the root (shouldn't happen) is treated as being in the root.
export function relativeFolder(clipPath: string, libraryRoot: string): string {
  const root = normalize(libraryRoot);
  const path = normalize(clipPath);
  if (!path.startsWith(`${root}/`)) return "";
  const rel = path.slice(root.length + 1);
  const lastSlash = rel.lastIndexOf("/");
  return lastSlash === -1 ? "" : rel.slice(0, lastSlash);
}

// True if `clipFolder` is `folder` or anywhere below it. The root ("") contains everything.
export function isInFolder(clipFolder: string, folder: string): boolean {
  return folder === "" || clipFolder === folder || clipFolder.startsWith(`${folder}/`);
}

export function buildFolderTree(clipFolders: string[]): FolderNode {
  const root: FolderNode = { path: "", name: "", clipCount: 0, children: [] };

  for (const folder of clipFolders) {
    root.clipCount += 1;
    if (folder === "") continue;

    let node = root;
    for (const segment of folder.split("/")) {
      const path = node.path ? `${node.path}/${segment}` : segment;
      let child = node.children.find((c) => c.path === path);
      if (!child) {
        child = { path, name: segment, clipCount: 0, children: [] };
        node.children.push(child);
      }
      child.clipCount += 1;
      node = child;
    }
  }

  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
  const sortTree = (node: FolderNode) => {
    node.children.sort((a, b) => collator.compare(a.name, b.name));
    node.children.forEach(sortTree);
  };
  sortTree(root);
  return root;
}

// Whether `folder` still exists in the tree (it can vanish after a rescan).
export function treeHasFolder(root: FolderNode, folder: string): boolean {
  if (root.path === folder) return true;
  return root.children.some((c) => isInFolder(folder, c.path) && treeHasFolder(c, folder));
}
