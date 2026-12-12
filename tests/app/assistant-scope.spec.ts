import { test, expect } from "./support/test";
import {
  fakeConversation,
  fakeProject,
  section,
  streamExample,
} from "./support/data";
import type { FakeBackend } from "./support/fake-backend";
import type { Page } from "@playwright/test";

// Scope and Quick actions (ticket 11): what's selected on the Canvas limits the next
// Turn, shown as a chip in the composer; selected text gets a Quick action bar.

const banner = section("Banner 2");
const footer = section("Footer 5");
const project = fakeProject({ sections: [banner, footer] });
const TURNS = `/projects/${project.id}/turns`;
const SAVE = "/projects/:id/components/styles";

// The project as the backend stores it once a Turn's element changes have landed, for
// the reload after the Turn.
const afterTurn = (events: { event: string; data: any }[]) => {
  const json = JSON.parse(JSON.stringify(banner.json));
  for (const { event, data } of events) {
    if (event !== "change" || !data.element) continue;
    const index = json.findIndex((el: any) => el.id === data.element.id);
    json[index] = data.element;
  }
  return fakeProject({ ...project, sections: [{ ...banner, json }, footer] });
};

const openEditor = async (page: Page, backend: FakeBackend) => {
  backend
    .project(project)
    .ok("PUT", SAVE, {})
    .ok("GET", `/projects/${project.id}/conversation`, {
      conversation: fakeConversation(),
    });
  await page.goto(`/projects/canvas/${project.id}`);
  await expect(page.locator('[id^="workspace-component-item-"]')).toHaveCount(
    2
  );
};

const openAssistant = async (page: Page) => {
  await page.getByRole("button", { name: "Assistant" }).click();
  return page.getByRole("region", { name: "Assistant" });
};

const composer = (page: Page) => page.getByLabel("Message the Assistant");
const scopeChip = (page: Page) =>
  page.locator('.assistant__composer [data-test="assistant-scope"]');
const bannerElement = (page: Page, id: string) =>
  page.locator(`#workspace-component-item-0 #${id}`);

// The first click selects the Section; a second one, the element inside it.
const selectSection = (page: Page) =>
  bannerElement(page, "banner2_title").click();
const selectText = async (page: Page, id: string) => {
  await bannerElement(page, id).click();
  await bannerElement(page, id).click();
};

test("selecting a Section, then a text in it, gives the chip and the placeholder", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend);
  const drawer = await openAssistant(page);

  await selectSection(page);

  await expect(drawer).toBeVisible();
  await expect(scopeChip(page)).toHaveText(/Banner 2/);
  await expect(composer(page)).toHaveAttribute(
    "placeholder",
    "Change the banner 2…"
  );

  await bannerElement(page, "banner2_title").click();

  await expect(scopeChip(page)).toHaveText(/Title/);
  await expect(composer(page)).toHaveAttribute(
    "placeholder",
    "Change the title…"
  );
});

test("✕ or clicking empty Canvas clears the Scope", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend);
  await openAssistant(page);

  await selectSection(page);
  await scopeChip(page)
    .getByRole("button", { name: "Clear the selection" })
    .click();

  await expect(scopeChip(page)).toHaveCount(0);
  await expect(composer(page)).toHaveAttribute(
    "placeholder",
    "Ask for a change…"
  );
  await expect(
    page.locator(".workspace__component__items__list__item.focused")
  ).toHaveCount(0);

  await selectSection(page);
  await expect(scopeChip(page)).toHaveCount(1);
  // The email's background, at the far right: clear of the selected banner's toolbar.
  const background = await page
    .locator("#canvas-workspace-item-cover")
    .boundingBox();
  if (!background) throw new Error("The email isn't on the Canvas");
  const at = [background.x + background.width - 10, background.y + 200];
  await page.mouse.click(at[0], at[1]);

  await expect(scopeChip(page)).toHaveCount(0);
});

test("hovering between Sections shows “Insert here”, which sets a gap Scope", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend);
  await openAssistant(page);
  const { events } = streamExample("simple-edit", { sectionId: banner.id });
  backend.stream("POST", TURNS, events.slice(0, 1), { keepOpen: true });

  const gap = page.locator('[data-test="assistant-gap"]').nth(1);
  await gap.hover();
  await expect(gap.getByText("✦ Insert here")).toBeVisible();
  await gap.click();

  await expect(scopeChip(page)).toHaveText(/After Banner 2/);
  await expect(composer(page)).toHaveAttribute(
    "placeholder",
    "Add a Section here…"
  );

  await composer(page).fill("Add a testimonial");
  await page.getByRole("button", { name: "Send" }).click();

  await expect.poll(() => backend.requests("POST", TURNS).length).toBe(1);
  expect(backend.requests("POST", TURNS)[0].body).toEqual({
    message: "Add a testimonial",
    scope: { type: "gap", position: 1 },
  });
});

test("the Scope is sent with the message, and the sent message shows its chip", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend);
  const drawer = await openAssistant(page);
  const { message, events } = streamExample("scoped-edit", {
    sectionId: banner.id,
  });
  backend.stream("POST", TURNS, events);
  backend.ok("GET", `/projects/${project.id}`, { project: afterTurn(events) });

  await selectSection(page);
  await composer(page).fill(message);
  await page.getByRole("button", { name: "Send" }).click();

  await expect.poll(() => backend.requests("POST", TURNS).length).toBe(1);
  expect(backend.requests("POST", TURNS)[0].body).toEqual({
    message,
    scope: { type: "section", sectionId: banner.id },
  });
  const turn = drawer.locator('[data-test="assistant-turn"]');
  await expect(turn.locator('[data-test="assistant-turn-scope"]')).toHaveText(
    "Banner 2"
  );
  await expect(turn).toContainText(
    "The button colour is outside what you selected"
  );
  await expect(bannerElement(page, "banner2_title")).toHaveText(
    "Roasted Tuesday, at your door by Friday"
  );
});

test("a Quick action on selected text runs a scoped Turn, shown as one line you can Revert", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend);
  const { events } = streamExample("quick-action", { sectionId: banner.id });
  backend.stream("POST", TURNS, events);
  backend.ok("GET", `/projects/${project.id}`, { project: afterTurn(events) });

  await selectText(page, "banner2_bodyText");
  const bar = page.getByRole("toolbar", { name: "Quick actions" });
  await expect(bar).toBeVisible();
  await expect(bar.getByRole("button")).toHaveText([
    "Shorten",
    "Longer",
    "Tone ▾",
    "Translate ▾",
    "Ask…",
  ]);
  await bar.getByRole("button", { name: "Tone ▾" }).click();
  await expect(page.getByRole("menuitem")).toHaveText([
    "Friendlier",
    "More playful",
    "More formal",
    "Match my Voice",
  ]);
  await page.getByRole("menuitem", { name: "More playful" }).click();

  await expect.poll(() => backend.requests("POST", TURNS).length).toBe(1);
  expect(backend.requests("POST", TURNS)[0].body).toEqual({
    quickAction: { kind: "tone", option: "playful" },
    scope: {
      type: "element",
      sectionId: banner.id,
      elementId: "banner2_bodyText",
    },
  });
  await expect(bannerElement(page, "banner2_bodyText")).toHaveText(
    "Fresh beans, zero waiting: the soundtrack to your morning cup."
  );

  const drawer = await openAssistant(page);
  const turn = drawer.locator('[data-test="assistant-turn"]');
  await expect(turn).toHaveClass(/compact/);
  await expect(turn).toContainText("More playful");
  await expect(turn.locator('[data-test="assistant-turn-scope"]')).toHaveText(
    "Body text"
  );
  await expect(turn.getByRole("button", { name: "Revert" })).toBeVisible();
});

test("Translate offers languages, and “Ask…” opens the Assistant with the text as the Scope", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend);

  await selectText(page, "banner2_title");
  const bar = page.getByRole("toolbar", { name: "Quick actions" });
  await bar.getByRole("button", { name: "Translate ▾" }).click();
  await expect(page.getByRole("menuitem", { name: "French" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menuitem")).toHaveCount(0);

  await bar.getByRole("button", { name: "Ask…" }).click();

  await expect(page.getByRole("region", { name: "Assistant" })).toBeVisible();
  await expect(scopeChip(page)).toHaveText(/Title/);
  await expect(composer(page)).toBeFocused();
});
