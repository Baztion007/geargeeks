import { Author, Product } from '@/lib/types';
import { products } from './products';

/**
 * Individual reviewer profiles are intentionally not published until contributor
 * identities, biographies, credentials, and review histories have been verified.
 */
export const authors: Author[] = [];

export function getAuthorBySlug(slug: string): Author | undefined {
  return authors.find((author) => author.slug === slug);
}

export function getAuthorProducts(authorSlug: string): Product[] {
  return products.filter((product) => product.authorSlug === authorSlug);
}
