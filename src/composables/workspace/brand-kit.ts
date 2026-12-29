import { computed, Directive } from "vue";
import store from "@/store";
import {
  BrandKit,
  BrandKitUpdate,
  emptyBrandKit,
} from "@/store/modules/workspace/types";

/** The Workspace's Brand kit (empty until loaded) and a way to save part of it. */
export function useBrandKit() {
  const brandKit = computed<BrandKit>(
    () => store.getters["workspace/brandKit"] || emptyBrandKit()
  );
  const loaded = computed(() => !!store.getters["workspace/brandKit"]);

  const update = (part: BrandKitUpdate): Promise<unknown> =>
    store.dispatch("workspace/updateBrandKit", part).catch(() => undefined);

  return { brandKit, loaded, update };
}

type TextInput = HTMLInputElement | HTMLTextAreaElement;

/**
 * Shows a saved value in a text input. Unlike `:value`, which Vue writes back on every
 * render, it only writes when the saved value changes, so an earlier edit finishing its
 * save doesn't wipe what's being typed.
 */
export const vSaved: Directive<TextInput, string> = {
  beforeMount(el, { value }) {
    el.value = value;
  },
  updated(el, { value, oldValue }) {
    if (value !== oldValue) el.value = value;
  },
};

const HEX = /^#?([0-9a-f]{6}|[0-9a-f]{8})$/i;

/** "#6b4226" / "6B4226" → "#6B4226"; anything else → null. */
export const normalizeHex = (value: string): string | null => {
  const match = value.trim().match(HEX);
  return match ? `#${match[1].toUpperCase()}` : null;
};
