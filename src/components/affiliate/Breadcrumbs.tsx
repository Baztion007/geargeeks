'use client';

import React from 'react';
import { ChevronRight, Home } from 'lucide-react';
import { useRouterStore } from '@/lib/router';
import { RoutePath } from '@/lib/types';

interface BreadcrumbItem {
  label: string;
  route?: RoutePath;
}

function getCrawlableHref(route: RoutePath): string | null {
  switch (route.page) {
    case 'home':
      return '/';
    case 'product':
      return `/products/${encodeURIComponent(route.slug)}`;
    case 'category':
      return `/categories/${encodeURIComponent(route.slug)}`;
    case 'brand':
      return `/brands/${encodeURIComponent(route.slug)}`;
    case 'buying-guide':
      return `/guides/${encodeURIComponent(route.slug)}`;
    case 'blog-post':
      return `/blog/${encodeURIComponent(route.slug)}`;
    case 'blog':
      return '/blog';
    case 'guides':
      return '/guides';
    default:
      return null;
  }
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  const goHome = useRouterStore((s) => s.goHome);
  const navigate = useRouterStore((s) => s.navigate);

  return (
    <nav aria-label="Breadcrumb" className="text-sm text-gray-500 mb-4">
      <ol className="flex items-center flex-wrap gap-1">
        <li className="flex items-center">
          <a
            href="/"
            onClick={(event) => {
              event.preventDefault();
              goHome();
            }}
            className="hover:text-[#c7511f] hover:underline flex items-center gap-1"
          >
            <Home size={14} />
            Home
          </a>
        </li>
        {items.map((item, index) => {
          const href = item.route ? getCrawlableHref(item.route) : null;
          return (
            <li key={`${item.label}-${index}`} className="flex items-center">
              <ChevronRight size={14} className="text-gray-400 mx-1" />
              {item.route && href ? (
                <a
                  href={href}
                  onClick={(event) => {
                    event.preventDefault();
                    navigate(item.route!);
                  }}
                  className="hover:text-[#c7511f] hover:underline"
                >
                  {item.label}
                </a>
              ) : item.route ? (
                <button
                  type="button"
                  onClick={() => navigate(item.route!)}
                  className="hover:text-[#c7511f] hover:underline"
                >
                  {item.label}
                </button>
              ) : (
                <span className="text-gray-700 font-medium">{item.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
