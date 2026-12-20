# ÖZ-CUP

Multilingual coffee shop storefront in Azerbaijani, Russian and English. The sample menu supports product discovery, size selection and a basket stored in the browser.

## Frontend demo

Use Node.js 22.19 or later.

```sh
cd app
npm ci
npm run build:demo
npm run preview:demo
```

Open [the demo](http://127.0.0.1:4174/). Run `npm run test:demo` from a second terminal in `app` with Chrome installed.

Vercel supports either [`app`](app/vercel.json) or [the repository root](vercel.json) as Root Directory. Keep the install, build and output overrides off in the dashboard. Both configurations serve only the static demo in `app/dist-demo`. It uses sample data, requires no credentials and keeps live ordering disabled.

## Full application

The [owner guide](app/README.md) covers the Node server, local admin, catalog storage and production setup. See the [design system](design/DESIGN_SYSTEM.md) and [asset manifest](assets/ASSET_MANIFEST.md) for visual references.
