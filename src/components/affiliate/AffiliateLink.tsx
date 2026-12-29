'use client';

import React from 'react';
import { getProductAffiliateUrl, getAffiliateLinkProps, getMerchantName } from '@/lib/affiliate';
import { ExternalLink } from 'lucide-react';
import type { Merchant } from '@/lib/types';
import { trackAffiliateClick } from '@/lib/affiliate-tracking';

interface AffiliateLinkProps {
  merchant: Merchant;
  productId: string;
  productTitle?: string;
  children: React.ReactNode;
  className?: string;
  variant?: 'button' | 'link';
}

export function AffiliateLink({ merchant, productId, productTitle, children, className = '', variant = 'link' }: AffiliateLinkProps) {
  const url = getProductAffiliateUrl({ merchant, productId, productTitle });
  const linkProps = getAffiliateLinkProps(url);

  if (variant === 'button') {
    return (
      <a {...linkProps} onClick={() => trackAffiliateClick(merchant, productId, 'affiliate-link', url, productTitle)} className={`inline-flex items-center justify-center gap-2 bg-[#febd69] hover:bg-[#f3a847] text-[#131921] font-bold px-6 py-3 rounded-lg transition-all hover:shadow-lg active:scale-[0.98] ${className}`}>
        {children}
        <ExternalLink size={16} />
      </a>
    );
  }

  return (
    <a {...linkProps} onClick={() => trackAffiliateClick(merchant, productId, 'affiliate-link', url, productTitle)} className={`text-[#007185] hover:text-[#c7511f] hover:underline inline-flex items-center gap-1 ${className}`}>
      {children}
      <ExternalLink size={12} className="shrink-0" />
    </a>
  );
}

interface AffiliateButtonProps {
  merchant: Merchant;
  productId: string;
  productTitle?: string;
  customUrl?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const sizeClasses = {
  sm: 'px-4 py-2 text-sm',
  md: 'px-6 py-3',
  lg: 'px-8 py-4 text-lg',
};

export function CheckPriceButton({ merchant, productId, productTitle, customUrl, className = '', size = 'md' }: AffiliateButtonProps) {
  const url = getProductAffiliateUrl({ merchant, productId, productTitle, customUrl });
  const linkProps = getAffiliateLinkProps(url);
  const merchantName = getMerchantName(merchant);

  return (
    <a {...linkProps} onClick={() => trackAffiliateClick(merchant, productId, 'check-price', url, productTitle)} className={`inline-flex items-center justify-center gap-2 bg-[#febd69] hover:bg-[#f3a847] text-[#131921] font-bold rounded-lg transition-all hover:shadow-lg active:scale-[0.98] ${sizeClasses[size]} ${className}`}>
      <ExternalLink size={size === 'sm' ? 14 : 16} />
      Check Price on {merchantName}
    </a>
  );
}

export function ViewLatestDealButton({ merchant, productId, productTitle, customUrl, className = '', size = 'md' }: AffiliateButtonProps) {
  const url = getProductAffiliateUrl({ merchant, productId, productTitle, customUrl });
  const linkProps = getAffiliateLinkProps(url);
  const merchantName = getMerchantName(merchant);

  return (
    <a {...linkProps} onClick={() => trackAffiliateClick(merchant, productId, 'latest-deal', url, productTitle)} className={`inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#febd69] via-[#f3a847] to-[#febd69] hover:shadow-md hover:shadow-[#febd69]/20 text-[#131921] font-bold rounded-lg transition-all active:scale-[0.98] ${sizeClasses[size]} ${className}`}>
      <ExternalLink size={size === 'sm' ? 14 : 16} />
      View Latest Deal on {merchantName}
    </a>
  );
}
