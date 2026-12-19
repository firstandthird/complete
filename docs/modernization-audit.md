# Modernization audit

## Changes verified in this migration

- Replaced Scriptkit, PhantomJS, Tape and Travis with Vite, Vitest/Playwright,
  ESLint flat config, and GitHub Actions on Node 22/24.
- Updated domodule 7 to 8.2.1 and domassist to 2.3.2. Browser tests cover
  discovery, actions, required options, selection and keyboard behavior.
- Kept bequest 2.1.0 and tinybounce 1.2.0, their latest published releases.
  No upstream First & Third release is a prerequisite for this migration.
- Escaped listClass before HTML interpolation and guarded selection of empty
  results. Both added regressions fail when their corresponding fix is removed.
- `npm audit --include=dev` reports zero known advisories for the updated tree,
  versus 132 in the original lockfile (33 critical, 65 high, 31 moderate, 3 low).
  The initial production-only audit missed the obsolete development toolchain.
  GitHub reports a different default-branch count (157), reflecting a separate
  advisory source. Package audits do not cover all defects.

## Upstream packaging qualification

Domassist 2.3.2 exposes extensionless ES imports through its `main` entry.
Native Node loading through Domodule fails with ERR_MODULE_NOT_FOUND. Vite
browser bundlers use its working `module` entry. A Domassist packaging update
is needed before claiming native Node CommonJS interoperability; it is not a
prerequisite for this browser-library migration. Complete's CommonJS contract
is tested with shared dependency references and a browser bundler.

## Recommended next work (not implemented)

1. **Request correctness and error contracts.** `fetch()` accepts out-of-order
   responses, so an older request can overwrite a newer search. Track request
   sequence IDs or abort stale requests and test deferred responses. Bequest's
   `request()` calls JSON.parse without a try/catch and passes HTTP error statuses
   to its success callback. Harden that upstream API before depending on reliable
   failure events here, or evaluate native fetch in a separately reviewed change.
   Bequest also mishandles its `(url, callback)` overload by replacing `method`
   with `'GET'` before assigning it to `callback`; Complete does not use this
   overload. Add upstream regression coverage before releasing a correction.
2. **Accessible combobox interaction.** Add a visible/associated input label in
   the example, combobox/listbox/option roles, aria-expanded, aria-controls,
   aria-activedescendant, and Escape dismissal. Test with keyboard and assistive
   technology; avoid presenting the current list as an accessible combobox.
3. **Selection and data normalization.** `selectedTerm` stores an object but
   `search()` compares it with a string, defeating duplicate-search suppression.
   `escape()` silently drops non-string values (including numeric IDs). Define
   supported response shapes and preserve numeric IDs without accepting markup.
   Prefer textContent/createElement over HTML construction in a focused change.
4. **Lifecycle and keyboard modernization.** Complete's anonymous keydown/change
   listeners are not removed by inherited destroy(), and tinybounce exposes no
   cancellation method. Add teardown with stable listener references and cancel
   pending work; use event.key in place of deprecated keyCode, with composition
   event tests and a defined empty/whitespace-search policy.

The new test/build tooling requires a supported Node release and intentionally
removes the historical Node 8/10/12 development matrix. Bundle syntax targets
Vite's modern-browser defaults; agree a browser support policy before release.
