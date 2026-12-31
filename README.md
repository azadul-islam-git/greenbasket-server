# GreenBasket Server

Express + MongoDB API server for the GreenBasket grocery marketplace. It handles products, stores, orders, Stripe payments, image uploads, admin operations, and the Gemini-powered shopping assistant. Authentication is handled by BetterAuth in the client app at `BETTER_AUTH_URL`; this server verifies BetterAuth-issued JWTs using the remote JWKS endpoint.

- **Client repository:** [greenbasket-client](https://github.com/azadul-islam-git/greenbasket-client)

## Tech Stack

- Node.js + Express 5
- MongoDB native driver
- BetterAuth JWT verification with `jose`
- Stripe Checkout + webhooks
- Multer + ImgBB for image uploads
- Google Gemini (`@google/genai`) for AI chat

## Prerequisites

- Node.js 20.9+
- npm
- MongoDB Atlas or local MongoDB
- BetterAuth client app running at `BETTER_AUTH_URL`
- Stripe test account
- ImgBB API key
- Gemini API key

## Environment Variables

Create `.env` in the project root (see `.env.example`):

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | Server port (default `5000`) |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `DB_NAME` | Yes | MongoDB database name, e.g. `greenbasket` |
| `CLIENT_URL` | Yes | Client origin for CORS and Stripe redirect URLs, e.g. `http://localhost:3000` |
| `BETTER_AUTH_URL` | Yes | BetterAuth/client URL used to verify JWT issuer, audience, and JWKS |
| `IMGBB_API_KEY` | Yes | ImgBB API key for image uploads |
| `STRIPE_SECRET_KEY` | Yes | Stripe secret key (`sk_test_...` for sandbox) |
| `STRIPE_WEBHOOK_SECRET` | Yes | Stripe webhook signing secret (`whsec_...`) |
| `GEMINI_API_KEY` | Yes | Google Gemini API key |
| `GEMINI_MODEL` | No | Gemini model name, e.g. `gemini-3.5-flash-lite` |

## Getting Started

1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env` and fill in the values.

3. Make sure the client app is running (it hosts BetterAuth on `BETTER_AUTH_URL`).

4. Start the server in development mode:

```bash
npm run dev
```

The API runs at `http://localhost:5000`. Health check: `GET http://localhost:5000/api/health`.

## Available Scripts

- `npm run dev` — start with nodemon
- `npm start` — start with Node
- `node --check <file>` — syntax-check a source file after edits

## API Overview

All responses are JSON. Protected routes require `Authorization: Bearer <BetterAuth JWT>`; role restrictions are noted below.

### Auth & Health

- `GET /api/health` — health check
- `GET /api/auth/me` — current authenticated user
- BetterAuth endpoints (`/api/auth/*`) are hosted by the **client** app, not this server

### Products

- `GET /api/products` — public listing with query params:
  - `page` (default `1`), `limit` (default `8`, max `50`)
  - `search` or `q` (matches name/description)
  - `category` (one of the supported categories)
  - `offers=true` (discounted products only)
  - `minPrice`, `maxPrice` (effective price range)
  - `inStock=true` (products with stock greater than zero)
  - `storeId` (products from one active store)
  - `sort` (`newest`, `price_asc`, `price_desc`, `name_asc`, `name_desc`, `discount`)
- `GET /api/products/meta` - public filter metadata (categories, price range, product count)
- `GET /api/products/:id` — public product details
- `GET /api/products/my-products` — store manager only
- `POST /api/products` — store manager only (requires assigned store)
- `PUT /api/products/:id` — store manager only (own store)
- `DELETE /api/products/:id` — store manager only (own store)
- Public product responses include `averageRating` and `reviewCount`.

### Wishlist (customer only)

- `GET /api/wishlists` — list saved products (active stores only) with product details and rating summary
- `POST /api/wishlists/:productId` — add a product to the wishlist (idempotent)
- `DELETE /api/wishlists/:productId` — remove a product from the wishlist

### Reviews

- `GET /api/products/:id/reviews` — public; list reviews plus `averageRating` and `reviewCount`
- `GET /api/products/:id/reviews/eligibility` — customer only; returns `hasPurchased`, `hasReviewed`, and the customer's existing review
- `POST /api/products/:id/reviews` — customer only; body `{ rating: 1-5, comment }`; requires a non-cancelled order containing the product
- `GET /api/reviews` — public; list all reviews with `page`, `limit` (max 50), and optional `productId`
- `PATCH /api/reviews/:id` — customer only; update own review (`rating`, `comment`)
- `DELETE /api/reviews/:id` — customer only; delete own review

### Stores

- `GET /api/stores` - public; active stores with product counts
- `GET /api/stores/available-managers` — admin only
- `POST /api/stores` — admin only; creates a store and assigns it to a manager

### Orders

- `POST /api/orders` — customer only; creates orders and reserves stock
- `GET /api/orders/my-orders` - customer only
- `GET /api/orders/my-stats` - customer only; aggregated order counts, spending trend, top stores, and recent orders for the dashboard
- `PATCH /api/orders/:id/cancel` — customer only; only pending COD/unpaid orders
- `GET /api/orders/manager-orders` — store manager only
- `PATCH /api/orders/:id/status` — store manager only; follows the allowed status transitions:
  `pending → confirmed → processing → ready_for_delivery → out_for_delivery → delivered`

Cancelled orders restore stock once. COD orders become `paid` when delivered.

### Payments

- `POST /api/payments/stripe/checkout-session` — customer only; creates pending orders and returns a Stripe Checkout URL
- `GET /api/payments/stripe/verify-session/:sessionId` — customer only; marks paid orders confirmed
- `POST /api/payments/stripe/cancel-session/:sessionId` — customer only; expires session, cancels pending orders, restores stock
- `POST /api/payments/stripe/webhook` — Stripe webhook (raw body); handles payment success and expiry/async failure events with stock restore

### Manager

- `GET /api/manager/dashboard-stats` - store manager only; store inventory/order summary, orders by status, 7-day paid revenue trend, and top-selling products

### Uploads

- `POST /api/uploads` — multipart form-data with field `image` (image files only, max 10 MB); returns `{ success, imageUrl }`

### Admin

- `GET /api/admin/dashboard-stats` — admin only
- `GET /api/admin/store-managers` - admin only; includes assigned `storeId` and `storeName`
- `POST /api/admin/store-managers` — admin only; creates a `store_manager` account through BetterAuth
- `PATCH /api/admin/store-managers/:id/status` — admin only; activate/deactivate a store manager
- `GET /api/admin/transactions` — admin only; optional `paymentStatus` filter (`unpaid`, `pending`, `paid`, `failed`)

### AI Assistant

- `POST /api/ai/chat` — public; body `{ "message": "..." }` (max 1000 characters). Uses the live public product catalogue from active stores and does not invent products or place orders.

## Stripe Webhook Setup (Local Development)

1. Install the [Stripe CLI](https://docs.stripe.com/stripe-cli) and log in:

```bash
stripe login
```

2. Forward webhook events to this server:

```bash
stripe listen --forward-to localhost:5000/api/payments/stripe/webhook
```

3. Copy the printed `whsec_...` value into `STRIPE_WEBHOOK_SECRET` in `.env` and restart the server.

4. Use Stripe test card `4242 4242 4242 4242` with any future expiry and CVC.

For deployment, add a Stripe webhook endpoint pointing to `https://<server-host>/api/payments/stripe/webhook` and use its signing secret.

## Uploads (ImgBB)

Image uploads use the ImgBB API. Create an API key at [api.imgbb.com](https://api.imgbb.com/) and set `IMGBB_API_KEY`. The server accepts `multipart/form-data` with an `image` field, validates image type/size, uploads to ImgBB, and returns the hosted image URL.

## AI Assistant (Gemini)

The AI chat endpoint reads `GEMINI_API_KEY` and `GEMINI_MODEL`, fetches available products from active stores, and prompts Gemini to recommend only real catalogue items. Without a valid key, `/api/ai/chat` returns an error.

## Deployment Notes

- Deploy on Render/Railway (or similar) and expose port `PORT`.
- Set `CLIENT_URL` to the deployed client origin for CORS and Stripe redirect URLs.
- Set `BETTER_AUTH_URL` to the deployed client origin so JWT verification resolves the JWKS endpoint.
- Use the production Stripe webhook endpoint and secret.
- Ensure `.env` is never committed; configure environment variables in the hosting dashboard.
