# Luca legacy-runtime inventory

Audit scope: the Luca landing-page repository on `main`, including page markup, package metadata, CSS/JavaScript entry points, Rive assets, navigation targets and the Vercel redirect. This is a technical inventory, not an independent legal opinion.

## Project-facing identity

- The package is named `luca-accra-site` in `package.json` and the lockfile.
- The README identifies the source repository as `Webara-Studio/Luca-pro` and documents the Luca canonical URL.
- The navigation brand is labelled `Luca home`; former `/on-track`, `/off-track`, `/partnerships` and `/calendar` links now point to the existing Luca sections `#luca-nights` or `#luca-table`.
- The inactive commented bundle/preload examples were removed from the page head.
- The root `LICENSE` is retained. The owner authorised MIT coverage for repository contents; that owner attestation is not a substitute for independent legal advice.

## Preserved active legacy runtime dependencies

These filenames and identifiers remain because the exported page still relies on them. Do not rename or delete them until the relevant Webflow runtime, selectors and assets have been replaced and regression-tested.

- `css/lando-offbrand.shared.b89f36bcb.css` — the active exported stylesheet. It contains layout rules, legacy selectors and inherited CSS background URLs including `ln4-ui-pattern.webp` and `ln4-off-t-hero-img.webp`; the Luca layer overrides or hides selected output but does not yet replace the full stylesheet.
- `js/lando.gold-v3.js` — the active transition, motion and Rive runtime. Its inherited WebGL setup is gated by `data-luca-disable-inherited-gl="true"`; the LN4 logo preload entry and legacy logo canvas mount have been removed. Luca's page-transition and native Luca Rives remain active.
- `js/lando-offbrand.main.js` and `js/lando-offbrand.schunk.js` — active scripts loaded at the end of `index.html` for the exported Webflow site. Their filenames and Webflow-dependent selectors remain until that runtime is replaced.
- Webflow `data-wf-*` IDs, inherited class names and selectors — retained where the active runtime or stylesheet depends on them.

## Removed inactive files

The following files had no active page reference and were removed from the repository:

- `js/lando.offbrand.js`
- `js/lando-by-OFF-BRAND.js`
- `css/lando-offbrand.shared.4f53262f0.css`
- `rive/ln4.riv` — the active logo mount and preload mapping were removed; a full 390px local browser scroll no longer requests it. Luca's page-transition Rive is retained separately.

The legacy Vercel hostname rule in `vercel.json` is intentionally retained as an inbound permanent redirect to Luca's canonical host. It is not a customer-facing outbound link.

## Remaining inherited source references

`index.html` and the active exported stylesheet still contain historical filenames, selectors, inline markup and some remote image/CSS asset URLs. Luca-specific code rewrites or removes identified page mounts and internal destinations; CSS suppresses the footer sponsor reel and legacy image candidates. `js/luca-asset-identity.js` classifies images by asset path/alt text rather than hostname, so Luca assets served through the legacy host are not misidentified. These are source-level remnants, not a claim that the export has been fully rewritten.

The HTML also retains an inherited same-origin Google first-party tag loader. On the verified Vercel production page, that script path returns HTTP 404. It is not a Luca visual asset or racing mark; its analytics/consent behaviour needs owner review before replacing or removing it, so it remains explicitly unverified rather than silently changed.

The 390px local browser Performance resource list, collected after scrolling through the full page, contained the inherited CSS/JS filenames and the Luca Rives `btn-ui`, `luca-coupe`, `luca-nightfall`, `mob-landscape` and `page-transition`. It contained no `ln4.riv`, racing Rive, GLB, Norris helmet/glass texture or `lando__matcap` request. No visible `<img>` with a racing/helmet path or alt remained after scrolling. This evidence is scoped to the exercised local page state and viewport; it is not a guarantee about every possible device, browser cache state or hidden runtime path.

With JavaScript disabled, CSS suppresses matching inherited image candidates and the footer marquee, but the page remains visually sparse. That is a known limitation, not a usable full no-JavaScript experience.

## Attribution and provenance

The repository-level licence and owner-provided clearance are preserved. The inherited Webflow export and legacy dependency boundary are documented here so future maintainers can distinguish working technical dependencies from customer-facing Luca identity. This owner attestation is not independent legal advice. Do not remove attribution or provenance disclosures as part of a filename cleanup.

## Local verification and release boundary

Local checks completed on 2026-12-28:

- `npm test`: 29 tests passed, 0 failed.
- `node --check` passed for `js/luca-site-fix.js`, `js/luca-navigation-controller.js` and `js/lando.gold-v3.js`; `git diff --check` passed.
- At 320, 390, 768 and 1280 CSS pixels, previous local browser checks found no document-level horizontal overflow. At 320/390px the menu open state, Escape close/focus return and section-link navigation were exercised; menu actions were at least 44px high.
- At 320px and 390px, the corrected source renders a single dark `#17231d` Luca wordmark and a portrait that fills its mobile frame without letterboxing; the 390px visual check found the subject clear and the text overlay unobstructed. The intro cleared and the hero content was visible.
- The full-page 390px scroll found no visible inherited image candidates and no requests for the retired LN4 logo or filtered racing GL/Rive assets. Inherited CSS and JS files still load by design; see the dependency list above.

These local source/render checks are distinct from production evidence. For each release, record the exact pushed commit, Vercel production deployment, canonical alias and live browser/network results separately. Preserve provenance and distinguish any owner/legal review from technical checks.

## Latest local verification

Completed on 2026-12-29 against the current working tree:

- `npm test`: 33 tests passed, 0 failed.
- `node --check js/luca-site-fix.js` and `git diff --check` passed.
- The weekly guide reflects the confirmed 6:00 PM opening and removes the superseded 8:00 PM time.
- The menu CTA reaches the menu-download panel below the sticky header; both supplied PDFs are linked and served as PDF assets.
- The mobile footer heading separates its two phrases at 320px and 390px. At 320, 390, 768 and 1280 CSS pixels, `document.documentElement.scrollWidth` matched the viewport width.
- Reservation and WhatsApp links were checked against the current public Cleo Hospitality Luca page; the prior placeholder WhatsApp number was removed.

These are local verification results. Record the remote source SHA, Vercel production deployment and live browser/network results separately after release.