# SEACHOLIC

SEACHOLIC is a maritime-inspired Indian fashion, accessories and gifts storefront built with Next.js, TypeScript and a responsive editorial design system. The brand story on `/about` names founder Yash Gupta and explains the maritime identity behind the collections.

## Run locally

1. Open this folder in VS Code and install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`. A local `.env.local` is already present in this workspace and ignored by Git; never commit it or paste its contents into support messages.
4. Configure Supabase and Google sign-in as described below.
5. Run `npm run dev` and visit http://localhost:3000.

The storefront, catalogue, search, collection filters, price bands, deal toggle, sorting, product pages and browser-persisted bag work without external credentials. Images and fonts currently use remote Unsplash/Google Fonts placeholders; replace them with approved product photography before launch.

## Store routes

- `/` campaign homepage; `/shop` catalogue; `/products/[slug]` product detail.
- `/customise` live text/colour/placement preview, save-to-device, downloadable SVG proof and custom bag lines. The preview is not a production print file; confirm product-specific print areas and export an approved design before selling personalization.
- `/about`, `/offers`, `/support`, `/affiliate`, `/affiliate/terms`.
- `/affiliate/register`, `/affiliate/login`, `/affiliate/dashboard` for the separate affiliate application and sign-in experience.
- `/account` Google OAuth and email sign-in; `/checkout` Razorpay checkout, disabled until live keys and fulfilment are ready.
- `/admin` private sales/order overview; `/admin/products` product catalogue, prices, visibility and inventory controls; `/api/assistant` AI support when configured.

This is a single-brand store with marketplace-style catalogue browsing, not a multi-seller marketplace. Third-party seller onboarding, settlement and moderation are not implemented.

## Supabase and Google sign-in

Create a Supabase project and apply `supabase/schema.sql`. Configure Google as an Auth provider and add local and production callback URLs ending in `/auth/callback`. Add the project URL, publishable/anon key, and server-only service-role key to `.env.local`. Set `ADMIN_EMAILS` to your administrator email allowlist. Never expose the service-role key in browser code.

For admin product changes, apply `supabase/migrations/2026120501_product_admin_overrides.sql` in the Supabase SQL Editor. The admin API uses the server-only Supabase key and `ADMIN_EMAILS`; without both, the inventory editor remains locked. Admin product edits override the static/Printrove catalogue at render time. New listings should stay hidden until their Qikink SKU mapping or other fulfilment setup is complete. Setting stock to zero blocks checkout; finite stock is deducted after successful payment, while blank stock means made-to-order/unlimited.

The affiliate application endpoint persists applications after sign-in. Affiliate approval, payout approval and production ledger reconciliation still require owner-operated admin controls; displayed programme rates are examples until you publish final terms.

## Razorpay

Add test keys, a webhook secret, and a configured Supabase database. Configure Razorpay to send signed events to `/api/razorpay/webhook`. Checkout calculates item prices server-side, saves order snapshots, creates a Razorpay order, verifies the payment signature and checks captured amounts against saved orders.

`LIVE_CHECKOUT_ENABLED` is `false`. Keep it off until production payment keys, product-to-Qikink SKU/design mapping, order submission, retries, tracking reconciliation, customer notifications, business details and policies have all been checked with end-to-end orders.

## Qikink Custom API integration

Qikink order creation and order-list access are implemented server-side. The configured local environment currently selects **sandbox**; no Qikink token request or order submission was made during setup. Qikink access tokens are requested from `/api/token` and cached server-side until shortly before expiry. The credentials must remain in `.env.local` and are never sent to the browser.

The supplied Qikink reference documents order creation and order listing, but does not document a product-catalogue import or product-push endpoint. Seacholic therefore keeps its storefront products in `src/data/products.ts`; a product saved in Qikink does not automatically become a Seacholic listing. To fulfil an item through Qikink, add it under Qikink **My Products**, then configure each Seacholic variant’s SKU in `QIKINK_PRODUCT_MAPPINGS_JSON`. Use keys in the form `product-id|SIZE` (for example `p1|M`) or `product-slug|SIZE` (for example `open-water-tee|M`). One-size products use `ONE SIZE`. Values are the exact Qikink SKU strings, such as `{"p1|M":"YOUR_QIKINK_SKU_M","p1|L":"YOUR_QIKINK_SKU_L"}`. Do not use a SKU from a different Qikink product or size.

After a Razorpay payment is verified, mapped Qikink lines are submitted as **Prepaid** orders using `search_from_my_products: 1` and Qikink-managed shipping. Orders containing unmapped, Printrove and Qikink products cannot be mixed. Custom Studio designs are not yet converted into Qikink print-ready files; a Qikink-mapped item with a Custom Studio design is rejected at checkout until an approved production design mapping exists. Failed Qikink submissions can be retried from `/admin/qikink`.

Qikink’s supplied documentation does not describe order webhooks. In **live** mode, an administrator can refresh the latest local job statuses from the Qikink Order List API at `/admin/qikink`; the docs state that Order List is unavailable in sandbox, so check sandbox orders in the Qikink dashboard. The API reference caps order-list pages at 10 and imposes a fixed date window.

Before launch:

1. Confirm Custom API access in Qikink Dashboard. The current `.env.local` is configured for sandbox. Request live access and switch `QIKINK_ENV=live` plus `QIKINK_API_BASE_URL=https://api.qikink.com` only after Qikink enables it.
2. Add the real products and variants to Qikink **My Products** and copy each exact SKU into `QIKINK_PRODUCT_MAPPINGS_JSON`. Keep this mapping in server-only environment settings, not browser code.
3. Apply the updated `supabase/schema.sql` so Qikink provider references and sync timestamps can be stored.
4. Test with mapped sandbox SKUs, verify the order in Qikink, and confirm address, pricing and shipping. Do not submit live orders until checkout, Razorpay webhooks, retry behavior, and policies are reviewed.
5. Rotate the Qikink secret previously shared in chat before production, then update `.env.local` or your production secret store.

The admin integration page is `/admin/qikink`. It requires Supabase and an `ADMIN_EMAILS` allowlist. Keep `LIVE_CHECKOUT_ENABLED=false` until payment and fulfilment setup is complete.## AI assistant

Set server-only `OPENAI_API_KEY` and `OPENAI_MODEL` to enable the Responses API-backed chat. Add rate limiting and retention controls before a public launch. Order-specific support should use a verified order lookup and route exceptions to a person.

## Owner launch checklist

- Replace sample products/prices, placeholder photography, seller identity/contact/address, delivery estimates and all legal policy text.
- Confirm tax/invoicing, privacy, cancellation/refund/remedy and affiliate terms with qualified India-based professionals. Do not remove statutory consumer remedies with a blanket no-refund statement.
- Configure Google/Supabase, Razorpay, mail delivery/domain records, and Qikink API/SKU mapping.
- Build admin product, promotion, affiliate approval/payout, refund/remedy and fulfilment tools before operating at scale.
- Add monitoring, rate limits, backups, incident contacts and production deployment settings.
- Run `npm run build` before deployment. No public deployment has been performed from this workspace.

## Scripts

- `npm run dev` — local development.
- `npm run build` — production build/type check.
- `npm start` — serve the production build.




## Printrove Custom API integration

The supplied Printrove access and refresh tokens are stored only in the ignored local `.env.local` file. The server calls the API; credentials are never returned to the browser. A read-only check succeeded, but Printrove currently reports **0 Product Library products and 0 connected Shopify/WooCommerce stores**.

The Printrove `Push to store` operation in the supplied API specification is for connected Shopify/WooCommerce stores. Seacholic is a custom Next.js store, so it reads Printrove Product Library templates server-side on the next homepage/shop/product request. No connected Shopify/WooCommerce store is needed for this route. A template appears only when it has active variants and a retail price.

1. Create/save product templates in the Printrove Product Library. Add artwork, print method, active colour/size variants and unique SKUs.
2. Set your Seacholic retail prices. A matching `PRINTROVE_RETAIL_PRICES_JSON` entry overrides the Printrove `selling_price`; if there is no override, the site falls back to Printrove's value. Configure rupee prices keyed by variant ID or SKU, such as `{"12001":1299,"SEA-TEE-NAVY-M":"1399"}`. Unpriced variants stay hidden from the storefront.
3. Apply the updated `supabase/schema.sql`, configure Supabase/Google/Razorpay, and keep `LIVE_CHECKOUT_ENABLED=false` until test orders pass. Paid Printrove lines are submitted with `template_variant_id` and an idempotency key. Provider costs and shipping are charged to your Printrove wallet; keep it funded. Seacholic customer payments go to Razorpay.
4. Register `https://YOUR-DOMAIN/api/webhooks/printrove` in the Printrove panel for order and shipment events, then store the endpoint signing secret as `PRINTROVE_WEBHOOK_SECRET`. The route verifies HMAC signatures and deduplicates event IDs.
5. `/admin/printrove` shows catalogue and connection counts after Supabase admin access is configured. An admin-only retry endpoint is available for failed order submissions.
6. The API says access tokens last 365 days. This build does not automatically rotate the refresh token; replace both server tokens after refreshing and redeploy/restart. Because these tokens were pasted into chat, rotate them before production.

No Printrove product was available to publish and no production order was submitted during setup. Add and price product templates, then place and inspect a test order before enabling live checkout.


Printrove admin pricing: apply the printrove_variant_prices table in supabase/schema.sql, configure Supabase server credentials and add your admin email to ADMIN_EMAILS. At /admin/printrove, set the Seacholic retail price for each active Printrove colour/size variant. The catalogue groups variants from one Printrove template into one product page with colour and size choices; checkout re-resolves the chosen variant and current price on the server. Price edits may take up to 30 seconds to appear in storefront requests.
## Merch Factory alongside Printrove

Seacholic can list saved Merch Factory products alongside Printrove products. The existing Printrove and Qikink provider implementations remain unchanged. Each checkout must contain products from one provider, as with the existing fulfilment flow.

1. In Merch Factory, save designs in the product editor. Create a REST API key under **Connectors → REST API**. The Codex MCP login is separate from this website key.
2. Set `MERCHFACTORY_API_KEY` in the website's private server environment. A read-only key is sufficient for listing. The website needs a full-access key for ordering.
3. Set `MERCHFACTORY_LISTINGS_JSON` to a JSON object keyed by the saved Merch Factory product ID. Supply a public HTTPS image URL for each listing, and set a selling price in rupees or a positive `MERCHFACTORY_DEFAULT_PRICE`. The REST product list does not supply image or retail-price fields. Optional fields are `category` and `description`.

   Example value

   ```json
   {"PRODUCT_ID":{"image":"https://your-domain.example/tee.jpg","price":1299,"category":"T-Shirt","description":"Made-to-order tee."}}
   ```

   Active products with a configured image and price appear automatically after the catalogue cache refreshes, normally within two minutes. Sizes and SKUs come from Merch Factory. Remove a listing's image or price to keep it off the storefront.
4. Review products at `/admin/merchfactory`. Once ready, set `MERCHFACTORY_ORDERS_ENABLED=true` with a full-access key and sufficient Merch Factory wallet balance. Existing checkout and Razorpay configuration must also be ready. Confirmed paid orders are then submitted as prepaid using a stable order reference. The supplier charges the wallet immediately. Combined Printrove and Merch Factory carts are supported after applying the fulfilment parts migration. See SEACHOLIC_SETUP.md.
5. Failed submissions are recorded in `fulfilment_jobs`. An authenticated admin can retry via `POST /api/admin/merchfactory/retry` with `{"orderId":"<Seacholic order UUID>"}`. Retrying uses the same reference. Verify the result in the Merch Factory dashboard before taking further action.

Merch Factory REST tracking webhooks and stock updates are not connected in this integration. Check tracking and stock in the supplier dashboard. No real order is placed during setup. Keep automatic ordering paused until you have reviewed the configuration and tested the flow.
#   s e a c h o l i c  
 