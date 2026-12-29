<template>
  <ul class="assistant__attachments" :class="{ sent: !editable }">
    <li
      v-for="(item, index) in items"
      :key="item.key"
      class="assistant__attachment"
      data-test="assistant-attachment"
    >
      <div class="assistant__attachment__thumb">
        <img :src="item.src" :alt="`Image ${index + 1}`" />
        <span
          v-if="item.uploading"
          class="assistant__attachment__busy"
          aria-hidden="true"
        />
        <button
          v-if="editable"
          type="button"
          class="assistant__attachment__remove"
          :aria-label="`Remove image ${index + 1}`"
          @click="$emit('remove', item.key)"
        >
          ✕
        </button>
      </div>
      <!-- One click flips "In email" ⇄ "Reference". -->
      <button
        v-if="editable"
        type="button"
        class="assistant__attachment__role"
        :class="item.role"
        :title="
          item.role === 'asset'
            ? 'Placed in the email. Click to use it as a Reference instead.'
            : 'Inspiration only, never placed. Click to put it in the email instead.'
        "
        :aria-busy="item.guessing ? 'true' : 'false'"
        data-test="assistant-attachment-role"
        @click="$emit('toggle', item.key)"
      >
        {{ ROLE_LABELS[item.role] }}
      </button>
      <span
        v-else
        class="assistant__attachment__role"
        :class="item.role"
        data-test="assistant-attachment-role"
        >{{ ROLE_LABELS[item.role] }}</span
      >
    </li>
  </ul>
</template>

<script lang="ts">
import { defineComponent, PropType } from "vue";
import { AttachmentRole } from "@/store/modules/assistant/types";
import { ROLE_LABELS } from "@/composables/assistant/attachments";

/** One thumbnail as this list shows it. */
export interface AttachmentThumb {
  key: string | number;
  src: string;
  role: AttachmentRole;
  /** Still uploading. */
  uploading?: boolean;
  /** Its role guess is on its way. */
  guessing?: boolean;
}

// Attached images with their role label: in the composer the label toggles and ✕
// (on hover) removes; on a sent message both are fixed.
export default defineComponent({
  name: "AssistantAttachments",
  props: {
    items: { type: Array as PropType<AttachmentThumb[]>, required: true },
    editable: { type: Boolean, default: false },
  },
  emits: ["toggle", "remove"],
  setup() {
    return { ROLE_LABELS };
  },
});
</script>
