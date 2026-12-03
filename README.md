# BrandSheet — free one-page brand kit builder

By Black Titanium Studios. 100% static (HTML/CSS/vanilla JS modules). No backend, no build step, no tracking.

- `index.html` – landing page with a live example sheet (fictional bakery)
- `build.html` – 6-step builder (Basics, Logo, Colors, Type, Voice, Export) with live preview
- `sheet.html#<data>` – read-only shared sheet (kit is LZ-compressed into the URL hash)
- `js/color.js` – WCAG 2.1 contrast math, HSL conversion, harmonies, auto-fix
- `vendor/` – lz-string 1.5.0, html-to-image 1.11.11 (vendored, MIT)
- UI type is Cormorant Garamond (headings) and Karla (body), loaded from Google Fonts. The site chrome uses the Black Titanium palette (Obsidian `#0B0B0C`, Graphite `#151517`, Steel `#2A2A2E`, Titanium `#C8CAD2`, Platinum `#F3EFE6`, Gold `#C9A45C`). Font pairings chosen inside a kit are unchanged.

Run locally: `python3 -m http.server 8080` then open http://localhost:8080
Unit tests: `node --test tests/color.test.mjs`

Deploy: push this folder to a GitHub repo and enable Pages (root). `.nojekyll` is included.
After deploy, change the `og:image` / `twitter:image` meta tags to the absolute URL of `assets/og-image.png`.
