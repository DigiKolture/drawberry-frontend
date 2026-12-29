<template>
  <PanelStyle modifier="background-image" title="Background image">
    <div class="content__style background-image">
      <BaseImageTextUpload
        :model-value="image.url"
        :upload-target="uploadTarget"
        @confirm="setUrl"
      />
      <div v-if="image.url" class="background-image__row">
        <BaseSegmentedControl
          :model-value="image.visible ? 'show' : 'hide'"
          :options="visibilityOptions"
          label="Background image"
          display="text"
          size="small"
          @update:model-value="setVisible"
        />
        <button type="button" class="background-image__remove" @click="remove">
          Remove
        </button>
      </div>
    </div>
  </PanelStyle>
</template>

<script lang="ts">
import { computed, defineComponent } from "vue";
import store from "@/store";
import PanelStyle from "@/components/canvas/panel/styles/PanelStyle.vue";
import BaseImageTextUpload from "@/components/canvas/panel/BaseImageTextUpload.vue";
import BaseSegmentedControl, {
  SegmentedOption,
} from "@/components/canvas/panel/BaseSegmentedControl.vue";
import { modifiers } from "@/composables/canvas/panel/modifiers";
import {
  BackgroundTarget,
  backgroundImageOf,
  setBackgroundImage,
} from "@/composables/canvas/panel/background-image-writer";
import { ImageUploadTarget } from "@/composables/canvas/uploads/image-uploads";

const VISIBILITY_OPTIONS: SegmentedOption[] = [
  { value: "show", label: "Show" },
  { value: "hide", label: "Hide" },
];

/**
 * A container's Background image (backlog 21): add, replace, hide (the URL is kept) or
 * remove. Reads the image from the CSS style or a cell's `background` attribute, and writes
 * the CSS style. Uploads run in the background and land on this element.
 */
export default defineComponent({
  name: "BackgroundImageStyle",
  components: { PanelStyle, BaseImageTextUpload, BaseSegmentedControl },
  props: {
    childId: { type: String, default: "" },
    childIndex: { type: Number, default: -1 },
  },
  setup(props) {
    const { getTargetElement } = modifiers();
    const element = computed(() =>
      getTargetElement(props.childId, props.childIndex)
    );
    const image = computed(() => backgroundImageOf(element.value));

    /** The element this field edits, read now (not when an upload finishes). */
    const target = (): BackgroundTarget | null => {
      const index = store.getters["canvas/focusedIndex"];
      const component =
        index === null
          ? undefined
          : store.getters["canvas/workspaceComponents"]?.[index];
      if (!component || !element.value) return null;
      return { componentItemId: component.id, elementId: element.value.id };
    };

    const uploadTarget = (): ImageUploadTarget | null => {
      const t = target();
      return t ? { kind: "element-background", ...t } : null;
    };

    const write = (url: string, visible: boolean) => {
      const t = target();
      if (t) setBackgroundImage(t, { url, visible });
    };

    const setUrl = (url: string) => {
      if (url && url !== image.value.url) write(url, true);
    };
    const setVisible = (value: string) => {
      write(image.value.url, value === "show");
    };
    const remove = () => write("", true);

    return {
      image,
      uploadTarget,
      visibilityOptions: VISIBILITY_OPTIONS,
      setUrl,
      setVisible,
      remove,
    };
  },
});
</script>

<style scoped>
.background-image {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.background-image__row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.background-image__remove {
  margin-left: auto;
  font-size: 12px;
  line-height: 16px;
  color: #6b6c70;
  background: none;
  border: 0;
  padding: 4px 0;
  cursor: pointer;
}
.background-image__remove:hover {
  color: #1e1f26;
  text-decoration: underline;
}
</style>
