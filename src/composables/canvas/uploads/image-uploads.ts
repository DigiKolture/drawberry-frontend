import * as cheerio from "cheerio";
import { computed, reactive } from "vue";
import store from "@/store";
import { history } from "@/composables/canvas/history";
import { HistoryActionTypes } from "@/store/modules/history/types";
import {
  previewBackgroundImage,
  setBackgroundImage,
} from "@/composables/canvas/panel/background-image-writer";

// Image uploads that run in the background (backlog 24).
//
// An upload used to belong to the panel field that started it: the field awaited the upload,
// then wrote the URL to whatever element was focused *when it finished*. Clicking away
// unmounted the field and the URL was lost; selecting another image kept the same field
// mounted, so a slow upload landed on the newly selected image instead.
//
// Here the target is captured when the upload starts (component item id + element id +
// attribute, or a project style) and the queue lives outside any component, so the upload
// survives the panel closing and always lands where it was started. The canvas shows the
// local file at once; the uploaded URL replaces it when the upload finishes, as one undo
// step. On failure the old image stays and a toast offers Retry.

/** Where an uploaded image goes. */
export type ImageUploadTarget =
  | {
      kind: "element-attribute";
      /** The workspace component item (project component) the element belongs to. */
      componentItemId: string;
      elementId: string;
      /** `src` on an image, `background` on a table cell. */
      attribute: string;
    }
  | {
      /** A container's background image (style, and a cell's attribute), backlog 21. */
      kind: "element-background";
      componentItemId: string;
      elementId: string;
    }
  | {
      kind: "project-style";
      /** A key of the project's general style, e.g. `backgroundImage`. */
      style: string;
    };

export type ImageUploadStatus = "uploading" | "failed" | "done" | "superseded";

export interface ImageUpload {
  id: number;
  target: ImageUploadTarget;
  status: ImageUploadStatus;
  /** The file as a data URL, kept so a failed upload can be retried. */
  image: string;
  /** A local object URL shown while uploading. */
  previewUrl: string;
  folder: string;
}

const state = reactive({ uploads: [] as ImageUpload[] });
let nextId = 1;

export const targetKey = (target: ImageUploadTarget): string =>
  target.kind === "element-attribute"
    ? `el:${target.componentItemId}:${target.elementId}:${target.attribute}`
    : target.kind === "element-background"
    ? `bg:${target.componentItemId}:${target.elementId}`
    : `style:${target.style}`;

const workspaceComponents = (): any[] =>
  store.getters["canvas/workspaceComponents"] || [];

/** The component item and element a target points at, if they still exist. */
const findElement = (
  target: Extract<ImageUploadTarget, { kind: "element-attribute" }>
) => {
  const components = workspaceComponents();
  const componentIndex = components.findIndex(
    (c: any) => c.id === target.componentItemId
  );
  if (componentIndex < 0) return null;
  const element = (components[componentIndex].json || []).find(
    (el: any) => el.id === target.elementId
  );
  if (!element || !element.attributes?.[target.attribute]) return null;
  return { componentIndex, component: components[componentIndex], element };
};

/**
 * Show a value on the canvas only (the rendered html), without touching the element's
 * saved json. Used for the local preview and to take it away again.
 */
const setRenderedAttribute = (
  target: Extract<ImageUploadTarget, { kind: "element-attribute" }>,
  value: string
) => {
  const found = findElement(target);
  if (!found || !found.component.html) return;
  const $ = cheerio.load(found.component.html);
  const el = $(`#${target.elementId}`);
  if (el.length === 0 || el.attr(target.attribute) === undefined) return;
  el.attr(target.attribute, value);
  found.component.html = $.html();
};

/** Write the uploaded URL to the target as one undo step. Returns false if it's gone. */
const applyToTarget = (target: ImageUploadTarget, url: string): boolean => {
  const { updateHistory } = history();
  if (target.kind === "element-background") {
    return setBackgroundImage(target, { url, visible: true });
  }
  if (target.kind === "project-style") {
    const style = store.getters["canvas/style"];
    if (!style) return false;
    updateHistory({
      type: HistoryActionTypes.PROJECT_STYLE,
      modifier: target.style,
      previousValue: style[target.style],
      value: url,
    } as any);
    style[target.style] = url;
    store.dispatch("canvas/updateProjectStyle", style).then();
    return true;
  }

  const found = findElement(target);
  if (!found) return false;
  const { element, componentIndex } = found;
  updateHistory({
    type: HistoryActionTypes.COMPONENT_ATTRIBUTE,
    workspaceComponentItemId: target.componentItemId,
    elementId: target.elementId,
    modifier: target.attribute,
    previousValue: element.attributes[target.attribute].value,
    value: url,
  } as any);
  element.attributes[target.attribute].value = url;
  // The focused element is normally this same json object; if a copy is focused, keep it in
  // step so the panel shows the new image and a later panel edit doesn't write the old one.
  const focused = store.getters["canvas/focusedElement"];
  if (
    focused &&
    focused !== element &&
    focused.id === target.elementId &&
    focused.attributes?.[target.attribute]
  ) {
    focused.attributes[target.attribute].value = url;
  }
  // Re-renders the element from its json (replacing the preview) and marks the project
  // for saving.
  store.commit("canvas/UPDATE_ELEMENT_IN_COMPONENTS_DOM", {
    elementId: target.elementId,
    componentIndex,
  });
  return true;
};

const showFailure = (upload: ImageUpload) => {
  store.dispatch("toast/showToast", {
    message: "Image failed to upload.",
    type: "error",
    data: {
      action: "retry_image_upload",
      actionName: "Retry",
      body: { uploadId: upload.id },
    },
  });
};

/**
 * Resolves once the Assistant doesn't have the design. While a Turn runs (or a Revert is
 * previewed) the backend owns it: an image written now would be lost when the changed
 * Sections reload.
 */
const designIsOurs = (): Promise<void> =>
  new Promise((resolve) => {
    if (!store.getters["assistant/locked"]) return resolve();
    const stop = store.watch(
      (_state, getters) => getters["assistant/locked"],
      (locked) => {
        if (locked) return;
        stop();
        resolve();
      }
    );
  });

const run = async (upload: ImageUpload): Promise<void> => {
  upload.status = "uploading";
  updateLeaveGuard();
  if (upload.target.kind === "element-attribute") {
    setRenderedAttribute(upload.target, upload.previewUrl);
  } else if (upload.target.kind === "element-background") {
    previewBackgroundImage(upload.target, upload.previewUrl);
  }

  let url = "";
  try {
    const res = await store.dispatch("canvas/uploadImageToCloudinary", {
      image: upload.image,
      folder: upload.folder,
    });
    url = res && !res.error && res.url ? res.url : "";
  } catch (error) {
    url = "";
  }

  await designIsOurs();

  // A newer upload to the same target started meanwhile: it wins, this result is dropped.
  if ((upload.status as ImageUploadStatus) === "superseded") {
    release(upload);
    return;
  }

  if (!url) {
    upload.status = "failed";
    // Keep the old image: take the preview away by re-rendering from the saved json.
    if (upload.target.kind === "element-background") {
      previewBackgroundImage(upload.target, null);
    }
    if (upload.target.kind === "element-attribute") {
      const found = findElement(upload.target);
      if (found) {
        setRenderedAttribute(
          upload.target,
          found.element.attributes[upload.target.attribute].value || ""
        );
      }
    }
    updateLeaveGuard();
    showFailure(upload);
    return;
  }

  upload.status = "done";
  applyToTarget(upload.target, url);
  release(upload);
};

const release = (upload: ImageUpload) => {
  if (upload.previewUrl.startsWith("blob:")) {
    URL.revokeObjectURL(upload.previewUrl);
  }
  const index = state.uploads.indexOf(upload);
  if (index >= 0) state.uploads.splice(index, 1);
  updateLeaveGuard();
};

// Leaving the page while an upload runs would lose it: ask first.
const beforeUnload = (event: BeforeUnloadEvent) => {
  event.preventDefault();
  event.returnValue = "";
};
let guarding = false;
const updateLeaveGuard = () => {
  const busy = state.uploads.some((u) => u.status === "uploading");
  if (busy && !guarding) window.addEventListener("beforeunload", beforeUnload);
  if (!busy && guarding)
    window.removeEventListener("beforeunload", beforeUnload);
  guarding = busy;
};

/**
 * Start uploading an image for a target. Returns at once; the upload runs in the
 * background and lands on the target when it finishes, whatever is selected by then.
 */
export const startImageUpload = (
  target: ImageUploadTarget,
  image: string,
  previewUrl: string = image,
  folder = "styles/images"
): ImageUpload => {
  const key = targetKey(target);
  for (const other of state.uploads) {
    if (targetKey(other.target) !== key) continue;
    if (other.status === "uploading") other.status = "superseded";
  }
  // Older finished/failed entries for this target are replaced by the new one.
  state.uploads
    .filter((u) => targetKey(u.target) === key && u.status !== "uploading")
    .forEach(release);

  const upload = reactive({
    id: nextId++,
    target,
    status: "uploading",
    image,
    previewUrl,
    folder,
  }) as ImageUpload;
  state.uploads.push(upload);
  run(upload);
  return upload;
};

/** Retry a failed upload (from the toast's Retry button). */
export const retryImageUpload = (uploadId: number): void => {
  const upload = state.uploads.find((u) => u.id === uploadId);
  if (!upload || upload.status !== "failed") return;
  run(upload);
};

/** Reactive view of the queue for the UI. */
export function imageUploads() {
  const uploadFor = (target: ImageUploadTarget | null | undefined) => {
    if (!target) return undefined;
    const key = targetKey(target);
    return state.uploads.find(
      (u) => targetKey(u.target) === key && u.status === "uploading"
    );
  };
  const pendingCount = computed(
    () => state.uploads.filter((u) => u.status === "uploading").length
  );
  return { uploads: state.uploads, uploadFor, pendingCount };
}

/** Test hook: forget every upload. */
export const resetImageUploads = (): void => {
  state.uploads.splice(0, state.uploads.length);
  updateLeaveGuard();
};

/**
 * The upload target for an attribute of the element a panel field edits (the focused
 * element, or one of its children by index), read at the moment it is called.
 */
export const focusedElementTarget = (
  childId: string,
  childIndex: number,
  attribute: string
): ImageUploadTarget | null => {
  const focusedIndex = store.getters["canvas/focusedIndex"];
  const component =
    focusedIndex === null ? undefined : workspaceComponents()[focusedIndex];
  const element = childId
    ? store.getters["canvas/focusedChildrenElements"]?.[childIndex]
    : store.getters["canvas/focusedElement"];
  if (!component || !element) return null;
  return {
    kind: "element-attribute",
    componentItemId: component.id,
    elementId: element.id,
    attribute,
  };
};
