import { test, expect } from "./support/test";
import {
  fakeCategory,
  fakeProject,
  fakeSavedComponentItem,
  fakeUser,
  section,
  WORKSPACE_ID,
} from "./support/data";
import type { FakeBackend, FakeRequest } from "./support/fake-backend";
import type { Page } from "@playwright/test";

const SAVED = `/workspaces/${WORKSPACE_ID}/saved-component-items`;

const cta = section("Call to action 2");
const project = fakeProject({ sections: [cta] });

// The 7 library Categories, with the CTA Section's Component item filed under CTA.
const categories = [
  fakeCategory("Header"),
  fakeCategory("Banner"),
  fakeCategory("CTA", [
    { id: cta.componentItem.id, name: cta.componentItem.name },
  ]),
  fakeCategory("Content"),
  fakeCategory("Features"),
  fakeCategory("Ecommerce"),
  fakeCategory("Footer"),
];
const categoryId = (name: string) =>
  categories.find((category) => category.name === name)?.id;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const body = (request?: FakeRequest): any => request?.body;

const openEditor = async (
  page: Page,
  backend: FakeBackend,
  saved = [] as ReturnType<typeof fakeSavedComponentItem>[]
) => {
  backend
    .project(project)
    .ok("GET", "/components", { components: categories })
    .ok("GET", SAVED, { savedComponentItems: saved })
    .ok("PUT", "/projects/:id/components/styles", {});
  await page.goto(`/projects/canvas/${project.id}`);
  await expect(page.locator('[id^="workspace-component-item-"]')).toHaveCount(
    1
  );
};

/** Select the whole Section, which shows its toolbar. */
const selectSection = async (page: Page, index = 0) => {
  const rootId = (project.components[index].json[0] as { id: string }).id;
  await page
    .locator(`#workspace-component-item-${index} #${rootId}`)
    .click({ position: { x: 4, y: 4 } });
};

const openSaved = async (page: Page) => {
  await page.getByRole("button", { name: "Add component" }).click();
  await page.getByRole("link", { name: /★ Saved/ }).click();
};

test.describe("★ Save in the Section toolbar", () => {
  test("saves the Section to the Workspace with a name and Category", async ({
    page,
    backend,
  }) => {
    await openEditor(page, backend);
    backend.ok(
      "POST",
      SAVED,
      {
        savedComponentItem: fakeSavedComponentItem({
          name: "Spring CTA",
          category: categoryId("Banner"),
        }),
      },
      201
    );

    await selectSection(page);
    await page.getByRole("button", { name: "Save section" }).click();

    const popover = page.getByRole("dialog", { name: "Save to Workspace" });
    await expect(popover.getByLabel("Name")).toHaveValue("Call to action 2");
    await expect(popover.getByLabel("Category")).toHaveValue(
      categoryId("CTA") as string
    );

    await popover.getByLabel("Name").fill("Spring CTA");
    await popover.getByLabel("Category").selectOption({ label: "Banner" });
    await popover.getByRole("button", { name: "Save", exact: true }).click();

    await expect(popover).toBeHidden();
    await expect(
      page.getByText('Saved "Spring CTA" to your Workspace')
    ).toBeVisible();

    const [request] = backend.requests("POST", SAVED).map(body);
    expect(request).toEqual({
      name: "Spring CTA",
      category: categoryId("Banner"),
      html: cta.html,
      json: expect.any(Array),
    });
    expect(request.json.map((el: { id: string }) => el.id)).toEqual(
      cta.json.map((el) => (el as { id: string }).id)
    );

    await openSaved(page);
    await expect(page.getByRole("link", { name: "★ Saved (1)" })).toBeVisible();
    await expect(
      page.locator("#component-items").getByText("Spring CTA")
    ).toBeVisible();
  });

  test("Cancel closes it without saving", async ({ page, backend }) => {
    await openEditor(page, backend);

    await selectSection(page);
    await page.getByRole("button", { name: "Save section" }).click();
    const popover = page.getByRole("dialog", { name: "Save to Workspace" });
    await popover.getByRole("button", { name: "Cancel" }).click();

    await expect(popover).toBeHidden();
    expect(backend.requests("POST", SAVED)).toHaveLength(0);
  });

  test("needs a name", async ({ page, backend }) => {
    await openEditor(page, backend);

    await selectSection(page);
    await page.getByRole("button", { name: "Save section" }).click();
    const popover = page.getByRole("dialog", { name: "Save to Workspace" });
    await popover.getByLabel("Name").fill("  ");

    await expect(
      popover.getByRole("button", { name: "Save", exact: true })
    ).toBeDisabled();
  });

  test("shows why a save failed", async ({ page, backend }) => {
    await openEditor(page, backend);
    backend.fail("POST", SAVED, 422, "Pick a Category for it");

    await selectSection(page);
    await page.getByRole("button", { name: "Save section" }).click();
    const popover = page.getByRole("dialog", { name: "Save to Workspace" });
    await popover.getByRole("button", { name: "Save", exact: true }).click();

    await expect(popover.getByText("Pick a Category for it")).toBeVisible();
  });
});

test.describe("★ Saved in Add component", () => {
  const teammate = fakeUser({
    id: "a000000000000000teammate",
    firstName: "Mara",
    lastName: "Jensen",
  });
  // A Banner 2 whose title was edited before it was saved.
  const holidayBanner = fakeSavedComponentItem({
    name: "Holiday banner",
    category: categoryId("Banner"),
    savedBy: teammate,
  });
  const EDITED_TITLE = "Holiday hours: open till 9";
  holidayBanner.json = holidayBanner.json.map((el) =>
    (el as { id: string }).id === "banner2_title"
      ? { ...(el as object), textContent: EDITED_TITLE }
      : el
  );
  const saved = [
    holidayBanner,
    fakeSavedComponentItem({ name: "3 bestsellers grid", savedBy: fakeUser() }),
  ];

  test("lists the Workspace's items under the library Categories, with who saved them", async ({
    page,
    backend,
  }) => {
    await openEditor(page, backend, saved);

    await page.getByRole("button", { name: "Add component" }).click();
    const list = page.locator("#components-list");
    await expect(list.getByRole("listitem")).toHaveText([
      "Header",
      "Banner",
      "CTA",
      "Content",
      "Features",
      "Ecommerce",
      "Footer",
      "Your Workspace",
      "★ Saved (2)",
    ]);

    await page.getByRole("link", { name: "★ Saved (2)" }).click();
    const items = page.locator("#component-items");
    await expect(items.getByText("Holiday banner")).toBeVisible();
    await expect(items.getByText(EDITED_TITLE)).toBeVisible();
    await expect(items.getByText("Saved by Mara Jensen")).toBeVisible();
    await expect(items.getByText("3 bestsellers grid")).toBeVisible();
    await expect(items.getByText("Saved by you")).toBeVisible();
  });

  test("inserting one adds a Section like a library Component item", async ({
    page,
    backend,
  }) => {
    await openEditor(page, backend, saved);

    await openSaved(page);
    await page.getByTestId("component-item-preview").first().click();

    const sections = page.locator('[id^="workspace-component-item-"]');
    await expect(sections).toHaveCount(2);
    await expect(sections.nth(1).getByText(EDITED_TITLE)).toBeVisible();
    await expect(sections.nth(1)).not.toContainText("The Louder They Roar");
    await expect
      .poll(() => backend.requests("PUT", "/projects/:id/components/styles"))
      .not.toHaveLength(0);
    const save = body(
      backend.requests("PUT", "/projects/:id/components/styles").at(-1)
    );
    const inserted = save.projectComponents[1];
    expect(inserted.componentItemId).toBe(saved[0].id);
    expect(inserted.defaultHtml).toBe(saved[0].html);
    expect(inserted.json.map((el: { id: string }) => el.id)).toEqual(
      saved[0].json.map((el) => (el as { id: string }).id)
    );
  });

  test("says how to save one when there are none", async ({
    page,
    backend,
  }) => {
    await openEditor(page, backend);

    await openSaved(page);

    await expect(
      page.getByText("Nothing saved yet. Select a Section and press ★ Save.")
    ).toBeVisible();
  });
});
