# SWAG Drop Archive

Mobile-first Nigerian streetwear storefront built with Next.js App Router,
strict TypeScript, Tailwind CSS, PostgreSQL, and server-side provider
integrations. **Brand assets, products, prices, inventory, fees, and policy copy
remain provisional until the client approves them.**

## Local setup

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

## Docker deployment (Dokploy on Contabo)

Deploy this repository in Dokploy as a Docker Compose application. The stack
contains the Next.js app and PostgreSQL; Dokploy's proxy handles public routing
and HTTPS. PostgreSQL is private to the Compose network, its data is stored in
a named volume, and the database schema is applied automatically when that
volume is first created.

In Dokploy, create a Compose application from this repository and configure the
environment variables from `env.production.example` in the application's
environment settings. Replace every placeholder before deploying. Generate
each secret separately with `openssl rand -hex 32`; use a generated
hexadecimal value for `POSTGRES_PASSWORD` so the generated database URL does
not need password escaping.

In the Dokploy application's domain settings, route your public domain to the
`app` service on container port `3000`, with HTTPS enabled. Set
`NEXT_PUBLIC_SITE_URL` to `https://<domain>` before building/deploying so the
public links and email assets use the final URL. Do not publish PostgreSQL or
the app port directly to the host. Point the domain's DNS A record at the
Contabo server and allow inbound ports 80 and 443 in the server firewall for
Dokploy's proxy. Paystack webhooks and live checkout require a stable public
HTTPS domain; do not accept real payments from an IP-only HTTP preview.

For a manual/local Compose run, copy the example and use:

```sh
cp env.production.example compose.env
nano compose.env
chmod 600 compose.env
docker compose --env-file compose.env config
docker compose --env-file compose.env up -d --build
docker compose --env-file compose.env ps
docker compose --env-file compose.env logs -f --tail=100
```

The schema mount only runs when PostgreSQL initializes an empty data volume. For
an existing database, back it up and apply `database/schema.sql` manually. Do
not run `docker compose down -v` on a deployed store; that removes the
PostgreSQL data volume. Configure Resend, Paystack, and R2 values in Dokploy's
environment settings, then create the initial admin, add the approved catalog,
and approve delivery fees and policies before enabling checkout.

Set `NEXT_PUBLIC_SITE_URL` to the URL and port used by the app. Never put
provider secrets in `NEXT_PUBLIC_*` variables, client code, or source control.
For production email logos, set it to the public HTTPS storefront URL so
recipients can load the shared SWAG District logo image.
Set a random `SUPERADMIN_SETUP_SECRET` of at least 32 characters. After the
database is ready, the owner verifies their email at `/admin/setup` and enters
that one-time setup key. The endpoint allows only the first superadmin; after
setup, the page returns 404 and the endpoint rejects further attempts. Remove
the setup key from the server environment after successful setup. Existing
`ADMIN_EMAILS` addresses remain available as regular admins for migration
compatibility. The old `SUPERADMIN_EMAIL` setting is no longer used; an
already-created superadmin remains in the database. Admins sign in at
`/admin/login` with a one-time email code.
Active admins can invite additional admins from `/admin/team`; the recipient
needs both the emailed invitation link and its separate verification code.

Generate a setup key locally with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Run `database/schema.sql` against PostgreSQL before using the dashboards or
server APIs. The schema is safe to re-run and creates catalog, inventory,
orders, accounts, order history, admin roles and invitations, banners, saved
addresses and wishlists, refunds, store settings, newsletter, and contact tables.
Re-run it when updating an existing database; it adds homepage placement options
for the rotating cube and New Arrivals, preserving the current top four active
products in both sections.
Set `DATABASE_URL` to the database connection string.

Configure the R2 variables in `.env.local` before building or deploying. Create
an R2 S3 API token scoped to the image bucket with object read/write access.
Attach a public HTTPS custom domain to the bucket and set it as
`R2_PUBLIC_BASE_URL`. Set this value at build time as well, because Next.js uses
it to allow the image host. `R2_ACCOUNT_ID` is your Cloudflare account ID;
`R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` come from the R2 S3 API token,
and `R2_BUCKET_NAME` is the bucket's name. Do not use Cloudflare Images API
tokens here.

## Dashboards

- **Admin:** `/admin` includes store overview, product and stock management,
  image uploads, order search and fulfillment updates, carrier
  tracking, customer overview, newsletter email campaigns, admin invitations,
  marketing banners, store profile, delivery fees, and editable shipping/returns,
  privacy, and terms text.
- **Access control:** Admin pages and APIs require an active database admin
  account and a valid email-code session. The initial owner is created through
  the one-time setup flow; the superadmin and active admins can invite more
  admins. Only the superadmin can remove active admin accounts. Provider
  credentials remain deployment secrets and are never editable in the dashboard.
- **Customer account:** `/account` lets customers edit their name and phone,
  manage saved delivery addresses, view totals and order history, and access
  their wishlist. Saved addresses can be selected at checkout. Wishlists sync
  across devices after sign-in. Sign in with the same verified email used at
  guest checkout to see all paid orders placed with that address.
- **Order management:** Admins may progress paid orders through confirmed,
  processing, shipped, and delivered, add tracking details, and leave internal
  notes. Admins can request full Paystack refunds for paid orders. An uncertain
  provider response is marked for review and must be checked in Paystack before
  any further action. Refund completion updates are sent to the customer.
- **Marketing:** Admins can save, schedule, publish, unpublish, and remove image
  banners. Published banners appear on the home page during their schedule.
  Email campaigns go only to active newsletter subscribers. Every campaign
  includes signed unsubscribe links; order-only customers are excluded.

The admin dashboard requires a configured database, `AUTH_SECRET`, a working
Resend sender, and the applied schema. Initial superadmin setup additionally
requires `SUPERADMIN_SETUP_SECRET`; remove it from the server environment after
the first owner account is created. Image uploads require the R2 configuration
listed above.

## Services

- **Payments:** Paystack InlineJS popup checkout, server-side transaction
  initialization and verification, signed webhooks, paid-order confirmation,
  and full refunds requested from the admin. The server
  recalculates product prices and delivery, reserves inventory transactionally,
  and does not trust browser-submitted prices.
- **Catalog and inventory:** `CATALOG_SOURCE=mock` is for preview only.
  Configure `CATALOG_SOURCE=postgres` and load approved products before enabling
  paid checkout. Failed or abandoned payments release reserved stock.
- **Images:** Admins upload approved images to Cloudflare R2 from the product,
  banner, and store settings screens. Objects are served from the bucket's
  public custom domain. R2 is separate from Cloudflare Images and does not
  automatically resize images. The protected
  `POST /api/admin/catalog` import endpoint remains available for scripted
  imports.
- **Email:** Resend handles account sign-in codes, newsletter contacts, contact
  messages, paid-order confirmations, and admin campaigns. Configure a verified
  sender address and `NEXT_PUBLIC_SITE_URL`; campaigns use the branded template
  and send in batches of up to 100 recipients.
- **Guest order linkage:** Checkout stores a normalized email and profile
  details. Later, a verified account using that same email sees all of its paid
  guest orders as well as future orders.
- **Customer data:** Saved addresses are private to the verified account.
  Wishlists merge anonymous browser saves on the first sign-in and then sync
  between devices for that account.
- **Contact and newsletter:** Forms use server APIs and show errors when their
  database or provider requirements are unavailable.

## Enabling checkout

Configure PostgreSQL, `PAYSTACK_SECRET_KEY`, `AUTH_SECRET`,
`NEXT_PUBLIC_SITE_URL`, `CATALOG_SOURCE=postgres`, and the R2 credentials and
public custom domain. Add approved products and images through the admin. In
`/admin/settings`, enter and approve delivery fees and publish approved policy
text. Checkout remains gated until fees and all policy documents are approved
there.

Use Paystack test credentials first. Configure the webhook URL as
`https://<site-domain>/api/payments/webhook`. The webhook verifies Paystack's
signature and independently verifies the transaction before confirming an
order. Configure a scheduler to call
`POST /api/cron/reconcile-payments` with
`Authorization: Bearer <CRON_SECRET>` every 15 minutes.

The checkout opens the Paystack InlineJS popup using the access code returned
by the server. On success, the browser returns the transaction reference to the
server callback, which verifies the amount, currency, reference, and order
before marking it paid. Keep the signed webhook enabled as a second confirmation
path. Test successful, failed, abandoned, and duplicate payment events, refund
webhooks, popup cancellation/retry, and inventory behavior before enabling live
payments.
Refunds are full-order only in the dashboard.

## Scripted catalog import

1. Upload each approved product image to `POST /api/admin/images` as multipart
   form data with a `file` field and the configured `IMAGE_UPLOAD_SECRET`
   bearer token.
2. Use the returned R2 URL in `imageUrls`.
3. Send approved `Product` objects to `POST /api/admin/catalog` as
   `{ "products": [...] }` with `CATALOG_ADMIN_SECRET`.
4. Set `CATALOG_SOURCE=postgres` in the deployment environment.

Each product includes `id`, `slug`, `name`, `sku`, `dropNumber`, `dropName`,
`category`, `priceKobo`, `description`, `fit`, `material`, `imageUrls`, and
`stockBySize`. Prices are integer kobo.

## Quality checks

```powershell
npm run lint
npx tsc --noEmit
npm run build
```

## Still needs client/provider setup

- Client confirmation of the supplied logo, brand story, approved catalog, size chart, prices, inventory, and
  approved product photos.
- Initial superadmin setup using `SUPERADMIN_SETUP_SECRET` and approved copy
  for the storefront.
- Approved delivery fees and legal/policy text entered in `/admin/settings`.
- PostgreSQL connection, R2 bucket credentials and public custom domain,
  production deployment secrets, Paystack test/live keys and webhook, and a
  verified Resend sender/domain.
- A production deployment and scheduled payment-reconciliation job.
- End-to-end testing against the real configured services before launch.
