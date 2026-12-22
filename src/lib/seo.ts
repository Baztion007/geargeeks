import type { Product, Category, Brand, BuyingGuide, BlogPost, Author } from '@/lib/types';
import { siteData } from '@/lib/affiliate';

const SITE_URL = siteData.url;

// ─── Per-page meta tag generators ──────────────────────────────────────────

export function generateProductMeta(product: Product): {
  title: string;
  description: string;
  keywords: string[];
  canonical: string;
  ogType: string;
  ogImage: string;
} {
  return {
    title: `${product.title} Product Overview — ${siteData.name}`, 
    description: `${product.summary} Explore our research-based ${product.brand} ${product.title} overview, including published features, practical considerations, and available product information.`, 
    keywords: [
      product.title,
      product.brand,
      product.category,
      ...product.bestFor,
      'review',
      ...product.tags,
    ],
    canonical: `${SITE_URL}/products/${product.slug}`,
    ogType: 'product',
    ogImage: product.image,
  };
}

export function generateCategoryMeta(category: Category): {
  title: string;
  description: string;
  keywords: string[];
  canonical: string;
  ogType: string;
  ogImage: string;
} {
  return {
    title: `${category.name} Products & Buying Guides | ${siteData.name}`, 
    description: `${category.description} Explore ${category.productCount} ${category.name.toLowerCase()} with research notes, product information, and practical buying guidance.`, 
    keywords: [category.name, 'product information', 'buying guide', 'product comparison', category.slug],
    canonical: `${SITE_URL}/categories/${category.slug}`,
    ogType: 'website',
    ogImage: category.image,
  };
}

export function generateBrandMeta(brand: Brand): {
  title: string;
  description: string;
  keywords: string[];
  canonical: string;
  ogType: string;
  ogImage: string;
} {
  return {
    title: `${brand.name} Products & Buying Information | ${siteData.name}`, 
    description: `${brand.description} Browse ${brand.productCount} ${brand.name} products with published product information, research notes, and comparisons.`, 
    keywords: [brand.name, 'brand overview', 'product information', 'product comparison', ...brand.categories],
    canonical: `${SITE_URL}/brands/${brand.slug}`,
    ogType: 'website',
    ogImage: brand.logo,
  };
}

export function generateGuideMeta(guide: BuyingGuide): {
  title: string;
  description: string;
  keywords: string[];
  canonical: string;
  ogType: string;
  ogImage: string;
} {
  return {
    title: `${guide.title} | ${siteData.name}`,
    description: `${guide.excerpt} Read our comprehensive ${guide.guideType.replace('-', ' ')} guide — ${guide.readingTime} min read.`,
    keywords: [guide.title, guide.category, guide.guideType, 'buying guide', 'recommendations'],
    canonical: `${SITE_URL}/guides/${guide.slug}`,
    ogType: 'article',
    ogImage: guide.image,
  };
}

export function generateBlogMeta(post: BlogPost): {
  title: string;
  description: string;
  keywords: string[];
  canonical: string;
  ogType: string;
  ogImage: string;
} {
  return {
    title: `${post.title} | ${siteData.name}`,
    description: `${post.excerpt} ${post.readingTime} min read.`,
    keywords: [post.title, post.category, ...post.tags],
    canonical: `${SITE_URL}/blog/${post.slug}`,
    ogType: 'article',
    ogImage: post.image,
  };
}

// ─── JSON-LD generators ───────────────────────────────────────────────────

export function generateProductPageJsonLd(product: Product): object {
  const productUrl = `${SITE_URL}/products/${product.slug}`;
  const absoluteImage = (image: string) => new URL(image, SITE_URL).toString();

  // Only publish facts that are present in the editorial product record.
  // Do not emit fabricated prices, stock status, or third-party review counts.
  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    image: (product.gallery.length > 0 ? product.gallery : [product.image]).map(absoluteImage),
    description: product.excerpt,
    category: product.category,
    brand: {
      '@type': 'Brand',
      name: product.brand,
    },
    url: productUrl,
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: SITE_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: product.category,
        item: `${SITE_URL}/categories/${product.categorySlug}`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.title,
        item: productUrl,
      },
    ],
  };

  return {
    '@graph': [productSchema, breadcrumbSchema],
  };
}

export function generateCategoryPageJsonLd(category: Category, products: Product[]): object {
  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: category.name,
    description: category.description,
    url: `${SITE_URL}/categories/${category.slug}`,
    image: category.image,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: products.length,
      itemListElement: products.map((product, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: product.title,
        url: `${SITE_URL}/products/${product.slug}`,
      })),
    },
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: SITE_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: category.name,
        item: `${SITE_URL}/categories/${category.slug}`,
      },
    ],
  };

  return {
    '@graph': [collectionSchema, breadcrumbSchema],
  };
}

export function generateBrandPageJsonLd(brand: Brand, products: Product[]): object {
  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: brand.name,
    description: brand.description,
    url: brand.website || `${SITE_URL}/brands/${brand.slug}`,
    logo: brand.logo.startsWith('http') ? brand.logo : `${SITE_URL}${brand.logo}`,
    ...(brand.founded ? { foundingDate: brand.founded } : {}),
    ...(brand.headquarters ? { address: { '@type': 'PostalAddress', addressLocality: brand.headquarters } } : {}),
  };

  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${brand.name} Products`,
    numberOfItems: products.length,
    itemListElement: products.map((product, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: product.title,
      url: `${SITE_URL}/products/${product.slug}`,
    })),
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: SITE_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: brand.name,
        item: `${SITE_URL}/brands/${brand.slug}`,
      },
    ],
  };

  return {
    '@graph': [organizationSchema, itemListSchema, breadcrumbSchema],
  };
}

export function generateGuidePageJsonLd(guide: BuyingGuide): object {
  const articleSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.title,
    description: guide.excerpt,
    image: guide.image,
    dateModified: guide.updatedAt,
    author: {
      '@type': 'Organization',
      name: siteData.name,
      url: SITE_URL,
    },
    publisher: {
      '@type': 'Organization',
      name: siteData.name,
      url: SITE_URL,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}${siteData.logo}`,
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `${SITE_URL}/guides/${guide.slug}`,
    },
  };

  const schemas: Record<string, unknown>[] = [articleSchema];

  // FAQPage schema — especially important for buying guides
  if (guide.faq.length > 0) {
    const faqSchema = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: guide.faq.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    };
    schemas.push(faqSchema);
  }

  // BreadcrumbList
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: SITE_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: guide.category,
        item: `${SITE_URL}/categories/${guide.categorySlug}`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: guide.title,
        item: `${SITE_URL}/guides/${guide.slug}`,
      },
    ],
  };
  schemas.push(breadcrumbSchema);

  return {
    '@graph': schemas,
  };
}

export function generateBlogPostJsonLd(post: BlogPost): object {
  const blogSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    image: post.image,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    author: {
      '@type': 'Organization',
      name: siteData.name,
      url: SITE_URL,
    },
    publisher: {
      '@type': 'Organization',
      name: siteData.name,
      url: SITE_URL,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}${siteData.logo}`,
      },
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `${SITE_URL}/blog/${post.slug}`,
    },
    keywords: post.tags.join(', '),
    articleSection: post.category,
    wordCount: post.content.split(/\s+/).length,
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: SITE_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Blog',
        item: `${SITE_URL}/blog`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: post.title,
        item: `${SITE_URL}/blog/${post.slug}`,
      },
    ],
  };

  return {
    '@graph': [blogSchema, breadcrumbSchema],
  };
}

export function generateAuthorJsonLd(author: Author, productCount: number): object {
  const personSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: author.name,
    url: `${SITE_URL}/author/${author.slug}`,
    image: author.photo.startsWith('http') ? author.photo : `${SITE_URL}${author.photo}`,
    description: author.bio,
    jobTitle: 'Product Reviewer',
    worksFor: {
      '@type': 'Organization',
      name: siteData.name,
      url: SITE_URL,
    },
    knowsAbout: author.expertise,
  };

  // Add social links as sameAs
  if (author.socialLinks) {
    const sameAs: string[] = [];
    if (author.socialLinks.twitter) sameAs.push(author.socialLinks.twitter);
    if (author.socialLinks.linkedin) sameAs.push(author.socialLinks.linkedin);
    if (sameAs.length > 0) {
      personSchema.sameAs = sameAs;
    }
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: SITE_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: author.name,
        item: `${SITE_URL}/author/${author.slug}`,
      },
    ],
  };

  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Reviews by ${author.name}`,
    numberOfItems: productCount,
  };

  return {
    '@graph': [personSchema, breadcrumbSchema, itemListSchema],
  };
}
