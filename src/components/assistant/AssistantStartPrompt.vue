<template>
  <section class="assistant__start" aria-labelledby="assistant-start-title">
    <h2 id="assistant-start-title" class="assistant__start__title">
      What are we sending?
    </h2>
    <p class="assistant__start__sub">
      Describe it, and the Assistant builds it right here.
    </p>

    <form class="assistant__start__box" @submit.prevent="send">
      <textarea
        ref="input"
        v-model="draft"
        class="assistant__start__input"
        rows="3"
        aria-label="Describe your email"
        placeholder="e.g. Welcome email for new coffee subscribers, warm and a bit playful…"
        :disabled="sending"
        @keydown.enter.exact.prevent="send"
      />
      <div class="assistant__start__bar">
        <!-- Attachments arrive with ticket 12. -->
        <button
          type="button"
          class="assistant__start__attach"
          disabled
          title="Coming soon"
        >
          <span aria-hidden="true">📎</span> Add images or a reference
        </button>
        <button
          type="submit"
          class="assistant__start__send"
          aria-label="Send"
          :disabled="sending || !canSend || !draft.trim()"
        >
          ↑
        </button>
      </div>
    </form>

    <div class="assistant__start__starters" role="group" aria-label="Starters">
      <button
        v-for="starter in STARTERS"
        :key="starter.label"
        type="button"
        class="assistant__start__starter"
        @click="useStarter(starter.prompt)"
      >
        {{ starter.label }}
      </button>
    </div>

    <p v-if="hasBrandKit" class="assistant__start__brand">
      Using Brand kit
      <span class="assistant__start__swatches" aria-hidden="true">
        <i
          v-for="color in swatches"
          :key="color.name"
          :style="{ background: color.value }"
        />
      </span>
      <template v-if="workspaceName">{{ workspaceName }} · </template>
      <button
        type="button"
        class="assistant__start__link"
        aria-label="Change Brand kit"
        @click="openBrandKit"
      >
        change
      </button>
    </p>
    <p v-else-if="brandKitLoaded" class="assistant__start__brand">
      <b>No Brand kit yet.</b> Add your logo, colours and Voice so emails look
      like you.
      <button
        type="button"
        class="assistant__start__link"
        @click="openBrandKit"
      >
        Set up Brand kit <span aria-hidden="true">→</span>
      </button>
    </p>

    <p class="assistant__start__or">
      or
      <button
        type="button"
        class="assistant__start__link"
        @click="startFromComponents"
      >
        start from components
      </button>
    </p>
  </section>
</template>

<script lang="ts">
import { computed, defineComponent, nextTick, ref } from "vue";
import store from "@/store";
import { useBrandKit } from "@/composables/workspace/brand-kit";
import { isEmptyBrandKit } from "@/store/modules/workspace/types";

// The empty project's first step: describe the email and the Assistant builds it. On
// send, the message moves into the Assistant drawer, which stays open.

const STARTERS = [
  {
    label: "Welcome email",
    prompt:
      "A welcome email for new subscribers: thank them for joining, and give them one clear first step",
  },
  {
    label: "Product launch",
    prompt:
      "A product launch email: what's new, why it matters, and a button to try it",
  },
  {
    label: "Newsletter",
    prompt:
      "A newsletter with three short stories, each with an image and a link to read more",
  },
  {
    label: "Event invite",
    prompt:
      "An event invite with the date, time and place, what to expect, and a button to RSVP",
  },
];

export default defineComponent({
  name: "AssistantStartPrompt",
  setup() {
    const draft = ref("");
    const sending = ref(false);
    const input = ref<HTMLTextAreaElement | null>(null);
    const { brandKit, loaded: brandKitLoaded } = useBrandKit();

    const canSend = computed<boolean>(() => store.getters["assistant/canSend"]);
    const workspaceName = computed<string>(
      () => store.getters["workspace/workspaceName"]
    );
    const hasBrandKit = computed(() => !isEmptyBrandKit(brandKit.value));
    const swatches = computed(() => brandKit.value.colors.slice(0, 5));

    const useStarter = async (prompt: string) => {
      draft.value = prompt;
      await nextTick();
      const el = input.value;
      if (!el) return;
      el.focus();
      el.setSelectionRange(prompt.length, prompt.length);
    };

    // The text stays until the Turn has started (and this prompt is gone), so nothing is
    // lost if it can't start.
    const send = async () => {
      const message = draft.value.trim();
      if (!message || sending.value || !canSend.value) return;
      sending.value = true;
      store.commit("canvas/SET_SIDEBAR_NAVBAR_CONTENT", "assistant");
      try {
        await store.dispatch("assistant/send", message);
      } finally {
        sending.value = false;
      }
    };

    const openBrandKit = () =>
      store.commit("workspace/SET_BRAND_KIT_PANEL_OPEN", true);

    const startFromComponents = () =>
      store.commit("canvas/SET_SIDEBAR_NAVBAR_CONTENT", "add_component");

    return {
      STARTERS,
      draft,
      sending,
      input,
      canSend,
      workspaceName,
      brandKitLoaded,
      hasBrandKit,
      swatches,
      useStarter,
      send,
      openBrandKit,
      startFromComponents,
    };
  },
});
</script>
