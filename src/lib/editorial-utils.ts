export interface ArticleSection {
  id: string;
  title: string;
}

/**
 * Extract only explicit bold-led article section headings. IDs retain the
 * paragraph index used by BlogPostPage when rendering article content.
 */
export function extractArticleSections(content: string): ArticleSection[] {
  return content
    .split('\n\n')
    .map((paragraph, index) => {
      const firstLine = paragraph.trim().split('\n')[0] ?? '';
      const match = firstLine.match(/^\*\*(.+?)\*\*/);
      if (!match) return null;
      return {
        id: `section-${index}`,
        title: match[1].trim(),
      };
    })
    .filter((section): section is ArticleSection => section !== null && section.title.length > 0);
}
