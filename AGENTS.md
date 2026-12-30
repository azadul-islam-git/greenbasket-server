# AGENTS.md

## Project shape
- Backend-only GreenBasket API: Node.js ESM (`"type": "module"`), Express 5, official MongoDB driver (no Mongoose; no ODM).
- Entry point `server.js` connects MongoDB, creates indexes, then listens. Express app is in `src/app.js`; all API routers are mounted under `/api` in `src/routes/index.js`.
- Feature modules live in `src/modules/<feature>/` as `*.model.js`, `*.service.js`, `*.controller.js`, `*.routes.js` (plus `*.validation.js` where applicable). Follow that split for new features.
- This repo has no client or Better Auth server. The client/Better Auth origin is external and configured with `CLIENT_URL` / `BETTER_AUTH_URL` (defaults to `http://localhost:3000`).

## Commands and environment
- Run with `npm run dev` (nodemon) or `npm start`. There are no test, lint, typecheck, or build scripts.
- `.env` is loaded in `server.js` via `dotenv/config`. Ignored variables are in `.env.example`, but it is incomplete: it omits newer `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `GEMINI_API_KEY`, and `GEMINI_MODEL`.
- Missing config fails early: `BETTER_AUTH_URL`, `STRIPE_SECRET_KEY`, and `GEMINI_API_KEY` throw at module import (server will not boot); `MONGODB_URI`/`DB_NAME` are checked on startup; `STRIPE_WEBHOOK_SECRET`, `IMGBB_API_KEY`, and `GEMINI_MODEL` are required when those features are used.

## Auth and data conventions
- Auth is Better Auth JWT verification via remote JWKS at `${BETTER_AUTH_URL}/api/auth/jwks` in `src/middlewares/auth.middleware.js`. It sets `req.user = { id: payload.sub, email, role }`. This server only exposes `GET /api/auth/me`; login/register are handled externally.
- Authorization uses `authenticate` + `authorizeRoles(...)` from `src/middlewares/role.middleware.js`. Valid roles are `normal_user`, `store_manager`, and `admin`.
- Better Auth users live in the `user` collection. Stores link to managers through `stores.managerId` (ObjectId), while orders store `customerId` as the JWT subject string. Aggregation lookups against `user` therefore compare `{ $toString: "$_id" }` with the string ID.
- Use model helpers (`get...Collection()`, `getDB()`) rather than opening new clients. Current collections: `user`, `stores`, `products`, `orders`.
- Indexes are created explicitly by `create*Indexes()` model functions called from `server.js`; wire any new index function there too.
- Standard JSON success shape is `{ success, message, data }`. Exceptions in current code: `POST /api/uploads` returns top-level `imageUrl`, `/api/admin/dashboard-stats` returns `statistics`, and `/api/ai/chat` returns `{ success, message, data: { response } }`.
- Services throw expected errors with `error.statusCode`; controllers map those to JSON responses and call `next(error)` for unexpected errors (formatted by `src/middlewares/error.middleware.js`). Validate inputs in validation/service helpers rather than adding a validation framework.
- Store-manager product/order operations are scoped by looking up the store whose `managerId` equals `req.user.id`; preserve that ownership check. Public product reads only return products from stores with `status: "active"`.
- Image uploads go through `multer.memoryStorage()` (10 MB, `image/*`) and are uploaded to ImgBB; no files are written to local disk.

## Payments and stock gotchas
- Only Stripe is integrated. `paymentMethod: "sslcommerz"` passes order validation but has no gateway implementation; COD is handled through `/api/orders`, and Stripe through `/api/payments/stripe/*`.
- The Stripe webhook route is defined directly in `src/app.js` at `POST /api/payments/stripe/webhook` with `express.raw({ type: "application/json" })` **before** `express.json()`. Keeping it there is required for signature verification; do not move it behind JSON parsing or duplicate it in `src/routes/index.js`.
- Stripe flow: `POST /api/payments/stripe/checkout-session` first calls `createOrders(..., "stripe")`, which reserves stock and inserts pending per-store orders, then creates a BDT Checkout Session and stores `stripeSessionId` on those orders. The redirect URLs depend on `CLIENT_URL` and use frontend routes `/dashboard/customer/checkout/success?session_id={CHECKOUT_SESSION_ID}` and `/dashboard/customer/checkout`.
- Payment state is updated in two places: the webhook (`checkout.session.completed` marks orders `paid` only when `session.payment_status === "paid"`; `checkout.session.expired` cancels pending orders and restores stock) and the customer fallback `GET /api/payments/stripe/verify-session/:sessionId`. Keep both paths and stock-restoration logic in sync when changing payment behavior.
- There is no MongoDB transaction wrapper for order placement/cancellation: stock is reserved with conditional `updateOne` checks and restored manually on failure/cancel/expiry. Preserve those compensations when editing order or payment flows.

## AI endpoint
- `POST /api/ai/chat` is public (no auth middleware), accepts `{ message }` up to 1000 characters, and calls Gemini with `GEMINI_MODEL`. It fetches the first 100 public products from active stores, filters to `stock > 0`, and injects that catalogue into the prompt; there is no chat history stored.
