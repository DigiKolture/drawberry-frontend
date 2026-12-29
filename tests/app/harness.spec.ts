import { test, expect } from "./support/test";

// Checks the test harness itself, through the same browser the app runs in. A page-side
// `fetch` stands in for app code, so these don't depend on any feature existing yet.

test.use({ signedIn: false });

interface Received {
  event: string;
  data: unknown;
}

declare global {
  interface Window {
    __events?: Received[];
    __readEvents: (url: string, init: RequestInit) => Promise<Received[]>;
  }
}

const readEvents = `
  window.__readEvents = async (url, init) => {
    window.__events = [];
    const res = await fetch(url, init);
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split("\\n\\n");
      buffer = blocks.pop();
      for (const block of blocks) {
        const event = { event: "message", data: "" };
        for (const line of block.split("\\n")) {
          if (line.startsWith("event: ")) event.event = line.slice(7);
          if (line.startsWith("data: ")) event.data = JSON.parse(line.slice(6));
        }
        window.__events.push(event);
      }
    }
    return window.__events;
  };
`;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(readEvents);
  await page.goto("/login");
});

test("replays a list of Server-Sent Events as a streamed response", async ({
  page,
  backend,
}) => {
  const events = [
    { event: "text", data: { delta: "Adding a hero" } },
    { event: "done", data: { status: "completed" } },
  ];
  backend.stream("POST", "/projects/:id/turns", events);

  const received = await page.evaluate(
    ([url]) =>
      window.__readEvents(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "Make a welcome email" }),
      }),
    [`${backend.apiUrl}/projects/p1/turns`]
  );

  expect(received).toEqual(events);
  expect(backend.requests("POST", "/projects/:id/turns")).toEqual([
    expect.objectContaining({
      params: { id: "p1" },
      body: { message: "Make a welcome email" },
    }),
  ]);
});

test("holds a stream open until the test sends more events", async ({
  page,
  backend,
}) => {
  const turn = backend.stream(
    "POST",
    "/projects/:id/turns",
    [{ event: "progress", data: { step: 1, of: 2 } }],
    { keepOpen: true }
  );

  const done = page.evaluate(
    ([url]) => window.__readEvents(url, { method: "POST", body: "{}" }),
    [`${backend.apiUrl}/projects/p1/turns`]
  );

  await expect.poll(() => page.evaluate(() => window.__events?.length)).toBe(1);

  turn.send({ event: "done", data: { status: "completed" } });
  turn.close();

  expect(await done).toEqual([
    { event: "progress", data: { step: 1, of: 2 } },
    { event: "done", data: { status: "completed" } },
  ]);
});

test("blocks and records a request nothing fakes", async ({
  page,
  backend,
}) => {
  const url = `${backend.apiUrl}/nothing-fakes-this`;

  const reached = await page.evaluate(
    (url) =>
      fetch(url).then(
        () => true,
        () => false
      ),
    url
  );

  expect(reached).toBe(false);
  expect(backend.unexpected).toEqual([`GET ${url}`]);
  // The fixture fails any test that ends with unexpected requests; this one meant it.
  backend.unexpected.length = 0;
});
