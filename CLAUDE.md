# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Personal portfolio site for Sebastián Dinator, deployed to [sebadinator.com](https://sebadinator.com) via GitHub Pages. It's a single-page Jekyll site — no blog posts, no collections — just a bilingual (ES/EN) portfolio with tabbed views.

## Local development

```bash
bundle install          # install dependencies (Jekyll 4, pinned in Gemfile.lock)
bundle exec jekyll serve --livereload   # serve at http://localhost:4000
bundle exec jekyll build                # build to _site/
```

Deployment is automatic: push to `main` triggers the GitHub Actions workflow (`.github/workflows/github-pages.yml`), which builds with Jekyll and publishes the artifact with `actions/deploy-pages` (Pages source: GitHub Actions, no `gh-pages` branch). The workflow is read-only by default; only the deploy job gets `pages: write` + `id-token: write`. Actions are pinned by commit SHA and Dependabot updates them (`.github/dependabot.yml`). Files that shouldn't be served (`CLAUDE.md`, `LICENSE`, …) go in `exclude` in `_config.yml`; defining `exclude` replaces Jekyll's defaults, so keep `vendor/` there (CI installs gems into it).

## Architecture

**Tabbed views** — `index.html` holds six views (`<section class="view">`): `inicio`, `syncdisp`, `experiencia`, `proyectos`, `sobre-mi`, `contacto`. The URL hash picks the view: `assets/js/init.js` (loaded in the head) sets `data-view` on `<html>` before paint (with aliases for old anchors like `#habilidades`), CSS shows only that view, and `assets/js/main.js` switches on `hashchange` using the View Transitions API (Back works; reduced motion skips the transition). Sub-anchors (`#habilidades`, `#reconocimientos`) open their view and scroll to the block. Without JS every view is shown stacked. `navbar.html` is the sticky tab bar with a sliding indicator.

**View photo** — most views are two columns: text on the left and a sticky photo on the right (`.view-pic`, `view-transition-name: foto`, so it crossfades between views). Photos are declared once in `_data/fotos.yml` (bilingual alt and caption; `ui: true` for interface screenshots shown whole on a dark field) and rendered by `_includes/figure.html`; a photo's framing (`object-position`) lives in `style.css` as `.pic img[data-foto="<id>"]`, since the CSP forbids `style` attributes. Inside a view, a text block points at its photo with `data-stage-for="<id>"` and the photo switches as you scroll. Below 1000px the photo column is hidden and each block shows its own inline copy (`class="pic-inline"`). `experiencia` is full width with no photo.

**Bilingual system** — Language (ES/EN) is a class on `<html>` persisted in `localStorage` (`idiomaSeleccionado`). Text is written twice as `.es` / `.en` spans; alt text and aria-labels use `data-alt-es/en` and `data-label-es/en`, swapped by `main.js`.

**Contact card** — the day picker in `contact.html` (`.sd`, marked `data-ui`) copies SyncDisp's light theme on purpose (a white card on the dark page): its colour tokens, Bricolage Grotesque, 6–8px radii, borders and logo, with "Powered by SyncDisp". It shows two weeks of weekdays, cycles off → can → maybe, and builds a `mailto:` — nothing is stored. Keep it in sync with SyncDisp's look rather than with the rest of the site.

**Key files:**
- `_layouts/default.html` — head, `init.js` (language and view before paint), footer. Fonts: Schibsted Grotesk for the site and Bricolage Grotesque for the SyncDisp card, self-hosted and declared at the top of `style.css`
- `_includes/` — one file per view (`hero.html` is Inicio; `about.html` + `skills.html` + `recognition.html` form Sobre mí), plus `navbar.html` and `figure.html`
- `style.css` — all styles; tokens on `:root` (night `--bg #0a0d14`, cornflower `--accent #5a9bfc`), pill buttons, no shadows or gradients
- `assets/js/main.js` — views and tab indicator, language, photo switching, staggered reveals (`data-reveal`, hidden only under `html.js` and without reduced motion), demo videos, the contact picker, and the Konami easter egg
- `assets/img/` — `perfil-escenario.jpg`, `syncdisp-*.jpg` (real screenshots of a sample event), `mini-*.jpg` (Inicio thumbnails), `tenfold-mapa.png` (playable-example screenshot from the tenfold repo), `hackingctf-2024.jpg`, `campus-uai-vina.jpg` (Wikimedia Commons, CC BY-SA 4.0 — keep the credit in the footer); `assets/video/syncdisp-demo.mp4`

## Constraints

- **CSP in production:** Cloudflare (in front of GitHub Pages) adds `Content-Security-Policy: default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; connect-src 'self' https://cloudflareinsights.com; style-src 'self'; img-src 'self' data:; font-src 'self'; media-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests; require-trusted-types-for 'script'; trusted-types default` (Transform Rule "Add Security Headers", together with HSTS, COOP, CORP, Referrer-Policy and the rest, and it removes GitHub's `Access-Control-Allow-Origin: *`; the Cloudflare origins are only for the Web Analytics beacon). Don't allow general-purpose CDNs (jsDelivr, unpkg…) in `script-src`: they serve any package and void the CSP. Bot Fight Mode / JavaScript Detections stays off because it injects an inline script the CSP blocks. Email Obfuscation stays **on** (against address harvesting): its decoder is served from `/cdn-cgi/` (same origin) and uses `innerHTML`, so `init.js` creates a Trusted Types `default` policy that only accepts the decoder's exact `<a href="…"></a>` string and rejects everything else. Because of the obfuscation, never write the email address in plain text outside HTML (`main.js` reads it from the contact link, `security.txt` points to `#contacto`). No inline `<script>` (the pre-paint script is `assets/js/init.js`, loaded without `defer`), and fonts, images and media must come from the site itself (fonts are self-hosted in `assets/fonts/`). No `style="…"` attributes, in HTML or in markup built by JS: use classes in `style.css` (setting styles through CSSOM, `el.style.setProperty`/`el.classList`, is fine). Trusted Types are enforced and the only policy is that narrow `default` one, so `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval` and friends throw: build DOM with `createElement`/`textContent` or clone a `<template>` (the day badges in `contact.html`). `jekyll serve` doesn't send this header, so test CSP-sensitive changes against the built `_site` with that header.

- **Photos:** strip metadata before committing (`exiftool -all= -tagsfromfile @ -icc_profile foto.jpg` or export without location): the repo is public and git history keeps every version. An early `perfil.jpg` shipped with GPS EXIF.
- The site is built by the Actions workflow with Jekyll 4 from `Gemfile.lock` (not the `github-pages` gem), so the github-pages plugin whitelist doesn't apply; still, keep plugins to a minimum.
- `.well-known/security.txt` is published through `include: [.well-known]` in `_config.yml` (Jekyll skips dot-folders) and `include-hidden-files: true` on `upload-pages-artifact` (its tar drops dot-paths otherwise). Renew its `Expires` before it lapses (at most a year ahead).
- DNS: CAA records limit certificate issuance. `letsencrypt.org` (issue + issuewild) and an `iodef` are set by hand — Let's Encrypt also signs GitHub Pages' origin certificate, which SSL "Full (strict)" validates; Cloudflare adds its own Universal SSL CAs automatically (they don't show in the dashboard). If you move off Cloudflare or GitHub Pages, review them.
- No SCSS pipeline — use plain CSS in `style.css`.
- No JS dependencies; `main.js` is plain browser JS.
- Cache-busting is manual: `?v=` query params on CSS/JS references in `_layouts/default.html`. Bump these when changing assets.
- A new view needs its id in three places: the `vistas` list in `assets/js/init.js`, `VISTAS` in `main.js`, and the `html.js[data-view=…]` selector list in `style.css`.
- Don't set `font-variant-numeric: tabular-nums` globally: in Schibsted Grotesk it also spaces out punctuation. Use it only on dates and numbers.
