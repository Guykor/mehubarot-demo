
## Goal

Get automated coverage in place for the fixes shipped since the last publish (WhatsApp button, social link resolver, profile routing, sensitive-field RLS, canonical tags), fix any failures the tests uncover, and give you a manual validation kit you can use before every publish.

The project currently has **no test setup at all** (no `vitest.config.ts`, no `src/test/`, no test scripts in `package.json`). So step one is bootstrapping the test infrastructure. After that I loop on `vitest run` until green.

---

## Step 1 — Bootstrap the test infrastructure

- Add dev deps: `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `jsdom`.
- Create `vitest.config.ts` (jsdom, globals, alias `@` → `src`).
- Create `src/test/setup.ts` with `@testing-library/jest-dom` + `matchMedia` shim + `navigator.clipboard` shim.
- Add `"vitest/globals"` to `tsconfig.app.json` `types`.
- Add `"test": "vitest run"` script.

## Step 2 — Unit tests for pure logic

Targets (all pure functions, cheap and high value):

1. `src/lib/whatsapp.ts` — phone normalization
   - `0525743488` → `972525743488`
   - `+972-52-574-3488` → `972525743488`
   - `972 52 574 3488` → `972525743488`
   - empty / letters / too-short → null or safe default
   - Message encoding: no double-encoding, no stray `�`.

2. `src/lib/socialLinks.ts` — resolver
   - `@handle` → Instagram URL + handle
   - `instagram.com/foo` → https URL
   - full `https://linkedin.com/in/foo` → LinkedIn platform
   - `javascript:alert(1)` → null
   - Unknown domain → generic web platform.

## Step 3 — Component tests

3. `WhatsAppButton`
   - Renders WhatsApp SVG (not `MessageCircle`).
   - Anchor `href` starts with `https://wa.me/972…?text=`.
   - `target="_blank"`, `rel="noopener noreferrer"` present.
   - Copy button writes phone/link to clipboard (mocked) and triggers toast.

4. `ProfileCard`
   - Given mixed social inputs, renders one icon per valid entry.
   - `javascript:` input is not rendered as a link.
   - Long URL doesn't overflow (assert truncation class present).

## Step 4 — Route/dialog smoke test

5. Profile deep-link route
   - Render `<App>` with `MemoryRouter` at `/profile/<uuid>` and assert the profile dialog/route mounts (mock the Supabase client to return a fixed profile).

## Step 5 — Run and fix loop

- Run `bunx vitest run`.
- For each failure: read the assertion, patch code or test, re-run.
- Repeat until 0 failing tests, then run `tsgo` to confirm no type regressions.

## Step 6 — Deliver a validation kit

After the suite is green I'll produce:

- **`/mnt/documents/validation-kit.md`** — a printable manual QA checklist grouped by feature (WhatsApp, social links, profile deep-link, RLS sensitive fields, canonical tags), each item with exact steps, expected result, and pass/fail box.
- **`scripts/qa/smoke.mjs`** — a Playwright script you can run locally (`node scripts/qa/smoke.mjs`) that:
  - Opens the published URL,
  - Visits home / network / analytics,
  - Asserts canonical tags,
  - Opens one profile and asserts the WhatsApp anchor `href` + `target` + `rel`,
  - Prints a colored pass/fail summary and exits non-zero on failure.
- **`scripts/qa/rls-check.mjs`** — a small script that uses two Supabase anon sessions (user A and user B, credentials via env vars) and asserts B cannot read A's `email`/`phone` when they're not connected. Prints pass/fail.
- Wire both scripts into `package.json` as `qa:smoke` and `qa:rls`.

## Out of scope

- No changes to product behavior. If a test reveals a real bug I'll fix the smallest thing needed to make the assertion pass and note it in the final summary.
- No CI setup — scripts run locally / on demand.
- Edge-function Deno tests — none of the recent fixes touched edge functions.

## Technical notes

- Tests run via `bunx vitest run` inside the sandbox (fast, no watch mode).
- Supabase client is mocked at the module boundary (`vi.mock('@/integrations/supabase/client')`) so no network is required for unit/component tests.
- Playwright smoke uses the already-installed Chromium in the sandbox; targets the **published** URL, not the editor preview iframe (external link tests won't work in the iframe by design).
- RLS check needs two real test accounts; I'll ask you for their credentials (or create them via a seed edge function) before running that script — until then it will exit with a clear "credentials missing" message.

## Expected deliverables when done

1. Green `bunx vitest run` with the suites above.
2. `/mnt/documents/validation-kit.md` — manual checklist.
3. `scripts/qa/smoke.mjs` + `scripts/qa/rls-check.mjs` — automated validation you can rerun anytime.
4. Short summary of any bugs the tests caught and how they were fixed.
