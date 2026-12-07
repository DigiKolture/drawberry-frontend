<template>
  <section class="assistant" aria-label="Assistant">
    <div ref="messages" class="assistant__messages" aria-live="polite">
      <p v-if="!turns.length && !runningTurn" class="assistant__empty">
        {{
          designEmpty
            ? "Describe the email you want, and I'll build it on the Canvas."
            : "Ask for a change, like “Make the headline warmer, and bigger”."
        }}
      </p>
      <AssistantTurn
        v-for="(turn, index) in turns"
        :key="turn.id"
        :turn="turn"
        :latest="!runningTurn && index === turns.length - 1"
        @follow-up="sendFollowUp"
      />
      <AssistantTurn v-if="runningTurn" :turn="runningTurn" running />
    </div>

    <p v-if="busyMessage" class="assistant__notice" role="status">
      {{ busyMessage }}
    </p>
    <p v-if="error" class="assistant__notice error" role="alert">{{ error }}</p>

    <form class="assistant__composer" @submit.prevent="send(draft)">
      <textarea
        v-model="draft"
        class="assistant__input"
        rows="3"
        aria-label="Message the Assistant"
        :placeholder="
          stoppable ? 'Wait for the Assistant to finish…' : 'Ask for a change…'
        "
        :disabled="!canSend"
        @keydown.enter.exact.prevent="send(draft)"
      />
      <div class="assistant__composer__bar">
        <!-- The same Stop as the pill on the Canvas. -->
        <button
          v-if="stoppable"
          type="button"
          class="assistant__stop"
          :disabled="stopping"
          @click="stop"
        >
          <span aria-hidden="true">■</span>
          {{ stopping ? "Stopping…" : "Stop" }}
        </button>
        <button
          v-else
          type="submit"
          class="assistant__send"
          aria-label="Send"
          :disabled="!canSend || !draft.trim()"
        >
          ↑
        </button>
      </div>
    </form>
  </section>
</template>

<script lang="ts">
import { computed, defineComponent, nextTick, ref, watch } from "vue";
import store from "@/store";
import AssistantTurn from "@/components/assistant/AssistantTurn.vue";
import { Turn } from "@/store/modules/assistant/types";

export default defineComponent({
  name: "AssistantDrawer",
  components: { AssistantTurn },
  setup() {
    const draft = ref("");
    const messages = ref<HTMLElement | null>(null);

    const turns = computed<Turn[]>(() => store.getters["assistant/turns"]);
    const runningTurn = computed<Turn | null>(
      () => store.getters["assistant/runningTurn"]
    );
    const stoppable = computed<boolean>(
      () => !!store.getters["assistant/myRunningTurn"]
    );
    const stopping = computed<boolean>(
      () => store.getters["assistant/stopping"]
    );
    const canSend = computed<boolean>(() => store.getters["assistant/canSend"]);
    const busyMessage = computed<string>(
      () => store.getters["assistant/busyMessage"]
    );
    const error = computed<string>(() => store.getters["assistant/error"]);
    const designEmpty = computed<boolean>(
      () => store.getters["canvas/designEmpty"]
    );

    const scrollToEnd = async () => {
      await nextTick();
      if (messages.value)
        messages.value.scrollTop = messages.value.scrollHeight;
    };
    watch(
      () => [
        turns.value.length,
        runningTurn.value?.reply,
        runningTurn.value?.changes.length,
      ],
      scrollToEnd
    );
    scrollToEnd();

    // A follow-up chip sends its words as they are, leaving anything typed in the composer.
    const sendFollowUp = (message: string) =>
      store.dispatch("assistant/send", message);

    const send = (message: string) => {
      const text = message.trim();
      if (!text || !canSend.value) return;
      draft.value = "";
      store.dispatch("assistant/send", text);
    };

    const stop = () => store.dispatch("assistant/stop");

    return {
      draft,
      messages,
      turns,
      runningTurn,
      stoppable,
      stopping,
      stop,
      canSend,
      busyMessage,
      error,
      designEmpty,
      send,
      sendFollowUp,
    };
  },
});
</script>
