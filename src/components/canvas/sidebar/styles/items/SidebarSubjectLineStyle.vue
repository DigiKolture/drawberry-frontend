<template>
  <PanelStyle modifier="general-subjectLine">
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
  </PanelStyle>
</template>
<script lang="ts">
import { defineComponent, onBeforeUnmount } from "vue";
import PanelStyle from "@/components/canvas/panel/styles/PanelStyle.vue";
import CountedTextField from "@/components/canvas/fields/CountedTextField.vue";
import AssistantSuggest from "@/components/assistant/AssistantSuggest.vue";
import {
  SUBJECT_LINE_LIMIT,
  SUBJECT_LINE_MAX,
  subjectLineEditor,
} from "@/composables/project/subject-line";

export default defineComponent({
  name: "SidebarSubjectLineStyle",
  components: { AssistantSuggest, CountedTextField, PanelStyle },
  setup() {
    const { subjectLine, flush } = subjectLineEditor();
    // Closing the drawer or leaving the editor saves a pending edit straight away.
    onBeforeUnmount(flush);
    return { subjectLine, SUBJECT_LINE_LIMIT, SUBJECT_LINE_MAX };
  },
});
</script>
