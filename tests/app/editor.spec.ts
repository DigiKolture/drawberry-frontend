import { test, expect } from "./support/test";
import { fakeProject, section } from "./support/data";

test("opens a faked project and shows its Sections on the Canvas", async ({
  page,
  backend,
}) => {
  const project = fakeProject({
    sections: [section("Header 2"), section("Banner 2"), section("Footer 5")],
  });
  backend.project(project);

  await page.goto(`/projects/canvas/${project.id}`);

  const sections = page.locator('[id^="workspace-component-item-"]');
  await expect(sections).toHaveCount(3);
  await expect(sections.nth(0).locator('[component="Header 2"]')).toBeVisible();
  await expect(sections.nth(1).locator('[component="Banner 2"]')).toBeVisible();
  await expect(sections.nth(2).locator('[component="Footer 5"]')).toBeVisible();
});
