import type { Page } from "@playwright/test";
import { test, expect } from "./support/test";
import { fakeProject, section } from "./support/data";
import type { FakeBackend } from "./support/fake-backend";

// Templates beside the Assistant: either one can start an empty design.

const banner = section("Banner 2");

const template = {
  _id: "t1",
  name: "Warm welcome",
  slug: "warm-welcome",
  category: "Welcome",
  orderNum: 1,
  sections: [
    {
      componentItem: "library-banner",
      html: banner.html,
      json: banner.json,
    },
  ],
};

const openEditor = async (
  page: Page,
  backend: FakeBackend,
  project: ReturnType<typeof fakeProject>
) => {
  backend
    .project(project)
    .ok("PUT", `/projects/${project.id}/components/styles`, {})
    .ok("GET", "/templates", {
      categories: [{ category: "Welcome", templates: [template] }],
    });
  await page.goto(`/projects/canvas/${project.id}`);
};

const sections = (page: Page) =>
  page.locator('[id^="workspace-component-item-"]');
const card = (page: Page) =>
  page.getByRole("button", { name: "Add Warm welcome" });

test("an empty project offers the Assistant's prompt, and a Template can start it instead", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend, fakeProject());
  const prompt = page.getByRole("region", { name: "What are we sending?" });
  await expect(prompt).toBeVisible();

  await prompt.getByRole("button", { name: /start from components/ }).click();
  await page.getByText("Welcome", { exact: true }).click();
  await card(page).click();

  await expect(sections(page)).toHaveCount(1);
  await expect(prompt).toHaveCount(0);
});
