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
