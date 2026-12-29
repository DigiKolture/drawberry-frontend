<template>
  <article
    class="assistant__turn"
    :class="{ running, fading, reverted, compact: !!turn.quickAction }"
    :aria-busy="running ? 'true' : 'false'"
    data-test="assistant-turn"
  >
    <!-- A Quick action: one line, "You · ✦ Shorten ◎ Body text", then its actions. -->
    <div v-if="turn.quickAction" class="assistant__compact">
      <div class="assistant__who">
        <span class="assistant__avatar" aria-hidden="true">{{ initials }}</span>
        <span data-test="assistant-sender">{{ senderLabel }}</span>
        <span aria-hidden="true">·</span>
        <span class="assistant__compact__action">
          <span aria-hidden="true">✦</span> {{ quickActionText }}
        </span>
        <span
          v-if="turn.scope"
          class="assistant__scope small"
          data-test="assistant-turn-scope"
          >{{ turn.scope.label }}</span
        >
        <span v-if="running" class="assistant__reply__working">Working…</span>
      </div>
    </div>

    <div v-else class="assistant__message">
      <div class="assistant__who">
        <span class="assistant__avatar" aria-hidden="true">{{ initials }}</span>
        <span data-test="assistant-sender">{{ senderLabel }}</span>
        <span
          v-if="turn.scope"
          class="assistant__scope small"
          data-test="assistant-turn-scope"
          >{{ turn.scope.label }}</span
        >
      </div>
      <p class="assistant__bubble">{{ turn.message }}</p>
      <AssistantAttachments v-if="sentImages.length" :items="sentImages" />
    </div>

    <div class="assistant__reply" :class="{ compact: !!turn.quickAction }">
      <template v-if="!turn.quickAction">
        <div class="assistant__who">
          <span class="assistant__avatar ai" aria-hidden="true">✦</span>
          <span>Assistant</span>
        </div>
        <p v-if="turn.reply" class="assistant__reply__text">
          {{ turn.reply }}
        </p>
        <p v-else-if="running" class="assistant__reply__working">Working…</p>
        <AssistantProposal
          v-for="proposal in turn.proposals ?? []"
          :key="proposal.id"
          :turn-id="turn.id"
          :proposal="proposal"
          :disabled="running || reverted || !turn.id"
        />
      </template>
      <p v-if="turn.status === 'failed'" class="assistant__reply__failed">
        {{ turn.error }}
      </p>
      <p v-if="turn.status === 'stopped'" class="assistant__reply__stopped">
        {{ stoppedText }}
      </p>

      <div
        v-if="turn.changes.length || !running"
        class="assistant__turn__actions"
      >
        <button
          v-if="turn.changes.length"
          type="button"
          class="assistant__changes__toggle"
          :aria-expanded="showChanges ? 'true' : 'false'"
          @click="showChanges = !showChanges"
        >
          {{ changesLabel }} {{ showChanges ? "▾" : "▸" }}
        </button>
        <template v-if="!running">
          <span v-if="previewing" class="assistant__previewing">
            Previewing <span aria-hidden="true">●</span>
          </span>
          <span v-else-if="reverted" class="assistant__reverted__label">
            Reverted
          </span>
          <button
            v-else-if="!fading"
            type="button"
            class="assistant__revert"
            :disabled="!canRevert"
            @click="revert"
          >
            Revert
          </button>
          <template v-if="showFollowUps">
            <button
              v-for="followUp in turn.followUps"
              :key="followUp"
              type="button"
              class="assistant__follow-up"
              data-test="assistant-follow-up"
              :disabled="!canSend"
              @click="$emit('follow-up', followUp)"
            >
              {{ followUp }}
            </button>
          </template>
        </template>
      </div>
      <ul v-if="showChanges" class="assistant__changes">
        <li v-for="(change, index) in turn.changes" :key="index">
          <span>
            {{ change.description }}
            <!-- Each stock photo's credit, as its provider requires. -->
            <small
              v-for="credit in change.attributions ?? []"
              :key="credit.photographerUrl"
              class="assistant__credit"
              data-test="assistant-credit"
            >
              Photo by
              <a
                :href="credit.photographerUrl"
                target="_blank"
                rel="noopener noreferrer"
                >{{ credit.photographer }}</a
              >
              on
              <a
                :href="credit.sourceUrl"
                target="_blank"
                rel="noopener noreferrer"
                >{{ credit.provider }}</a
              >
            </small>
          </span>
        </li>
      </ul>
    </div>
  </article>
</template>

<script lang="ts">
import { computed, defineComponent, PropType, ref } from "vue";
import store from "@/store";
import { RevertPreview, Turn } from "@/store/modules/assistant/types";
import { senderInitials, senderName } from "@/composables/assistant/sender";
import { quickActionLabel } from "@/composables/assistant/scope";
import AssistantAttachments, {
  AttachmentThumb,
} from "@/components/assistant/AssistantAttachments.vue";
import AssistantProposal from "@/components/assistant/AssistantProposal.vue";

export default defineComponent({
  name: "AssistantTurn",
  components: { AssistantAttachments, AssistantProposal },
  props: {
    turn: { type: Object as PropType<Turn>, required: true },
    running: { type: Boolean, default: false },
    /** The latest reply: its follow-ups show as one-click chips. */
    latest: { type: Boolean, default: false },
  },
  emits: ["follow-up"],
  setup(props) {
    const showChanges = ref(false);
    const me = computed(() => store.getters["auth/authUser"]);

    const senderLabel = computed(() => {
      const sender = props.turn.sender;
      if (sender && me.value && sender.id === me.value.id) return "You";
      return senderName(sender);
    });

    const initials = computed(() => senderInitials(props.turn.sender));

    const sentImages = computed<AttachmentThumb[]>(() =>
      (props.turn.attachments ?? []).map((attachment, index) => ({
        key: index,
        src: attachment.url,
        role: attachment.role,
      }))
    );

    const quickActionText = computed(() =>
      props.turn.quickAction ? quickActionLabel(props.turn.quickAction) : ""
    );

    const changesLabel = computed(() => {
      const count = props.turn.changes.length;
      return `${count} ${count === 1 ? "change" : "changes"}`;
    });

    const stoppedText = computed(() => {
      const count = props.turn.changes.length;
      if (count === 0) return "Stopped. Nothing was changed.";
      return count === 1
        ? "Stopped. The change made before that is kept."
        : `Stopped. The ${count} changes made before that are kept.`;
    });

    const preview = computed<RevertPreview | null>(
      () => store.getters["assistant/preview"]
    );
    const previewing = computed(() => preview.value?.turnId === props.turn.id);
    // A later reply the previewed Revert would drop.
    const fading = computed(
      () => !!preview.value?.drops.laterTurnIds.includes(props.turn.id)
    );
    const reverted = computed(() => props.turn.status === "reverted");
    const canRevert = computed<boolean>(
      () => store.getters["assistant/canRevert"]
    );
    const revert = () =>
      store.dispatch("assistant/previewRevert", props.turn.id);

    const canSend = computed<boolean>(() => store.getters["assistant/canSend"]);
    const showFollowUps = computed(
      () =>
        props.latest &&
        props.turn.followUps.length > 0 &&
        ["done", "stopped"].includes(props.turn.status) &&
        !preview.value
    );

    return {
      showChanges,
      senderLabel,
      initials,
      quickActionText,
      sentImages,
      changesLabel,
      stoppedText,
      previewing,
      fading,
      reverted,
      canRevert,
      revert,
      canSend,
      showFollowUps,
    };
  },
});
</script>
