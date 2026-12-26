-- Read-only aggregate report; run against an authorized database with psql.
-- 30-day order cohort based on created_at (not settlement date).
-- Gross confirmed amounts, not net income; refunds/tax/fees are not deducted.
BEGIN TRANSACTION READ ONLY;
SELECT
  (SELECT count(*) FROM users WHERE created_at >= now() - interval '30 days' AND NOT is_anonymous) AS current_registered_profiles,
  (SELECT count(*) FROM wishlists WHERE created_at >= now() - interval '30 days') AS current_lists_created,
  (SELECT count(*) FROM items WHERE created_at >= now() - interval '30 days' AND deleted_at IS NULL) AS current_items_added,
  (SELECT count(*) FROM reservations WHERE created_at >= now() - interval '30 days' AND status = 'active') AS current_active_reservations;
SELECT product,
  count(*) AS orders_created,
  count(*) FILTER (WHERE status = 'succeeded') AS confirmed_orders,
  count(*) FILTER (WHERE status = 'pending') AS pending_orders,
  count(*) FILTER (WHERE status IN ('canceled', 'rejected')) AS unsuccessful_orders,
  coalesce(sum(amount_kopecks) FILTER (WHERE status = 'succeeded'), 0) / 100.0 AS gross_confirmed_rub
FROM design_purchases
WHERE NOT test_mode AND created_at >= now() - interval '30 days'
GROUP BY product
ORDER BY gross_confirmed_rub DESC, product;
COMMIT;
