# Shoplite

A lightweight, complete e-commerce storefront built with **Next.js (App Router) + TypeScript + Tailwind CSS**. No database, no auth, no real payments — products come from the public [dummyJSON](https://dummyjson.com/products) API, with a small local fallback list so the shop still renders if the API is down.

## How to run

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm start        # serve the production build
npm test         # Vitest unit tests (cart math)
```

Requires Node.js 18.18+ (tested on Node 24).

## Features

| Area | What it does |
|---|---|
| Home `/` | Product grid (image, title, price, rating, category). Search box (title / brand / keyword, debounced), category filter dropdown, sort by price ↑↓ and rating, load-more pagination (12 per page), loading skeletons, empty & error states. |
| Product detail `/products/[id]` | Image gallery with thumbnails, title, description, discounted + list price, rating, stock, category, tags, quantity selector, Add to Cart. |
| Cart | Global `CartContext` with `localStorage` persistence. Add, remove, update quantity, clear. Header shows item count + subtotal. Slide-over cart drawer on every page, plus a full cart page at `/cart` with line totals, subtotal, shipping and total. |
| Checkout `/checkout` | Form for name, email, address, city, postal code with inline validation, order summary sidebar. Place Order is simulated (no payment). |
| Order success `/order-success?orderId=…` | Thank-you page showing the generated order id and a receipt (name, item count, total). The cart is cleared on order placement. |
| Layout | Sticky header with cart button, footer, responsive (mobile → desktop) clean modern UI. |

## Tech stack

- **Next.js 16** (App Router, React 19, Turbopack) — server components fetch data; interactive parts are small client components.
- **TypeScript** (strict) and **Tailwind CSS 4**.
- **Vitest 3** — unit tests for cart math (`lib/cart.test.ts`).
- No database, no auth, no payment provider.

## Data source

- Primary: `https://dummyjson.com/products` — list, search (`/products/search?q=`), category (`/products/category/:slug`), detail (`/products/:id`), categories (`/products/categories`). Fetched server-side with 60 s revalidation (`lib/products.ts`).
- Fallback: 8 products + derived categories hard-coded in `lib/products.ts`, used automatically when the API is unreachable. If the API is down, the listing still renders from this list.
- Images are served from `cdn.dummyjson.com` (allowed via `images.remotePatterns` in `next.config.ts`).

## Project structure

```
app/
  layout.tsx            Root layout: fonts, CartProvider, Header, Footer, CartDrawer
  page.tsx              Home: server-fetches catalogue + categories, Suspense skeleton
  products/[id]/page.tsx  Product detail (server component, async params)
  cart/page.tsx         Cart page: line totals, subtotal, shipping, total
  checkout/page.tsx     Checkout form + validation + order summary
  order-success/page.tsx  Thank-you page (reads orderId from searchParams)
components/
  Header.tsx  Footer.tsx  ProductCard.tsx  ProductGrid.tsx
  SearchFilter.tsx  CartDrawer.tsx  AddToCartButton.tsx
  ProductDetailClient.tsx  (gallery + quantity/buy box)
  OrderSuccessClient.tsx   (receipt from sessionStorage)
context/CartContext.tsx   Global cart state + localStorage persistence
lib/
  products.ts   Product types, dummyJSON fetchers, offline fallback list
  cart.ts       Cart math: unit/line/subtotal, shipping, totals, formatPrice
  cart.test.ts  Vitest tests for the cart math
```

## Customizing

- **Different routes** (e.g. `/product/[id]` instead of `/products/[id]`, or `/success` instead of `/order-success`): rename the folders under `app/` — all links use those paths in `ProductCard`, `Header`, `CartDrawer`, `CartPage` and `CheckoutPage`.
- **Server-side search/pagination** instead of the current client-side filtering over the server-fetched catalogue: move the query into `fetchProducts({ search, category })` in `app/page.tsx` and drive it from URL search params.
- **Fixed page size with numbered pages**: replace the load-more button in `ProductGrid.tsx` (`PAGE_SIZE = 12`) with page-number buttons — the filtered list is already computed in one place.
- **Different order-id format**: change `generateOrderId()` in `app/checkout/page.tsx`.
- **Prices without discount**: use `product.price` instead of `discountedPrice(product)` in `ProductCard` / `lib/cart.ts` — the discount logic lives in those two spots.
- **Shipping rule** (free over $50, else $4.99) lives in `shippingCost()` in `lib/cart.ts`.
- **Cart storage key** is `shoplite-cart` in `context/CartContext.tsx`.
