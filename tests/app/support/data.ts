import * as fs from "fs";
import * as path from "path";

// Fake records shaped like the real backend's responses. Sections come from the stock
// Component items the golden Compile tests already use, so they render like the real thing.

interface StockComponentItem {
  name: string;
  defaultHtml: string;
  json: unknown[];
}

const STOCK: StockComponentItem[] = JSON.parse(
  fs.readFileSync(
    path.resolve(__dirname, "../../golden/fixtures/stock-components.json"),
    "utf8"
  )
);

export const STOCK_SECTION_NAMES = STOCK.map(({ name }) => name);

let nextId = 1;
const fakeId = (prefix: string): string =>
  `${prefix}${String(nextId++).padStart(24 - prefix.length, "0")}`;

export interface FakeUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  verified: boolean;
  // The user's Workspace (still `company` on the backend).
  company: string;
}

export const WORKSPACE_ID = "a00000000000000workspace";

export const fakeUser = (overrides: Partial<FakeUser> = {}): FakeUser => ({
  id: "a0000000000000000000user",
  firstName: "Test",
  lastName: "User",
  email: "test.user@example.test",
  verified: true,
  company: WORKSPACE_ID,
  ...overrides,
});

export interface FakeBrandKit {
  logo: string;
  colors: { name: string; value: string }[];
  fonts: { heading: string; body: string };
  voice: { tone: string[]; do: string[]; dont: string[]; example: string };
}

// A Workspace's Brand kit as GET /workspaces/:id/brand-kit returns it. Empty by default,
// as for a Workspace that never set one.
export const fakeBrandKit = (
  overrides: Partial<FakeBrandKit> = {}
): FakeBrandKit => ({
  logo: "",
  colors: [],
  fonts: { heading: "", body: "" },
  voice: { tone: [], do: [], dont: [], example: "" },
  ...overrides,
});

// A fuller kit, for a coffee brand.
export const BEAN_AND_BREW_KIT = fakeBrandKit({
  logo: "https://res.cloudinary.test/bean-and-brew/logo.png",
  colors: [
    { name: "Primary", value: "#6B4226" },
    { name: "Text", value: "#2B211B" },
    { name: "Accent", value: "#C79C6E" },
  ],
  fonts: { heading: "Fraunces", body: "DM Sans" },
  voice: {
    tone: ["warm", "playful"],
    do: ["Short sentences"],
    dont: ["Exclamation overload"],
    example: "Small-batch, roasted Tuesday, at your door by Friday.",
  },
});

// Google Fonts as GET /relays/google/fonts lists them.
export const fakeGoogleFont = (
  family: string,
  category = "sans-serif"
): { family: string; category: string; variants: string[]; files: object } => ({
  family,
  category,
  variants: ["regular", "700"],
  files: {},
});

export interface FakeConnection {
  id: string;
  connectorKey: string;
  accountEmail: string;
}

// A connected app, as GET /connectors lists it.
export const fakeConnection = (
  connectorKey: string,
  overrides: Partial<FakeConnection> = {}
): FakeConnection => ({
  id: `conn-${connectorKey}`,
  connectorKey,
  accountEmail: "me@brand.test",
  ...overrides,
});

export interface FakeSection {
  id: string;
  project: string;
  componentItem: { id: string; name: string };
  json: unknown[];
  html: string;
  version: number;
  componentItemHistory: string | null;
}

// A Section placed from the named stock Component item (see STOCK_SECTION_NAMES).
export const section = (
  name: string,
  overrides: Partial<FakeSection> = {}
): FakeSection => {
  const stock = STOCK.find((item) => item.name === name);
  if (!stock) {
    throw new Error(
      `No stock Section "${name}". Pick one of: ${STOCK_SECTION_NAMES.join(
        ", "
      )}`
    );
  }
  return {
    id: fakeId("c"),
    project: "",
    componentItem: { id: fakeId("i"), name: stock.name },
    json: JSON.parse(JSON.stringify(stock.json)),
    html: stock.defaultHtml
      .replace(/^<html><head><\/head><body>/, "")
      .replace(/<\/body><\/html>$/, ""),
    version: 1,
    componentItemHistory: null,
    ...overrides,
  };
};

export interface FakeProject {
  id: string;
  name: string;
  slug: string;
  user: string;
  projectFolder: string | null;
  active: boolean;
  subjectLine: string;
  components: FakeSection[];
  style: {
    layout: string;
    backgroundColor: string;
    fontFamily: string;
    buttonColor: string;
    backgroundImage: string;
    previewText: string;
  };
  createdAt: string;
  updatedAt: string;
}

export const fakeProject = ({
  sections = [],
  ...overrides
}: Partial<Omit<FakeProject, "components">> & {
  sections?: FakeSection[];
} = {}): FakeProject => {
  const id = overrides.id || fakeId("p");
  return {
    id,
    name: "Test project",
    slug: "test-project",
    user: fakeUser().id,
    projectFolder: null,
    active: true,
    subjectLine: "",
    style: {
      layout: "collapsed",
      backgroundColor: "#FFFFFF",
      fontFamily: "'DM Sans', Helvetica, Arial, sans-serif",
      buttonColor: "",
      backgroundImage: "",
      previewText: "",
    },
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
    components: sections.map((s) => ({ ...s, project: id })),
  };
};

export interface FakeCategory {
  id: string;
  _id: string;
  name: string;
  description: string;
  status: boolean;
  items: { id: string; _id: string; name: string; component: string }[];
}

// A Category of the Component library, as GET /components lists it.
export const fakeCategory = (
  name: string,
  items: { id: string; name: string }[] = []
): FakeCategory => {
  const id = fakeId("k");
  return {
    id,
    _id: id,
    name,
    description: name,
    status: true,
    items: items.map((item) => ({ ...item, _id: item.id, component: id })),
  };
};

export interface FakeSavedComponentItem {
  id: string;
  name: string;
  category: string;
  html: string;
  json: unknown[];
  version: number;
  savedBy: { id: string; firstName: string; lastName: string } | null;
  createdAt: string;
}

// A Saved component item, as GET /workspaces/:id/saved-component-items lists it. Its design
// is a stock Section's (Banner 2 by default).
export const fakeSavedComponentItem = ({
  from = "Banner 2",
  savedBy = fakeUser(),
  ...overrides
}: Partial<Omit<FakeSavedComponentItem, "savedBy">> & {
  from?: string;
  savedBy?: Pick<FakeUser, "id" | "firstName" | "lastName"> | null;
} = {}): FakeSavedComponentItem => {
  const { html, json } = section(from);
  return {
    id: fakeId("s"),
    name: from,
    category: fakeId("k"),
    html,
    json,
    version: 1,
    savedBy: savedBy && {
      id: savedBy.id,
      firstName: savedBy.firstName,
      lastName: savedBy.lastName,
    },
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
};

// --- The Assistant --------------------------------------------------------------------

export interface FakeTurn {
  id: string;
  status: "running" | "done" | "stopped" | "failed" | "reverted";
  message: string;
  scope: { type: string; label: string; [key: string]: unknown } | null;
  quickAction: { kind: string; option: string | null } | null;
  attachments: { url: string; role: "asset" | "reference" }[];
  reply: string;
  changes: {
    kind: string;
    sectionId: string;
    elementId: string;
    description: string;
    attributions?: {
      provider: string;
      photographer: string;
      photographerUrl: string;
      sourceUrl: string;
      text: string;
    }[];
  }[];
  followUps: string[];
  proposals: {
    id: string;
    part: "color" | "font" | "logo" | "tone";
    name?: string;
    role?: "heading" | "body";
    before: string | string[];
    after: string | string[];
    thisEmail: boolean;
    status: "pending" | "brand-kit" | "this-email";
  }[];
  error: string;
  usage: { inputTokens: number; outputTokens: number };
  sender: { id: string; firstName: string; lastName: string } | null;
  createdAt: string;
  endedAt: string | null;
}

// A Turn as GET /projects/:id/conversation lists it, sent by the signed-in user.
export const fakeTurn = ({
  sender = fakeUser(),
  ...overrides
}: Partial<Omit<FakeTurn, "sender">> & {
  sender?: Pick<FakeUser, "id" | "firstName" | "lastName">;
} = {}): FakeTurn => ({
  id: fakeId("t"),
  status: "done",
  message: "Make the headline warmer",
  scope: null,
  quickAction: null,
  attachments: [],
  reply: "Warmer now.",
  changes: [],
  followUps: [],
  proposals: [],
  error: "",
  usage: { inputTokens: 100, outputTokens: 20 },
  sender: {
    id: sender.id,
    firstName: sender.firstName,
    lastName: sender.lastName,
  },
  createdAt: "2026-01-01T00:00:00.000Z",
  endedAt: "2026-01-01T00:00:10.000Z",
  ...overrides,
});

export interface FakeConversation {
  id: string | null;
  turns: FakeTurn[];
  hasMore: boolean;
  runningTurn: FakeTurn | null;
  model: string;
}

export const fakeConversation = (
  overrides: Partial<FakeConversation> = {}
): FakeConversation => ({
  id: overrides.turns?.length || overrides.runningTurn ? fakeId("v") : null,
  turns: [],
  hasMore: false,
  runningTurn: null,
  model: "Sonnet 5.6",
  ...overrides,
});

interface StreamExample {
  message: string;
  events: { event: string; data: unknown }[];
}

// The shared stream examples (kept identical in the backend's tests, which check the real
// stream matches them). Placeholders are filled from the faked project.
const STREAM_EXAMPLES: { examples: Record<string, StreamExample> } = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "turn-stream-examples.json"), "utf8")
);

export const streamExample = (
  name: string,
  vars: {
    sectionId: string;
    turnId?: string;
    user?: FakeUser;
    /** The other placeholders an example uses ($projectId, $newSection1…). */
    more?: Record<string, string>;
  }
): StreamExample => {
  const example = STREAM_EXAMPLES.examples[name];
  if (!example) throw new Error(`No stream example "${name}"`);
  const user = vars.user ?? fakeUser();
  const values: Record<string, string> = {
    sectionId: vars.sectionId,
    turnId: vars.turnId ?? fakeId("t"),
    userId: user.id,
    now: "2026-01-01T00:00:00.000Z",
    ...vars.more,
  };
  // Longest names first, as one may start with another ("$newSection1", "$newSection10").
  const names = Object.keys(values).sort((a, b) => b.length - a.length);
  return JSON.parse(
    JSON.stringify(example).replace(
      new RegExp(`\\$(${names.join("|")})`, "g"),
      (match, key) => values[key]
    )
  );
};

// --- Attachments ----------------------------------------------------------------------

const ONE_PIXEL_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64"
);

// An image file to attach, for setInputFiles.
export const fakeImageFile = (name: string) => ({
  name,
  mimeType: "image/png",
  buffer: ONE_PIXEL_PNG,
});

// The URL the image upload gives the n-th image.
export const fakeUploadedImage = (n: number): string =>
  `https://res.cloudinary.com/drawberry/image/upload/v1/assistant/upload-${n}.png`;
