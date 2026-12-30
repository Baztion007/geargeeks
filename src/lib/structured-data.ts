const SITE_URL = 'https://geargeekz.ridgepix.workers.dev';

export interface BreadcrumbItem {
  name: string;
  item: string;
}

export interface ArticleStructuredDataInput {
  headline: string;
  description: string;
  url: string;
  image?: string;
  datePublished?: string;
  dateModified?: string;
}

export function createBreadcrumbStructuredData(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.item,
    })),
  };
}

export function createArticleStructuredData(input: ArticleStructuredDataInput) {
  const image = input.image ? new URL(input.image, SITE_URL).toString() : undefined;
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: input.headline,
    description: input.description,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': input.url,
    },
    ...(image ? { image: [image] } : {}),
    ...(input.datePublished ? { datePublished: input.datePublished } : {}),
    ...(input.dateModified ? { dateModified: input.dateModified } : {}),
    author: {
      '@type': 'Organization',
      name: 'GearGeekz',
      url: SITE_URL,
    },
    publisher: {
      '@type': 'Organization',
      name: 'GearGeekz',
      url: SITE_URL,
      logo: {
        '@type': 'ImageObject',
        url: new URL('/logo.svg', SITE_URL).toString(),
      },
    },
  };
}

export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}
