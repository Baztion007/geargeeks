# Amazon catalogue destination integrity

## Current audit

The bundled catalogue contains 25 Amazon products. Fourteen products have placeholder ASIN values, and one additional record (Anker Laptop Power Bank, 25,000mAh) has no ASIN. The Anker record is excluded from the unresolved-destination queue because GearGeekz supplied a dedicated Amazon short affiliate URL for that exact product title. Its direct destination is preserved.

The 14 unresolved products are:

| Product | Current state |
| --- | --- |
| Away Packing Cubes Set | Placeholder ASIN; tagged Amazon search fallback |
| Bellroy Tech Kit | Placeholder ASIN; tagged Amazon search fallback |
| Epicka Universal Travel Adapter | Placeholder ASIN; tagged Amazon search fallback |
| GlocalMe G4 Pro Mobile Hotspot | Placeholder ASIN; tagged Amazon search fallback |
| Anker 523 PowerPort Cube | Placeholder ASIN; tagged Amazon search fallback |
| Keychron Q1 Pro Wireless Mechanical Keyboard | Placeholder ASIN; tagged Amazon search fallback |
| Uplift V2 Standing Desk | Placeholder ASIN; tagged Amazon search fallback |
| Herman Miller Aeron Chair | Placeholder ASIN; tagged Amazon search fallback |
| Ergotron LX Monitor Arm | Placeholder ASIN; tagged Amazon search fallback |
| Theragun PRO Plus Massage Gun | Placeholder ASIN; tagged Amazon search fallback |
| Bowflex SelectTech 552 Adjustable Dumbbells | Placeholder ASIN; tagged Amazon search fallback |
| BioLite CampStove 2+ | Placeholder ASIN; tagged Amazon search fallback |
| Shure AONIC 50 Gen 2 Wireless Headphones | Placeholder ASIN; tagged Amazon search fallback |
| Monos Carry-On Plus | Placeholder ASIN; tagged Amazon search fallback |

## Changes in this release

- Product create/update API rejects non-empty Amazon ASINs that are not valid 10-character product identifiers or contain known placeholder markers.
- Blank ASINs remain permitted so a product can intentionally use the tagged Amazon search fallback.
- Admin dashboard lists only Amazon products whose effective outbound destination is still the search fallback. Products with a saved, valid Amazon destination or a GearGeekz-supplied short affiliate link are not incorrectly flagged.
- Existing product destination behavior remains safe: unresolved records search by the real product title rather than constructing a broken /dp/ URL.
- Affiliate URL tests cover accepted/rejected ASIN input and all bundled Amazon product destinations.

## Research policy

A valid-looking 10-character string is not proof that an ASIN belongs to the exact product, color, size, generation, or bundle. No replacement IDs are populated without matching evidence for the exact variant. The 14 products remain queued for manual product-identity verification; this release does not invent IDs.

## Operational verification

- Validate API create/update rejects placeholder IDs while allowing an empty ASIN.
- Verify the admin dashboard shows the unresolved search-fallback queue.
- Confirm all existing outbound links retain the Amazon Associates tag or supplied short affiliate URL.
