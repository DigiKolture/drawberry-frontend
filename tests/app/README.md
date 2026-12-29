# App tests

The real Drawberry frontend in Chromium, with the backend faked at the network. Nothing
real runs behind it: no backend, database or AI.

```bash
npm run test:app
```

It starts its own dev server on port 8095 (`APP_TEST_PORT` to change it) with fake env
vars, and never reuses one already running there (that one would point at the real
API). The golden Compile tests (`npm run test:golden`) are a separate config and never
start a dev server.

## Writing one

Import `test` and `expect` from `./support/test`, not from `@playwright/test`. Each test
gets a signed-in user and a `backend` fake:

```ts
import { test, expect } from "./support/test";
import { fakeProject, section } from "./support/data";

test("shows the project's Sections", async ({ page, backend }) => {
  const project = fakeProject({ sections: [section("Header 2")] });
  backend.project(project); // everything the editor loads on open

  await page.goto(`/projects/canvas/${project.id}`);

  await expect(page.locator('[id^="workspace-component-item-"]')).toHaveCount(1);
});
```

### Faking the backend

Paths are relative to `/api/v1` and take `:params`. A later handler beats an earlier
one, so a test can override `backend.project()`'s defaults.

- `backend.ok("PUT", "/projects/:id", data)` answers with `{ error: false, data }`.
- `backend.fail("POST", "/projects/:id/turns", 409, "Busy")` answers with an error.
- `backend.on("GET", "/x", (req) => ({ status, json }))` for anything else.
- `backend.onExternal((url) => ..., { body })` for requests outside the API.
- `backend.requests("PUT", "/projects/:id")` lists what the app sent (body, params,
  query, headers), to check the requests the app makes.

### Streams

`backend.stream(method, path, events)` replays Server-Sent Events (`{ event, data }`,
with `data` sent as JSON) and ends. To hold a stream mid-way (a Turn still running),
pass `{ keepOpen: true }` and drive the returned handle with `send(event)` and
`close()`.

### Rules

- One `backend.stream()` per Turn: a later request on the same handler replays the
  events already sent.
- Any request nothing fakes is blocked and fails the test, with the list of what went
  unanswered. Fake it, don't loosen the check.
- `test.use({ signedIn: false })` for signed-out pages; `test.use({ user: fakeUser({...}) })`
  to change who's signed in.
- Fake data lives in `support/data.ts`. Sections come from the stock Component items in
  `tests/golden/fixtures/stock-components.json`.
- Check what the user sees and the requests the app sends, one test per behaviour.
