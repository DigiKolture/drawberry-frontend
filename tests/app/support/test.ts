import { test as base, expect } from "@playwright/test";
import { FakeBackend } from "./fake-backend";
import { fakeUser, FakeUser } from "./data";
import { StreamServer } from "./sse";

interface AppFixtures {
  backend: FakeBackend;
}

interface AppOptions {
  // Start signed in (default). Set `test.use({ signedIn: false })` for signed-out pages.
  signedIn: boolean;
  // Who is signed in. Override with `test.use({ user: fakeUser({ ... }) })`.
  user: FakeUser;
}

// Use this `test` in app specs instead of @playwright/test's: every page gets a faked
// backend and a signed-in user, and the test fails if any request went unanswered.
export const test = base.extend<AppFixtures & AppOptions>({
  signedIn: [true, { option: true }],

  user: [fakeUser(), { option: true }],

  backend: async ({ context, signedIn, user }, use) => {
    const streams = new StreamServer();
    await streams.start();
    const backend = new FakeBackend(streams);
    await backend.install(context);

    if (signedIn) {
      backend.signedInAs(user);
      // The app restores its session from vuex-persistedstate. Seed it once per page so
      // later navigations keep whatever the app itself wrote (a logout, say).
      await context.addInitScript((user) => {
        if (localStorage.getItem("vuex")) return;
        const jwt = "fake-access-token";
        localStorage.setItem("vuex", JSON.stringify({ auth: { user, jwt } }));
        localStorage.setItem("access-token", jwt);
        localStorage.setItem("user", JSON.stringify(user));
      }, user);
    }

    await use(backend);

    await streams.stop();
    expect(
      backend.unexpected,
      "Requests nothing faked. Answer them with backend.on/ok/onExternal."
    ).toEqual([]);
  },

  // Every page waits for the fake backend, so nothing it loads (a beforeEach's
  // navigation included) reaches the real network before the fakes are in place.
  page: async ({ page, backend }, use) => {
    void backend;
    await use(page);
  },
});

export { expect };
