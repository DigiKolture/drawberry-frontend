import { test, expect } from "./support/test";
import {
  fakeConversation,
  fakeProject,
  fakeTurn,
  fakeUser,
  FakeProject,
  FakeSection,
  FakeTurn,
  section,
  streamExample,
} from "./support/data";
import type { FakeBackend } from "./support/fake-backend";
import type { Page } from "@playwright/test";

// Revert (surface 5, option C): a read-only preview of the email before a reply, with a
// banner saying what goes, and the replies that would go faded in the chat.

const ORIGINAL_TITLE = "The Louder They Roar, The Harder They Fall";

const banner = section("Banner 2");
const project = fakeProject({ sections: [banner], subjectLine: "Welcome" });
const TURNS = `/projects/${project.id}/turns`;
const CONVERSATION = `/projects/${project.id}/conversation`;
const PROJECT = `/projects/${project.id}`;
const SAVE = "/projects/:id/components/styles";
const PREVIEW = `${TURNS}/:turnId/revert-preview`;
const REVERT = `${TURNS}/:turnId/revert`;

const mara = fakeUser({
  id: "a0000000000000000000mara",
  firstName: "Mara",
  lastName: "Jensen",
});

const withTitle = (s: FakeSection, text: string): FakeSection => ({
  ...s,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  json: s.json.map((el: any) =>
    el.id === "banner2_title" ? { ...el, textContent: text } : el
  ),
});

// Now: the title was changed since the first reply.
const current = fakeProject({
  ...project,
  sections: [withTitle(banner, "Fresher roast")],
});
const first = fakeTurn({ message: "A welcome email", reply: "Built it." });
const second = fakeTurn({
  message: "Add a line about free shipping",
  reply: "Added it under the CTA.",
  sender: mara,
});

const previewOfFirst = {
  turnId: first.id,
  design: {
    components: project.components,
    style: project.style,
    subjectLine: project.subjectLine,
  },
  drops: { laterTurns: 1, laterTurnIds: [second.id], manualEdits: true },
};

const openEditor = async (
  page: Page,
  backend: FakeBackend,
  shown: FakeProject = current,
  conversation = fakeConversation({ turns: [first, second] })
) => {
  backend
    .project(shown)
    .ok("PUT", SAVE, {})
    .ok("GET", CONVERSATION, { conversation });
  await page.goto(`/projects/canvas/${project.id}`);
  await expect(page.locator('[id^="workspace-component-item-"]')).toHaveCount(
    1
  );
  await page.getByRole("button", { name: "Assistant" }).click();
  const drawer = page.getByRole("region", { name: "Assistant" });
  return { drawer, turns: drawer.locator('[data-test="assistant-turn"]') };
};

const title = (page: Page) =>
  page.locator("#workspace-component-item-0 #banner2_title");

const revertBanner = (page: Page) =>
  page.getByRole("region", { name: "Revert preview" });

const startPreview = async (page: Page, backend: FakeBackend) => {
  backend.ok("GET", PREVIEW, previewOfFirst);
  const opened = await openEditor(page, backend);
  await expect(title(page)).toHaveText("Fresher roast");
  await opened.turns.nth(0).getByRole("button", { name: "Revert" }).click();
  await expect(revertBanner(page)).toBeVisible();
  return opened;
};

test("every reply offers Revert, which previews the email before it, read-only, and fades the replies it drops", async ({
  page,
  backend,
}) => {
  backend.ok("GET", PREVIEW, previewOfFirst);
  const { turns } = await openEditor(page, backend);
  await expect(turns.getByRole("button", { name: "Revert" })).toHaveCount(2);

  await turns.nth(0).getByRole("button", { name: "Revert" }).click();

  await expect(revertBanner(page)).toContainText(
    "Previewing the email before this reply. This also drops 1 later Assistant change and the edits made by hand since."
  );
  await expect(title(page)).toHaveText(ORIGINAL_TITLE);
  expect(backend.requests("GET", PREVIEW)[0].params.turnId).toBe(first.id);
  await expect(turns.nth(0)).toContainText("Previewing");
  await expect(turns.nth(1)).toHaveClass(/fading/);
  await expect(turns.nth(0)).not.toHaveClass(/fading/);

  // Read-only: nothing on the Canvas takes a click, and nothing can be sent.
  await expect(page.locator(".canvas__container")).toHaveClass(
    /assistant__locked/
  );
  await title(page).click({ force: true });
  await expect(page.locator("#workspace-component-item-0")).not.toHaveClass(
    /focused/
  );
  await expect(page.getByLabel("Message the Assistant")).toBeDisabled();
});

test("Cancel puts the email back as it was and sends nothing", async ({
  page,
  backend,
}) => {
  const { turns } = await startPreview(page, backend);

  await revertBanner(page).getByRole("button", { name: "Cancel" }).click();

  await expect(revertBanner(page)).toBeHidden();
  await expect(title(page)).toHaveText("Fresher roast");
  await expect(turns.nth(1)).not.toHaveClass(/fading/);
  await expect(page.locator(".canvas__container")).not.toHaveClass(
    /assistant__locked/
  );
  await expect(page.getByLabel("Message the Assistant")).toBeEnabled();
  expect(backend.requests("POST", REVERT)).toEqual([]);
  expect(backend.requests("PUT", SAVE)).toEqual([]);
});

test("confirming reverts, reloads the design and recompiles, and the dropped replies stay, marked reverted", async ({
  page,
  backend,
}) => {
  const { turns } = await startPreview(page, backend);
  const reverted: FakeTurn[] = [
    { ...first, status: "reverted" },
    { ...second, status: "reverted" },
  ];
  backend
    .ok("POST", REVERT, { reverted })
    .ok("GET", PROJECT, { project })
    .ok("GET", CONVERSATION, {
      conversation: fakeConversation({ turns: reverted }),
    });

  await revertBanner(page).getByRole("button", { name: "Revert" }).click();

  await expect(revertBanner(page)).toBeHidden();
  expect(backend.requests("POST", REVERT)[0].params.turnId).toBe(first.id);
  await expect(title(page)).toHaveText(ORIGINAL_TITLE);
  await expect.poll(() => backend.requests("PUT", SAVE).length).toBe(1);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const saved: any = backend.requests("PUT", SAVE)[0].body;
  expect(saved.compiledHtml).toContain(ORIGINAL_TITLE);
  await expect(turns).toHaveCount(2);
  await expect(turns.nth(0)).toContainText("Reverted");
  await expect(turns.nth(1)).toContainText("Reverted");
  await expect(turns.getByRole("button", { name: "Revert" })).toHaveCount(0);
  await expect(page.locator(".canvas__container")).not.toHaveClass(
    /assistant__locked/
  );
});

// Run my Turn (the simple-edit example), then press Cmd+Z with the backend saying
// reverting it would drop `drops`.
const turnThenCmdZ = async (
  page: Page,
  backend: FakeBackend,
  drops: typeof previewOfFirst.drops
) => {
  const { drawer } = await openEditor(
    page,
    backend,
    project,
    fakeConversation()
  );
  const turnId = "t000000000000000000cmdz";
  const { events } = streamExample("simple-edit", {
    sectionId: banner.id,
    turnId,
  });
  backend.stream("POST", TURNS, events);
  const end = events[events.length - 1].data as { turn: FakeTurn };
  // The project as it reads back: changed by the Turn, then back as it was.
  backend.on("GET", PROJECT, () => {
    const revertedYet = backend.requests("POST", REVERT).length > 0;
    return {
      json: {
        error: false,
        message: null,
        data: {
          project: revertedYet
            ? project
            : fakeProject({
                ...project,
                sections: [
                  withTitle(banner, "Roasted Tuesday, at your door by Friday"),
                ],
              }),
        },
      },
    };
  });
  backend.ok("GET", PREVIEW, { ...previewOfFirst, turnId, drops });
  backend.ok("POST", REVERT, {
    reverted: [{ ...end.turn, status: "reverted" }],
  });
  await page
    .getByLabel("Message the Assistant")
    .fill("Make the headline warmer, and bigger");
  await page.getByRole("button", { name: "Send" }).click();
  await expect.poll(() => backend.requests("PUT", SAVE).length).toBe(2);
  await expect(page.getByLabel("Message the Assistant")).toBeEnabled();
  await expect(title(page)).toHaveText(
    "Roasted Tuesday, at your door by Friday"
  );
  backend.ok("GET", CONVERSATION, {
    conversation: fakeConversation({
      turns: [{ ...end.turn, status: "reverted" }],
    }),
  });

  await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
  await page.keyboard.press("Control+z");
  return { drawer, turnId };
};

test("Cmd+Z right after a Turn reverts it, without the preview", async ({
  page,
  backend,
}) => {
  const { drawer, turnId } = await turnThenCmdZ(page, backend, {
    laterTurns: 0,
    laterTurnIds: [],
    manualEdits: false,
  });

  await expect.poll(() => backend.requests("POST", REVERT).length).toBe(1);
  expect(backend.requests("POST", REVERT)[0].params.turnId).toBe(turnId);
  await expect(revertBanner(page)).toHaveCount(0);
  await expect(title(page)).toHaveText(ORIGINAL_TITLE);
  await expect(drawer.locator('[data-test="assistant-turn"]')).toContainText(
    "Reverted"
  );
});

test("Cmd+Z after a Turn shows the preview instead when a teammate's Turn came since", async ({
  page,
  backend,
}) => {
  await turnThenCmdZ(page, backend, {
    laterTurns: 1,
    laterTurnIds: [second.id],
    manualEdits: false,
  });

  await expect(revertBanner(page)).toContainText(
    "This also drops 1 later Assistant change."
  );
  expect(backend.requests("POST", REVERT)).toEqual([]);
});
