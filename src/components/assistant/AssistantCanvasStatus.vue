<template>
  <div v-if="turn" class="assistant__status">
    <div
      ref="pill"
      class="assistant__pill"
      :class="{ nudge: nudging }"
      role="status"
    >
      <span class="assistant__spinner" aria-hidden="true" />
      <span class="assistant__pill__text">{{ progressText }}</span>
      <button
        type="button"
        class="assistant__pill__stop"
        :disabled="stopping"
        @click.stop="stop"
      >
        {{ stopping ? "Stopping…" : "Stop" }}
      </button>
    </div>
  </div>
  <p
    v-if="note"
    :key="note.key"
    class="assistant__lock__note"
    :style="{ left: `${note.x}px`, top: `${note.y + 14}px` }"
    aria-live="polite"
  >
    {{ noteText }}
  </p>
</template>

<script lang="ts">
import { computed, defineComponent, nextTick, ref, watch } from "vue";
import store from "@/store";
import { Turn, TurnProgress } from "@/store/modules/assistant/types";
import { lockNote, pillNudges } from "@/composables/assistant/canvas-lock";

// On the Canvas while my Turn runs: a status pill centred at the top with progress and
// Stop, and the note that explains a click on the locked Canvas.

export default defineComponent({
  name: "AssistantCanvasStatus",
  setup() {
    const pill = ref<HTMLElement | null>(null);
    const nudging = ref(false);

    const turn = computed<Turn | null>(
      () => store.getters["assistant/myRunningTurn"]
    );
    const progress = computed<TurnProgress | null>(
      () => store.getters["assistant/progress"]
    );
    const stopping = computed<boolean>(
      () => store.getters["assistant/stopping"]
    );

    const progressText = computed(() => {
      const current = progress.value;
      if (!current) return "Working…";
      return current.step && current.steps
        ? `${current.label} · ${current.step} of ${current.steps}`
        : current.label;
    });

    const noteText = computed(() =>
      turn.value
        ? "Locked while the Assistant works. Press Stop to edit now."
        : "Locked while the Assistant works."
    );

    // Each click on the locked Canvas plays the nudge again from the start.
    watch(pillNudges, async () => {
      nudging.value = false;
      await nextTick();
      void pill.value?.offsetWidth;
      nudging.value = true;
    });
    watch(turn, () => (nudging.value = false));

    const stop = () => store.dispatch("assistant/stop");

    return {
      pill,
      nudging,
      turn,
      stopping,
      progressText,
      note: lockNote,
      noteText,
      stop,
    };
  },
});
</script>
