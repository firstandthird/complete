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

## Response format

Your endpoint should return a JSON array. Use strings when the label and selected
value are the same:

```json
["Apple", "Banana", "Cherry"]
```

To show a different label, return objects with `name` and `value` strings. `name`
is displayed in the results and search input; `value` is stored in the optional
hidden input (`data-name="value"`) when a result is selected.

```json
[
  { "name": "Apple", "value": "apple" },
  { "name": "Banana", "value": "banana" }
]
```

## Development

```sh
npm ci --include=dev
npx playwright install --with-deps chromium
npm run dev
```

Open `/example/` to try the autocomplete.

```sh
npm run lint
npm test
npm run build
```

Use `npm run test:watch` to rerun tests as you make changes.
