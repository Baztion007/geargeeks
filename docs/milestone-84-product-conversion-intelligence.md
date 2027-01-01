# Milestone 84 — Product-level conversion and destination intelligence

## Purpose
Extend Growth Operations from page-level click signals to product-level diagnostics by joining catalogue products, product-page views and first-party affiliate click events.

## Signals
- Product page views and affiliate click counts are aggregated over the existing 90-day reporting window.
- Click events are matched by merchant plus ASIN, with normalized product-title fallback for products whose ASIN is absent.
- High-traffic products with no tracked outbound clicks and products with a low directional click ratio are surfaced.
- Amazon products whose effective destination falls back to a title search are surfaced for exact-model/ASIN review.

## Safeguards
- No Amazon sales, orders, revenue or commissions are inferred.
- No product destination is automatically changed.
- Never invent or guess an ASIN; preserve verified custom short links.
- Low click ratios are directional event counts, not unique-visitor conversion rates.
- Missing traffic is not treated as zero conversion.
- The feature uses existing first-party events and requires no new visitor identifiers or tracking cookies.
