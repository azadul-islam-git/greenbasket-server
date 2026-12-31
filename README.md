# GreenBasket — API Server

**A modular Express and MongoDB API for the GreenBasket multi-store grocery marketplace.**

<p>
  <a href="https://greenbasket-server-zeta.vercel.app/api/health"><strong>Live API health</strong></a>
  &nbsp;·&nbsp;
  <a href="https://greenbasket-client-sandy.vercel.app/">Live client</a>
  &nbsp;·&nbsp;
  <a href="https://github.com/azadul-islam-git/greenbasket-client">Client repository</a>
</p>

---

## Overview

GreenBasket is a multi-store grocery marketplace with separate experiences for customers, store managers and administrators. This repository contains the **Express API server**. It provides the marketplace data and operations used by the Next.js client, including products, stores, orders, payments, uploads, dashboard statistics, wishlists, reviews and the Gemini grocery assistant.

Authentication is hosted by Better Auth in the client application. The API validates Better Auth JWTs using the remote JWKS endpoint configured through `BETTER_AUTH_URL` and applies role-based authorization to protected routes.

| Resource          | URL                                                                                                            |
| ----------------- | -------------------------------------------------------------------------------------------------------------- |
| **Live API**      | [https://greenbasket-server-zeta.vercel.app](https://greenbasket-server-zeta.vercel.app)                       |
| **Health check**  | [https://greenbasket-server-zeta.vercel.app/api/health](https://greenbasket-server-zeta.vercel.app/api/health) |
| **Live client**   | [https://greenbasket-client-sandy.vercel.app](https://greenbasket-client-sandy.vercel.app)                     |
| **Client source** | [github.com/azadul-islam-git/greenbasket-client](https://github.com/azadul-islam-git/greenbasket-client)       |

## Responsibilities and features

- Public product listing, product details, filter metadata, advanced search and pagination.
- Store directory, store creation and manager assignment.
- Customer order creation, order history, order cancellation and stock reservation/restoration.
- Store manager order management and delivery-status updates.
- Cash on Delivery and Stripe Checkout payment flows.
- Stripe webhook processing for payment completion, expiration and asynchronous payment failure.
- Admin dashboard statistics, store manager account management and transaction listing.
- Manager dashboard inventory and sales statistics; customer order statistics.
- Product image uploads through Multer and ImgBB.
- Wishlist and product review APIs.
- Gemini-powered grocery assistant responses grounded in the active product catalogue.
- MongoDB indexes initialized for product, store, order, wishlist and review collections.

## Technology stack

| Area                        | Technology                                 |
| --------------------------- | ------------------------------------------ |
| Runtime                     | Node.js 24.x                               |
| HTTP framework              | Express 5                                  |
| Database                    | MongoDB native Node.js driver              |
| Authentication verification | Better Auth JWT + `jose` JWKS verification |
| Payments                    | Stripe Checkout and Stripe Webhooks        |
| Image upload                | Multer and ImgBB                           |
| AI assistant                | Google Gemini through `@google/genai`      |
| Cross-origin requests       | CORS                                       |
| Hosting                     | Vercel                                     |

## Architecture

The backend uses a modular structure. Each feature module separates its routes, controller, service and model where applicable.

```text
src/
├── app.js                         # Express application / Vercel entrypoint
├── config/
│   ├── db.js                      # Shared MongoDB connection
│   ├── initialize-database.js     # Connection and index initialization
│   ├── stripe.js                  # Stripe client
│   └── gemini.js                  # Gemini client
├── middlewares/
│   ├── auth.middleware.js         # Better Auth JWT verification
│   ├── role.middleware.js         # Role authorization
│   ├── upload.middleware.js       # Image upload validation
│   └── error.middleware.js       # 404 and centralized error handling
├── modules/
│   ├── admin/                     # Admin statistics, managers and transactions
│   ├── ai/                        # Gemini grocery assistant
│   ├── manager/                   # Store manager dashboard statistics
│   ├── orders/                    # Order creation, status and cancellation
│   ├── payments/                  # Stripe Checkout and webhook handling
│   ├── products/                  # Product CRUD, search and filters
│   ├── reviews/                   # Product reviews and rating summaries
│   ├── stores/                    # Public stores and store assignment
│   ├── uploads/                   # ImgBB image uploads
│   └── wishlists/                 # Customer wishlist operations
├── routes/
│   ├── auth.routes.js             # Authenticated user endpoint
│   ├── health.routes.js            # Health endpoint
│   └── index.js                   # API route composition
└── server.js                      # Local Node.js startup entrypoint (repository root)
```

## Prerequisites

- Node.js **24.x** and npm.
- MongoDB Atlas or another reachable MongoDB deployment.
- The GreenBasket client running locally or deployed, because it hosts Better Auth.
- Stripe account and API credentials.
- ImgBB API key for product image uploads.
- Google Gemini API key for the AI assistant.

## Getting started

### 1. Clone and install

```bash
git clone https://github.com/azadul-islam-git/greenbasket-server.git
cd greenbasket-server
npm install
```

### 2. Configure environment variables

Create `.env` in the server project root using `.env.example` as a template.

```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/<database-options>
DB_NAME=greenbasket

CLIENT_URL=http://localhost:3000
BETTER_AUTH_URL=http://localhost:3000

IMGBB_API_KEY=your-imgbb-api-key

STRIPE_SECRET_KEY=sk_test_your-secret-key
STRIPE_WEBHOOK_SECRET=whsec_your-webhook-signing-secret

GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-3.5-flash-lite
```

`STRIPE_PUBLISHABLE_KEY` may appear in the environment template for reference, but the current server-side Checkout flow uses `STRIPE_SECRET_KEY` and does not require the publishable key in this API project.

Keep `.env` out of Git. Never commit MongoDB credentials, Stripe keys, webhook signing secrets, ImgBB keys or Gemini keys.

### 3. Start the API

Development mode with automatic restart:

```bash
npm run dev
```

Standard Node.js startup:

```bash
npm start
```

The local server listens on `http://localhost:5000` by default.

### 4. Check server health

```text
GET http://localhost:5000/api/health
```

Successful response:

```json
{
  "success": true,
  "message": "GreenBasket API is running."
}
```

## Environment variables

| Variable                 | Required                            | Description                                                                                                                |
| ------------------------ | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `PORT`                   | Local only / optional               | Local HTTP port; defaults to `5000`. Vercel manages its serverless runtime and does not require this variable.             |
| `MONGODB_URI`            | Yes                                 | MongoDB connection string.                                                                                                 |
| `DB_NAME`                | Yes                                 | MongoDB database name; use `greenbasket` for this project.                                                                 |
| `CLIENT_URL`             | Yes                                 | Client origin allowed by CORS and used for Stripe success/cancel redirects.                                                |
| `BETTER_AUTH_URL`        | Yes                                 | Base URL of the client-hosted Better Auth application; used by the API's JWT/JWKS verification and admin account creation. |
| `IMGBB_API_KEY`          | Yes for uploads                     | ImgBB API key used to host uploaded product images.                                                                        |
| `STRIPE_SECRET_KEY`      | Yes for Stripe                      | Stripe secret key; use a test-mode key while testing.                                                                      |
| `STRIPE_WEBHOOK_SECRET`  | Yes for webhook handling            | Signing secret belonging to the configured Stripe webhook endpoint.                                                        |
| `GEMINI_API_KEY`         | Yes for AI                          | Google Gemini API key.                                                                                                     |
| `GEMINI_MODEL`           | Yes for AI                          | Gemini model name; current example: `gemini-3.5-flash-lite`.                                                               |
| `STRIPE_PUBLISHABLE_KEY` | Not required by current server flow | Present in the environment template for reference; current API Checkout operations use the secret key.                     |

## API reference

All API routes are prefixed with `/api`. JSON endpoints return a `success` indicator and a message, with resource data where applicable. Protected routes require a valid Better Auth JWT in the request's `Authorization` header:

```http
Authorization: Bearer <BETTER_AUTH_JWT>
```

The API verifies the token through the Better Auth JWKS endpoint derived from `BETTER_AUTH_URL`. Protected routes also enforce role authorization.

### Health and authentication

| Method | Endpoint       | Access        | Description                                   |
| ------ | -------------- | ------------- | --------------------------------------------- |
| `GET`  | `/api/health`  | Public        | Health check                                  |
| `GET`  | `/api/auth/me` | Authenticated | Returns the authenticated user's API identity |

Better Auth sign-in, sign-up, session and OAuth endpoints are hosted by the **client** at `/api/auth/*`; they are not implemented by this Express server.

### Products

| Method   | Endpoint                    | Access        | Description                                                  |
| -------- | --------------------------- | ------------- | ------------------------------------------------------------ |
| `GET`    | `/api/products`             | Public        | Product listing with search, filters, sorting and pagination |
| `GET`    | `/api/products/meta`        | Public        | Filter metadata, including categories and price range        |
| `GET`    | `/api/products/:id`         | Public        | Product details                                              |
| `GET`    | `/api/products/my-products` | Store manager | Products belonging to the manager's assigned store           |
| `POST`   | `/api/products`             | Store manager | Create a product in the assigned store                       |
| `PUT`    | `/api/products/:id`         | Store manager | Update a product belonging to the assigned store             |
| `DELETE` | `/api/products/:id`         | Store manager | Delete a product belonging to the assigned store             |

Supported `GET /api/products` query parameters:

| Parameter              | Purpose                                                                    |
| ---------------------- | -------------------------------------------------------------------------- |
| `page`                 | Page number; defaults to `1`                                               |
| `limit`                | Items per page; defaults to `8` and is capped by the API                   |
| `search` or `q`        | Search product name and description                                        |
| `category`             | Filter by product category                                                 |
| `minPrice`, `maxPrice` | Filter by effective product price                                          |
| `inStock=true`         | Return products with stock greater than zero                               |
| `offers=true`          | Return discounted products                                                 |
| `storeId`              | Filter by store ID                                                         |
| `sort`                 | `newest`, `price_asc`, `price_desc`, `name_asc`, `name_desc` or `discount` |

The public listing uses MongoDB aggregation, including `$lookup`, sorting and `$facet` pagination. Public product records include store information and review summary fields.

### Stores

| Method | Endpoint                         | Access | Description                                  |
| ------ | -------------------------------- | ------ | -------------------------------------------- |
| `GET`  | `/api/stores`                    | Public | List active stores and product counts        |
| `GET`  | `/api/stores/available-managers` | Admin  | List managers available for store assignment |
| `POST` | `/api/stores`                    | Admin  | Create a store and assign a manager          |

### Orders

| Method  | Endpoint                     | Access        | Description                                            |
| ------- | ---------------------------- | ------------- | ------------------------------------------------------ |
| `POST`  | `/api/orders`                | Customer      | Create order(s) and reserve product stock              |
| `GET`   | `/api/orders/my-orders`      | Customer      | Retrieve the authenticated customer's orders           |
| `GET`   | `/api/orders/my-stats`       | Customer      | Aggregated order statistics for the customer dashboard |
| `PATCH` | `/api/orders/:id/cancel`     | Customer      | Cancel an eligible customer order                      |
| `GET`   | `/api/orders/manager-orders` | Store manager | Retrieve orders belonging to the assigned store        |
| `PATCH` | `/api/orders/:id/status`     | Store manager | Update a store order's status                          |

The order-status workflow is:

```text
pending → confirmed → processing → ready_for_delivery → out_for_delivery → delivered
```

Eligible cancellations restore reserved product stock. A checkout containing products from more than one store is represented by store-specific orders; the delivery fee is charged once per checkout.

### Payments and Stripe webhook

| Method | Endpoint                                         | Access   | Description                                                   |
| ------ | ------------------------------------------------ | -------- | ------------------------------------------------------------- |
| `POST` | `/api/payments/stripe/checkout-session`          | Customer | Create pending orders and a Stripe Checkout Session           |
| `GET`  | `/api/payments/stripe/verify-session/:sessionId` | Customer | Verify Checkout Session payment and update the related orders |
| `POST` | `/api/payments/stripe/cancel-session/:sessionId` | Customer | Expire an open session and cancel eligible pending orders     |
| `POST` | `/api/payments/stripe/webhook`                   | Stripe   | Verify and process Stripe webhook events                      |

The webhook endpoint uses the raw request body for Stripe signature verification. Configure these event types in the Stripe destination:

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`
- `checkout.session.expired`
- `checkout.session.async_payment_failed`

For a deployed endpoint, use:

```text
https://greenbasket-server-zeta.vercel.app/api/payments/stripe/webhook
```

Set `STRIPE_WEBHOOK_SECRET` to the signing secret generated for that exact Stripe webhook destination. Keep the Stripe API key and webhook destination in the same mode (test with test, live with live).

### Uploads

| Method | Endpoint       | Access             | Description                                             |
| ------ | -------------- | ------------------ | ------------------------------------------------------- |
| `POST` | `/api/uploads` | Client upload flow | Upload an image using multipart form-data field `image` |

The server accepts image MIME types and limits uploads to 10 MB. Images are stored through ImgBB; the API returns the hosted image URL.

### Admin

| Method  | Endpoint                               | Access | Description                                        |
| ------- | -------------------------------------- | ------ | -------------------------------------------------- |
| `GET`   | `/api/admin/dashboard-stats`           | Admin  | Admin dashboard analytics                          |
| `GET`   | `/api/admin/store-managers`            | Admin  | List store manager accounts and assignments        |
| `POST`  | `/api/admin/store-managers`            | Admin  | Create a store manager account through Better Auth |
| `PATCH` | `/api/admin/store-managers/:id/status` | Admin  | Activate or deactivate a manager                   |
| `GET`   | `/api/admin/transactions`              | Admin  | List transactions; supports `paymentStatus` filter |

### Store manager dashboard

| Method | Endpoint                       | Access        | Description                                                 |
| ------ | ------------------------------ | ------------- | ----------------------------------------------------------- |
| `GET`  | `/api/manager/dashboard-stats` | Store manager | Inventory, order and sales analytics for the assigned store |

### Wishlist

| Method   | Endpoint                    | Access   | Description                                    |
| -------- | --------------------------- | -------- | ---------------------------------------------- |
| `GET`    | `/api/wishlists`            | Customer | Retrieve the authenticated customer's wishlist |
| `POST`   | `/api/wishlists/:productId` | Customer | Add a product to the wishlist                  |
| `DELETE` | `/api/wishlists/:productId` | Customer | Remove a product from the wishlist             |

### Reviews

| Method   | Endpoint                                | Access   | Description                                                  |
| -------- | --------------------------------------- | -------- | ------------------------------------------------------------ |
| `GET`    | `/api/products/:id/reviews`             | Public   | List reviews and the product rating summary                  |
| `GET`    | `/api/products/:id/reviews/eligibility` | Customer | Check review eligibility and existing review                 |
| `POST`   | `/api/products/:id/reviews`             | Customer | Submit a product rating and comment                          |
| `GET`    | `/api/reviews`                          | Public   | List reviews with pagination and optional `productId` filter |
| `PATCH`  | `/api/reviews/:id`                      | Customer | Update the customer's own review                             |
| `DELETE` | `/api/reviews/:id`                      | Customer | Delete the customer's own review                             |

### AI grocery assistant

| Method | Endpoint       | Access | Description                                                          |
| ------ | -------------- | ------ | -------------------------------------------------------------------- |
| `POST` | `/api/ai/chat` | Public | Generate a grocery-related answer using the active product catalogue |

The assistant receives available product information from the database before generating recommendations. It is instructed not to invent catalogue products, prices, store names or stock information.

## Database initialization

Database connection and index initialization are centralized in `src/config/initialize-database.js`.

- MongoDB connection is created and reused through `src/config/db.js`.
- Product, store, order, wishlist and review indexes are initialized before API handling.
- Local startup calls the shared initializer from the root `server.js` entrypoint.
- The exported Express app in `src/app.js` also initializes the database before processing requests. This is required for the Vercel Express entrypoint, where the root local startup script is not the request handler.

## Stripe setup for local development

1. Install and authenticate the [Stripe CLI](https://docs.stripe.com/stripe-cli).

```bash
stripe login
```

2. Forward Stripe events to the local webhook route:

```bash
stripe listen --forward-to localhost:5000/api/payments/stripe/webhook
```

3. Copy the CLI-generated `whsec_...` signing secret into local `.env` as `STRIPE_WEBHOOK_SECRET`.
4. Use Stripe test mode while testing the checkout flow. Configure a separate deployed webhook destination and signing secret for the Vercel server.

## Deployment

The API is deployed on Vercel:

**Production API:** [https://greenbasket-server-zeta.vercel.app](https://greenbasket-server-zeta.vercel.app)

**Health check:** [https://greenbasket-server-zeta.vercel.app/api/health](https://greenbasket-server-zeta.vercel.app/api/health)

Recommended Vercel project configuration:

- Root directory: repository root (`./`).
- Runtime: Node.js `24.x`.
- Express application entrypoint: `src/app.js` (exported Express app).
- Local start command: `npm start` (Vercel handles its serverless request runtime).

Set these variables in the **greenbasket-server** Vercel project's Production environment:

| Variable                | Production value                                           |
| ----------------------- | ---------------------------------------------------------- |
| `MONGODB_URI`           | MongoDB Atlas connection string                            |
| `DB_NAME`               | `greenbasket`                                              |
| `CLIENT_URL`            | `https://greenbasket-client-sandy.vercel.app`              |
| `BETTER_AUTH_URL`       | `https://greenbasket-client-sandy.vercel.app`              |
| `IMGBB_API_KEY`         | ImgBB API key                                              |
| `STRIPE_SECRET_KEY`     | Stripe secret key matching the selected test/live mode     |
| `STRIPE_WEBHOOK_SECRET` | Signing secret for the deployed Stripe webhook destination |
| `GEMINI_API_KEY`        | Google Gemini API key                                      |
| `GEMINI_MODEL`          | `gemini-3.5-flash-lite`                                    |

`PORT` is used for local Node.js startup and is not required for Vercel's serverless runtime. After changing environment variables, redeploy the project so the new values are applied.

## Available scripts and checks

| Command                  | Description                                      |
| ------------------------ | ------------------------------------------------ |
| `npm run dev`            | Start the server with Nodemon                    |
| `npm start`              | Start the server with Node.js                    |
| `node --check server.js` | Check the local entrypoint syntax                |
| `npm audit`              | Check dependencies for known security advisories |

There is no test script defined in the current `package.json`.

## Security notes

- Never commit `.env` or real credentials to the repository.
- Keep Stripe test keys and test webhook secrets separate from live-mode credentials.
- Use the exact client origin for `CLIENT_URL` and `BETTER_AUTH_URL`.
- Restrict database access and network permissions in MongoDB Atlas.
- Protect administrative and manager routes with valid JWT authentication and role authorization.
- Configure Vercel environment variables through the project settings or CLI; do not hard-code secrets.

---

**GreenBasket Server** · Express API for the GreenBasket Smart Grocery Marketplace & Delivery System.
