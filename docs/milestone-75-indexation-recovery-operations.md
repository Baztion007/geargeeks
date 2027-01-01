# Milestone 75 — Google indexation recovery operations

## Purpose
Turn sitemap eligibility and the modeled internal discovery graph into a prioritized operational queue that can be reconciled with genuine Google Search Console URL Inspection results.

## Included
- Explicit classification for indexed, discovered-not-indexed, crawled-not-indexed, blocked, duplicate-canonical, unknown and other-not-indexed states.
- Safe same-origin URL normalization and bounded import parsing.
- Additive SearchIndexInspection persistence with one latest snapshot per canonical path.
- Admin-only inspection import endpoint with origin, content-type and payload-size checks.
- Admin recovery queue combining Google inspection status with modeled internal link depth and inbound links.
- Canonical mismatch detection and stale-inspection indicators.
- Direct per-URL Google Search Console inspection links.
- Regression coverage for status distinctions, URL safety, import envelopes, deduplication and priority ordering.

## Data-source boundary
The website does not currently have Google OAuth credentials or a direct Search Console API integration. This release does not claim to fetch live Google status from the website. Admin users import genuine URL Inspection JSON obtained through the connected Search Console workflow. The queue labels uninspected URLs separately from Google-reported exclusions.

## Safety
- No existing product, guide or article content is altered.
- No URLs are submitted to Google or indexing requested automatically.
- No canonical, robots, sitemap or affiliate destination is changed.
- Imported records are restricted to the configured canonical origin and contain no visitor data.
- Database changes are additive and idempotent.
- PR CI validates only; production deployment remains the post-merge workflow.
