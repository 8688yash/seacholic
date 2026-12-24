# Seacholic storefront and fulfilment

The storefront combines the Printrove and Merch Factory catalogues. Customers see Seacholic products, prices and sizes. A paid order is routed using the provider saved with each item. A basket containing both providers produces one customer order and separate fulfilment submissions. Qikink remains available for single-provider orders.

## Before accepting payments

1. Apply supabase/migrations/2026122401_fulfilment_parts.sql in the Supabase SQL Editor. Combined checkout is paused until this table exists.
2. Configure Supabase server credentials and Razorpay in the deployment environment. The local project currently has live checkout disabled or unconfigured. Follow the existing README setup and test payment verification before enabling LIVE_CHECKOUT_ENABLED.
3. Set MERCHFACTORY_API_KEY in the private server environment. Ordering requires a full-access REST key, an enabled Merch Factory API account and sufficient wallet balance. MERCHFACTORY_ORDERS_ENABLED=true enables submission. The key was saved in the local .env.local; deployment environments need their own settings.
4. Check /admin/merchfactory for the catalogue connection. A local catalogue request returned HTTP 403 during setup. Confirm access with Merch Factory if the page reports the same error.
5. In /admin/products, add an approved product image URL and selling price for each Merch Factory listing, then make it live. The REST product list provides size and SKU data but does not document image or retail price fields. Admin edits require the existing Supabase product override migration and server settings.
6. Test each provider with an approved real test order before opening checkout. Merch Factory charges its wallet immediately when an order is submitted. The API has no separate sandbox.

## Operations

Payment confirmation triggers fulfilment. Mixed orders are split by provider using stable references to make retries safe. Check /admin/merchfactory for failed or partial submissions and use Retry after resolving the issue. Review provider dashboards for shipment updates. Merch Factory tracking webhooks are not connected yet.

## Editorial photography

The homepage uses public Unsplash photographs for editorial presentation. Replace them with your own campaign imagery when available.

- https://images.unsplash.com/photo-1539109136881-3be0616acf4b
- https://images.unsplash.com/photo-1521572163474-6864f9cf17ab
- https://images.unsplash.com/photo-1512436991641-6745cdb1723f
- https://images.unsplash.com/photo-1507679799987-c73779587ccf
- https://images.unsplash.com/photo-1510414842594-a61c69b5ae57
