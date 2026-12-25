# Seacholic payments and sign-in setup

This project uses Razorpay for checkout and Supabase Auth for Google and email-link sign-in. Provider secrets belong in the provider dashboards, not in source files or chat.

## Razorpay production checkout

1. In the Razorpay Dashboard, switch to the account's **Live Mode** and create or copy the live API Key ID and Key Secret.
2. In Netlify, open **Site configuration → Environment variables** for the Seacholic production site. Add these variables with the **Production** context and Functions/Runtime access:
   - `RAZORPAY_KEY_ID` — live key ID, normally beginning `rzp_live_`
   - `RAZORPAY_KEY_SECRET` — live key secret
   - `RAZORPAY_WEBHOOK_SECRET` — a new webhook signing secret you choose and then enter identically in Razorpay
   - `LIVE_CHECKOUT_ENABLED` — set to `true` only after the Razorpay webhook is saved and the other fulfillment settings have been checked
3. In Razorpay **Webhooks**, add `https://seacholic.in/api/razorpay/webhook`, enter the same webhook secret, and enable `payment.captured`, `payment.failed`, and `order.paid`.
4. Trigger a Netlify production deploy so the server functions load the new values. Keep checkout disabled until this deploy is live.
5. Make a small real order and confirm the payment is captured, the order appears in `/admin`, and Razorpay shows the webhook delivery as successful.

Never put the Key Secret or webhook secret in a `NEXT_PUBLIC_*` variable. The site now refuses to create an order unless all three Razorpay values are present.

## Google sign-in and admin sign-in

1. In Google Cloud Console, create an OAuth **Web application** client. Add `https://<your-supabase-project-ref>.supabase.co/auth/v1/callback` as an authorized redirect URI. The exact callback is shown in Supabase under **Authentication → Sign In / Providers → Google**.
2. In Supabase, open **Authentication → Sign In / Providers → Google**, enable Google, and enter the Google Client ID and Client Secret there.
3. In Supabase **Authentication → URL Configuration**, set the Site URL to `https://seacholic.in` and add `https://seacholic.in/auth/callback` to the redirect URL allowlist. Keep localhost callback URLs only for local development.
4. In Netlify Production, confirm `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `ADMIN_EMAILS` are present. `ADMIN_EMAILS` should contain the exact Google account email(s) allowed into `/admin`, separated by commas. Support mailboxes do not get admin access automatically.
5. Deploy the site, then sign in at `https://seacholic.in/admin/login` using an allowlisted Google account. The OAuth callback returns you to the admin panel; other Google accounts are denied by the admin allowlist.

Google Client ID/Secret are stored in Supabase, not Netlify. Google provider enablement and the OAuth redirect allowlist must be completed in those dashboards; a code deploy alone cannot activate them.
