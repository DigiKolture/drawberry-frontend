<template>
  <PanelStyle modifier="general-previewText">
    <CountedTextField
      label="Preview text"
      v-model="previewText"
      :limit="PREVIEW_TEXT_LIMIT"
      multiline
      placeholder="Add email preview text..."
    />
  </PanelStyle>
</template>
<script lang="ts">
import { defineComponent } from "vue";
import PanelStyle from "@/components/canvas/panel/styles/PanelStyle.vue";
import CountedTextField from "@/components/canvas/fields/CountedTextField.vue";
import { generalStyleUpdater } from "@/composables/canvas/modifiers/general-style-updater";
import { PREVIEW_TEXT_LIMIT } from "@/composables/project/subject-line";

export default defineComponent({
  name: "SidebarPreviewTextStyle",
  components: { CountedTextField, PanelStyle },
  setup() {
    const { modifier: previewText } = generalStyleUpdater("previewText");
    return { previewText, PREVIEW_TEXT_LIMIT };
  },
});
</script>
