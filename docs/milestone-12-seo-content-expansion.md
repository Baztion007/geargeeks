# Milestone 12 — SEO and Content Expansion

Date: 22 December 2026  
Production hostname: https://geargeekz.ridgepix.workers.dev

## Scope

This milestone expands the editorial library with five search-intent-led articles and corrects one existing article containing unsupported health and performance claims. It preserves existing routes and the current Workers.dev canonical hostname.

## Repository audit

### Existing blog articles

The repository contained four blog posts before this milestone:

- Travel Tech Packing Checklist: useful evergreen checklist; existing copy already cautions readers to verify device compatibility and airline rules.
- A Practical Home Office Setup Guide: practical and appropriately qualified; avoids presenting one desk configuration as universally ideal.
- Wireless Earbuds vs Over-Ear Headphones: useful comparison framework; correctly explains that fit, noise cancellation and sound experience vary by model and person.
- 5 Recovery Tools Every Athlete Needs: contained unsupported medical/performance assertions, specific device superlatives, prescriptive recovery instructions and a universal hydration target. These were not suitable for promotion.

The recovery article has been rewritten as **Fitness Recovery Gear: What to Consider Before You Buy**. It now distinguishes product purpose from medical claims, removes unsupported performance promises and universal hydration advice, and directs readers with injuries or health concerns to qualified professionals. Its existing slug is retained to avoid breaking existing links.

### Existing buying guides

The repository contains six buying guides:

- Best Travel Gadgets: Practical Tech for Every Trip
- Best Carry-On Luggage: How to Choose
- Noise-Cancelling Headphones: What to Compare
- Sony vs Bose: Which Headphones Are Better?
- How to Choose a Travel Backpack
- Is Anker Worth It? A Brand Deep Dive

These guides have not been rewritten in this milestone. Product-specific capacities, dimensions, weights, model availability, compatibility and airline statements need current primary-source verification before they are refreshed or promoted. Do not interpret this repository audit as verification of every product fact.

## New editorial articles

Five new blog posts were added:

1. **How to Choose a Travel Power Bank** — capacity, Wh vs mAh, port output, airline checks and portability.
2. **Travel Adapter vs Voltage Converter: What Is the Difference?** — plug shape, input-voltage labels and electrical safety.
3. **Carry-On Luggage Sizes: What to Measure Before You Fly** — full external dimensions, airline-specific rules and personal-item allowances.
4. **Small Home Office Desk Setup: Practical Space-Saving Ideas** — space planning, monitor placement, cable management and lighting.
5. **Wireless Headphones Buying Checklist: 8 Things to Compare** — fit, battery estimates, connectivity, ANC, microphones, controls, durability and warranty.

The new articles use practical selection criteria rather than unsupported rankings or product recommendations. They do not claim physical testing, display prices, or add fabricated ratings.

## SEO and discovery behaviour

- New articles use stable, descriptive slugs and unique titles and excerpts.
- Existing blog metadata generation uses the title and excerpt for page title and description, and sets canonical, Open Graph and Twitter metadata.
- Existing sitemap generation reads the blog-post data array, so the new posts are included automatically.
- New tags connect the articles to their related travel, home-office and audio topics in the existing related-content system.
- Existing URLs are retained; no redirects are required for the recovery article rewrite.

## Editorial and compliance guardrails

- No fabricated hands-on testing or reviewer credentials.
- No unsupported product rankings, ratings, awards, health claims or guaranteed outcomes.
- No product prices added.
- No new affiliate links or changes to affiliate disclosure placement.
- Travel battery and electrical advice tells readers to confirm current requirements with airlines, manufacturers or qualified professionals.
- Product-specific buying-guide facts remain subject to source verification.

## Follow-up queue

Before promoting all existing buying guides heavily:

1. Verify every product specification against current manufacturer documentation.
2. Verify airline battery and luggage requirements against the relevant carrier's current policy.
3. Confirm product availability and retailer destination links.
4. Review model-specific Sony/Bose and headphone comparisons against current model numbers and independent evidence.
5. Confirm all editorial images are licensed or otherwise authorised for website and social use.
6. Review Search Console query and page data after the new articles have been indexed; use actual query data to guide the next content batch.

## Acceptance checks

- [ ] ESLint passes.
- [ ] TypeScript check passes.
- [ ] Cloudflare build passes.
- [ ] All five new article routes render.
- [ ] Existing blog routes continue to render.
- [ ] Sitemap includes all new blog URLs.
- [ ] Related articles remain relevant by topic.
- [ ] Affiliate disclosure placement remains unchanged.
- [ ] User reviews and merges the pull request before production deployment.
