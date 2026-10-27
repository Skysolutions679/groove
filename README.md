# Otara Shows & Groove

An offline-capable, browser-local music and video library delivered as a static web app.

## Run locally

Serve this directory over HTTP(S); opening the HTML file directly disables service-worker installation. For example, use any static file server and open `/`.

## Offline behavior

The service worker caches the application shell, styles, app code, logo, and hero poster and returns the last cached app page while offline. The decorative video is loaded lazily from a public MDN sample and is skipped when reduced motion or data saver is enabled. Replace the video and poster URLs together in the `HERO_MEDIA` constant in `js/app.js`.

## Deploy to Cloudflare Pages

No bundler or npm dependencies are required. With Node.js installed:

```sh
npx wrangler login
npx wrangler pages project create groove
npx wrangler pages deploy . --project-name groove
```

`wrangler.toml` sets the Pages output directory to the project root. This is a static site, so there is no separate build step; Pages serves `index.html` at `/`. In the Cloudflare Pages project build settings, leave the build command empty and set the output directory to `.`. If a custom deploy command is configured, it must be `npx wrangler pages deploy . --project-name groove`, not `npx wrangler deploy`; alternatively, remove the custom deploy command and let Pages publish the configured output directory. `_headers` sets security headers and revalidation/cache policy. Verify the deployed `https://groove.pages.dev/`, `/robots.txt`, and `/sitemap.xml`, then configure a custom domain and update canonical/OG URLs in `index.html`, `robots.txt`, and `sitemap.xml` if needed. The policy retains inline script/style allowances because the app uses inline event handlers and style attributes.

`npm run build` is not applicable: this is a static app with no package manifest, compiler, or dependency graph. Validate by serving over HTTP(S), testing offline reload after the first successful visit, and checking desktop/mobile browsers.

## Product scope and limitations

This is a static, single-device media library, not a multi-user service. It has no server-side account, inventory module, authentication/RBAC, remote sync, analytics, or server backup. The sample background video is externally hosted; the app remains usable without it. The canonical hostname currently targets `groove.pages.dev`; update it if a custom domain is configured.

## Brand contact

Otara SkyPro · [skypro1@atomicmail.io](mailto:skypro1@atomicmail.io) · +254705995775
