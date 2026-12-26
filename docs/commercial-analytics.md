# Commercial analytics: stage 1

## Goals in counter 112836417 (JavaScript event)
- `design_studio_open`: studio opened, once per mounted list; no ID transmitted.
- `design_theme_select`: selected design.
- `design_theme_pay_click`: checkout form submitted; not a successful checkout.
- `design_payment_succeeded`: browser observed a confirmed non-test order on the exact payment return. Parameters: product and amount_kopecks. Do not count the return page URL or earlier unlocked themes as sales.
- `partner_product_click`: existing partner event; configure goal if absent.

New payment return URLs include an order reference, not a credential. The server selects the exact succeeded order for the authenticated owner and list; no email, provider payment ID or order ID is passed to reachGoal. The existing sanitized Metrika URL strips non-UTM query params. Legacy return URLs still work but are not attributed to the new goal.

A browser goal can be missed (closed tab, blocked analytics, unavailable storage, old payment URLs) or repeated across browsers/cleared storage. The local dedupe is limited to 200 orders. It is not a financial ledger; payment access and webhook verification are unchanged. Test traffic is suppressed using the existing analytics marker.

## Operational report
Run `scripts/commercial-audit.sql` with psql against the authorized production database using a read-only account, or a supported read replica. It exports aggregate counts and gross confirmed RUB by product, never customer details or payment IDs. Existing entity counts are affected by deletion; payment rows persist. The period is the cohort of orders created in the last 30 days, not the settlement date. Refunds, taxes, fees and partner income are not included.

## After deployment
1. Register the new goals as exact JavaScript events; verify IDs in the real counter.
2. Use the existing local payment fixtures to check pending/canceled/test/foreign orders and reload deduplication; no real charge is needed for these checks.
3. In production verify a permitted controlled visit and goal configuration, then reconcile subsequent genuine paid order observations against the SQL report. Never simulate a successful live charge merely to test analytics.
4. Compare active lists and users against Metrika before treating zero events as zero product usage. Verify tracking on mobile and desktop.
5. Ecommerce counters/dataLayer are a separate configuration step. This PR does not enable electronic commerce or claim complete click-to-revenue attribution.
