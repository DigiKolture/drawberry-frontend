<template>
  <div v-if="preview" class="assistant__status">
    <div
      class="assistant__revert__banner"
      role="region"
      aria-label="Revert preview"
    >
      <p>{{ text }}</p>
      <div class="assistant__revert__banner__buttons">
        <button
          type="button"
          class="assistant__revert__banner__cancel"
          :disabled="reverting"
          @click.stop="cancel"
        >
          Cancel
        </button>
        <button
          type="button"
          class="assistant__revert__banner__confirm"
          :disabled="reverting"
          @click.stop="confirm"
        >
          {{ reverting ? "Reverting…" : "Revert" }}
        </button>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, onUnmounted, watch } from "vue";
import store from "@/store";
import { RevertPreview } from "@/store/modules/assistant/types";

// On the Canvas while a Revert is previewed: what the Canvas shows, what Revert would
// drop, and Cancel / Revert. Escape cancels.

export const previewText = ({ drops }: RevertPreview): string => {
  const dropped: string[] = [];
  if (drops.laterTurns > 0) {
    dropped.push(
      `${drops.laterTurns} later Assistant ${
        drops.laterTurns === 1 ? "change" : "changes"
      }`
    );
  }
  if (drops.manualEdits) dropped.push("the edits made by hand since");
  const intro = "Previewing the email before this reply.";
  return dropped.length
    ? `${intro} This also drops ${dropped.join(" and ")}.`
    : intro;
};

export default defineComponent({
  name: "AssistantRevertBanner",
  setup() {
    const preview = computed<RevertPreview | null>(
      () => store.getters["assistant/preview"]
    );
    const reverting = computed<boolean>(
      () => store.getters["assistant/reverting"]
    );
    const text = computed(() =>
      preview.value ? previewText(preview.value) : ""
    );

    const cancel = () => {
      if (!reverting.value) store.dispatch("assistant/cancelRevert");
    };
    const confirm = () => store.dispatch("assistant/confirmRevert");

    const onKeydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") cancel();
    };
    watch(
      preview,
      (now) => {
        window.removeEventListener("keydown", onKeydown);
        if (now) window.addEventListener("keydown", onKeydown);
      },
      { immediate: true }
    );
    onUnmounted(() => window.removeEventListener("keydown", onKeydown));

    return { preview, reverting, text, cancel, confirm };
  },
});
</script>
