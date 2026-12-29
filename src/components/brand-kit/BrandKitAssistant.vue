<template>
  <div class="bk-assistant__scrim" @click.self="$emit('close')" />
  <div
    class="bk-assistant"
    role="dialog"
    aria-modal="true"
    aria-label="Fill in the Brand kit with the Assistant"
    @keydown.esc="$emit('close')"
  >
    <header class="bk-assistant__head">
      <h4><span aria-hidden="true">✦</span> Fill in your Brand kit</h4>
      <button
        type="button"
        aria-label="Close"
        title="Close"
        @click="$emit('close')"
      >
        ✕
      </button>
    </header>
    <p class="bk-assistant__warn">
      What you save applies to every project in this Workspace.
    </p>

    <ol ref="log" class="bk-assistant__log" aria-live="polite">
      <li
        v-for="message in messages"
        :key="message.id"
        class="bk-assistant__message"
        :class="message.from"
      >
        {{ message.text }}
      </li>

      <li v-if="thinking" class="bk-assistant__message assistant">
        <span class="bk-assistant__thinking">Reading that…</span>
      </li>

      <!-- The draft, for the user to confirm before anything is saved. -->
      <li
        v-if="draft && !thinking"
        class="bk-assistant__message assistant bk-assistant__draft"
      >
        <p>Here's what I got:</p>
        <ul v-if="draft.logo" class="bk-assistant__list">
          <li><img :src="draft.logo" alt="Your logo" /></li>
        </ul>
        <ul v-if="draft.colors" class="bk-assistant__list">
          <li v-for="color in draft.colors" :key="color.name">
            <i :style="{ background: color.value }" aria-hidden="true" />
            {{ color.name }} <b>{{ color.value }}</b>
          </li>
        </ul>
        <ul v-if="draft.fonts" class="bk-assistant__list">
          <li v-if="draft.fonts.heading">
            Headings <b>{{ draft.fonts.heading }}</b>
          </li>
          <li v-if="draft.fonts.body">
            Body <b>{{ draft.fonts.body }}</b>
          </li>
        </ul>
        <ul v-if="draft.voice" class="bk-assistant__list">
          <li v-if="draft.voice.tone?.length">
            Tone <b>{{ draft.voice.tone.join(", ") }}</b>
          </li>
          <li v-if="draft.voice.do?.length">
            Do <b>{{ draft.voice.do.join("; ") }}</b>
          </li>
          <li v-if="draft.voice.dont?.length">
            Don't <b>{{ draft.voice.dont.join("; ") }}</b>
          </li>
          <li v-if="draft.voice.example">
            Example <b>“{{ draft.voice.example }}”</b>
          </li>
        </ul>
        <div class="bk-assistant__buttons">
          <button
            type="button"
            class="bk-assistant__primary"
            :disabled="saving"
            @click="save"
          >
            {{ saving ? "Saving…" : "Save to Brand kit" }}
          </button>
          <button type="button" :disabled="saving" @click="retry">
            {{ step === "logo" ? "Choose another" : "Try again" }}
          </button>
        </div>
      </li>
    </ol>

    <p v-if="error" class="bk-assistant__error" role="alert">{{ error }}</p>

    <footer v-if="step !== 'done'" class="bk-assistant__composer">
      <template v-if="step === 'logo'">
        <button
          type="button"
          class="bk-assistant__primary"
          :disabled="thinking || !!draft"
          @click="fileInput?.click()"
        >
          {{ thinking ? "Uploading…" : "Upload logo" }}
        </button>
        <input
          ref="fileInput"
          type="file"
          class="hidden"
          accept=".png, .jpg, .jpeg, .gif"
          @change="upload"
        />
      </template>
      <form v-else class="bk-assistant__form" @submit.prevent="send">
        <label :for="answerId" class="sr-only">Your answer</label>
        <textarea
          :id="answerId"
          ref="answerInput"
          v-model="answer"
          rows="2"
          maxlength="2000"
          :placeholder="PLACEHOLDERS[step]"
          :disabled="thinking || !!draft"
          @keydown.enter.exact.prevent="send"
        />
        <button
          type="submit"
          class="bk-assistant__primary"
          :disabled="thinking || !!draft || !answer.trim()"
        >
          Send
        </button>
      </form>
      <button
        type="button"
        class="bk-assistant__skip"
        :disabled="thinking || saving"
        @click="skip"
      >
        Skip
      </button>
    </footer>
    <footer v-else class="bk-assistant__composer">
      <button
        type="button"
        class="bk-assistant__primary"
        @click="$emit('close')"
      >
        Done
      </button>
    </footer>
  </div>
</template>

<script lang="ts">
import { defineComponent, nextTick, onMounted, ref } from "vue";
import store from "@/store";
import { useBrandKit } from "@/composables/workspace/brand-kit";
import {
  BrandColor,
  BrandKitUpdate,
  sameColor,
} from "@/store/modules/workspace/types";

type Step = "logo" | "colors" | "fonts" | "voice" | "done";
const STEPS: Step[] = ["logo", "colors", "fonts", "voice", "done"];

const QUESTIONS: Record<Step, string> = {
  logo: "Let's start with your logo. Upload it here, or skip it for now.",
  colors:
    "What are your brand colours? Hex values, or just describe them (“espresso brown and a warm cream”).",
  fonts: "Which fonts do you use for headings and for body text?",
  voice:
    "How does your brand sound? Describe it, or paste a line of copy you like.",
  done: "All done. Everything is on this page now, where you can change any of it.",
};

const PLACEHOLDERS: Partial<Record<Step, string>> = {
  colors: "Espresso brown #6B4226, and a cream…",
  fonts: "Fraunces for headings, DM Sans for body…",
  voice: "Warm and a little playful, like a barista…",
};

const SAVED: Partial<Record<Step, string>> = {
  logo: "Logo saved.",
  colors: "Colours saved.",
  fonts: "Fonts saved.",
  voice: "Voice saved.",
};

const MAX_MB = 10;

const readAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

/** Kit colours with the draft's merged in: same name (or same value) replaced, rest added. */
const mergeColors = (
  kit: BrandColor[],
  drafted: BrandColor[]
): BrandColor[] => {
  const merged = [...kit];
  for (const color of drafted) {
    const at = merged.findIndex(
      (c) =>
        c.name.toLowerCase() === color.name.toLowerCase() ||
        sameColor(c.value, color.value)
    );
    if (at >= 0) merged[at] = color;
    else merged.push(color);
  }
  return merged;
};

let nextId = 0;

// "✦ Fill this in with the Assistant": a short chat that asks for the logo, colours,
// fonts and Voice in turn. Each answer comes back as a draft, and only what the user
// confirms with "Save to Brand kit" is saved.
export default defineComponent({
  name: "BrandKitAssistant",
  emits: ["close"],
  setup() {
    const { brandKit } = useBrandKit();
    const answerId = `bk-assistant-answer-${nextId++}`;
    const step = ref<Step>("logo");
    const messages = ref<
      { id: number; from: "assistant" | "user"; text: string }[]
    >([]);
    const answer = ref("");
    const draft = ref<BrandKitUpdate | null>(null);
    const thinking = ref(false);
    const saving = ref(false);
    const error = ref("");
    const log = ref<HTMLElement | null>(null);
    const fileInput = ref<HTMLInputElement | null>(null);
    const answerInput = ref<HTMLTextAreaElement | null>(null);

    const say = async (from: "assistant" | "user", text: string) => {
      messages.value.push({ id: nextId++, from, text });
      await nextTick();
      log.value?.scrollTo({ top: log.value.scrollHeight });
    };

    const ask = async (next: Step) => {
      step.value = next;
      draft.value = null;
      answer.value = "";
      error.value = "";
      await say("assistant", QUESTIONS[next]);
      answerInput.value?.focus();
    };

    const advance = () => ask(STEPS[STEPS.indexOf(step.value) + 1]);

    const skip = async () => {
      await say("user", "Skip");
      await advance();
    };

    const send = async () => {
      const text = answer.value.trim();
      if (!text || thinking.value || draft.value) return;
      await say("user", text);
      answer.value = "";
      thinking.value = true;
      error.value = "";
      try {
        draft.value = await store.dispatch("workspace/draftBrandKit", {
          part: step.value,
          answer: text,
        });
      } catch (err) {
        error.value =
          err instanceof Error ? err.message : "That didn't work. Try again.";
      } finally {
        thinking.value = false;
      }
    };

    const upload = async (event: Event) => {
      const target = event.target as HTMLInputElement;
      const file = target.files?.[0];
      target.value = "";
      if (!file) return;
      if (file.size > MAX_MB * 1024 * 1024) {
        error.value = `File size exceeds ${MAX_MB} MB`;
        return;
      }
      thinking.value = true;
      error.value = "";
      try {
        const res = await store.dispatch("canvas/uploadImageToCloudinary", {
          image: await readAsDataUrl(file),
          folder: "brand-kit",
        });
        if (res?.error || !res?.url) throw new Error("No URL");
        draft.value = { logo: res.url };
      } catch {
        error.value = "The logo didn't upload. Try again.";
      } finally {
        thinking.value = false;
      }
    };

    const retry = () => {
      draft.value = null;
      if (step.value === "logo") fileInput.value?.click();
      else nextTick(() => answerInput.value?.focus());
    };

    const save = async () => {
      if (!draft.value) return;
      const update: BrandKitUpdate = { ...draft.value };
      if (update.colors) {
        update.colors = mergeColors(brandKit.value.colors, update.colors);
      }
      saving.value = true;
      error.value = "";
      try {
        await store.dispatch("workspace/updateBrandKit", update);
        await say("assistant", SAVED[step.value] ?? "Saved.");
        await advance();
      } catch (err) {
        error.value =
          err instanceof Error ? err.message : "That wasn't saved. Try again.";
      } finally {
        saving.value = false;
      }
    };

    onMounted(() => ask("logo"));

    return {
      PLACEHOLDERS,
      answerId,
      step,
      messages,
      answer,
      draft,
      thinking,
      saving,
      error,
      log,
      fileInput,
      answerInput,
      skip,
      send,
      upload,
      retry,
      save,
    };
  },
});
</script>
