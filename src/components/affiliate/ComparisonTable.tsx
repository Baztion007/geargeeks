'use client';

import React from 'react';
import { useDataStore, useEnsureData } from '@/lib/data-store';
import { CheckPriceButton } from '@/components/affiliate/AffiliateLink';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Package, CheckCircle, XCircle } from 'lucide-react';
import type { Product } from '@/lib/types';
import { buildProductComparisonRows } from '@/lib/product-decision';

interface ComparisonTableProps {
  productSlugs: string[];
  onRemoveProduct?: (slug: string) => void;
}

export function ComparisonTable({ productSlugs, onRemoveProduct }: ComparisonTableProps) {
  useEnsureData();
  const allProducts = useDataStore((state) => state.products);
  const products = productSlugs
    .map((slug) => allProducts.find((product) => product.slug === slug))
    .filter((product): product is Product => Boolean(product));

  if (products.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500 dark:text-gray-400">
        <Package className="w-12 h-12 mx-auto mb-3 opacity-50" />
        <p>No products to compare. Add products using the compare feature.</p>
      </div>
    );
  }

  const featureRows = buildProductComparisonRows(products, 'features');
  const specificationRows = buildProductComparisonRows(products, 'specifications');
  const renderRows = (rows: ReturnType<typeof buildProductComparisonRows>, heading: string) => rows.length > 0 ? (
    <>
      <tr className="bg-gray-100 dark:bg-gray-700/70">
        <th colSpan={products.length + 1} className="p-3 text-left text-xs font-bold uppercase tracking-wide text-gray-600 dark:text-gray-300">{heading}</th>
      </tr>
      {rows.map((row, index) => (
    <tr key={heading + ':' + row.key} className={index % 2 === 0 ? 'bg-white dark:bg-gray-800' : 'bg-gray-50/50 dark:bg-gray-800/30'}>
      <td className="p-3 text-sm font-medium text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 sticky left-0 z-[5] min-w-[140px]">
        {row.key}
        {row.differs && <Badge variant="outline" className="ml-1 text-[9px]">Differs</Badge>}
        {row.missingCount > 0 && <span className="block text-[10px] text-gray-400">{row.missingCount} missing</span>}
      </td>
      {row.values.map((value, index) => (
        <td key={products[index]!.id} className="p-3 text-sm text-center min-w-[180px] text-gray-700 dark:text-gray-300">
          {value || <span className="text-gray-400">Not recorded</span>}
        </td>
      ))}
      </tr>
      ))}
    </>
  ) : null;

  return (
    <Card className="overflow-hidden border border-gray-200 dark:border-gray-700 rounded-xl">
      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full min-w-[600px]">
          <thead className="sticky top-0 z-20">
            <tr className="border-b border-gray-200 dark:border-gray-700">
              <th className="p-4 text-left text-sm font-semibold text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/80 sticky left-0 z-10 min-w-[140px]">Product</th>
              {products.map((product) => (
                <th key={product.id} className="p-4 text-center min-w-[200px] bg-white dark:bg-gray-800/80">
                  {onRemoveProduct && (
                    <button onClick={() => onRemoveProduct(product.slug)} className="absolute top-2 right-2 w-6 h-6 rounded-full bg-gray-100 hover:bg-red-100 dark:bg-gray-700 dark:hover:bg-red-900/30 flex items-center justify-center text-gray-400 hover:text-red-500 transition-colors" aria-label={`Remove ${product.title} from comparison`}>
                      <XCircle size={14} />
                    </button>
                  )}
                  <div className="w-24 h-24 mx-auto mb-3 rounded-lg overflow-hidden bg-gray-50 dark:bg-gray-700">
                    {product.image ? <img src={product.image} alt={product.title} className="w-full h-full object-contain p-1" loading="lazy" /> : <Package className="w-full h-full p-6 text-gray-400" />}
                  </div>
                  <h3 className="font-bold text-sm text-gray-900 dark:text-white mb-1">{product.title}</h3>
                  <p className="text-xs text-gray-500">{product.modelIdentifier || 'Model / variant not recorded'}</p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-gray-100 dark:border-gray-700/50 bg-white dark:bg-gray-800">
              <td className="p-3 text-sm font-medium text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 sticky left-0 z-[5]">Best for</td>
              {products.map((product) => (
                <td key={product.id} className="p-3 text-center">
                  <div className="flex flex-wrap gap-1 justify-center">
                    {product.bestFor.slice(0, 4).map((item) => <Badge key={item} variant="secondary" className="text-[10px]">{item}</Badge>)}
                    {product.bestFor.length === 0 && <span className="text-xs text-gray-400">Not recorded</span>}
                  </div>
                </td>
              ))}
            </tr>
            {renderRows(featureRows, 'Key features')}
            {renderRows(specificationRows, 'Technical specifications')}
            <tr className="border-b border-gray-100 dark:border-gray-700/50 bg-gray-50/30 dark:bg-gray-800/20">
              <td className="p-3 text-sm font-medium text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 sticky left-0 z-[5]">Pros</td>
              {products.map((product) => <td key={product.id} className="p-3"><ul className="space-y-1">{product.pros.slice(0,3).map((item) => <li key={item} className="text-xs text-emerald-700 dark:text-emerald-400 flex items-start gap-1"><CheckCircle className="w-3 h-3 mt-0.5 shrink-0" /><span>{item}</span></li>)}</ul></td>)}
            </tr>
            <tr className="border-b border-gray-100 dark:border-gray-700/50 bg-white dark:bg-gray-800">
              <td className="p-3 text-sm font-medium text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 sticky left-0 z-[5]">Considerations</td>
              {products.map((product) => <td key={product.id} className="p-3"><ul className="space-y-1">{product.cons.slice(0,3).map((item) => <li key={item} className="text-xs text-red-700 dark:text-red-400 flex items-start gap-1"><XCircle className="w-3 h-3 mt-0.5 shrink-0" /><span>{item}</span></li>)}</ul></td>)}
            </tr>
            <tr>
              <td className="p-3 bg-gray-50 dark:bg-gray-800/50 sticky left-0 z-[5]" />
              {products.map((product) => (
                <td key={product.id} className="p-3 text-center bg-white dark:bg-gray-800">
                  <CheckPriceButton merchant={product.merchant} productId={product.asin} productTitle={product.title} customUrl={product.priceUrl || product.affiliateUrl || undefined} />
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="px-4 py-3 text-xs text-gray-500 dark:text-gray-400 border-t border-gray-100 dark:border-gray-700">
        Comparison values are shown as recorded. A larger number is not automatically better; confirm model compatibility, measurement units and manufacturer details before buying.
      </p>
    </Card>
  );
}
