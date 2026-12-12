import { computed, ref } from "vue";
import store from "@/store";
import { Attachment, AttachmentRole } from "@/store/modules/assistant/types";

// Images attached in a composer before they're sent (CONTEXT.md: Attachment). Each one
// uploads through the existing image upload, then the backend guesses its role ("In
// email" or "Reference"), which prefills its label. The user's choice always wins.

export const MAX_ATTACHMENTS = 6;
const MAX_MB = 10;
const ACCEPTED = ["image/png", "image/jpeg", "image/gif", "image/webp"];
export const ACCEPT_ATTRIBUTE = ".png, .jpg, .jpeg, .gif, .webp";

export const ROLE_LABELS: Record<AttachmentRole, string> = {
  asset: "In email",
  reference: "Reference",
};

export interface DraftAttachment {
  key: number;
  /** What the thumbnail shows: the file itself, until it's uploaded. */
  preview: string;
  /** The uploaded image's URL; null while it uploads. */
  url: string | null;
  role: AttachmentRole;
  /** The backend's guess is still on its way. */
  guessing: boolean;
  /** The user set the role themselves: a late guess doesn't change it. */
  chosen: boolean;
}

const readAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

const fail = (message: string) =>
  store.dispatch("toast/showToast", { message, type: "error" });

const upload = async (image: string): Promise<string> => {
  const res = await store.dispatch("canvas/uploadImageToCloudinary", {
    image,
    folder: "assistant",
  });
  if (res?.error || !res?.url) throw new Error("No URL");
  return res.url;
};

let nextKey = 0;

/** A composer's attachments: add, flip, remove, and what to send. */
export function useAttachments() {
  const items = ref<DraftAttachment[]>([]);

  const find = (key: number) => items.value.find((item) => item.key === key);

  /**
   * Not ready to send: still uploading, or waiting for the role guess of an image the
   * user hasn't set themselves.
   */
  const preparing = computed(() =>
    items.value.some((item) => !item.url || (item.guessing && !item.chosen))
  );
  const full = computed(() => items.value.length >= MAX_ATTACHMENTS);

  const add = async (files: File[]): Promise<void> => {
    const images = files.filter((file) => file.type.startsWith("image/"));
    if (images.length < files.length) fail("Only images can be attached.");
    const room = MAX_ATTACHMENTS - items.value.length;
    if (images.length > room) {
      fail(`Attach up to ${MAX_ATTACHMENTS} images.`);
    }
    const accepted = images.slice(0, Math.max(room, 0)).filter((file) => {
      if (!ACCEPTED.includes(file.type)) {
        fail("Attach a PNG, JPG, GIF or WebP image.");
        return false;
      }
      if (file.size > MAX_MB * 1024 * 1024) {
        fail(`Images can be up to ${MAX_MB} MB.`);
        return false;
      }
      return true;
    });
    if (!accepted.length) return;

    const added = await Promise.all(
      accepted.map(async (file) => {
        const item: DraftAttachment = {
          key: ++nextKey,
          preview: await readAsDataUrl(file),
          url: null,
          role: "asset",
          guessing: true,
          chosen: false,
        };
        items.value.push(item);
        return item.key;
      })
    );

    // Upload them all, then ask for one guess for the batch.
    const uploaded = await Promise.all(
      added.map(async (key) => {
        const item = find(key);
        if (!item) return null; // removed meanwhile
        try {
          const url = await upload(item.preview);
          const current = find(key);
          if (current) current.url = url;
          return current ? key : null;
        } catch {
          fail("An image failed to upload.");
          remove(key);
          return null;
        }
      })
    );
    const keys = uploaded.filter((key): key is number => key !== null);
    const urls = keys.map((key) => find(key)?.url).filter(Boolean) as string[];
    let guesses: Attachment[] = [];
    if (urls.length) {
      try {
        guesses = await store.dispatch("assistant/guessAttachmentRoles", urls);
      } catch {
        // No guess: they stay "In email" until the user says otherwise.
      }
    }
    for (const key of keys) {
      const item = find(key);
      if (!item) continue;
      const guess = guesses.find((g) => g.url === item.url);
      if (guess && !item.chosen) item.role = guess.role;
      item.guessing = false;
    }
  };

  /** One click flips "In email" ⇄ "Reference". */
  const toggle = (key: number) => {
    const item = find(key);
    if (!item) return;
    item.role = item.role === "asset" ? "reference" : "asset";
    item.chosen = true;
  };

  const remove = (key: number) => {
    items.value = items.value.filter((item) => item.key !== key);
  };

  const clear = () => {
    items.value = [];
  };

  /** What goes with the message: the uploaded images and their roles. */
  const toSend = (): Attachment[] =>
    items.value
      .filter((item) => item.url)
      .map((item) => ({ url: item.url as string, role: item.role }));

  return { items, preparing, full, add, toggle, remove, clear, toSend };
}

/** Images among a paste's or drop's files. */
export const imageFiles = (list: FileList | null | undefined): File[] =>
  Array.from(list ?? []).filter((file) => file.type.startsWith("image/"));

/**
 * A composer's attachments with its ways in: the 📎 button's file input, pasting an
 * image into the text box, and dropping images on the composer. `enabled` says
 * whether the composer can take images now (not while a Turn runs).
 */
export function useComposerAttachments(enabled: () => boolean) {
  const attachments = useAttachments();
  const fileInput = ref<HTMLInputElement | null>(null);
  const dropping = ref(false);

  const thumbs = computed(() =>
    attachments.items.value.map((item) => ({
      key: item.key,
      src: item.url ?? item.preview,
      role: item.role,
      uploading: !item.url,
      guessing: item.guessing,
    }))
  );

  const attach = (files: File[]) => {
    if (files.length && enabled()) attachments.add(files);
  };

  const pick = (event: Event) => {
    const target = event.target as HTMLInputElement;
    const files = Array.from(target.files ?? []);
    target.value = "";
    attach(files);
  };

  // Only images pasted on their own: pasted text keeps its normal behaviour.
  const paste = (event: ClipboardEvent) => {
    const files = imageFiles(event.clipboardData?.files);
    if (!files.length) return;
    event.preventDefault();
    attach(files);
  };

  const drop = (event: DragEvent) => {
    dropping.value = false;
    attach(Array.from(event.dataTransfer?.files ?? []));
  };

  return {
    attachments,
    thumbs,
    fileInput,
    dropping,
    pick,
    paste,
    drop,
    MAX_ATTACHMENTS,
    ACCEPT_ATTRIBUTE,
  };
}
