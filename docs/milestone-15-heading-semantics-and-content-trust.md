# Milestone 15: heading semantics and editorial accuracy

## Evidence

The completed OpenSEO crawl on 2026-12-22 covered 50 URLs and reported:
- 32 informational heading-order warnings.
- One remaining title-length warning on `/guides/best-travel-gadgets-2026`.
- No missing titles, missing H1s, short/long meta descriptions, or missing image alt text in the crawled sample.
- The crawler reached its 50-page limit with 13 additional URLs not crawled.

Source audit: `bee76e57-9ebd-40da-8fe9-b98ba1e1456e`.

## Changes

- Replaced the Table of Contents labels in product, buying-guide, and blog-post templates with paragraph labels. These labels introduce navigation controls, not document sections, and should not be in the heading outline.
- Changed the homepage promotional prompt from an H2 to a paragraph because it appears before the page's main H1 and is not a content section.
- Changed the Category Not Found heading to H1 for the not-found state.
- Shortened the Best Travel Gadgets guide title and six blog titles to reduce rendered title lengths while preserving their search topics.\n- Set the buying-guide index title as an absolute title so the global GearGeekz suffix is not appended twice.
- Removed an unsupported statement that GearGeekz independently reviews and tests every recommended product. The replacement describes the site's actual editorial approach without implying physical testing.

## Scope and safeguards

- No routes or slugs changed.
- No affiliate links, prices, ratings, schema, logo, or deployment settings changed.
- No claim of physical product testing was introduced.
- The remaining heading warnings should be checked with a post-deployment crawl. Some may be crawler heuristics or arise from page-family markup not changed here.
- Focused blog and guide crawls covered all 10 blog URLs and all 7 guide URLs, respectively; they completed without crawl-limit warnings.
