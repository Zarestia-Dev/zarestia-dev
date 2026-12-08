# Zarestia

The website for Zarestia, an independent open-source organization. The site uses
Angular standalone components, SCSS, and translations for English, Turkish,
Simplified Chinese, and Japanese.

## Development

```sh
npm ci
npm start       # http://localhost:4200/
npm run lint
npm run build   # dist/zarestia/browser, with a /zarestia/ base URL
```

The public pages are Home, Projects, About, Maintainer, and Support. A deployment
should return the app's `index.html` for page routes under its base URL, such as
`/zarestia/projects`. Existing language and theme preferences are stored locally.

## Tests and CI

```sh
npx playwright install chromium firefox webkit
npm test                          # Translation checks and all browser tests
npm run test:e2e -- --project=chromium
npx playwright show-report
```

The browser suite launches the optimized site under `/zarestia/` on port 4270.
It uses local GitHub fixtures for pagination, API fallback, and offline
scenarios. The tests also cover project filters, all four languages, mobile
navigation, accessibility checks, and reduced-motion behavior.

GitHub Actions runs on pull requests, pushes to `main`, and manual dispatch.
It uses the Node version from `.nvmrc`, checks the production build, and runs
Chromium, Firefox, and WebKit separately. Failed browser jobs upload an HTML
report and diagnostic traces.

## Adding a language

Add a JSON dictionary in `src/app/translations` with the same keys and
placeholders as `en.json`, then register its BCP 47 tag, native name, short label,
and reading direction in `translation.service.ts`. The header lists registered
languages automatically. The site checks the browser’s language preferences on
the first visit and uses English when none of those languages are supported.

## Project index

`GithubService` refreshes the organization’s public repositories through the
configured GitHub proxy, with the public GitHub REST API as a fallback. Repository
listing, profile lookup, language statistics, and featured projects use numeric
GitHub IDs so renames preserve their identity. The
index opens with original, non-archived projects. The search, category,
language, status, and sort controls update the URL so filtered views can be
shared. New repositories appear under “Other” until assigned a category in
`project-card.ts`.

The last successful repository response is cached locally. On a first visit
the index uses the versioned repository snapshot until the live query returns.
The Maintainer page fetches the GitHub profile and the language breakdown for
the selected projects independently.

## Assets

The palette samples hair white, kimono lavender, belt charcoal, hair and belt
greens, and iris gold from the original character icon in Git history
(`d3dc627:public/logo.png`).

The Home page draws its wind ribbon with the browser's Canvas 2D API. The
ribbon animates while visible and respects the system's reduced-motion setting.
The wide background caps the canvas backing resolution at one pixel per CSS pixel.
Typefaces and icon fonts are served from `public/fonts`, alongside their licenses.
The HTML preloads the initial Latin fonts. Text keeps a system fallback for the
current page when a web font arrives late, avoiding a visible font swap.
