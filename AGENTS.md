# ShopLedger

## Stack

- Node.js with CommonJS, Express 4, and body-parser for JSON requests.
- Plain HTML, CSS, and browser JavaScript in `public/`, served by `server.js`.
- File-backed JSON storage in `data/db.json`; shop, GST, and coupon settings in `config.js`.

## Module map

- `routes/products.js` lists catalog products and active coupons.
- `routes/orders.js` lists, retrieves, creates, and cancels orders.
- `routes/customers.js` lists Khata accounts and records settlements.
- `routes/reports.js` serves dashboard and GST reconciliation reports, pricing previews, and admin export.
- `lib/coupons.js` normalizes and validates coupon codes and calculates discounts.
- `lib/dates.js` provides date keys and fiscal-year helpers.
- `lib/inventory.js` looks up products, checks sellable stock, and updates and summarizes inventory.
- `lib/invoice.js` calculates invoice figures and renders printable HTML.
- `lib/ledger.js` looks up customers and handles Khata charges, reversals, and settlements.
- `lib/orders.js` creates, retrieves, filters, and cancels order records.
- `lib/pricing.js` calculates checkout totals, allocating coupon discounts before line GST.
- `lib/reports.js` builds dashboard metrics and reconciles invoice figures with stored orders.
- `lib/store.js` reads and writes the JSON database and maintains its audit log.
- `lib/tax.js` resolves GST rates and splits GST into CGST and SGST.

## Commands

- Use Git Bash as the default terminal for development commands.
- Start the app from the repo root with `node server.js` or `npm start`.
- Run tests from the repo root with `node --test`. The `npm test` script is a placeholder.

## Rules

1. Write characterization tests before changing behaviour.
2. Change only the modules named in the ticket.
3. Tests must never read or write `data/db.json`. Use in-memory data.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket

The printable invoice total and GST breakdown do not match what the customer was billed. Checkout calculates GST on discounted lines using HSN rates. The invoice recalculates GST on gross lines using a saved rate or the configured fallback.

Allowed files are `lib/invoice.js` and, only if truly needed, `lib/tax.js`.
