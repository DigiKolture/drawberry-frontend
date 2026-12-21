<template>
  <PanelStyle :modifier="`general-${name}`" title="Background Image">
    <div class="content__style">
      <BaseImageTextUpload
        v-model="modifier"
        :has-src="false"
        :upload-target="uploadTarget"
        @confirm="updateImage"
      />
    </div>
  </PanelStyle>
</template>

<script lang="ts">
import { defineComponent, ref } from "vue";
import PanelStyle from "@/components/canvas/panel/styles/PanelStyle.vue";
import BaseImageTextUpload from "@/components/canvas/panel/BaseImageTextUpload.vue";
import { generalStyleUpdater } from "@/composables/canvas/modifiers/general-style-updater";
import { ImageUploadTarget } from "@/composables/canvas/uploads/image-uploads";

export default defineComponent({
  name: "SidebarBackgroundImageStyle",
  components: {
    BaseImageTextUpload,
    PanelStyle,
  },
  setup() {
    const titles = ["Upload", "Url"];
    const name = "backgroundImage";
    const { modifier } = generalStyleUpdater(name);
    const isInputFocused = ref(false);
    // The email body's background image: uploads finish even if the sidebar closes.
    const uploadTarget = (): ImageUploadTarget => ({
      kind: "project-style",
      style: name,
    });

    const updateImage = async () => {
      isInputFocused.value = false;
    };

    return {
      name,
      isInputFocused,
      titles,
      modifier,
      uploadTarget,
      updateImage,
    };
  },
});
</script>
