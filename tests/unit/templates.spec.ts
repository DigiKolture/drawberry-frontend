// The store's actions call the API; nothing here should reach it.
jest.mock("@/services/api", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));
// history.ts and these two import each other at load time, which only Jest trips on.
// Adding a Template never duplicates or moves an element.
jest.mock("@/composables/canvas/duplicate", () => ({
  duplicateElements: () => ({ updateProjectComponentDuplicate: jest.fn() }),
}));
jest.mock("@/composables/canvas/elements/el_drag_and_drop", () => ({
  elementsDragAndDrop: () => ({
    updateProjectComponentElementModifyPosition: jest.fn(),
  }),
}));
jest.mock("@/router", () => ({
  __esModule: true,
  default: { push: jest.fn() },
}));
jest.mock("vue-router", () => ({
  useRoute: () => ({ params: { id: "6b02cd5522ea929125c268f2" } }),
}));

import store from "@/store";
import {
  sectionKind,
  templateHtml,
  useAddTemplate,
} from "@/composables/canvas/templates";
import { history } from "@/composables/canvas/history";
import {
  applyPendingTemplate,
  useStartProject,
} from "@/composables/project/start";
import router from "@/router";
import { openingTab, shownTab, Template } from "@/store/modules/templates";

const section = (id: string, title: string) => ({
  html: `<div id="${id}"><p id="${id}_title" class="editable">${title}</p></div>`,
  json: [
    {
      id: `${id}_title`,
      types: ["text"],
      textContent: title,
      attributes: { style: { value: {} } },
    },
  ],
});

/** Two Component items in the library, as GET /components returns them. */
const library = [
  {
    name: "Banner",
    items: [
      {
        id: "item-banner",
        name: "Banner 4",
        version: 3,
        componentItemHistory: "history-banner",
        ...section("banner4", "Library banner"),
      },
      {
        id: "item-footer",
        name: "Footer 3",
        version: 1,
        componentItemHistory: "history-footer",
        ...section("footer3", "Library footer"),
      },
    ],
  },
];

const welcome: Template = {
  _id: "welcome",
  name: "Welcome",
  slug: "welcome",
  category: "Welcome",
  orderNum: 1,
  emailStyle: {
    backgroundColor: "#EFE9DF",
    buttonColor: "#2F5D50",
    previewText: "Your account is ready.",
  },
  sections: [
    { componentItem: "item-banner", ...section("banner4", "Welcome aboard") },
    { componentItem: "item-footer", ...section("footer3", "See you soon") },
  ],
};

const sections = () => store.getters["canvas/workspaceComponents"];
const names = () => sections().map((s: any) => s.componentItemName);
const style = () => store.getters["canvas/style"];

/** A Section already on the Canvas. */
const existing = (name: string) => ({
  id: name,
  componentItem: name,
  componentItemName: name,
  ...section(name, name),
});

beforeEach(() => {
  jest.spyOn(store, "dispatch").mockResolvedValue(undefined);
  store.commit("components/SET_COMPONENTS", library);
  store.commit("canvas/SET_WORKSPACE_COMPONENTS", []);
  store.commit("canvas/SET_STYLE", {
    backgroundColor: "#FFFFFF",
    buttonColor: "",
    previewText: "",
    fontFamily: "Inter",
    layout: "collapsed",
  });
  store.commit("history/SET_UNDO_STACK", []);
  store.commit("history/RESET_REDO_STACK");
});

afterEach(() => jest.restoreAllMocks());

describe("adding a Template", () => {
  it("fills an empty Canvas with its Sections in order, and its email-wide styles", () => {
    useAddTemplate().addTemplate(welcome, 0);
    expect(names()).toEqual(["Banner 4", "Footer 3"]);
    expect(style()).toMatchObject({
      backgroundColor: "#EFE9DF",
      buttonColor: "#2F5D50",
      previewText: "Your account is ready.",
    });
  });

  it("adds at the end on a click, keeping the project's email-wide styles", () => {
    store.commit("canvas/SET_WORKSPACE_COMPONENTS", [
      existing("Header 1"),
      existing("Content 1"),
    ]);
    useAddTemplate().addTemplate(welcome, sections().length);
    expect(names()).toEqual(["Header 1", "Content 1", "Banner 4", "Footer 3"]);
    expect(style().backgroundColor).toBe("#FFFFFF");
    expect(style().previewText).toBe("");
  });

  it("inserts at the drop line's index", () => {
    store.commit("canvas/SET_WORKSPACE_COMPONENTS", [
      existing("Header 1"),
      existing("Content 1"),
    ]);
    useAddTemplate().addTemplate(welcome, 1);
    expect(names()).toEqual(["Header 1", "Banner 4", "Footer 3", "Content 1"]);
  });

  it("gives each Section the Template's content, linked to its Component item", () => {
    useAddTemplate().addTemplate(welcome, 0);
    const [banner] = sections();
    expect(banner.componentItem).toBe("item-banner");
    expect(banner.version).toBe(3);
    expect(banner.componentItemHistory).toBe("history-banner");
    expect(banner.json[0].textContent).toBe("Welcome aboard");
    expect(banner.html).toContain("Welcome aboard");
    // The Component item stays the default, so a Library upgrade keeps the Template's text.
    expect(banner.defaultJson[0].textContent).toBe("Library banner");
  });

  /** A Template Section with its own fonts, corners and shadow. */
  const styled: Template = {
    ...welcome,
    sections: [
      {
        componentItem: "item-banner",
        html: `<div id="banner4" style="border-radius: 8px;"><p id="banner4_title" class="editable">Hi</p><p id="banner4_body" class="editable">Body</p></div>`,
        json: [
          {
            id: "banner4",
            types: [],
            attributes: {
              style: {
                value: {
                  "border-radius": { desktop: "8px" },
                  "box-shadow": { desktop: "0 2px 4px 0 rgba(0, 0, 0, 0.1)" },
                },
              },
            },
          },
          {
            id: "banner4_title",
            types: ["text"],
            textContent: "Hi",
            attributes: {
              style: {
                value: { "font-family": { desktop: "'Gluten', display" } },
              },
            },
          },
          {
            id: "banner4_body",
            types: ["text"],
            textContent: "Body",
            attributes: {
              style: {
                value: { "font-family": { desktop: "'Inter', sans-serif" } },
              },
            },
          },
        ],
      },
    ],
  };

  const styleOf = (id: string) =>
    sections()[0].json.find((e: any) => e.id === id).attributes.style.value;

  it.each([
    ["an empty Canvas", [] as any[]],
    ["a design with Sections", [existing("Header 1")]],
  ])("keeps the Template's fonts, corners and shadow on %s", (_, before) => {
    store.commit("canvas/SET_WORKSPACE_COMPONENTS", before);
    store.commit("canvas/SET_STYLE", {
      ...style(),
      fontFamily: "'DM Sans', Helvetica, Arial, sans-serif",
      layout: "collapsed",
    });
    useAddTemplate().addTemplate(styled, 0);
    expect(styleOf("banner4")["border-radius"]).toEqual({ desktop: "8px" });
    expect(styleOf("banner4")["box-shadow"]).toEqual({
      desktop: "0 2px 4px 0 rgba(0, 0, 0, 0.1)",
    });
    expect(styleOf("banner4_title")["font-family"]).toEqual({
      desktop: "'Gluten', display",
    });
    expect(styleOf("banner4_body")["font-family"]).toEqual({
      desktop: "'Inter', sans-serif",
    });
    expect(sections()[0].html).toContain("border-radius: 8px");
  });

  it("is one undo step, which puts the styles back too, and one redo", () => {
    store.commit("canvas/SET_WORKSPACE_COMPONENTS", []);
    useAddTemplate().addTemplate(welcome, 0);
    const { undo, redo } = history();

    undo();
    expect(names()).toEqual([]);
    expect(style()).toMatchObject({
      backgroundColor: "#FFFFFF",
      buttonColor: "",
      previewText: "",
    });
    expect(store.getters["history/undoStack"]).toHaveLength(0);

    redo();
    expect(names()).toEqual(["Banner 4", "Footer 3"]);
    expect(style().backgroundColor).toBe("#EFE9DF");
  });

  it("doesn't switch the panel to Styles when undoing a Template", () => {
    store.commit("canvas/SET_SIDEBAR_NAVBAR_CONTENT", "add_component");
    useAddTemplate().addTemplate(welcome, 0);
    history().undo();
    expect(store.getters["canvas/sidebarNavContent"]).toBe("add_component");
  });

  it("does nothing for a Template without Sections", () => {
    useAddTemplate().addTemplate({ ...welcome, sections: [] }, 0);
    expect(names()).toEqual([]);
    expect(store.getters["history/undoStack"]).toHaveLength(0);
  });
});

describe("Replace design", () => {
  const withDesign = () => {
    store.commit("canvas/SET_WORKSPACE_COMPONENTS", [
      existing("Header 1"),
      existing("Content 1"),
      existing("Footer 1"),
    ]);
  };

  it("leaves only the Template's Sections, with its email-wide styles", () => {
    withDesign();
    useAddTemplate().replaceDesign(welcome);
    expect(names()).toEqual(["Banner 4", "Footer 3"]);
    expect(style()).toMatchObject({
      backgroundColor: "#EFE9DF",
      buttonColor: "#2F5D50",
      previewText: "Your account is ready.",
    });
  });

  it("is one undo step that brings the old Sections and styles back, in order", () => {
    withDesign();
    useAddTemplate().replaceDesign(welcome);
    const { undo, redo } = history();

    undo();
    expect(names()).toEqual(["Header 1", "Content 1", "Footer 1"]);
    expect(style().backgroundColor).toBe("#FFFFFF");
    expect(store.getters["history/undoStack"]).toHaveLength(0);

    redo();
    expect(names()).toEqual(["Banner 4", "Footer 3"]);
    expect(style().backgroundColor).toBe("#EFE9DF");
  });

  it("offers Undo in a toast", () => {
    withDesign();
    useAddTemplate().replaceDesign(welcome);
    expect(store.dispatch).toHaveBeenCalledWith(
      "toast/showToast",
      expect.objectContaining({
        message: "Design replaced with Welcome.",
        data: expect.objectContaining({ action: "undo_template" }),
      })
    );
  });
});

describe("the toast after adding", () => {
  const toasts = () =>
    (store.dispatch as jest.Mock).mock.calls
      .filter(([name]) => name === "toast/showToast")
      .map(([, payload]) => payload.message);

  it("says the Template went at the end, on a design with Sections", () => {
    store.commit("canvas/SET_WORKSPACE_COMPONENTS", [existing("Header 1")]);
    useAddTemplate().addTemplate(welcome, 1);
    expect(toasts()).toEqual(["Welcome added at the end."]);
  });

  it("shows nothing when the Template fills an empty Canvas", () => {
    useAddTemplate().addTemplate(welcome, 0);
    expect(toasts()).toEqual([]);
  });
});

describe("while the Assistant has the design", () => {
  afterEach(() => store.commit("assistant/SET_LOCKED", false));

  it("neither adds a Template nor replaces the design", () => {
    const { addTemplate, replaceDesign } = useAddTemplate();
    addTemplate(welcome, 0);
    const before = [...store.getters["canvas/workspaceComponents"]];
    store.commit("assistant/SET_LOCKED", true);

    addTemplate(welcome, 0);
    replaceDesign(welcome);

    expect(store.getters["canvas/workspaceComponents"]).toEqual(before);
  });
});

describe("drawing a Template", () => {
  it("applies each Section's json to its markup, as the Canvas does", () => {
    const saved = section("banner4", "Library banner");
    const html = templateHtml({
      ...welcome,
      sections: [
        {
          componentItem: "item-banner",
          html: `<div component="Banner 4" id="banner4">${saved.html}</div>`,
          json: [
            { ...saved.json[0], textContent: "Our edit", visibility: "show" },
          ],
        },
      ],
    });
    expect(html).toContain("Our edit");
    expect(html).not.toContain("Library banner");
  });

  it("hides what the design hides", () => {
    const saved = section("banner4", "Hidden text");
    const html = templateHtml({
      ...welcome,
      sections: [
        {
          componentItem: "item-banner",
          html: `<div component="Banner 4" id="banner4">${saved.html}</div>`,
          json: [{ ...saved.json[0], visibility: "none" }],
        },
      ],
    });
    expect(html).toMatch(/id="banner4_title"[^>]*display: ?none/);
  });
});

describe("the Preview pop-up's Section chips", () => {
  it("name each Section's kind, without the item's number", () => {
    expect(sectionKind('<div component="Call to action 15" id="x">')).toBe(
      "Call to action"
    );
    expect(sectionKind('<div component="Header 7">')).toBe("Header");
  });
});

describe("starting a project from a Template", () => {
  it("makes a project named after it and opens its Canvas", async () => {
    (store.dispatch as jest.Mock).mockResolvedValueOnce({
      project: { id: "new-project", name: "Welcome" },
    });
    await useStartProject().startFromTemplate(welcome);
    expect(store.dispatch).toHaveBeenCalledWith("projects/storeProject", {
      name: "Welcome",
    });
    expect(store.getters["templates/pendingTemplate"]).toEqual({
      projectId: "new-project",
      template: welcome,
    });
    expect(router.push).toHaveBeenCalledWith({
      name: "Canvas",
      params: { id: "new-project" },
    });
  });

  it("fills the new project's Canvas, with nothing to undo", () => {
    store.commit("templates/SET_PENDING_TEMPLATE", {
      projectId: "new-project",
      template: welcome,
    });
    const { addTemplate } = useAddTemplate();
    expect(applyPendingTemplate("new-project", addTemplate)).toBe(true);
    expect(names()).toEqual(["Banner 4", "Footer 3"]);
    expect(style().backgroundColor).toBe("#EFE9DF");
    expect(store.getters["history/undoStack"]).toHaveLength(0);
    expect(store.getters["templates/pendingTemplate"]).toBeNull();
  });

  it("leaves another project alone", () => {
    store.commit("templates/SET_PENDING_TEMPLATE", {
      projectId: "new-project",
      template: welcome,
    });
    expect(
      applyPendingTemplate("other-project", useAddTemplate().addTemplate)
    ).toBe(false);
    expect(names()).toEqual([]);
    expect(store.getters["templates/pendingTemplate"]).toBeNull();
  });

  it("Start from scratch makes an empty project", async () => {
    (store.dispatch as jest.Mock).mockResolvedValueOnce({
      project: { id: "blank", name: "Untitled project" },
    });
    await useStartProject().startBlank();
    expect(store.dispatch).toHaveBeenCalledWith("projects/storeProject", {
      name: "Untitled project",
    });
    expect(store.getters["templates/pendingTemplate"]).toBeNull();
  });
});

describe("the Components | Templates tabs", () => {
  it("open on Templates for an empty design", () => {
    expect(openingTab(true, 0, "components")).toBe("templates");
  });

  it("open on the tab used last once the design has Sections", () => {
    expect(openingTab(true, 3, "components")).toBe("components");
    expect(openingTab(true, 3, "templates")).toBe("templates");
    expect(openingTab(true, 3, null)).toBe("components");
  });

  it("stay on Components while there are no Templates to offer", () => {
    expect(openingTab(false, 0, "templates")).toBe("components");
    expect(shownTab(false, "templates")).toBe("components");
  });

  it("remember the tab between visits", () => {
    store.commit("templates/SET_TAB", "templates");
    expect(JSON.parse(localStorage.getItem("vuex") ?? "{}").templates).toEqual({
      tab: "templates",
    });
  });
});
