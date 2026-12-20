# Complete [![Tests](https://github.com/firstandthird/complete/actions/workflows/test.yml/badge.svg)](https://github.com/firstandthird/complete/actions/workflows/test.yml) ![npm](https://img.shields.io/npm/v/@firstandthird/complete.svg)

Super simple autocomplete library for domodule

## Installation

```sh
npm install @firstandthird/complete
```

## Usage

```js
import '@firstandthird/complete';
// or
import Complete from '@firstandthird/complete';
```

## Example HTML

```html
<div data-module="Complete" data-module-endpoint="/api/autocomplete?q=${term}">
  <input type="text" data-name="input" data-action="search" data-action-type="input" placeholder="Search for something">
  <div data-name="resultsContainer"></div>
</div>
```

Autocomplete endpoints are requested with native Fetch and must return a JSON array
of strings or `{ value, name }` objects. Network errors, unsuccessful HTTP responses,
and invalid JSON leave existing results unchanged. Browsers must support Fetch
(or the host application must supply a polyfill).

## Development

Use Node 22.12+ (Node 24 is recommended and pinned in `.node-version`).
The maintained browser target is modern, ES-module-capable browsers; PhantomJS
and Internet Explorer are no longer test targets.

```sh
npm ci --include=dev
npx playwright install --with-deps chromium
npm run dev
```

The Vite playground opens at `/example/` and uses the static JSON fixture in
`test/fixtures/`. Run `npm run lint`, `npm test` (headless Chromium), and
`npm run build` before submitting changes. `npm run test:watch` runs Vitest in
watch mode. GitHub Actions runs these checks on Node 22 and 24.

## Distribution

`npm run build` creates bundled ES modules (`dist/complete.js`), CommonJS
(`dist/complete.cjs`), and a standalone browser script
(`dist/complete.bundle.js`, global `Complete`). The `module` entry keeps its
existing path; `main` now points to actual CommonJS rather than ES-module source.
The source `index.js` and `styles.css` remain available as package subpaths.
ES and CommonJS builds share runtime dependencies with the host application;
only the standalone script bundles them. CommonJS is intended for browser
bundlers, not server-side Node execution (the runtime requires a DOM). CSS is not injected: include
`@firstandthird/complete/styles.css` separately when needed.

Publishing runs lint, browser tests, and a fresh build. For a local tarball,
run `npm run build` before `npm pack`.
