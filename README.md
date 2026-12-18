# HAFIL LABS — Architectural AI Academy, Plugins & Studio Automation

Corporate storefront, Razorpay checkout, and Instagram Comment/DM follow-gate automation for **HAFIL LABS EDUVENTURES** (`@hafil_favas`).

## How to Update Courses, Plugins, Prices & Messages Later
Edit a single file: **`config/catalog.js`**
- **`BRAND`**: Studio name, contact details, site URL.
- **`AUTOMATION`**: Toggle `triggerOnAllComments`, edit whole-word `keywords`, configure `testMode` allowlist, enable/disable `publicCommentReply`, and customize follow-gate DM copy.
- **`OFFERINGS`**: Add, edit, or remove courses, CAD/BIM plugins, and studio services (prices in INR).

Push to `main` on GitHub — Vercel deploys automatically.

## Endpoints
- `/` — Architectural AI storefront & Razorpay Checkout
- `/terms`, `/privacy`, `/refund`, `/contact` — Compliance & policy pages
- `/api/catalog` — Public offerings & Razorpay configuration status
- `/api/create-order` — Creates Razorpay Order
- `/api/verify-payment` — Verifies Razorpay Checkout signature & dispatches Instagram DM confirmation
- `/api/webhook` — Meta Instagram webhook (`comments` Private Reply follow-gate + `messages` / `messaging_postbacks` follow verification)
- `/api/razorpay` — Razorpay webhook (`payment.captured`, `order.paid`, `payment_link.paid`)

## Required Vercel Environment Variables
- `VERIFY_TOKEN` — Meta webhook verify token
- `IG_ACCESS_TOKEN` — Instagram / Meta access token for `@hafil_favas`
- `IG_ACCOUNT_ID` — `17841402002748237`
- `facebook_app_secret` — Meta app secret (verifies `x-hub-signature-256`)
- `razorpay_key` — Razorpay Key ID (Test or Live)
- `razorpay_secret` — Razorpay Key Secret
- `RAZORPAY_WEBHOOK_SECRET` — Secret configured on Razorpay Webhooks
