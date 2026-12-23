'use client';

import React, { useState, useMemo } from 'react';
import type { BlogPost } from '@/lib/types';
import { Breadcrumbs } from '@/components/affiliate/Breadcrumbs';
import { ProductCard } from '@/components/affiliate/ProductCard';
import { CheckPriceButton } from '@/components/affiliate/AffiliateLink';
import { Disclosure } from '@/components/affiliate/Disclosure';
import { useDataStore, useEnsureData, getRelatedPosts } from '@/lib/data-store';
import { getAuthorBySlug } from '@/data/authors';
import { buyingGuides } from '@/data/buying-guides';
import { useRouterStore } from '@/lib/router';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Calendar,
  Clock,
  User,
  ArrowLeft,
  Package,
  Tag,
  BookOpen,
  Share2,
  Twitter,
  Facebook,
  Link2,
  Check,
  List,
} from 'lucide-react';
import { BlogComments } from '@/components/affiliate/BlogComments';
import { generateBlogPostJsonLd, generateBlogMeta } from '@/lib/seo';
import { JsonLdScript } from '@/components/affiliate/JsonLdScript';
import { useSeoMeta } from '@/lib/use-seo-meta';
import { LqipImage } from '@/components/ui/lqip-image';
import { extractArticleSections } from '@/lib/editorial-utils';

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

const categoryColors: Record<string, string> = {
  'Travel Gear': 'bg-emerald-100 text-emerald-700',
  'Home & Office': 'bg-sky-100 text-sky-700',
  'Electronics': 'bg-violet-100 text-violet-700',
  'Fitness': 'bg-rose-100 text-rose-700',
};

// Social Share Buttons Component
function SocialShareButtons({ title, slug }: { title: string; slug: string }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';
  const encodedTitle = encodeURIComponent(title);
  const encodedUrl = encodeURIComponent(url);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
        <Share2 size={14} />
        Share:
      </span>
      <a
        href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-sky-100 hover:bg-sky-200 dark:bg-sky-900/30 dark:hover:bg-sky-900/50 flex items-center justify-center transition-colors"
        aria-label="Share on Twitter"
      >
        <Twitter size={14} className="text-sky-600 dark:text-sky-400" />
      </a>
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-blue-100 hover:bg-blue-200 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 flex items-center justify-center transition-colors"
        aria-label="Share on Facebook"
      >
        <Facebook size={14} className="text-blue-600 dark:text-blue-400" />
      </a>
      <button
        onClick={handleCopyLink}
        className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 flex items-center justify-center transition-colors"
        aria-label="Copy link"
      >
        {copied ? (
          <Check size={14} className="text-emerald-600" />
        ) : (
          <Link2 size={14} className="text-gray-600 dark:text-gray-400" />
        )}
      </button>
    </div>
  );
}

// Table of Contents Component
function TableOfContents({ content }: { content: string }) {
  const sections = extractArticleSections(content);

  if (sections.length < 3) return null;

  return (
    <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 mb-6 border border-gray-200 dark:border-gray-600">
      <p className="text-sm font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
        <List size={14} />
        Table of Contents
      </p>
      <ol className="space-y-1.5">
        {sections.map((section, i) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              className="text-sm text-[#007185] hover:text-[#c7511f] hover:underline transition-colors"
              onClick={(e) => {
                e.preventDefault();
                const el = document.getElementById(section.id);
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            >
              <span className="text-gray-400 mr-2">{i + 1}.</span>
              {section.title}
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function BlogPostPage({ postSlug, initialPost }: { postSlug: string; initialPost?: BlogPost }) {
  useEnsureData();
  const blogPosts = useDataStore((s) => s.blogPosts);
  const products = useDataStore((s) => s.products);
  const post = blogPosts.find((p) => p.slug === postSlug) ?? initialPost;
  const goToBlog = useRouterStore((s) => s.goToPage);
  const goToAuthor = useRouterStore((s) => s.goToAuthor);
  const goToBlogPost = useRouterStore((s) => s.goToBlogPost);
  const goToBuyingGuide = useRouterStore((s) => s.goToBuyingGuide);
  const goToProduct = useRouterStore((s) => s.goToProduct);

  // Update SEO meta tags for this blog post
  useSeoMeta(post ? generateBlogMeta(post) : undefined);

  // Find related products by matching tags — must be before conditional return
  const relatedProducts = useMemo(() => {
    if (!post) return [];

    const articleTags = new Set(post.tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean));
    return products
      .map((product) => {
        const sharedTags = product.tags.filter((tag) => articleTags.has(tag.trim().toLowerCase())).length;
        const categoryMatch = product.category.trim().toLowerCase() === post.category.trim().toLowerCase();
        return { product, score: sharedTags * 2 + (categoryMatch ? 2 : 0) };
      })
      // Only show products with a real tag or category relationship to this article.
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || a.product.title.localeCompare(b.product.title))
      .slice(0, 6)
      .map((item) => item.product);
  }, [products, post]);

  if (!post) {
    return (
      <div className="min-h-screen bg-[#eaeded] dark:bg-gray-900">
        <div className="max-w-5xl mx-auto px-4 py-6">
          <Breadcrumbs items={[{ label: 'Blog', route: { page: 'blog' } }, { label: 'Not Found' }]} />
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-12 text-center">
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Article Not Found</h1>
            <p className="text-gray-600 dark:text-gray-400 mb-6">The blog post you&apos;re looking for doesn&apos;t exist or has been moved.</p>
            <Button
              onClick={() => goToBlog('blog')}
              className="bg-[#febd69] hover:bg-[#f3a847] text-[#131921] font-bold"
            >
              Back to Blog
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const author = getAuthorBySlug(post.authorSlug);
  const relatedPosts = getRelatedPosts(blogPosts, postSlug, 3);
  const curatedRelatedGuideSlugs: Record<string, string[]> = {
    'ultimate-travel-tech-packing-list-2026': ['best-travel-gadgets-2026'],
    'how-to-choose-a-travel-power-bank': ['best-travel-gadgets-2026', 'is-anker-worth-it'],
    'travel-adapter-vs-voltage-converter': ['best-travel-gadgets-2026'],
    'carry-on-luggage-size-guide': ['best-carry-on-luggage', 'how-to-choose-travel-backpack'],
    'wireless-earbuds-vs-headphones': ['best-noise-cancelling-headphones', 'sony-vs-bose-headphones'],
    'wireless-headphones-buying-checklist': ['best-noise-cancelling-headphones', 'sony-vs-bose-headphones'],
  };
  const relatedGuides = (() => {
    const curatedSlugs = curatedRelatedGuideSlugs[postSlug] || [];
    const curated = curatedSlugs
      .map((slug) => buyingGuides.find((guide) => guide.slug === slug))
      .filter((guide): guide is (typeof buyingGuides)[number] => Boolean(guide));
    const curatedSet = new Set(curated.map((guide) => guide.slug));
    const articleTags = new Set(post.tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean));
    const additional = buyingGuides
      .filter((guide) => !curatedSet.has(guide.slug))
      .map((guide) => {
        const guideText = [guide.title, guide.excerpt, guide.category].join(' ').toLowerCase();
        const sharedTags = [...articleTags].filter((tag) => guideText.includes(tag)).length;
        const categoryMatch = guide.category.trim().toLowerCase() === post.category.trim().toLowerCase();
        return { guide, score: sharedTags * 2 + (categoryMatch ? 3 : 0) };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || a.guide.title.localeCompare(b.guide.title))
      .map((item) => item.guide);
    return [...curated, ...additional].slice(0, 3);
  })();

  const readTime = post.readingTime ? `${post.readingTime} min read` : getReadTime(post.content);

  // Split content into paragraphs
  const paragraphs = post.content.split('\n\n').filter((p) => p.trim());

  return (
    <div className="min-h-screen bg-[#eaeded] dark:bg-gray-900">
      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Blog post structured data for SEO */}
        <JsonLdScript data={generateBlogPostJsonLd(post)} />
        <Breadcrumbs
          items={[
            { label: 'Blog', route: { page: 'blog' } },
            { label: post.title },
          ]}
        />
        <Disclosure />

        <article itemScope itemType="https://schema.org/BlogPosting">
          <meta itemProp="image" content={post.image} />
          <meta itemProp="dateModified" content={post.updatedAt} />
          {author && (
            <span itemProp="author" itemScope itemType="https://schema.org/Person" className="hidden">
              <meta itemProp="name" content={author.name} />
            </span>
          )}
          {/* Hero Image */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm overflow-hidden mb-6">
            <HeroImage src={post.image} alt={post.title} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="lg:col-span-2">
            {/* Article Header */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 md:p-8 mb-6">
              {/* Category Badge */}
              <Badge className={`mb-4 ${categoryColors[post.category] || 'bg-gray-100 text-gray-700'}`}>
                {post.category}
              </Badge>

              {/* Title */}
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-4 leading-tight" itemProp="headline">
                {post.title}
              </h1>

              {/* Meta */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm text-gray-500 dark:text-gray-400 mb-4">
                {author && (
                  <button
                    onClick={() => goToAuthor(author.slug)}
                    className="flex items-center gap-2 hover:text-[#c7511f] transition-colors"
                  >
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-100 to-amber-200 dark:from-amber-800 dark:to-amber-700 flex items-center justify-center overflow-hidden">
                      {author.photo ? (
                        <img src={author.photo} alt={author.name} className="w-full h-full object-cover" />
                      ) : (
                        <User size={14} className="text-amber-600 dark:text-amber-300" />
                      )}
                    </div>
                    <span className="font-medium text-gray-700 dark:text-gray-300">{author.name}</span>
                  </button>
                )}
                <span className="flex items-center gap-1">
                  <Calendar size={14} />
                  <time dateTime={post.publishedAt} itemProp="datePublished">{formatDate(post.publishedAt)}</time>
                </span>
                <span className="flex items-center gap-1">
                  <Clock size={14} />
                  {readTime}
                </span>
                {post.updatedAt && post.updatedAt !== post.publishedAt && (
                  <span className="flex items-center gap-1">
                    <span aria-hidden="true">·</span>
                    <span>Updated <time dateTime={post.updatedAt} itemProp="dateModified">{formatDate(post.updatedAt)}</time></span>
                  </span>
                )}
              </div>

              {/* Social Share */}
              <div className="mb-4">
                <SocialShareButtons title={post.title} slug={post.slug} />
              </div>

              <Separator className="my-4" />

              {/* Table of Contents */}
              <TableOfContents content={post.content} />

              <aside className="rounded-lg border border-sky-200 dark:border-sky-900 bg-sky-50 dark:bg-sky-950/30 px-4 py-3 mb-5">
                <p className="text-xs sm:text-sm text-sky-900 dark:text-sky-200 leading-relaxed">
                  <strong>Research approach:</strong> GearGeekz articles use published product information, manufacturer documentation, and available independent coverage. We do not claim hands-on testing unless a specific test is clearly described.
                </p>
              </aside>

              {/* Article Content */}
              <div className="prose prose-gray max-w-none" itemProp="articleBody">
                {paragraphs.map((paragraph, idx) => {
                  const headingMatch = paragraph.match(/^\*\*(.+?)\*\*\s*([\s\S]*)$/);
                  if (headingMatch) {
                    return (
                      <section key={idx} id={`section-${idx}`} className="mb-5 scroll-mt-4">
                        <h2 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white mb-2">
                          {headingMatch[1]}
                        </h2>
                        {headingMatch[2] && (
                          <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                            {headingMatch[2]}
                          </p>
                        )}
                      </section>
                    );
                  }
                  return (
                    <p key={idx} id={`section-${idx}`} className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4 scroll-mt-4">
                      {paragraph}
                    </p>
                  );
                })}
              </div>

              {/* Sources and further reading */}
              {post.sources && post.sources.length > 0 && (
                <>
                  <Separator className="my-6" />
                  <section aria-labelledby="article-sources-heading" className="mb-6">
                    <h2 id="article-sources-heading" className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
                      Sources and further reading
                    </h2>
                    <ul className="list-disc pl-5 space-y-2">
                      {post.sources.map((source) => (
                        <li key={source.url}>
                          <a
                            href={source.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#007185] hover:text-[#c7511f] hover:underline"
                          >
                            {source.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </section>
                </>
              )}

              {/* Tags */}
              <Separator className="my-6" />
              <div className="flex items-center gap-2 flex-wrap">
                <Tag size={14} className="text-gray-400 shrink-0" />
                {post.tags.map((tag) => (
                  <Badge key={tag} variant="outline" className="text-xs text-gray-600 dark:text-gray-400 border-gray-300 dark:border-gray-600">
                    {tag}
                  </Badge>
                ))}
              </div>

              {/* Share at bottom */}
              <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
                <SocialShareButtons title={post.title} slug={post.slug} />
              </div>
            </div>


          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            {/* Author Card */}
            {author && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 mb-6">
                <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">About the Author</p>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-14 h-14 rounded-full bg-gradient-to-br from-amber-100 to-amber-200 dark:from-amber-800 dark:to-amber-700 flex items-center justify-center overflow-hidden shrink-0">
                    {author.photo ? (
                      <img src={author.photo} alt={author.name} className="w-full h-full object-cover" />
                    ) : (
                      <User size={20} className="text-amber-600 dark:text-amber-300" />
                    )}
                  </div>
                  <div>
                    <button
                      onClick={() => goToAuthor(author.slug)}
                      className="font-bold text-gray-900 dark:text-white hover:text-[#c7511f] transition-colors"
                    >
                      {author.name}
                    </button>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{author.reviewCount} articles</p>
                  </div>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-4">{author.bio}</p>
                <button
                  onClick={() => goToAuthor(author.slug)}
                  className="mt-3 text-sm text-[#007185] hover:text-[#c7511f] hover:underline font-medium"
                >
                  View Full Profile →
                </button>
              </div>
            )}

            {/* Article Info */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 mb-6">
              <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Article Details</p>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Published</span>
                  <span className="text-gray-700 dark:text-gray-300 font-medium">{formatDate(post.publishedAt)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Updated</span>
                  <span className="text-gray-700 dark:text-gray-300 font-medium">{formatDate(post.updatedAt)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Read Time</span>
                  <span className="text-gray-700 dark:text-gray-300 font-medium">{readTime}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 dark:text-gray-400">Category</span>
                  <Badge className={`text-xs ${categoryColors[post.category] || 'bg-gray-100 text-gray-700'}`}>
                    {post.category}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Related Products Sidebar */}
            {relatedProducts.length > 0 && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 mb-6">
                <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Featured Products</p>
                <div className="space-y-3">
                  {relatedProducts.slice(0, 3).map((product) => (
                    <button
                      key={product.id}
                      onClick={() => goToProduct(product.slug)}
                      className="block w-full text-left group"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-14 h-14 rounded-lg bg-gray-50 dark:bg-gray-700 flex items-center justify-center shrink-0 overflow-hidden">
                          {product.image ? (
                            <img src={product.image} alt={product.title} className="w-full h-full object-contain p-1" />
                          ) : (
                            <Package className="w-6 h-6 text-gray-400" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-gray-900 dark:text-white group-hover:text-[#c7511f] transition-colors line-clamp-2 leading-snug">
                            {product.title}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            
                            {product.bestFor.length > 0 && (
                              <span className="text-[10px] text-gray-500 dark:text-gray-400">{product.bestFor[0]}</span>
                            )}
                          </div>
                          <CheckPriceButton merchant={product.merchant} productId={product.asin} customUrl={product.priceUrl || product.affiliateUrl || undefined} size="sm" className="mt-1.5" />
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Related Articles */}
            {relatedPosts.length > 0 && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 mb-6">
                <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Related Articles</p>
                <div className="space-y-4">
                  {relatedPosts.map((relPost) => (
                    <a
                      key={relPost.id}
                      href={`/blog/${relPost.slug}`}
                      onClick={(event) => {
                        event.preventDefault();
                        goToBlogPost(relPost.slug);
                      }}
                      className="block w-full text-left group"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-[#131921] to-[#37475a] flex items-center justify-center shrink-0 overflow-hidden">
                          <Package className="w-6 h-6 text-[#febd69]/50" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-gray-900 dark:text-white group-hover:text-[#c7511f] transition-colors line-clamp-2 leading-snug">
                            {relPost.title}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <p className="text-xs text-gray-500 dark:text-gray-400">{formatDate(relPost.publishedAt)}</p>
                            <span className="text-xs text-gray-400">·</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">{relPost.readingTime} min</span>
                          </div>
                        </div>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Contextual buying guides — reciprocal internal links */}
            {relatedGuides.length > 0 && (
              <section aria-labelledby="related-guides-heading" className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 mb-6">
                <h2 id="related-guides-heading" className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
                  Related Buying Guides
                </h2>
                <ul className="space-y-3">
                  {relatedGuides.map((guide) => (
                    <li key={guide.slug}>
                      <a
                        href={`/guides/${guide.slug}`}
                        onClick={(event) => {
                          event.preventDefault();
                          goToBuyingGuide(guide.slug);
                        }}
                        className="group block"
                      >
                        <span className="block text-sm font-semibold text-gray-900 dark:text-white group-hover:text-[#c7511f] transition-colors">
                          {guide.title}
                        </span>
                        <span className="block text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                          {guide.excerpt}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Back to Blog */}
            <Button
              onClick={() => goToBlog('blog')}
              variant="outline"
              className="w-full border-[#131921] text-[#131921] dark:border-gray-600 dark:text-gray-300 hover:bg-[#131921] hover:text-white"
            >
              <ArrowLeft size={16} className="mr-2" />
              Back to Blog
            </Button>
          </div>
        </div>

        {/* Related Products - Full Width, 3 Columns */}
        {relatedProducts.length > 0 && (
          <div className="mt-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Package size={20} className="text-[#c7511f]" />
              Related Products
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {relatedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        )}

        {/* Comments Section - Full Width */}
        <div className="mt-6">
          <BlogComments postSlug={postSlug} />
        </div>
        </article>
      </div>
    </div>
  );
}

function getReadTime(content: string): string {
  const words = content.split(/\s+/).length;
  const minutes = Math.ceil(words / 200);
  return `${minutes} min read`;
}

function HeroImage({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="relative w-full">
      <LqipImage
        src={src}
        alt={alt}
        aspectClass="aspect-[16/9] sm:aspect-[21/9]"
        imgClassName="w-full h-full object-cover"
        loading="eager"
        blurAmount={25}
        className="w-full"
        fallback={
          <div className="w-full h-full bg-gradient-to-br from-[#131921] to-[#37475a] flex items-center justify-center">
            <div className="text-center">
              <BookOpen className="w-20 h-20 text-[#febd69]/30 mx-auto mb-2" />
              <p className="text-gray-400 text-sm">GearGeekz Blog</p>
            </div>
          </div>
        }
      />
      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent pointer-events-none" />
    </div>
  );
}
