# Uttar Siri Dashboard

Admin portal for the Uttar Siri grocery platform (Vite + React 18).

Uses the existing JWT auth flow and the Phase 1 commerce APIs in `uttarsiri_nodejs`.

## Stack

- React 18 + Vite 6
- React Router 7
- Tailwind CSS 3
- Axios + existing AuthContext
- `xlsx` for Excel import/export

## Quick start

```bash
npm install
npm run dev
```

Default local API proxy: `/api` → `http://localhost:5004` (see `vite.config.js`).

Ensure the backend is running and seeded:

```bash
cd ../uttarsiri_nodejs
npm run seed
npm run dev
```

Login with the seeded admin (`admin@uttarsiri.com` / `ChangeMe@12345` unless overridden).

## Ecommerce modules

| Module | Route | Notes |
|---|---|---|
| Dashboard overview | `/dashboard` | Commerce KPIs, catalogue stats, quick links, sales trend |
| Analytics | `/analytics` | Sales, orders, products, inventory, customers, vendors |
| Orders | `/orders` | Storefront order list + detail modal (analytics admin feed) |
| Customers | `/customers` | Storefront shopper CRUD (separate from staff users) |
| Carts | `/carts` | Admin overview of active carts (`/admin/carts`) |
| Wishlists | `/wishlists` | Admin overview of saved products (`/admin/wishlists`) |
| Coupons | `/coupons` | Promo code CRUD |
| Categories / Subcategories | `/categories`, `/subcategories` | Multilingual catalogue structure |
| Products | `/products` | List, form, bulk import |
| Inventory | `/inventory` | Stock overview + adjustments |
| Translations | `/translations` | EN/KN/HI editing + reviewed protection |

CMS / system modules (banners, blogs, FAQs, users/roles, settings, etc.) remain under Content and System in the sidebar.

## Design

Uttar Siri green + yellow admin shell (`#0e782c` / `#f5f10a`), Outfit + Plus Jakarta Sans. Grouped ecommerce sidebar with brand stripe and accent active states.

## Notes

- No hardcoded catalogue data — commerce screens call backend APIs.
- Manually reviewed translations are marked via `__i18n_reviewed` in `search_aliases` and are not overwritten by bulk import.
- Restart `uttarsiri_nodejs` after pulling so `/admin/carts` and `/admin/wishlists` are available.
