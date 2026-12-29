import { test, expect } from "./support/test";
import {
  fakeConversation,
  fakeProject,
  section,
  streamExample,
} from "./support/data";
import type { FakeBackend } from "./support/fake-backend";
import type { Page } from "@playwright/test";

// The full change catalogue on the Canvas (ticket 09): Sections the Assistant inserts
// from the library, already adapted, land live, and its follow-ups are one-click chips.

const banner = section("Banner 2");
const project = fakeProject({ sections: [banner] });
const TURNS = `/projects/${project.id}/turns`;
const CONVERSATION = `/projects/${project.id}/conversation`;
const SAVE = "/projects/:id/components/styles";

// The shared "add-sections" example: it adapts a library Feature into a bestsellers row
// under the banner, inserts a library footer and sets the Subject line.
const BESTSELLERS = "a000000000000bestsellers";
const FOOTER = "a00000000000000000footer";
const FOOTER_ITEM = "a0000000000000000000item";
const FEATURE_ITEM = "a0000000000000000feature";
const addSections = () =>
  streamExample("add-sections", {
    sectionId: banner.id,
    more: {
      projectId: project.id,
      componentItemId: FOOTER_ITEM,
      featureItemId: FEATURE_ITEM,
      newSection1: BESTSELLERS,
      newSection2: FOOTER,
    },
  });

type Events = ReturnType<typeof addSections>["events"];

// The project as the backend stores it once the Turn's events have landed.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const afterTurn = (events: Events): any => {
  const changes = events
    .filter((e) => e.event === "change")
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .map((e) => e.data as any);
  const added = changes.flatMap((c) => c.sections ?? []);
  const order: string[] = changes.filter((c) => c.order).pop().order;
  const all = [banner, ...added];
  return {
    ...project,
    subjectLine: changes.find((c) => c.subjectLine)?.subjectLine ?? "",
    components: order.map((id) => all.find((s) => s.id === id)),
  };
};

const openEditor = async (page: Page, backend: FakeBackend) => {
  backend
    .project(project)
    .ok("PUT", SAVE, {})
    .ok("GET", CONVERSATION, { conversation: fakeConversation() });
  await page.goto(`/projects/canvas/${project.id}`);
  await expect(sections(page)).toHaveCount(1);
};

const sections = (page: Page) =>
  page.locator('[id^="workspace-component-item-"]');

const openAssistant = async (page: Page) => {
  await page.getByRole("button", { name: "Assistant" }).click();
  return page.getByRole("region", { name: "Assistant" });
};

const sendMessage = async (page: Page, message: string) => {
  await page.getByLabel("Message the Assistant").fill(message);
  await page.getByRole("button", { name: "Send" }).click();
};

test("inserted Sections appear, already adapted, on the Canvas as they stream in", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend);
  const { message, events } = addSections();
  const firstAt = events.findIndex(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (e) =>
      e.event === "change" && (e.data as any).change.kind === "section-insert"
  );
  const stream = backend.stream("POST", TURNS, events.slice(0, firstAt + 1), {
    keepOpen: true,
  });
  await openAssistant(page);

  await sendMessage(page, message);

  // Still running: the first Section is already under the banner, glowing.
  await expect(sections(page)).toHaveCount(2);
  const bestsellers = page.locator("#workspace-component-item-1");
  await expect(bestsellers.locator("#feature7_title")).toHaveText(
    "Our bestsellers"
  );
  await expect(bestsellers.locator("#feature7_buttonLink")).toHaveText(
    "Shop the roasts"
  );
  // The parts it doesn't need are hidden, not gone: the user can show them again.
  await expect(bestsellers.locator("#feature7_item2Title")).toHaveText(
    "Colombia Huila"
  );
  await expect(bestsellers.locator("#feature7_item3")).toBeHidden();
  await expect(bestsellers.locator("#feature7_bodyText")).toBeHidden();
  await expect(page.locator(".assistant__writing")).toHaveCount(1);

  backend.ok("GET", `/projects/${project.id}`, { project: afterTurn(events) });
  events.slice(firstAt + 1).forEach((event) => stream.send(event));
  stream.close();

  // The library footer lands last, at the bottom.
  await expect(sections(page)).toHaveCount(3);
  await expect(page.locator("#workspace-component-item-2")).toContainText(
    "Bean & Brew · Unsubscribe"
  );
  await expect(page.locator(".canvas__container")).not.toHaveClass(
    /assistant__locked/
  );

  // The recompile saves every Section; each keeps the Component item it came from.
  await expect.poll(() => backend.requests("PUT", SAVE).length).toBe(2);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const saved: any = backend.requests("PUT", SAVE)[1].body;
  expect(
    saved.projectComponents.map(
      (c: {
        projectComponentItemId: string;
        componentItemId: string | null;
      }) => [c.projectComponentItemId, c.componentItemId]
    )
  ).toEqual([
    [banner.id, banner.componentItem.id],
    [BESTSELLERS, FEATURE_ITEM],
    [FOOTER, FOOTER_ITEM],
  ]);
  expect(saved.compiledHtml).toContain("Our bestsellers");

  // The Subject line it set is the project's now.
  await page.getByRole("button", { name: "Style" }).click();
  await expect(page.getByLabel("Subject line")).toHaveValue(
    "This week's bestsellers ☕"
  );
});

test("follow-ups show as chips under the latest reply, and clicking one sends it", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend);
  const { message, events } = addSections();
  backend.stream("POST", TURNS, events);
  backend.ok("GET", `/projects/${project.id}`, { project: afterTurn(events) });
  const drawer = await openAssistant(page);

  await sendMessage(page, message);

  const chips = drawer.locator('[data-test="assistant-follow-up"]');
  await expect(chips).toHaveText([
    "Add product photos to the bestsellers",
    "Write the preview text",
  ]);
  await expect(chips.first()).toBeEnabled();

  // The next Turn: held open, so the chips are gone while it runs.
  backend.stream("POST", TURNS, events.slice(0, 1), { keepOpen: true });
  await chips.first().click();

  await expect.poll(() => backend.requests("POST", TURNS).length).toBe(2);
  expect(backend.requests("POST", TURNS)[1].body).toEqual({
    message: "Add product photos to the bestsellers",
  });
  await expect(chips).toHaveCount(0);
});

test("a box in a Section the Assistant added has Flex layout settings, and keeps its layout when hidden and shown", async ({
  page,
  backend,
}) => {
  backend
    .project(afterTurn(addSections().events))
    .ok("PUT", SAVE, {})
    .ok("GET", CONVERSATION, { conversation: fakeConversation() });
  await page.goto(`/projects/canvas/${project.id}`);
  const row = page.locator("#workspace-component-item-1 #feature7_items");
  await expect(row).toHaveCSS("display", "flex");

  await page.getByRole("button", { name: "Layers" }).click();
  const layers = page.getByRole("tree", { name: "Layers" });
  await layers
    .locator("#layer-component-item-1")
    .getByRole("button", { name: /^Expand/ })
    .first()
    .click();
  const layer = layers.locator('[data-layer-id="feature7_items"]');
  await layer.click();
  await expect(
    page.locator("#canvas-panel").getByRole("group", { name: "Direction" })
  ).toBeVisible();

  await layer.hover();
  await layer.getByRole("button", { name: /^Hide/ }).click();
  await expect(row).toBeHidden();
  await layer.getByRole("button", { name: /^Show/ }).click();
  await expect(row).toHaveCSS("display", "flex");
});
