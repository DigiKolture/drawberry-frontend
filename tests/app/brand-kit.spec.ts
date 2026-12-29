import { test, expect } from "./support/test";
import {
  BEAN_AND_BREW_KIT,
  fakeBrandKit,
  fakeGoogleFont,
  fakeProject,
  FakeBrandKit,
  section,
  WORKSPACE_ID,
} from "./support/data";
import type { FakeBackend, FakeRequest } from "./support/fake-backend";

const BRAND_KIT = `/workspaces/${WORKSPACE_ID}/brand-kit`;
const SETTINGS = "/workspace/settings/brand-kit";
const WORKSPACE_WIDE = "Changes here apply to every project in this Workspace.";

const project = fakeProject({ sections: [section("Call to action 2")] });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const body = (request?: FakeRequest): any => request?.body;
const brandKitUpdates = (backend: FakeBackend) =>
  backend.requests("PATCH", BRAND_KIT).map(body);

/** The Brand kit, and a PATCH that answers with whatever was sent merged into it. */
const fakeBrandKitApi = (backend: FakeBackend, kit = fakeBrandKit()) => {
  let current = kit;
  return backend
    .ok("GET", "/relays/google/fonts", {
      fonts: [
        fakeGoogleFont("DM Sans"),
        fakeGoogleFont("Fraunces", "serif"),
        fakeGoogleFont("Inter"),
      ],
    })
    .ok("GET", BRAND_KIT, { brandKit: kit })
    .on("PATCH", BRAND_KIT, (req) => {
      const update = req.body as Partial<FakeBrandKit>;
      current = {
        ...current,
        ...update,
        fonts: { ...current.fonts, ...update.fonts },
        voice: { ...current.voice, ...update.voice },
      };
      return {
        status: 200,
        json: { error: false, data: { brandKit: current } },
      };
    });
};

const openEditor = async (
  page: import("@playwright/test").Page,
  backend: FakeBackend,
  kit = fakeBrandKit()
) => {
  backend
    .project(project)
    .ok("PUT", "/projects/:id/components/styles", {})
    .ok("PUT", "/projects/:id", { project });
  fakeBrandKitApi(backend, kit);
  await page.goto(`/projects/canvas/${project.id}`);
  await page.getByRole("button", { name: "Style" }).click();
};

test.describe("the Workspace settings page", () => {
  test("is reachable from the user menu, on the Brand kit tab", async ({
    page,
    backend,
  }) => {
    await openEditor(page, backend);

    await page.locator(".sidebar__nav__bottom__initials").click();
    await page.getByText("Workspace settings").click();

    await expect(page).toHaveURL(new RegExp(`${SETTINGS}$`));
    await expect(
      page.getByRole("link", { name: "Brand kit", exact: true })
    ).toHaveAttribute("aria-current", "page");
    await expect(
      page.getByRole("heading", { name: "Brand kit", exact: true })
    ).toBeVisible();
    await expect(page.getByText(WORKSPACE_WIDE)).toBeVisible();
  });

  test("shows the saved Brand kit", async ({ page, backend }) => {
    fakeBrandKitApi(backend, BEAN_AND_BREW_KIT);
    await page.goto(SETTINGS);

    await expect(page.getByRole("img", { name: "Logo" })).toHaveAttribute(
      "src",
      BEAN_AND_BREW_KIT.logo
    );
    await expect(page.getByLabel("Name of colour 1")).toHaveValue("Primary");
    await expect(page.getByLabel("Hex of colour 1")).toHaveValue("#6B4226");
    await expect(page.getByLabel("Heading font")).toHaveValue("Fraunces");
    await expect(page.getByLabel("Body font")).toHaveValue("DM Sans");
    await expect(page.getByText("email-safe fallbacks")).toBeVisible();
    await expect(
      page.getByRole("list", { name: "Tone words" }).getByRole("listitem")
    ).toHaveText([/warm/, /playful/]);
    await expect(page.getByLabel("Example copy")).toHaveValue(
      BEAN_AND_BREW_KIT.voice.example
    );
  });

  test("sends each edit as an update", async ({ page, backend }) => {
    fakeBrandKitApi(backend);
    await page.goto(SETTINGS);

    await page.getByRole("button", { name: "Add colour" }).click();
    await expect
      .poll(() => brandKitUpdates(backend).at(-1))
      .toEqual({
        colors: [{ name: "Primary", value: "#000000" }],
      });

    await page.getByLabel("Hex of colour 1").fill("#6b4226");
    await page.getByLabel("Hex of colour 1").press("Enter");
    await expect
      .poll(() => brandKitUpdates(backend).at(-1))
      .toEqual({
        colors: [{ name: "Primary", value: "#6B4226" }],
      });

    await page.getByLabel("Heading font").selectOption("Fraunces");
    await expect
      .poll(() => brandKitUpdates(backend).at(-1))
      .toEqual({
        fonts: { heading: "Fraunces" },
      });

    await page.getByLabel("Add a tone word").fill("warm");
    await page.getByLabel("Add a tone word").press("Enter");
    await expect
      .poll(() => brandKitUpdates(backend).at(-1))
      .toEqual({
        voice: { tone: ["warm"] },
      });

    await page.getByLabel("Add a Do rule").fill("Short sentences");
    await page.getByLabel("Add a Do rule").press("Enter");
    await expect
      .poll(() => brandKitUpdates(backend).at(-1))
      .toEqual({
        voice: { do: ["Short sentences"] },
      });

    await page.getByLabel("Example copy").fill("At your door by Friday.");
    await page.getByLabel("Example copy").blur();
    await expect
      .poll(() => brandKitUpdates(backend).at(-1))
      .toEqual({
        voice: { example: "At your door by Friday." },
      });
  });

  test("keeps what's being typed when an earlier edit finishes saving", async ({
    page,
    backend,
  }) => {
    fakeBrandKitApi(backend);
    let finishSaving: () => void = () => undefined;
    const saving = new Promise<void>((resolve) => (finishSaving = resolve));
    backend.on("PATCH", BRAND_KIT, async (req) => {
      await saving;
      const kit = { ...fakeBrandKit(), ...(req.body as Partial<FakeBrandKit>) };
      // What the backend adds shows when the save has landed.
      kit.voice = { ...kit.voice, tone: ["saved"] };
      return { status: 200, json: { error: false, data: { brandKit: kit } } };
    });
    await page.goto(SETTINGS);

    await page.getByRole("button", { name: "Add colour" }).click();
    await page.getByLabel("Name of colour 1").fill("Rust");
    const example = page.getByLabel("Example copy");
    await example.pressSequentially("At your door");
    finishSaving();
    await expect(
      page.getByRole("list", { name: "Tone words" }).getByRole("listitem")
    ).toHaveText([/saved/]);

    await expect(example).toHaveValue("At your door");
  });
});

test.describe("in the editor", () => {
  test("the Style drawer's Brand kit row opens the editor over the Canvas, which saves", async ({
    page,
    backend,
  }) => {
    await openEditor(page, backend, BEAN_AND_BREW_KIT);

    await page.getByRole("button", { name: "Edit Brand kit" }).click();

    const panel = page.getByRole("dialog", { name: "Brand kit" });
    await expect(panel).toBeVisible();
    await expect(panel.getByText(WORKSPACE_WIDE)).toBeVisible();
    await expect(
      panel.getByRole("link", { name: "Open full page" })
    ).toHaveAttribute("href", SETTINGS);

    await panel.getByLabel("Add a tone word").fill("unpretentious");
    await panel.getByLabel("Add a tone word").press("Enter");
    await expect
      .poll(() => brandKitUpdates(backend).at(-1))
      .toEqual({
        voice: { tone: ["warm", "playful", "unpretentious"] },
      });

    await panel.getByRole("button", { name: "Close Brand kit" }).click();
    await expect(panel).toBeHidden();
  });

  test("the colour picker lists Brand kit colours first and adds the picked colour to the kit", async ({
    page,
    backend,
  }) => {
    await openEditor(page, backend, BEAN_AND_BREW_KIT);

    await page.getByRole("button", { name: "Background colour" }).click();
    const kitColours = page.getByRole("group", { name: "Brand kit colours" });
    await expect(kitColours.getByRole("button")).toHaveCount(3);
    await expect(
      page.getByText("every project in this Workspace")
    ).toBeVisible();

    await kitColours.getByRole("button", { name: "Accent #C79C6E" }).click();
    await expect(
      page.getByRole("button", { name: /Add #C79C6E to Brand kit/ })
    ).toBeHidden();

    await page.locator(".vc-sketch-field--double input").fill("A8552F");
    await page
      .getByRole("button", { name: "＋ Add #A8552F to Brand kit" })
      .click();

    await expect
      .poll(() => brandKitUpdates(backend).at(-1))
      .toEqual({
        colors: [
          ...BEAN_AND_BREW_KIT.colors,
          { name: "Surface", value: "#A8552F" },
        ],
      });
  });

  test("the font dropdown lists Brand kit fonts first and adds another font to the kit", async ({
    page,
    backend,
  }) => {
    await openEditor(page, backend, BEAN_AND_BREW_KIT);

    await page.getByRole("button", { name: "Font", exact: true }).click();
    const fonts = page.getByRole("dialog", { name: "Fonts" });
    const lists = fonts.getByRole("list");
    await expect(lists.first()).toHaveAccessibleName("Brand kit fonts");
    await expect(lists.first().getByRole("listitem")).toHaveText([
      /Fraunces.*Headings/,
      /DM Sans.*Body/,
    ]);

    const inter = fonts
      .getByRole("list", { name: "All fonts" })
      .getByRole("listitem")
      .filter({ hasText: "Inter" });
    await inter.getByRole("button", { name: "＋ Kit" }).click();
    await inter.getByRole("button", { name: "as Body" }).click();

    await expect
      .poll(() => brandKitUpdates(backend).at(-1))
      .toEqual({
        fonts: { body: "Inter" },
      });
  });
});

test("Compile gives a Brand kit font email-safe fallbacks", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend, BEAN_AND_BREW_KIT);

  // Pick the kit's heading font for the whole email, from the Brand kit group.
  await page.getByRole("button", { name: "Font", exact: true }).click();
  await page
    .getByRole("list", { name: "Brand kit fonts" })
    .getByRole("button", { name: "Fraunces" })
    .click();

  const saves = () =>
    backend
      .requests("PUT", "/projects/:id/components/styles")
      .map((r) => body(r)?.compiledHtml as string | undefined);
  await expect
    .poll(() => saves().some((html) => html?.includes("Fraunces")), {
      timeout: 15_000,
    })
    .toBe(true);
  const compiled = saves()
    .filter((html) => html?.includes("Fraunces"))
    .at(-1);
  expect(compiled).toContain(
    "font-family: Fraunces, Georgia, 'Times New Roman', Times, serif"
  );
});
