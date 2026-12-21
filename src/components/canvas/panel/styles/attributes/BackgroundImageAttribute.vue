<template>
  <PanelStyle :modifier="name" title="Background Image">
    <div class="content__style">
      <BaseImageTextUpload
        v-model="localValue"
        @confirm="updateImage"
        :upload-target="uploadTarget"
      />
    </div>
  </PanelStyle>
</template>
<script lang="ts">
import { defineComponent, ref, watch } from "vue";
import PanelStyle from "@/components/canvas/panel/styles/PanelStyle.vue";
import BaseImageTextUpload from "@/components/canvas/panel/BaseImageTextUpload.vue";
import { modifiersUpdater } from "@/composables/canvas/modifiers/modifiers-updater";
import { HistoryActionTypes } from "@/store/modules/history/types";
import { focusedElementTarget } from "@/composables/canvas/uploads/image-uploads";
export default defineComponent({
  name: "BackgroundImageAttribute",
  components: {
    BaseImageTextUpload,
    PanelStyle,
  },
  props: {
    childId: {
      type: String,
      default: "",
      required: false,
    },
    childIndex: {
      type: Number,
      default: -1,
      required: false,
    },
  },
  setup(props) {
    const name = "background";

    const { modifier } = modifiersUpdater(
      props,
      name,
      HistoryActionTypes.COMPONENT_ATTRIBUTE
    );

    // Uploads land on the element this field edits now, not whatever is focused when
    // they finish (backlog 24).
    const uploadTarget = () =>
      focusedElementTarget(props.childId, props.childIndex, "background");

    let activeIndex = ref(0);
    const isInputFocused = ref(false);

    const localValue = ref(modifier.value);

    const updateImage = async () => {
      if (!localValue.value) return;
      modifier.value = localValue.value;
      isInputFocused.value = false;
    };

    watch(modifier, (newVal) => {
      localValue.value = newVal;
    });

    return {
      name,
      uploadTarget,
      activeIndex,
      localValue,
      updateImage,
      isInputFocused,
    };
  },
});
</script>
