<template>
  <div class="assistant__proposal" role="group" aria-label="Brand kit change">
    <p class="assistant__proposal__change">
      <span class="assistant__proposal__label">{{ label }}:</span>
      <template v-if="proposal.part === 'color'">
        <span v-if="before" class="assistant__proposal__value">
          <i
            class="assistant__proposal__swatch"
            :style="{ background: before }"
            aria-hidden="true"
          />{{ before }}
        </span>
        <span v-if="before" aria-hidden="true">→</span>
        <b class="assistant__proposal__value">
          <i
            class="assistant__proposal__swatch"
            :style="{ background: after }"
            aria-hidden="true"
          />{{ after }}
        </b>
      </template>
      <template v-else-if="proposal.part === 'logo'">
        <img
          v-if="before"
          class="assistant__proposal__logo"
          :src="before"
          alt="Current logo"
        />
        <span v-if="before" aria-hidden="true">→</span>
        <img class="assistant__proposal__logo" :src="after" alt="New logo" />
      </template>
      <template v-else>
        <span v-if="before" class="assistant__proposal__value">{{
          before
        }}</span>
        <span v-if="before" aria-hidden="true">→</span>
        <b class="assistant__proposal__value">{{ after }}</b>
      </template>
    </p>

    <p
      v-if="proposal.status !== 'pending'"
      class="assistant__proposal__done"
      role="status"
    >
      <span aria-hidden="true">✓</span>
      {{
        proposal.status === "brand-kit"
          ? "Brand kit updated"
          : "Applied to this email"
      }}
    </p>
    <template v-else>
      <div class="assistant__proposal__buttons">
        <button
          type="button"
          class="assistant__proposal__primary"
          :disabled="!canApply"
          @click="apply('brand-kit')"
        >
          {{ applying === "brand-kit" ? "Updating…" : "Update Brand kit" }}
        </button>
        <button
          v-if="proposal.thisEmail"
          type="button"
          class="assistant__proposal__secondary"
          :disabled="!canApply"
          @click="apply('this-email')"
        >
          {{ applying === "this-email" ? "Applying…" : "Just this email" }}
        </button>
      </div>
      <p v-if="error" class="assistant__proposal__error" role="alert">
        {{ error }}
      </p>
    </template>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, PropType, ref } from "vue";
import store from "@/store";
import {
  BrandKitProposal,
  ProposalTarget,
} from "@/store/modules/assistant/types";

const APPLY_FAILED = "That change couldn't be applied.";

const show = (value: string | string[]): string =>
  Array.isArray(value) ? value.join(", ") : value;

// A reply's Brand kit proposal: what it changes (before → after), and the two ways to
// confirm it. Ignoring it changes nothing.
export default defineComponent({
  name: "AssistantProposal",
  props: {
    turnId: { type: String, required: true },
    proposal: { type: Object as PropType<BrandKitProposal>, required: true },
    /** Its Turn is still running (or was reverted): it can't be applied yet. */
    disabled: { type: Boolean, default: false },
  },
  setup(props) {
    const applying = ref<ProposalTarget | null>(null);
    const error = ref("");

    const label = computed(() => {
      const { part, name, role } = props.proposal;
      if (part === "color") return name || "Colour";
      if (part === "font")
        return role === "heading" ? "Heading font" : "Body font";
      if (part === "logo") return "Logo";
      return "Tone";
    });
    const before = computed(() => show(props.proposal.before));
    const after = computed(() => show(props.proposal.after));

    const idle = computed<boolean>(() => store.getters["assistant/idle"]);
    const canApply = computed(
      () => !props.disabled && !applying.value && idle.value
    );

    const apply = async (to: ProposalTarget) => {
      if (!canApply.value) return;
      applying.value = to;
      error.value = "";
      try {
        await store.dispatch("assistant/applyProposal", {
          turnId: props.turnId,
          proposalId: props.proposal.id,
          to,
        });
      } catch (err) {
        error.value = err instanceof Error ? err.message : APPLY_FAILED;
      } finally {
        applying.value = null;
      }
    };

    return { applying, error, label, before, after, canApply, apply };
  },
});
</script>
