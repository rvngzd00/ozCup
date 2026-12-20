# ÖZ-CUP project instructions

Work in this copy. The app directory contains the active React/Vite storefront and Node server. Preserve the supplied logo.jpg and do not import business data, credentials or branding from archived projects. Keep app/.local, environment variables, private uploads and browser profiles out of version control.

Use Node 22.19+ and run npm scripts from app. Start development with `npm run dev`. For a built preview run `npm run build` then `npm run preview`. Restart the Node process after rebuilding server modules. Serve through Node for localized HTML, login, APIs and persistence.

- Before changing menu schema, check server/seed.js, server/validate.js, src/catalog.js, Admin.jsx, SQLite compatibility and supabase/seed.sql. Language order is AZ, RU, EN. Store money in integer qəpik.
- Keep sample content labeled, non-indexable and closed for WhatsApp checkout. Confirm owner permissions and data before publication. Keep the hero, product and cart state linked to product IDs.
- Check npm test, npm run test:e2e and sh scripts/sql-check.sh. With the built preview on port 4173 run npm run test:regression and npm run audit:lab against the default sample menu. The E2E suite manages its own disposable SQLite database on 4891. Never point it at customer data.
- Review actual screenshots, especially the 320px Russian labels, 768px stage, desktop photo crops and product close target. Record outstanding external checks in qa/PRODUCTION_READINESS.md.
