const MAX_MATCHES = 8;

/**
 * Existing tags that contain `query` (case-insensitive), excluding any already
 * applied. Tags that start with the query come first, then alphabetical.
 */
export function matchTags(query: string, existing: string[], applied: string[], limit = MAX_MATCHES): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const appliedSet = new Set(applied.map((t) => t.toLowerCase()));
  const seen = new Set<string>();
  const matches: string[] = [];
  for (const tag of existing) {
    const lower = tag.toLowerCase();
    if (appliedSet.has(lower) || seen.has(lower) || !lower.includes(q)) continue;
    seen.add(lower);
    matches.push(tag);
  }
  matches.sort((a, b) => {
    const aPrefix = a.toLowerCase().startsWith(q);
    const bPrefix = b.toLowerCase().startsWith(q);
    if (aPrefix !== bPrefix) return aPrefix ? -1 : 1;
    return a.localeCompare(b, undefined, { sensitivity: "base" });
  });
  return matches.slice(0, limit);
}

/** The existing tag equal to `value` ignoring case, so typing "wide" reuses "Wide". */
export function findExistingTag(value: string, existing: string[]): string | undefined {
  const lower = value.trim().toLowerCase();
  return existing.find((t) => t.toLowerCase() === lower);
}
