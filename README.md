# Luca — Afro-Latin Speakeasy · Accra

A hospitality website for Luca, an Afro-Latin speakeasy, lounge and kitchen in Accra. The experience pairs restaurant storytelling and venue photography with a responsive dish gallery, brand styling and motion-led interactions.

**Source repository:** [Webara-Studio/Luca-pro](https://github.com/Webara-Studio/Luca-pro).

## Run locally

```bash
npm ci
npm run dev
# Open http://localhost:5173
```

The development server is provided by `sirv` and serves the project from its root directory.

## Project structure

| Path | Purpose |
|---|---|
| `index.html` | Main Luca landing page and page metadata |
| `assets/luca-media/` | Venue, food, drinks and atmosphere photography |
| `assets/luca-dishes/` | Dish-gallery images and gallery manifest |
| `assets/luca-menus/` | User-supplied food and drinks menu PDFs, preserved unchanged |
| `css/luca-brand-theme.css` | Luca brand colours and visual theme |
| `css/luca-dish-gallery.css` | Responsive dish-gallery styling |
| `css/luca-site-fix.css` | Responsive layout and interaction refinements |
| `js/luca-dish-gallery.js` | Dish-gallery behaviour |
| `js/luca-site-fix.js` | Luca page enhancements and fixes |
| `tests/` | Node.js tests for Luca-specific page behaviour |
| `rive/`, `gl/`, `css/`, `js/` | Animation, rendering and supporting site assets |

Some supporting fonts, images and runtime resources are served from their configured public CDNs. The site also uses local assets; check the browser network panel when diagnosing a missing image or animation.

## Legacy runtime boundary

The page retains selected Webflow-exported runtime files and selectors because the interactive layout still depends on them. The audit, retained dependencies, removed inactive files and remaining inherited identifiers are recorded in [`docs/legacy-runtime-inventory.md`](docs/legacy-runtime-inventory.md). The legacy Vercel hostname is kept as an inbound redirect only; it is not a customer-facing outbound link.

## Checks

Run the Luca-specific regression suite with:

```bash
npm test
```

This invokes `node --test tests/*.test.mjs`.

## Deployment

The site is hosted on Vercel. Production deployments are managed through the project's configured Vercel application.

Canonical public URL: [https://luca-accra-webara1.vercel.app/](https://luca-accra-webara1.vercel.app/) (temporary Vercel alias, pending any owner-approved custom domain). The legacy `lando-noris-neon.vercel.app` hostname redirects to this URL.