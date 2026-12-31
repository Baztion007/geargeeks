'use client';

import React from 'react';
import { Info } from 'lucide-react';

export const AMAZON_ASSOCIATE_DISCLOSURE = 'As an Amazon Associate I earn from qualifying purchases.';

export function Disclosure({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <p className="text-xs text-gray-500 italic">
        {AMAZON_ASSOCIATE_DISCLOSURE} GearGeekz may also earn commissions from qualifying purchases through other retailer links.
      </p>
    );
  }

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2 my-4">
      <Info className="text-amber-600 shrink-0 mt-0.5" size={16} />
      <p className="text-sm text-amber-800">
        <strong>Affiliate Disclosure:</strong> {AMAZON_ASSOCIATE_DISCLOSURE} GearGeekz may also earn commissions from qualifying purchases
        through affiliate links to Amazon, Walmart, Best Buy, and other retailers. This does not affect
        our editorial approach — our recommendations are based on published product information, manufacturer documentation, and available independent coverage.
      </p>
    </div>
  );
}

export function EditorialIndependence() {
  return (
    <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 flex items-start gap-2 my-4">
      <Info className="text-emerald-600 shrink-0 mt-0.5" size={16} />
      <p className="text-sm text-emerald-800">
        <strong>Editorial Independence:</strong> While GearGeekz may earn commissions from qualifying purchases
        through affiliate partnerships with multiple retailers, our recommendations are based on published product information and comparison. We disclose affiliate relationships so readers can take them into account.
      </p>
    </div>
  );
}
