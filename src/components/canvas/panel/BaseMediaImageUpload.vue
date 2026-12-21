<template>
  <div
    @click="handleUploadClick"
    @mouseenter="handleMouseEnter"
    @mouseleave="handleMouseLeave"
    class="content__style__media__upload"
    :class="{ disabled: isLoading }"
  >
    <span class="content__media__add__image" v-if="!shownImage">Add Image</span>
    <div class="content__style__media__upload__has__img" v-else>
      <img v-if="!isHovered" :src="shownImage" alt="" />
      <span v-else class="content__media__upload__container"
        ><BaseIcon icon="canvas/panel/styles/media/upload"
      /></span>

      <span>filename.jpg</span>
    </div>
    <BaseIcon v-if="isLoading" class="loader" icon="loader" />
    <BaseIcon v-else-if="!shownImage" icon="canvas/panel/styles/media/upload" />
    <input
      type="file"
      class="hidden"
      ref="fileInputRef"
      @change="handleImageUpload"
      accept=".png, .jpg, .jpeg, .gif"
    />
  </div>
</template>
<script lang="ts">
import { computed, defineComponent, onMounted, PropType, ref } from "vue";
import store from "@/store";
import BaseIcon from "@/components/icon/BaseIcon.vue";
import {
  imageUploads,
  ImageUploadTarget,
  startImageUpload,
} from "@/composables/canvas/uploads/image-uploads";

export default defineComponent({
  name: "BaseMediaImageUpload",
  components: { BaseIcon },
  props: {
    modelValue: {
      type: String,
      default: "",
    },
    /**
     * Where the uploaded image goes. With a target, the upload runs in the background
     * queue and lands on that target even if this field closes or another element is
     * selected meanwhile (backlog 24). Without one, the URL is emitted as before.
     */
    uploadTarget: {
      type: Function as PropType<() => ImageUploadTarget | null>,
      default: null,
    },
  },
  setup(props, { emit }) {
    let activeIndex = ref(0);
    const fileInputRef: any = ref(null);
    const isHovered = ref(false);
    const localLoading = ref(false);
    const { uploadFor } = imageUploads();
    // The target is read when the file picker opens, so a change of selection while the
    // picker is open can't redirect the upload.
    let pickedTarget: ImageUploadTarget | null = null;

    // The upload running for the element this field currently edits, if any.
    const currentUpload = computed(() =>
      props.uploadTarget ? uploadFor(props.uploadTarget()) : undefined
    );
    const isLoading = computed(
      () => localLoading.value || Boolean(currentUpload.value)
    );
    const shownImage = computed(
      () => currentUpload.value?.previewUrl || props.modelValue
    );

    onMounted(() => {
      fileInputRef.value = document.querySelector('input[type="file"]');
    });

    const handleUploadClick = () => {
      pickedTarget = props.uploadTarget ? props.uploadTarget() : null;
      fileInputRef.value.click();
    };

    const handleMouseEnter = () => {
      isHovered.value = true;
    };

    const handleMouseLeave = () => {
      isHovered.value = false;
    };

    const handleImageUpload = async (event: any) => {
      const file = event.target.files[0];
      if (!file) {
        return;
      }
      const maxSizeMB = 10;
      const maxSizeBytes = maxSizeMB * 1024 * 1024;
      if (file.size > maxSizeBytes) {
        store.dispatch("toast/showToast", {
          message: `File size exceeds ${maxSizeMB} MB`,
          type: "error",
        });
        event.target.value = "";
        return;
      }
      const target = pickedTarget;
      if (target) {
        const reader = new FileReader();
        reader.onload = (e: any) => {
          startImageUpload(target, e.target.result, URL.createObjectURL(file));
        };
        reader.readAsDataURL(file);
        event.target.value = "";
        return;
      }
      try {
        const reader = new FileReader();
        reader.onload = async (e: any) => {
          const base64Image = e.target.result;
          localLoading.value = true;
          try {
            await uploadToServer(base64Image);
          } catch (error) {
            store.dispatch("toast/showToast", {
              message: `Image failed to upload.`,
              type: "error",
            });
          } finally {
            localLoading.value = false;
          }
        };
        reader.readAsDataURL(file);
      } catch (err) {
        localLoading.value = false;
      }
    };

    const uploadToServer = async (image: string) => {
      const res = await store.dispatch("canvas/uploadImageToCloudinary", {
        image,
        folder: "styles/images",
      });
      if (res.error || !res.url) return;
      emit("update:modelValue", res.url);
      emit("update", res.url);
    };

    return {
      activeIndex,
      isHovered,
      isLoading,
      shownImage,
      handleMouseLeave,
      handleMouseEnter,
      handleUploadClick,
      handleImageUpload,
    };
  },
});
</script>
