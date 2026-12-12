<template>
  <div
    class="export__confirm"
    role="dialog"
    :aria-labelledby="headingId"
    @keydown.esc.stop="$emit('back')"
  >
    <div class="export__confirm__header">
      <button
        type="button"
        class="export__confirm__back"
        aria-label="Back to connected apps"
        @click="$emit('back')"
      >
        <BaseIcon icon="arrow/left" />
      </button>
      <h5 :id="headingId">Export to {{ displayName }}</h5>
    </div>
    <div class="export__confirm__fields">
      <CountedTextField
        label="Subject line"
        v-model="subjectLine"
        :limit="SUBJECT_LINE_LIMIT"
        :maxlength="SUBJECT_LINE_MAX"
        placeholder="Add a subject line..."
      >
        <template #action>
          <AssistantSuggest field="subjectLine" @pick="subjectLine = $event" />
        </template>
      </CountedTextField>
      <CountedTextField
        label="Preview text"
        v-model="previewText"
        :limit="PREVIEW_TEXT_LIMIT"
        multiline
        placeholder="Add email preview text..."
      >
        <template #action>
          <AssistantSuggest field="previewText" @pick="previewText = $event" />
        </template>
      </CountedTextField>
    </div>
    <div class="export__confirm__footer">
      <BaseButton
        class="success"
        title="Export"
        :disabled="exporting"
        @click="exportProject"
      />
    </div>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, ref } from "vue";
import { useRoute } from "vue-router";
import store from "@/store";
import BaseIcon from "@/components/icon/BaseIcon.vue";
import BaseButton from "@/components/layout/BaseButton.vue";
import CountedTextField from "@/components/canvas/fields/CountedTextField.vue";
import AssistantSuggest from "@/components/assistant/AssistantSuggest.vue";
import { generalStyleUpdater } from "@/composables/canvas/modifiers/general-style-updater";
import {
  PREVIEW_TEXT_LIMIT,
  SUBJECT_LINE_LIMIT,
  SUBJECT_LINE_MAX,
  subjectLineEditor,
} from "@/composables/project/subject-line";
import { helpers } from "@/composables/helpers";

// The last check before an Export: the Subject line and Preview text, prefilled and
// editable. Edits save to the project like anywhere else, and both are saved before the
// export goes out, so the export carries them.
export default defineComponent({
  name: "ExportConfirm",
  components: { AssistantSuggest, BaseButton, BaseIcon, CountedTextField },
  props: {
    connector: { type: String, required: true },
  },
  emits: ["back"],
  setup(props, { emit }) {
    const route = useRoute();
    const { capitalizeFirstLetter } = helpers();
    const { subjectLine, flush } = subjectLineEditor();
    const { modifier: previewText } = generalStyleUpdater("previewText");
    const exporting = ref(false);
    const headingId = `export-confirm-${props.connector}`;

    const displayName = computed(() => {
      const entry = (store.getters["connectors/catalog"] || []).find(
        (c: any) => c.key === props.connector
      );
      return entry?.displayName || capitalizeFirstLetter(props.connector);
    });

    const exportProject = async () => {
      const connector = props.connector;
      exporting.value = true;
      try {
        await flush();
        // Compile-and-store the current Canvas first, so the backend serves a fresh
        // Compiled email HTML (ADR-0005: recompile before export). This also saves the
        // Preview text, which is part of the compiled email.
        await store.dispatch("canvas/recompileAndStore");
        await store.dispatch("connectors/exportProject", {
          connector,
          projectId: route.params.id,
        });
        store.commit("modals/CLOSE_MODAL", "export");
        emit("back");
        const message =
          connector === "google"
            ? "Email template sent to drafts in Gmail"
            : `Email template sent to ${displayName.value}`;
        store.dispatch("toast/showToast", { message });
      } catch {
        store.dispatch("toast/showToast", {
          message: `Export to ${displayName.value} failed. Please check the connected account and try again`,
          type: "error",
        });
        store.dispatch("connectors/fetchConnections");
      } finally {
        exporting.value = false;
      }
    };

    return {
      displayName,
      exporting,
      exportProject,
      headingId,
      previewText,
      subjectLine,
      PREVIEW_TEXT_LIMIT,
      SUBJECT_LINE_LIMIT,
      SUBJECT_LINE_MAX,
    };
  },
});
</script>
