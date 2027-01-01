# Milestone 83 — Content lifecycle and evidence refresh intelligence

## Purpose
Create a transparent editorial refresh queue from recorded update dates and source-access dates. It helps editors identify product, guide and article pages that need fact-checking before their information becomes stale.

## Rules
- Content older than 365 days is flagged for review; missing or invalid update dates are surfaced.
- Source references older than 365 days are flagged for rechecking. Missing, malformed or unsafe source references are identified.
- The queue never edits content, changes update dates, fabricates sources, or treats a review reminder as proof that a claim is wrong.
- Priority is deterministic and based on age plus evidence-quality findings.
- A current date is not a substitute for a real editorial review. Editors should update dates only after checking the underlying facts and sources.

## Validation
The pure refresh engine is covered by regression tests for stale content, stale sources, invalid dates/URLs and recently reviewed records. It is integrated into the existing private Growth Operations queue and remains subject to PR-only CI.
