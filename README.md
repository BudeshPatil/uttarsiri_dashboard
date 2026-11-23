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

## Phase 2 modules

| Module | Route | Notes |
|---|---|---|
| Dashboard overview | `/dashboard` | Live products/categories/low-stock/users; orders/revenue/vendors placeholder until later APIs |
| Categories | `/categories` | Multilingual CRUD, image upload, parent/subcategory, order, status |
| Products list | `/products` | Search, filters, pagination, bulk activate/deactivate/delete |
| Product form | `/products/new`, `/products/:id/edit` | Sections A–E: basics, descriptions, images, variants/pricing, extras |
| Bulk import | `/products/import` | CSV/Excel template, validation preview, import summary |
| Inventory | `/inventory` | Stock overview, low-stock, adjustments, movement history |
| Translations | `/translations` | EN/KN/HI editing + completion status + reviewed protection |

Existing CMS modules (banners, blogs, FAQs, users/roles, settings, etc.) remain available.

## Design

Green-and-white Uttar Siri admin shell (`#0e782c` primary). Reuses shared `PageHeader`, `Modal`, `FormField`, `ImageUploadField`, tables and pagination.

## Notes

- No hardcoded catalogue data — all commerce screens call backend APIs.
- Manually reviewed translations are marked via `__i18n_reviewed` in `search_aliases` and are not overwritten by bulk import.
- Orders / revenue / vendors cards remain `0` until those backend modules exist.
