import { test, expect } from "./support/test";
import { fakeConnection, fakeProject, section } from "./support/data";
import type { FakeBackend, FakeRequest } from "./support/fake-backend";

const SUBJECT = "Your first roast is on its way ☕";
const PREVIEW = "Welcome to the club. Here's what happens next…";

const project = fakeProject({
  sections: [section("Header 2")],
  subjectLine: SUBJECT,
  style: { ...fakeProject().style, previewText: PREVIEW },
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const body = (request?: FakeRequest): any => request?.body;

// Everything the editor saves to: the Subject line, and the design autosave.
const fakeSaves = (backend: FakeBackend) =>
  backend
    .ok("PUT", "/projects/:id", { project })
    .ok("PUT", "/projects/:id/components/styles", {});

test("the Style drawer shows the Subject line above Preview text, with counts", async ({
  page,
  backend,
}) => {
  fakeSaves(backend.project(project));
  await page.goto(`/projects/canvas/${project.id}`);

  await page.getByRole("button", { name: "Style" }).click();

  const subject = page.getByLabel("Subject line");
  const preview = page.getByLabel("Preview text");
  await expect(subject).toHaveValue(SUBJECT);
  await expect(preview).toHaveValue(PREVIEW);
  await expect(page.getByText(`${SUBJECT.length} / 60`)).toBeVisible();
  await expect(page.getByText(`${PREVIEW.length} / 90`)).toBeVisible();

  const subjectBox = await subject.boundingBox();
  const previewBox = await preview.boundingBox();
  expect(subjectBox?.y ?? Infinity).toBeLessThan(previewBox?.y ?? -Infinity);
});

test("editing the Subject line in the Style drawer saves it", async ({
  page,
  backend,
}) => {
  fakeSaves(backend.project(project));
  await page.goto(`/projects/canvas/${project.id}`);
  await page.getByRole("button", { name: "Style" }).click();

  await page.getByLabel("Subject line").fill("Small batch. Big welcome.");

  await expect(page.getByText("25 / 60")).toBeVisible();
  await expect
    .poll(
      () =>
        body(backend.requests("PUT", `/projects/${project.id}`).at(-1))
          ?.subjectLine
    )
    .toBe("Small batch. Big welcome.");
});

test.describe("the Export dialog", () => {
  const connected = (backend: FakeBackend) =>
    fakeSaves(backend.project(project))
      .ok("GET", "/connectors", { connections: [fakeConnection("convertkit")] })
      .ok("POST", "/connectors/:connector/project/:id/export", {});

  test("shows the Subject line and Preview text prefilled", async ({
    page,
    backend,
  }) => {
    connected(backend);
    await page.goto(`/projects/canvas/${project.id}`);

    await page.getByRole("button", { name: "Export" }).click();
    await page.getByText("Send to Convertkit").click();

    const dialog = page.getByRole("dialog", { name: "Export to Convertkit" });
    await expect(dialog.getByLabel("Subject line")).toHaveValue(SUBJECT);
    await expect(dialog.getByLabel("Preview text")).toHaveValue(PREVIEW);
  });

  test("saves edits to both fields, then exports", async ({
    page,
    backend,
  }) => {
    connected(backend);
    await page.goto(`/projects/canvas/${project.id}`);
    await page.getByRole("button", { name: "Export" }).click();
    await page.getByText("Send to Convertkit").click();
    const dialog = page.getByRole("dialog", { name: "Export to Convertkit" });

    await dialog.getByLabel("Subject line").fill("Small batch. Big welcome.");
    await dialog.getByLabel("Preview text").fill("Fresh beans inside");
    await dialog.getByRole("button", { name: "Export", exact: true }).click();

    const exportPath = "/connectors/convertkit/project/:id/export";
    await expect
      .poll(() => backend.requests("POST", exportPath).length)
      .toBe(1);

    // Both edits are saved, and saved before the export goes out.
    const sent = backend.requests();
    const exported = sent.findIndex((r) => r.method === "POST");
    const subjectSave = sent.findIndex(
      (r) =>
        r.path === `/projects/${project.id}` &&
        body(r)?.subjectLine === "Small batch. Big welcome."
    );
    const designSave = sent.findIndex(
      (r) =>
        r.path.endsWith("/components/styles") &&
        body(r)?.style?.previewText === "Fresh beans inside"
    );
    expect(subjectSave).toBeGreaterThan(-1);
    expect(designSave).toBeGreaterThan(-1);
    expect(subjectSave).toBeLessThan(exported);
    expect(designSave).toBeLessThan(exported);
  });
});
