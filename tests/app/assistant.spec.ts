import { test, expect } from "./support/test";
import {
  fakeConversation,
  fakeProject,
  fakeTurn,
  fakeUser,
  section,
  streamExample,
} from "./support/data";
import type { FakeBackend } from "./support/fake-backend";
import type { Page } from "@playwright/test";

const banner = section("Banner 2");
const project = fakeProject({ sections: [banner] });
const TURNS = `/projects/${project.id}/turns`;
const CONVERSATION = `/projects/${project.id}/conversation`;
const SAVE = "/projects/:id/components/styles";

// A teammate in the same Workspace.
const mara = fakeUser({
  id: "a0000000000000000000mara",
  firstName: "Mara",
  lastName: "Jensen",
});

const simpleEdit = () => streamExample("simple-edit", { sectionId: banner.id });

// The project as the backend stores it once a Turn's events have landed: each change
// event carries the element as it now is.
const afterTurn = (events: { event: string; data: any }[]) => {
  const json = JSON.parse(JSON.stringify(banner.json));
  for (const { event, data } of events) {
    if (event !== "change") continue;
    const index = json.findIndex((el: any) => el.id === data.element.id);
    json[index] = data.element;
  }
  return fakeProject({ ...project, sections: [{ ...banner, json }] });
};

const openEditor = async (
  page: Page,
  backend: FakeBackend,
  conversation = fakeConversation()
) => {
  backend
    .project(project)
    .ok("PUT", SAVE, {})
    .ok("GET", CONVERSATION, { conversation });
  await page.goto(`/projects/canvas/${project.id}`);
  await expect(page.locator('[id^="workspace-component-item-"]')).toHaveCount(
    1
  );
};

const openAssistant = async (page: Page) => {
  await page.getByRole("button", { name: "Assistant" }).click();
  return page.getByRole("region", { name: "Assistant" });
};

const sendMessage = async (page: Page, message: string) => {
  await page.getByLabel("Message the Assistant").fill(message);
  await page.getByRole("button", { name: "Send" }).click();
};

const title = (page: Page) =>
  page.locator("#workspace-component-item-0 #banner2_title");

test("the Assistant is the first icon in the left bar and opens a 320px drawer", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend);

  const firstIcon = page.locator(".sidebar__nav__top button").first();
  await expect(firstIcon).toHaveAttribute("aria-label", "Assistant");
  const drawer = await openAssistant(page);

  await expect(drawer).toBeVisible();
  await expect(page.locator(".canvas__sidebar__nav__content")).toHaveCSS(
    "width",
    "320px"
  );
  await expect(drawer.getByText("Ask for a change")).toBeVisible();
});

test("sending saves pending edits first, then locks the Canvas while the Turn runs", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend);
  const { events } = simpleEdit();
  const stream = backend.stream("POST", TURNS, events.slice(0, 2), {
    keepOpen: true,
  });
  await openAssistant(page);

  await sendMessage(page, "Make the headline warmer, and bigger");

  await expect(page.locator(".canvas__container")).toHaveClass(
    /assistant__locked/
  );
  await expect(page.locator(".canvas__workspace")).toHaveCSS(
    "pointer-events",
    "none"
  );
  await expect(page.getByLabel("Message the Assistant")).toBeDisabled();
  const order = backend
    .requests()
    .map((r) => `${r.method} ${r.path}`)
    .filter((r) => r.startsWith("PUT") || r.startsWith("POST"));
  expect(order.slice(0, 2)).toEqual([
    `PUT /projects/${project.id}/components/styles`,
    `POST ${TURNS}`,
  ]);
  expect(backend.requests("POST", TURNS)[0].body).toEqual({
    message: "Make the headline warmer, and bigger",
  });

  backend.ok("GET", `/projects/${project.id}`, { project: afterTurn(events) });
  events.slice(2).forEach((event) => stream.send(event));
  stream.close();

  await expect(page.locator(".canvas__container")).not.toHaveClass(
    /assistant__locked/
  );
  await expect(page.getByLabel("Message the Assistant")).toBeEnabled();
});

test("streamed changes land on the Canvas as they arrive", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend);
  const { events } = simpleEdit();
  const firstChanges = events.filter((e) => e.event !== "end").slice(0, 5);
  const stream = backend.stream("POST", TURNS, firstChanges, {
    keepOpen: true,
  });
  await openAssistant(page);

  await sendMessage(page, "Make the headline warmer, and bigger");

  // Still running: the text change and the font size are already on the Canvas.
  await expect(title(page)).toHaveText(
    "Roasted Tuesday, at your door by Friday"
  );
  await expect(title(page)).toHaveCSS("font-size", "44px");
  await expect(
    page.getByText("Warming up the headline and giving it more room.")
  ).toBeVisible();

  backend.ok("GET", `/projects/${project.id}`, { project: afterTurn(events) });
  events.slice(5).forEach((event) => stream.send(event));
  stream.close();
  await expect(title(page)).toHaveCSS("color", "rgb(107, 66, 38)");
});

test("“N changes ▸” under a reply opens what it changed", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend);
  const { events } = simpleEdit();
  backend.stream("POST", TURNS, events);
  backend.ok("GET", `/projects/${project.id}`, { project: afterTurn(events) });
  const drawer = await openAssistant(page);

  await sendMessage(page, "Make the headline warmer, and bigger");
  const toggle = drawer.getByRole("button", { name: "3 changes ▸" });
  await expect(toggle).toBeVisible();
  await expect(
    drawer.getByText("Title: font-size 44px (mobile 34px)")
  ).toHaveCount(0);

  await toggle.click();

  await expect(
    drawer.getByRole("button", { name: "3 changes ▾" })
  ).toHaveAttribute("aria-expanded", "true");
  await expect(drawer.getByRole("listitem")).toHaveText([
    "Title: “Roasted Tuesday, at your door by Friday”",
    "Title: font-size 44px (mobile 34px)",
    "Title: color #6B4226",
  ]);
});

test("after the Turn the changed Sections reload, and the email recompiles and saves", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend);
  const { events } = simpleEdit();
  backend.stream("POST", TURNS, events);
  backend.ok("GET", `/projects/${project.id}`, { project: afterTurn(events) });
  await openAssistant(page);
  const loadsBefore = backend.requests("GET", `/projects/${project.id}`).length;

  await sendMessage(page, "Make the headline warmer, and bigger");

  await expect.poll(() => backend.requests("PUT", SAVE).length).toBe(2);
  expect(backend.requests("GET", `/projects/${project.id}`).length).toBe(
    loadsBefore + 1
  );
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const saved: any = backend.requests("PUT", SAVE)[1].body;
  const savedTitle = saved.projectComponents[0].json.find(
    (el: { id: string }) => el.id === "banner2_title"
  );
  expect(savedTitle.textContent).toBe(
    "Roasted Tuesday, at your door by Friday"
  );
  expect(saved.compiledHtml).toContain(
    "Roasted Tuesday, at your door by Friday"
  );
  expect(saved.sourceHash).toEqual(expect.any(String));
});

test("a failed Turn keeps what landed and says what happened", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend);
  const { events } = streamExample("failed", { sectionId: banner.id });
  backend.stream("POST", TURNS, events);
  backend.ok("GET", `/projects/${project.id}`, { project: afterTurn(events) });
  const drawer = await openAssistant(page);

  await sendMessage(page, "Shorten the body text");

  await expect(
    drawer.getByText(
      "The Assistant hit a problem and stopped. The 1 change it made before that is kept."
    )
  ).toBeVisible();
  await expect(
    page.locator("#workspace-component-item-0 #banner2_bodyText")
  ).toHaveText("Small-batch coffee, roasted Tuesday.");
  await expect(page.getByLabel("Message the Assistant")).toBeEnabled();
});

test("a 409 says who is using the Assistant, and the composer and Canvas wait until their Turn ends", async ({
  page,
  backend,
}) => {
  test.setTimeout(30_000);
  await openEditor(page, backend);
  backend.fail(
    "POST",
    TURNS,
    409,
    "Mara Jensen is using the Assistant on this project. You can send yours when they're done."
  );
  const running = fakeTurn({
    status: "running",
    message: "Make it cooler",
    reply: "",
    sender: mara,
  });
  backend.ok("GET", CONVERSATION, {
    conversation: fakeConversation({ runningTurn: running }),
  });
  const drawer = await openAssistant(page);

  await sendMessage(page, "Make it warmer");

  await expect(drawer.getByRole("status")).toHaveText(
    "Mara Jensen is using the Assistant…"
  );
  await expect(page.getByLabel("Message the Assistant")).toBeDisabled();
  await expect(page.locator(".canvas__workspace")).toHaveCSS(
    "pointer-events",
    "none"
  );
  await expect(drawer.getByText("Make it cooler")).toBeVisible();

  backend.ok("GET", CONVERSATION, {
    conversation: fakeConversation({
      turns: [{ ...running, status: "done", reply: "Cooler now." }],
    }),
  });

  await expect(drawer.getByRole("status")).toHaveCount(0, { timeout: 10_000 });
  await expect(page.getByLabel("Message the Assistant")).toBeEnabled();
  await expect(drawer.getByText("Cooler now.")).toBeVisible();
  await expect(page.locator(".canvas__workspace")).not.toHaveCSS(
    "pointer-events",
    "none"
  );
});

test.describe("opened by a teammate", () => {
  test.use({ user: mara });

  test("the Conversation loads with each sender's name", async ({
    page,
    backend,
  }) => {
    await openEditor(
      page,
      backend,
      fakeConversation({
        turns: [
          fakeTurn({
            message: "A welcome email for coffee subscribers",
            reply: "Welcome email it is.",
            sender: fakeUser(),
          }),
          fakeTurn({
            message: "Make the hero punchier",
            reply: "Punchier now.",
            sender: mara,
          }),
        ],
      })
    );

    const drawer = await openAssistant(page);

    const turns = drawer.locator('[data-test="assistant-turn"]');
    await expect(turns).toHaveCount(2);
    await expect(
      turns.nth(0).locator('[data-test="assistant-sender"]')
    ).toHaveText("Test User");
    await expect(turns.nth(0)).toContainText("Welcome email it is.");
    await expect(
      turns.nth(1).locator('[data-test="assistant-sender"]')
    ).toHaveText("You");
    await expect(turns.nth(1)).toContainText("Punchier now.");
  });
});
