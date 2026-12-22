# Milestone 32: complete affiliate click attribution

## Summary

Bring the remaining manually rendered affiliate calls-to-action into the existing privacy-conscious click analytics pipeline.

## Coverage added

- Deal of the Week CTA: records the `deal-of-week` placement.
- Retailer destination cards on the Deals page: records the `merchant-store` placement.
- Retailer buttons in buying-guide comparison CTA blocks: records the `guide-retailer` placement.

## Analytics compatibility

The client tracking type and public tracking endpoint now allow these three additional placement values. Existing placement values and historical click rows are unchanged. The existing admin analytics endpoint already groups clicks by placement, so these new placements appear in its current placement breakdown without a database migration.

## Privacy and behaviour

Tracking remains best-effort and asynchronous. It does not delay or block the outbound retailer navigation. Only the existing merchant/product identifier, page path, placement, and UTM campaign fields are recorded. No IP address, user agent, email address, or full referrer is added.

## Interpretation

A recorded event is an outbound affiliate click, not an order, sale, commission, or proof of conversion. Retailer-store cards use the existing merchant destination identifier, which should be interpreted as a retailer click rather than a product-specific purchase signal.

## Unchanged

No product prices, rankings, editorial claims, affiliate destinations, disclosure copy, logo, admin credentials, or deployment configuration are changed.
