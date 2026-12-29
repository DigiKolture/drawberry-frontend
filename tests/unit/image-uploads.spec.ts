/**
 * @jest-environment jsdom
 */

// Background image uploads (backlog 24): an upload lands on the element it was started
// for, whatever is selected when it finishes, and a failure keeps the old image.

const mockState: any = {
  workspaceComponents: [],
  focusedIndex: null,
  focusedElement: null,
  style: {},
  locked: false,
};
let mockUnlocked: ((locked: boolean) => void) | null = null;
const mockDispatch = jest.fn();
const mockCommit = jest.fn();
const mockUpdateHistory = jest.fn();

jest.mock("@/store", () => ({
  __esModule: true,
  default: {
    get getters() {
      return {
        "canvas/workspaceComponents": mockState.workspaceComponents,
        "canvas/focusedIndex": mockState.focusedIndex,
        "canvas/focusedElement": mockState.focusedElement,
        "canvas/focusedChildrenElements": [],
        "canvas/style": mockState.style,
        "assistant/locked": mockState.locked,
      };
    },
    watch: (_getter: any, callback: (locked: boolean) => void) => {
      mockUnlocked = callback;
      return () => (mockUnlocked = null);
    },
    dispatch: (...args: any[]) => mockDispatch(...args),
    commit: (...args: any[]) => mockCommit(...args),
  },
}));

jest.mock("@/composables/canvas/history", () => ({
  history: () => ({ updateHistory: mockUpdateHistory }),
}));

import {
  focusedElementTarget,
  imageUploads,
  resetImageUploads,
  retryImageUpload,
  startImageUpload,
} from "@/composables/canvas/uploads/image-uploads";

const image = (id: string, src: string) => ({
  id,
  parent: null,
  attributes: { src: { value: src }, style: { value: {} } },
});

/** A deferred upload response, so a test decides when each upload finishes. */
const deferred = () => {
  let resolve!: (value: any) => void;
  let reject!: (reason?: any) => void;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

// jsdom has no object URLs.
(URL as any).revokeObjectURL = jest.fn();

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

let uploads: Array<ReturnType<typeof deferred>>;

beforeEach(() => {
  resetImageUploads();
  mockDispatch.mockReset();
  mockCommit.mockReset();
  mockUpdateHistory.mockReset();
  uploads = [];
  mockState.locked = false;
  mockUnlocked = null;
  mockDispatch.mockImplementation((action: string) => {
    if (action === "canvas/uploadImageToCloudinary") {
      const d = deferred();
      uploads.push(d);
      return d.promise;
    }
    return Promise.resolve();
  });
  const a = image("imgA", "old-a.png");
  const b = image("imgB", "old-b.png");
  mockState.workspaceComponents = [
    {
      id: "item1",
      json: [a, b],
      html: '<div><img id="imgA" src="old-a.png"><img id="imgB" src="old-b.png"></div>',
    },
  ];
  mockState.focusedIndex = 0;
  mockState.focusedElement = a;
});

const elementSrc = (id: string) =>
  mockState.workspaceComponents[0].json.find((el: any) => el.id === id)
    .attributes.src.value;

describe("an upload that finishes while the Assistant has the design", () => {
  it("waits for the Turn, then lands on the reloaded Section", async () => {
    startImageUpload(
      focusedElementTarget("", -1, "src")!,
      "data:image/png;base64,AAA",
      "blob:preview-a"
    );
    mockState.locked = true;
    uploads[0].resolve({ url: "https://cdn.test/new-a.png" });
    await flush();
    expect(elementSrc("imgA")).toBe("old-a.png");
    expect(mockUpdateHistory).not.toHaveBeenCalled();

    // The Turn ends: the Section it changed was reloaded, as new objects.
    mockState.workspaceComponents = JSON.parse(
      JSON.stringify(mockState.workspaceComponents)
    );
    mockState.locked = false;
    mockUnlocked?.(false);
    await flush();
    expect(elementSrc("imgA")).toBe("https://cdn.test/new-a.png");
    expect(mockUpdateHistory).toHaveBeenCalledTimes(1);
    expect(mockUnlocked).toBeNull();
  });
});

describe("background image uploads", () => {
  it("lands on the element it was started for, even after another is selected", async () => {
    const target = focusedElementTarget("", -1, "src");
    expect(target).toEqual({
      kind: "element-attribute",
      componentItemId: "item1",
      elementId: "imgA",
      attribute: "src",
    });
    startImageUpload(target!, "data:image/png;base64,AAA", "blob:preview-a");

    // The user moves on to image B before the upload finishes.
    mockState.focusedElement = mockState.workspaceComponents[0].json[1];
    uploads[0].resolve({ url: "https://cdn.test/new-a.png" });
    await flush();

    expect(elementSrc("imgA")).toBe("https://cdn.test/new-a.png");
    expect(elementSrc("imgB")).toBe("old-b.png");
    expect(mockUpdateHistory).toHaveBeenCalledTimes(1);
    expect(mockUpdateHistory.mock.calls[0][0]).toMatchObject({
      elementId: "imgA",
      modifier: "src",
      previousValue: "old-a.png",
      value: "https://cdn.test/new-a.png",
    });
    expect(mockCommit).toHaveBeenCalledWith(
      "canvas/UPDATE_ELEMENT_IN_COMPONENTS_DOM",
      { elementId: "imgA", componentIndex: 0 }
    );
  });

  it("shows the local image on the canvas while uploading", () => {
    const target = focusedElementTarget("", -1, "src");
    startImageUpload(target!, "data:image/png;base64,AAA", "blob:preview-a");
    expect(mockState.workspaceComponents[0].html).toContain(
      'id="imgA" src="blob:preview-a"'
    );
    // Only on screen: the saved json still holds the old image until the upload lands.
    expect(elementSrc("imgA")).toBe("old-a.png");
    expect(imageUploads().uploadFor(target)?.previewUrl).toBe("blob:preview-a");
    expect(imageUploads().pendingCount.value).toBe(1);
  });

  it("keeps the old image and offers Retry when the upload fails", async () => {
    const target = focusedElementTarget("", -1, "src");
    startImageUpload(target!, "data:image/png;base64,AAA", "blob:preview-a");
    uploads[0].reject(new Error("timeout"));
    await flush();

    expect(elementSrc("imgA")).toBe("old-a.png");
    expect(mockState.workspaceComponents[0].html).toContain(
      'id="imgA" src="old-a.png"'
    );
    const toast = mockDispatch.mock.calls.find(
      ([action]) => action === "toast/showToast"
    );
    expect(toast?.[1].data).toMatchObject({
      action: "retry_image_upload",
      actionName: "Retry",
    });

    retryImageUpload(toast?.[1].data.body.uploadId);
    expect(uploads).toHaveLength(2);
    uploads[1].resolve({ url: "https://cdn.test/new-a.png" });
    await flush();
    expect(elementSrc("imgA")).toBe("https://cdn.test/new-a.png");
  });

  it("lets the newest upload to the same element win", async () => {
    const target = focusedElementTarget("", -1, "src");
    startImageUpload(target!, "data:first", "blob:first");
    startImageUpload(target!, "data:second", "blob:second");
    uploads[1].resolve({ url: "https://cdn.test/second.png" });
    await flush();
    uploads[0].resolve({ url: "https://cdn.test/first.png" });
    await flush();
    expect(elementSrc("imgA")).toBe("https://cdn.test/second.png");
  });

  it("runs uploads to different elements side by side", async () => {
    const targetA = focusedElementTarget("", -1, "src");
    startImageUpload(targetA!, "data:a", "blob:a");
    mockState.focusedElement = mockState.workspaceComponents[0].json[1];
    const targetB = focusedElementTarget("", -1, "src");
    startImageUpload(targetB!, "data:b", "blob:b");
    expect(imageUploads().pendingCount.value).toBe(2);

    uploads[1].resolve({ url: "https://cdn.test/b.png" });
    uploads[0].resolve({ url: "https://cdn.test/a.png" });
    await flush();
    expect(elementSrc("imgA")).toBe("https://cdn.test/a.png");
    expect(elementSrc("imgB")).toBe("https://cdn.test/b.png");
    expect(imageUploads().pendingCount.value).toBe(0);
  });

  it("drops the result quietly if the element was deleted meanwhile", async () => {
    const target = focusedElementTarget("", -1, "src");
    startImageUpload(target!, "data:a", "blob:a");
    mockState.workspaceComponents[0].json.splice(0, 1);
    uploads[0].resolve({ url: "https://cdn.test/a.png" });
    await flush();
    expect(mockUpdateHistory).not.toHaveBeenCalled();
  });

  it("sets the email body background for a project-style target", async () => {
    mockState.style = { backgroundImage: "" };
    startImageUpload(
      { kind: "project-style", style: "backgroundImage" },
      "data:x"
    );
    uploads[0].resolve({ url: "https://cdn.test/body.png" });
    await flush();
    expect(mockState.style.backgroundImage).toBe("https://cdn.test/body.png");
    expect(mockDispatch).toHaveBeenCalledWith(
      "canvas/updateProjectStyle",
      mockState.style
    );
  });
});
