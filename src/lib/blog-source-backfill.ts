export interface BlogSourceRecord { label: string; url: string; }
export interface ExistingBlogSourceState { slug: string; sources?: unknown; }
export interface StaticBlogSourceState { slug: string; sources?: BlogSourceRecord[]; }

function hasSources(value: unknown): boolean {
  let parsed = value;
  if (typeof parsed === 'string') {
    try { parsed = JSON.parse(parsed); } catch { return false; }
  }
  return Array.isArray(parsed) && parsed.length > 0;
}

/** Return only existing posts whose source list is empty and can be restored from static editorial data. */
export function getBlogSourceBackfills(
  existingPosts: ExistingBlogSourceState[],
  staticPosts: StaticBlogSourceState[],
): Array<{ slug: string; sources: BlogSourceRecord[] }> {
  const existingBySlug = new Map(existingPosts.map((post) => [post.slug, post]));
  return staticPosts.flatMap((post) => {
    const existing = existingBySlug.get(post.slug);
    if (!existing || hasSources(existing.sources) || !post.sources?.length) return [];
    return [{ slug: post.slug, sources: post.sources }];
  });
}
