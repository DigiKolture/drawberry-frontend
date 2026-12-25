import { test, expect } from "./support/test";
import {
  fakeConversation,
  fakeImageFile as image,
  fakeProject,
  fakeTurn,
  fakeUploadedImage as uploaded,
  section,
  streamExample,
} from "./support/data";
import type { FakeBackend, FakeRequest } from "./support/fake-backend";
import type { Page } from "@playwright/test";

// Attachments (ticket 12): images attached in the composer each get a role label,
// prefilled with the backend's guess, that flips "In email" ⇄ "Reference" in one click;
// ✕ removes one; the roles go with the message, and sent messages keep the labels.

const banner = section("Banner 2");
const project = fakeProject({ sections: [banner] });
const empty = fakeProject({ name: "Untitled project" });
const SAVE = "/projects/:id/components/styles";
const UPLOAD = "/utils/upload/image";
const ROLES = "/projects/:id/attachments/roles";
const turnsOf = (id: string) => `/projects/${id}/turns`;

/**
 * Uploads answer with a URL per image, in order. The role guess says "In email" for
 * each, except the uploads `guessReference` names, as the backend would for a page
 * screenshot.
 */
const fakeUploads = (backend: FakeBackend) => {
  let count = 0;
  const references = new Set<string>();
  backend.on("POST", UPLOAD, () => ({
    json: { error: false, message: "Uploaded", url: uploaded(++count) },
  }));
  backend.on("POST", ROLES, (req: FakeRequest) => {
    const { urls } = req.body as { urls: string[] };
    return {
      json: {
        error: false,
        message: null,
        data: {
          roles: urls.map((url) => ({
            url,
            role: references.has(url) ? "reference" : "asset",
          })),
        },
      },
    };
  });
  return {
    /** The n-th upload will be guessed a Reference. */
    guessReference: (n: number) => references.add(uploaded(n)),
  };
};

const openEditor = async (page: Page, backend: FakeBackend, open = project) => {
  backend
    .project(open)
    .ok("PUT", SAVE, {})
    .ok("GET", `/projects/${open.id}/conversation`, {
      conversation: fakeConversation(),
    });
  await page.goto(`/projects/canvas/${open.id}`);
};

const openAssistant = async (page: Page) => {
  await expect(page.locator('[id^="workspace-component-item-"]')).toHaveCount(
    1
  );
  await page.getByRole("button", { name: "Assistant" }).click();
  return page.getByRole("region", { name: "Assistant" });
};

const composerOf = (page: Page) => page.locator(".assistant__composer");
const roles = (scope: ReturnType<Page["locator"]>) =>
  scope.locator('[data-test="assistant-attachment-role"]');
const sentBody = async (backend: FakeBackend, id: string) => {
  await expect.poll(() => backend.requests("POST", turnsOf(id)).length).toBe(1);
  return backend.requests("POST", turnsOf(id))[0].body;
};

test("each image's label prefills with the guess, flips in one click, and the role is sent", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend);
  const uploads = fakeUploads(backend);
  uploads.guessReference(2);
  const { events } = streamExample("simple-edit", { sectionId: banner.id });
  backend.stream("POST", turnsOf(project.id), events.slice(0, 1), {
    keepOpen: true,
  });
  await openAssistant(page);
  const composer = composerOf(page);

  await composer
    .locator('[data-test="assistant-attach-input"]')
    .setInputFiles([image("mug.png"), image("screenshot.png")]);

  await expect(roles(composer)).toHaveText(["In email", "Reference"]);
  await roles(composer).first().click();
  await expect(roles(composer)).toHaveText(["Reference", "Reference"]);
  await roles(composer).first().click();
  await expect(roles(composer)).toHaveText(["In email", "Reference"]);

  await page
    .getByLabel("Message the Assistant")
    .fill("Use my mug, vibe like this");
  await page.getByRole("button", { name: "Send" }).click();

  expect(await sentBody(backend, project.id)).toEqual({
    message: "Use my mug, vibe like this",
    attachments: [
      { url: uploaded(1), role: "asset" },
      { url: uploaded(2), role: "reference" },
    ],
  });
  // The guess was asked for once, for both uploaded images.
  expect(backend.requests("POST", ROLES).map((r) => r.body)).toEqual([
    { urls: [uploaded(1), uploaded(2)] },
  ]);
  await expect(roles(composer)).toHaveCount(0);
});

test("✕ on hover removes an attachment before sending", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend);
  fakeUploads(backend);
  const { events } = streamExample("simple-edit", { sectionId: banner.id });
  backend.stream("POST", turnsOf(project.id), events.slice(0, 1), {
    keepOpen: true,
  });
  await openAssistant(page);
  const composer = composerOf(page);
  await composer
    .locator('[data-test="assistant-attach-input"]')
    .setInputFiles([image("a.png"), image("b.png")]);
  await expect(roles(composer)).toHaveText(["In email", "In email"]);

  const first = composer.locator('[data-test="assistant-attachment"]').first();
  const remove = first.getByRole("button", { name: "Remove image 1" });
  await expect(remove).toHaveCSS("opacity", "0");
  await first.hover();
  await expect(remove).toHaveCSS("opacity", "1");
  await remove.click();

  await expect(roles(composer)).toHaveCount(1);
  await page.getByLabel("Message the Assistant").fill("Use this one");
  await page.getByRole("button", { name: "Send" }).click();

  expect(await sentBody(backend, project.id)).toEqual({
    message: "Use this one",
    attachments: [{ url: uploaded(2), role: "asset" }],
  });
});

test("sent messages show each image's role label, and stock photo credits", async ({
  page,
  backend,
}) => {
  backend.project(project).ok("GET", `/projects/${project.id}/conversation`, {
    conversation: fakeConversation({
      turns: [
        fakeTurn({
          message: "Use my mug, in the style of this",
          attachments: [
            { url: uploaded(1), role: "asset" },
            { url: uploaded(2), role: "reference" },
          ],
          reply: "Your mug is in, in the style of your reference.",
          changes: [
            {
              kind: "attribute",
              sectionId: banner.id,
              elementId: "banner2_bannerImage",
              description: "Banner image: new image",
              attributions: [
                {
                  provider: "Unsplash",
                  photographer: "Nathan Dumlao",
                  photographerUrl: "https://unsplash.com/@nate_dumlao",
                  sourceUrl: "https://unsplash.com/",
                  text: "Photo by Nathan Dumlao on Unsplash",
                },
              ],
            },
          ],
        }),
      ],
    }),
  });
  await page.goto(`/projects/canvas/${project.id}`);
  const drawer = await openAssistant(page);

  const turn = drawer.locator('[data-test="assistant-turn"]');
  await expect(roles(turn)).toHaveText(["In email", "Reference"]);
  // Fixed on a sent message: nothing to flip or remove.
  await expect(turn.getByRole("button", { name: "In email" })).toHaveCount(0);
  await expect(turn.getByRole("button", { name: /Remove image/ })).toHaveCount(
    0
  );
  // A stock photo it placed shows its credit in the change list.
  await turn.getByRole("button", { name: /1 change/ }).click();
  await expect(turn.locator('[data-test="assistant-credit"]')).toHaveText(
    "Photo by Nathan Dumlao on Unsplash"
  );
  await expect(
    turn.getByRole("link", { name: "Nathan Dumlao" })
  ).toHaveAttribute("href", "https://unsplash.com/@nate_dumlao");
});

test("the empty-project prompt takes images too, and sends them with the brief", async ({
  page,
  backend,
}) => {
  await openEditor(page, backend, empty);
  const uploads = fakeUploads(backend);
  uploads.guessReference(1);
  const [started] = streamExample("simple-edit", { sectionId: "" }).events;
  // The backend answers with the Turn as it stored it, images included.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { turn } = started.data as any;
  turn.attachments = [{ url: uploaded(1), role: "reference" }];
  backend.stream("POST", turnsOf(empty.id), [started], { keepOpen: true });
  const prompt = page.getByRole("region", { name: "What are we sending?" });

  await prompt
    .locator('[data-test="assistant-attach-input"]')
    .setInputFiles([image("screenshot.png")]);
  await expect(roles(prompt)).toHaveText(["Reference"]);
  await prompt
    .getByLabel("Describe your email")
    .fill("A launch email like this");
  await prompt.getByRole("button", { name: "Send" }).click();

  expect(await sentBody(backend, empty.id)).toEqual({
    message: "A launch email like this",
    attachments: [{ url: uploaded(1), role: "reference" }],
  });
  // It moved into the drawer, with its label.
  const drawer = page.getByRole("region", { name: "Assistant" });
  await expect(
    roles(drawer.locator('[data-test="assistant-turn"]'))
  ).toHaveText(["Reference"]);
});
