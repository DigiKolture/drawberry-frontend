import { test, expect } from "./support/test";
import {
  BEAN_AND_BREW_KIT,
  fakeBrandKit,
  fakeConversation,
  fakeProject,
  fakeTurn,
  streamExample,
  WORKSPACE_ID,
} from "./support/data";
import type { FakeBackend } from "./support/fake-backend";
import type { Page } from "@playwright/test";

// Building an email from an empty project (ticket 10): a big prompt on the Canvas moves
// into the Assistant drawer on send, and the email builds live.

const project = fakeProject({ name: "Untitled project" });
const TURNS = `/projects/${project.id}/turns`;
const CONVERSATION = `/projects/${project.id}/conversation`;
const BRAND_KIT = `/workspaces/${WORKSPACE_ID}/brand-kit`;
const SAVE = "/projects/:id/components/styles";

const WELCOME = "a00000000000000000welcome";
const FOOTER = "a00000000000000000footer";
const example = (name: "build" | "clarifying-question") =>
  streamExample(name, {
    sectionId: "",
    more: {
      projectId: project.id,
      componentItemId: "a0000000000000000000item",
      newSection1: WELCOME,
      newSection2: FOOTER,
      bannerItemId: "a00000000000000000banner",
    },
  });

type Events = ReturnType<typeof example>["events"];

// The project as the backend stores it once the build's events have landed.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const afterBuild = (events: Events): any => {
  const changes = events
    .filter((e) => e.event === "change")
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .map((e) => e.data as any);
  const added = changes.flatMap((c) => c.sections ?? []);
  const order: string[] = changes.filter((c) => c.order).pop().order;
  return {
    ...project,
    subjectLine: changes.find((c) => c.subjectLine)?.subjectLine ?? "",
    style: changes.filter((c) => c.style).pop()?.style ?? project.style,
    components: order.map((id) => added.find((s) => s.id === id)),
  };
};

const openEditor = async (
  page: Page,
  backend: FakeBackend,
  { kit = BEAN_AND_BREW_KIT, conversation = fakeConversation() } = {}
) => {
  backend
    .project(project)
    .ok("PUT", SAVE, {})
    .ok("GET", BRAND_KIT, {
      brandKit: kit,
      workspace: { name: "Bean & Brew" },
    })
    .ok("GET", CONVERSATION, { conversation });
  await page.goto(`/projects/canvas/${project.id}`);
};

const startPrompt = (page: Page) =>
  page.getByRole("region", { name: "What are we sending?" });

const sections = (page: Page) =>
  page.locator('[id^="workspace-component-item-"]');

test("an empty project opens on the prompt; sending moves it into the drawer, and the email builds", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend);
  const prompt = startPrompt(page);
  await expect(
    prompt.getByRole("heading", { name: "What are we sending?" })
  ).toBeVisible();
  await expect(page.getByRole("region", { name: "Assistant" })).toHaveCount(0);

  const { message, events } = example("build");
  const firstAt = events.findIndex(
    (e) =>
      e.event === "change" &&
      (e.data as { change: { kind: string } }).change.kind === "section-insert"
  );
  const stream = backend.stream("POST", TURNS, events.slice(0, firstAt + 1), {
    keepOpen: true,
  });

  await prompt.getByLabel("Describe your email").fill(message);
  await prompt.getByRole("button", { name: "Send" }).click();

  // The prompt is now the drawer's first message, and the build lands on the Canvas.
  await expect(startPrompt(page)).toHaveCount(0);
  const drawer = page.getByRole("region", { name: "Assistant" });
  await expect(drawer).toContainText(message);
  await expect(sections(page)).toHaveCount(1);
  await expect(page.locator("#banner4_title")).toHaveText(
    "Welcome to the club"
  );
  expect(backend.requests("POST", TURNS)[0].body).toEqual({ message });

  backend.ok("GET", `/projects/${project.id}`, { project: afterBuild(events) });
  events.slice(firstAt + 1).forEach((event) => stream.send(event));
  stream.close();

  await expect(sections(page)).toHaveCount(2);
  await expect(drawer).toContainText("Your welcome email is ready");
  // The drawer stays open for the next request.
  await expect(drawer.getByLabel("Message the Assistant")).toBeEnabled();
  await page.getByRole("button", { name: "Style" }).click();
  await expect(page.getByLabel("Subject line")).toHaveValue(
    "Welcome to Bean & Brew ☕"
  );
});

test("a vague prompt gets one question in the drawer, and the answer is sent from there", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend);
  const { message, events } = example("clarifying-question");
  backend.stream("POST", TURNS, events);

  await startPrompt(page).getByLabel("Describe your email").fill(message);
  await startPrompt(page).getByRole("button", { name: "Send" }).click();

  const drawer = page.getByRole("region", { name: "Assistant" });
  await expect(drawer).toContainText(
    "Happy to! What's it for, and who's getting it?"
  );
  // Still empty, but the Conversation has started: no prompt on the Canvas.
  await expect(startPrompt(page)).toHaveCount(0);
  await expect(sections(page)).toHaveCount(0);

  const build = example("build");
  backend.stream("POST", TURNS, build.events.slice(0, 1), { keepOpen: true });
  await drawer
    .locator('[data-test="assistant-follow-up"]')
    .getByText("A welcome email for new subscribers")
    .click();

  await expect.poll(() => backend.requests("POST", TURNS).length).toBe(2);
  expect(backend.requests("POST", TURNS)[1].body).toEqual({
    message: "A welcome email for new subscribers",
  });
});

test("starter chips fill the prompt without sending it", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend);
  const prompt = startPrompt(page);

  await prompt.getByRole("button", { name: "Product launch" }).click();

  await expect(prompt.getByLabel("Describe your email")).toHaveValue(
    /product launch/i
  );
  await expect(prompt.getByLabel("Describe your email")).toBeFocused();
  expect(backend.requests("POST", TURNS)).toEqual([]);
});

test("“start from components” opens Add component", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend);

  await startPrompt(page)
    .getByRole("button", { name: "start from components" })
    .click();

  await expect(
    page.getByRole("heading", { name: "Add component", exact: true })
  ).toBeVisible();
});

test("shows the Brand kit it will use, and “change” opens it", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend);
  const prompt = startPrompt(page);

  await expect(prompt).toContainText("Using Brand kit");
  await expect(prompt).toContainText("Bean & Brew");
  await prompt.getByRole("button", { name: "Change Brand kit" }).click();

  await expect(page.getByRole("dialog", { name: "Brand kit" })).toBeVisible();
});

test("with no Brand kit, nudges to set one up", async ({ page, backend }) => {
  await openEditor(page, backend, { kit: fakeBrandKit() });
  const prompt = startPrompt(page);

  await expect(prompt).toContainText("No Brand kit yet");
  await prompt.getByRole("button", { name: "Set up Brand kit" }).click();

  await expect(page.getByRole("dialog", { name: "Brand kit" })).toBeVisible();
});

test("an empty project whose Conversation has started opens the Assistant drawer instead", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend, {
    conversation: fakeConversation({
      turns: [
        fakeTurn({
          message: "Make an email",
          reply: "Happy to! What's it for, and who's getting it?",
        }),
      ],
    }),
  });

  const drawer = page.getByRole("region", { name: "Assistant" });
  await expect(drawer).toContainText("What's it for, and who's getting it?");
  await expect(startPrompt(page)).toHaveCount(0);
});
