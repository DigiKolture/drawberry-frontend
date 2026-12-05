<template>
  <section class="assistant" aria-label="Assistant">
    <div ref="messages" class="assistant__messages" aria-live="polite">
      <p v-if="!turns.length && !runningTurn" class="assistant__empty">
        Ask for a change, like “Make the headline warmer, and bigger”.
      </p>
      <AssistantTurn v-for="turn in turns" :key="turn.id" :turn="turn" />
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
        placeholder="Ask for a change…"
        :disabled="!canSend"
        @keydown.enter.exact.prevent="send(draft)"
      />
      <div class="assistant__composer__bar">
        <span v-if="working" class="assistant__working">✦ Working…</span>
        <button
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
    const working = computed<boolean>(() => store.getters["assistant/working"]);
    const canSend = computed<boolean>(() => store.getters["assistant/canSend"]);
    const busyMessage = computed<string>(
      () => store.getters["assistant/busyMessage"]
    );
    const error = computed<string>(() => store.getters["assistant/error"]);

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

    const send = (message: string) => {
      const text = message.trim();
      if (!text || !canSend.value) return;
      draft.value = "";
      store.dispatch("assistant/send", text);
    };

    return {
      draft,
      messages,
      turns,
      runningTurn,
      working,
      canSend,
      busyMessage,
      error,
      send,
    };
  },
});
</script>
