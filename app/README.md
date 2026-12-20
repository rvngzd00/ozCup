# ÖZ-CUP · storefront and owner guide

The public routes are /az, /ru and /en. Menu, story and location are anchored sections of each localized server-rendered page. The root honors a saved language cookie and defaults to Azerbaijani.

## Vercel storefront demo

For a one-off client preview, upload the prepared `ozcup-demo.zip` or the contents of `app/dist-demo/` to [Vercel Drop](https://vercel.com/drop). Sign in to retain the deployment. Share the resulting site URL. A link can be forwarded, so only use approved sample content.

For builds from Git, keep the Vercel Root Directory set to `app` or `./`. Each directory has a `vercel.json` with commands and output paths relative to that directory. Leave dashboard overrides off. Both builds serve only `app/dist-demo`. No keys or database are required. The demo reads the sample catalog from `server/seed.js` at build time. It includes the three localized pages, menu, finder and local basket. It omits the admin panel, local edits, API, uploads and live ordering. Search indexing stays disabled.

To rebuild and check the demo locally, run these commands from `app` after installing dependencies.

```sh
npm run build:demo
npm run preview:demo
```

Open [the static demo](http://127.0.0.1:4174/). In another terminal in `app`, run `npm run test:demo`. To regenerate the archive on macOS, run `(cd dist-demo && zip -q -FS -r -X ../../ozcup-demo.zip . -x '*.DS_Store')`.

## Local review

Use Node 22.19 or later with node:sqlite, npm and an installed Chrome for the browser checks. Run these commands from app.

```sh
npm ci
npm run dev
```

Open [the development site](http://127.0.0.1:5173/az) or [owner panel](http://127.0.0.1:5173/admin). For the built version run `npm run build` then `npm run preview` and open [the preview](http://127.0.0.1:4173/az). The Node server is required for SSR, dynamic SEO, authentication, uploads and catalog persistence. Serving dist alone will not work.

With both Supabase variables empty, the app binds to loopback only. The ID is **admin**. Open the generated file `.local/password` locally for the password. A fresh copy creates its own password. Keep this file private. The demo uses SQLite at `.local/demo.sqlite` and WebP files in `.local/images`. Both servers share these locally. Restarting clears login sessions and keeps saved content. Local changes do not migrate to Supabase automatically. Only use the loopback mode on a trusted device.

## Daily edits

1. Open /admin. Use the top language selector for the panel and the AZ, RU and EN buttons inside an editor for content.
2. Select a product to update prices. Tick each offered size and enter its AZN price. Blank means unpriced. Prices are stored as integer qəpik. A zero is an explicit zero price. Use the availability checkbox for stock and the menu checkbox to hide an item. Arrows change menu and featured order.
3. New products start hidden. For new products supply names in all three languages and replace the initial sample photo. Enter descriptions, ingredients and calories only when confirmed. Upload an optional stage photograph for featured drinks. A square product photo works best in the menu. The built-in stage images have dedicated mobile crops. Replace a built-in stage photo separately when changing the product. Custom uploads use a contained frame.
4. Save changes at the bottom. Wait for the saved status. A revision conflict protects newer changes from being overwritten. Copy unsaved edits before reloading. Login sessions last up to an hour.
5. Under Content, edit all three headline lines, story, address, hours and SEO in each language. Upload up to four approved interior photographs. Enter telephone, international WhatsApp digits without punctuation, profile links and optional manual Instagram posts under Contact and social. HTTPS links are required for external images and posts.
6. Pictures upload immediately. The site uses the new image after saving. Remove references and save before permanently deleting an unused upload in Media. Files must be JPEG, WebP, PNG or AVIF, up to 8 MiB and 24 megapixels. The server decodes, orients, resizes and re-encodes them as WebP. Stored images are public even if their product is hidden. Never upload confidential material.
7. Review all languages in a separate tab. Replace or remove every sample entry and confirm the brand copy and media. Clear Sample menu only when approved. A configured WhatsApp number and all selected prices are required to send. The cart checks current prices before opening WhatsApp. Customers review the message and send it themselves. No payment or order acceptance happens on this site.

8. In Categories, edit all three language fields. Use arrows to reorder. A new group appears on the public menu when it contains a visible product. Move products to another group before removing a category. Missing information is listed on product rows. Every visible size requires a price before leaving preview.

## Supabase setup

Use an isolated Supabase project. Review [Auth](https://supabase.com/docs/guides/auth) and [Storage policies](https://supabase.com/docs/guides/storage/security/access-control).

1. Run [the migration](supabase/migrations/202612200001_catalog.sql) once in the SQL editor, then [the seed](supabase/seed.sql). The seed inserts one JSONB catalog with an optimistic revision. It leaves existing data intact. The RPC storefront exposes public site settings and enabled products. RLS protects direct reads and updates. Only the owner role can manage objects in oz-media.
2. Disable public registration. Create and confirm the owner email through Supabase Auth. Copy its actual UUID. In the project's private SQL editor set the app metadata using the following statement with the placeholder replaced. Verify that exactly the intended account was updated. Sign in again to issue a fresh token.

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"oz_admin":true}'::jsonb
where id = '<owner-auth-uuid>'::uuid
returning id;
```

3. Copy .env.example to .env on the server. Set SUPABASE_URL to the project HTTPS origin without a trailing slash and SUPABASE_PUBLISHABLE_KEY to its publishable key. Set SITE_URL to the final HTTPS origin. No service-role key is needed. Never put secrets in VITE_ variables. Use a single Node process behind an HTTPS reverse proxy. Set PORT if needed and HOST only for a trusted private network. The production process uses a Secure, HttpOnly, SameSite=Strict cookie and holds access tokens in memory. Restarting requires reauthentication. Use edge rate limits when proxying multiple visitors. For horizontal scaling replace in-memory sessions, throttling and feed cache with shared storage.
4. Build and start with the commands above. Keep PUBLISH=false during review. Verify anonymous denial of admin APIs, owner login, CRUD, photo upload and deletion, restart persistence and logout against the real project. Revoke admin rights by clearing the app metadata flag, revoking the user's sessions and restarting the server. Existing access tokens may stay valid until expiry.
5. Confirm the verified directions link and WhatsApp destination on a real phone. Check localized canonical links, /robots.txt and /sitemap.xml. With owner consent clear Sample menu and set PUBLISH=true, then restart. Local demo and development remain noindex. No public deployment has been made.

## Instagram

Use [Instagram API with Instagram Login](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/). Configure the Meta app for the owner's professional Instagram account, authorize instagram_business_basic and obtain the appropriate access level or app review for accounts outside the app roles. Complete the authorization exchange securely through Meta to obtain a long-lived Instagram user token and the corresponding Instagram user ID.

Set IG_USER_ID, IG_TOKEN and IG_VERSION (the supported version shown for that app, including the leading v) in the server environment and restart. Rotate or refresh the token through Meta before expiry and update the secret on the host. This app consumes supplied credentials and does not run OAuth enrollment or renew tokens. The server requests up to four media items from graph.instagram.com using the bearer token. A background request starts on a page visit. The first request may show manual posts. Successful responses cache for 15 minutes. A failure retries after one minute and stale data expires one hour beyond the refresh time. Monitor server warnings. With no valid feed, manual posts appear. With no posts, the gallery stays hidden and any configured profile link remains.

## Checks

- `npm test` runs validation, localization, order math and mocked Meta tests.
- `npm run build` builds the client, server renderer and Brotli assets.
- `npm run test:e2e` launches a separate temporary database on port 4891, exercises Chrome and writes screenshots and browser.json under ../qa/final. No real messages are sent.
- `sh scripts/sql-check.sh` uses initdb, pg_ctl and psql to test the schema on an isolated local socket with simulated Supabase roles and storage tables.
- `npm run test:regression` checks the default preview on 4173 in Chrome and Playwright WebKit. Set WITH_FIREFOX=1 to include Firefox when a working Playwright profile is available.
- `npm run audit:lab` measures three cold mobile simulations against the running production preview on port 4173.
