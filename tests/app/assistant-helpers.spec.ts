import { test, expect } from "./support/test";
import {
  fakeBrandKit,
  fakeConnection,
  fakeConversation,
  fakeGoogleFont,
  fakeProject,
  fakeTurn,
  section,
  streamExample,
  WORKSPACE_ID,
} from "./support/data";
import type { FakeBackend, FakeRequest } from "./support/fake-backend";
import type { Page } from "@playwright/test";

// Assistant helpers (ticket 13): Suggest on the Subject line and Preview text, a
// suggested name in the Save section popover, the Brand kit confirm card, and "✦ Fill
// this in with the Assistant" on the Brand kit page.

const banner = section("Banner 2");
const project = fakeProject({
  sections: [banner],
  subjectLine: "Welcome",
});
const SUGGEST = `/projects/${project.id}/suggestions`;
const TURNS = `/projects/${project.id}/turns`;
const CONVERSATION = `/projects/${project.id}/conversation`;
const BRAND_KIT = `/workspaces/${WORKSPACE_ID}/brand-kit`;
const APPLY = `/projects/${project.id}/turns/:turnId/proposals/:proposalId/apply`;

const SUBJECTS = [
  "Your first roast is on its way",
  "Welcome to the club (and to Monday)",
  "Small batch. Big welcome.",
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const body = (request?: FakeRequest): any => request?.body;

const openEditor = async (
  page: Page,
  backend: FakeBackend,
  conversation = fakeConversation()
) => {
  backend
    .project(project)
    .ok("PUT", "/projects/:id/components/styles", {})
    .ok("PUT", "/projects/:id", { project })
    .ok("GET", CONVERSATION, { conversation });
  await page.goto(`/projects/canvas/${project.id}`);
  await expect(page.locator('[id^="workspace-component-item-"]')).toHaveCount(
    1
  );
};

test.describe("✦ Suggest", () => {
  test("offers Subject lines in the Voice, and picking one fills the field", async ({
    page,
    backend,
  }) => {
    await openEditor(page, backend);
    backend.ok("POST", SUGGEST, { suggestions: SUBJECTS });
    await page.getByRole("button", { name: "Style" }).click();

    await page.getByRole("button", { name: "Suggest a subject" }).click();

    const options = page.getByRole("listbox", {
      name: "Suggestions in your Voice",
    });
    await expect(page.getByText("Subject lines in your Voice")).toBeVisible();
    await expect(options.getByRole("option")).toHaveText(SUBJECTS);
    expect(body(backend.requests("POST", SUGGEST)[0])).toEqual({
      field: "subjectLine",
    });

    await options.getByRole("option", { name: SUBJECTS[2] }).click();

    await expect(options).toBeHidden();
    await expect(page.getByLabel("Subject line")).toHaveValue(SUBJECTS[2]);
    // Picking is an ordinary edit: it saves like typing does.
    await expect
      .poll(
        () =>
          body(backend.requests("PUT", `/projects/${project.id}`).at(-1))
            ?.subjectLine
      )
      .toBe(SUBJECTS[2]);
  });

  test("offers Preview text in the Export dialog too", async ({
    page,
    backend,
  }) => {
    await openEditor(page, backend);
    backend
      .ok("GET", "/connectors", { connections: [fakeConnection("convertkit")] })
      .ok("POST", SUGGEST, { suggestions: ["Fresh beans, every Tuesday"] });
    await page.reload();

    await page.getByRole("button", { name: "Export" }).click();
    await page.getByText("Send to Convertkit").click();
    const dialog = page.getByRole("dialog", { name: "Export to Convertkit" });
    await dialog.getByRole("button", { name: "Suggest a preview" }).click();
    await dialog
      .getByRole("option", { name: "Fresh beans, every Tuesday" })
      .click();

    await expect(dialog.getByLabel("Preview text")).toHaveValue(
      "Fresh beans, every Tuesday"
    );
    expect(body(backend.requests("POST", SUGGEST)[0])).toEqual({
      field: "previewText",
    });
  });

  test("says so when Suggest fails, and leaves the field as it was", async ({
    page,
    backend,
  }) => {
    await openEditor(page, backend);
    backend.fail(
      "POST",
      SUGGEST,
      502,
      "The Assistant couldn't suggest anything just now. Try again."
    );
    await page.getByRole("button", { name: "Style" }).click();

    await page.getByRole("button", { name: "Suggest a subject" }).click();

    await expect(
      page.getByText("The Assistant couldn't suggest anything just now.")
    ).toBeVisible();
    await expect(page.getByLabel("Subject line")).toHaveValue("Welcome");
  });
});

test("the Save section popover pre-fills the Assistant's name for the Section", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend);
  backend.ok("POST", SUGGEST, { suggestions: ["Welcome hero with CTA"] });

  const rootId = (banner.json[0] as { id: string }).id;
  await page
    .locator(`#workspace-component-item-0 #${rootId}`)
    .click({ position: { x: 4, y: 4 } });
  await page.getByRole("button", { name: "Save section" }).click();

  const popover = page.getByRole("dialog", { name: "Save to Workspace" });
  await expect(popover.getByLabel("Name")).toHaveValue("Welcome hero with CTA");
  expect(body(backend.requests("POST", SUGGEST)[0])).toEqual({
    field: "sectionName",
    sectionId: banner.id,
  });
});

test.describe("The Brand kit confirm card", () => {
  const proposalTurn = () =>
    streamExample("brand-kit-proposal", {
      sectionId: banner.id,
      turnId: "t000000000000000proposal",
      more: { proposal1: "p00000000000000000000001" },
    });
  const proposal = () =>
    (proposalTurn().events.at(-1)?.data as { turn: { proposals: any[] } }).turn
      .proposals[0];

  test("shows the proposal, and Update Brand kit sends it to the Brand kit", async ({
    page,
    backend,
  }) => {
    await openEditor(page, backend);
    backend.stream("POST", TURNS, proposalTurn().events);
    backend.ok("POST", APPLY, {
      proposal: { ...proposal(), status: "brand-kit" },
      brandKit: fakeBrandKit({
        colors: [
          { name: "Primary", value: "#6B4226" },
          { name: "Accent", value: "#A8552F" },
        ],
      }),
      designChanged: false,
    });

    await page.getByRole("button", { name: "Assistant" }).click();
    await page
      .getByLabel("Message the Assistant")
      .fill("Make this rust colour our accent going forward");
    await page.getByRole("button", { name: "Send" }).click();

    const card = page.getByRole("group", { name: "Brand kit change" });
    await expect(card).toContainText("Accent");
    await expect(card).toContainText("#5C9919");
    await expect(card).toContainText("#A8552F");

    await card.getByRole("button", { name: "Update Brand kit" }).click();

    await expect(card).toContainText("Brand kit updated");
    await expect(
      card.getByRole("button", { name: "Just this email" })
    ).toHaveCount(0);
    const [sent] = backend.requests("POST", APPLY);
    expect(sent.params).toEqual({
      turnId: "t000000000000000proposal",
      proposalId: "p00000000000000000000001",
    });
    expect(body(sent)).toEqual({ to: "brand-kit" });
  });

  test("Just this email applies it to this design, which reloads", async ({
    page,
    backend,
  }) => {
    const turn = fakeTurn({
      message: "Make this rust colour our accent going forward",
      reply: "That changes the Brand kit for every project in your Workspace.",
      proposals: [{ ...proposal(), status: "pending" }],
    });
    await openEditor(page, backend, fakeConversation({ turns: [turn] }));
    backend.ok("POST", APPLY, {
      proposal: { ...proposal(), status: "this-email" },
      brandKit: fakeBrandKit(),
      designChanged: true,
    });
    const reads = backend.requests("GET", `/projects/${project.id}`).length;

    await page.getByRole("button", { name: "Assistant" }).click();
    const card = page.getByRole("group", { name: "Brand kit change" });
    await card.getByRole("button", { name: "Just this email" }).click();

    await expect(card).toContainText("Applied to this email");
    expect(body(backend.requests("POST", APPLY)[0])).toEqual({
      to: "this-email",
    });
    await expect
      .poll(() => backend.requests("GET", `/projects/${project.id}`).length)
      .toBeGreaterThan(reads);
  });
});

test("✦ Fill this in with the Assistant drafts each part and saves what's confirmed", async ({
  page,
  backend,
}) => {
  backend
    .ok("GET", "/relays/google/fonts", { fonts: [fakeGoogleFont("DM Sans")] })
    .ok("GET", BRAND_KIT, {
      brandKit: fakeBrandKit(),
      workspace: { name: "Test Workspace" },
    })
    .ok("PATCH", BRAND_KIT, { brandKit: fakeBrandKit() })
    .on("POST", `${BRAND_KIT}/draft`, (req) => ({
      status: 200,
      json: {
        error: false,
        data: {
          draft:
            body(req).part === "colors"
              ? {
                  colors: [
                    { name: "Primary", value: "#6B4226" },
                    { name: "Surface", value: "#F3E9DC" },
                  ],
                }
              : { fonts: { heading: "Fraunces", body: "DM Sans" } },
        },
      },
    }));
  await page.goto("/workspace/settings/brand-kit");

  await page
    .getByRole("button", { name: "✦ Fill this in with the Assistant" })
    .click();
  const flow = page.getByRole("dialog", {
    name: "Fill in the Brand kit with the Assistant",
  });
  await expect(flow).toContainText("logo");
  await flow.getByRole("button", { name: "Skip" }).click();

  await expect(flow).toContainText("colours");
  await flow
    .getByLabel("Your answer")
    .fill("Espresso brown #6b4226 and a cream, like #F3E9DC");
  await flow.getByRole("button", { name: "Send" }).click();

  // The draft, as the Assistant read it (not the user's own words).
  await expect(flow.getByText("Surface")).toBeVisible();
  // Nothing is saved until it's confirmed.
  expect(backend.requests("PATCH", BRAND_KIT)).toEqual([]);
  expect(body(backend.requests("POST", `${BRAND_KIT}/draft`)[0])).toEqual({
    part: "colors",
    answer: "Espresso brown #6b4226 and a cream, like #F3E9DC",
  });

  await flow.getByRole("button", { name: "Save to Brand kit" }).click();

  await expect
    .poll(() => body(backend.requests("PATCH", BRAND_KIT).at(-1)))
    .toEqual({
      colors: [
        { name: "Primary", value: "#6B4226" },
        { name: "Surface", value: "#F3E9DC" },
      ],
    });
  await expect(flow).toContainText("fonts");
});
