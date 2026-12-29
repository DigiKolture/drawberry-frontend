<template>
  <div class="toast__message" v-if="visible" :class="type">
    <div>
      <BaseIcon :icon="`toast/${type}`" />
      <h6>{{ message }}</h6>
      <button @click="toastAction" v-if="data.actionName && !loading">
        {{ data.actionName }}
      </button>
      <BaseIcon
        v-if="data.actionName && loading"
        class="loader"
        icon="loader"
      />
      <button
        v-if="persistent"
        type="button"
        class="toast__message__close"
        aria-label="Dismiss"
        @click="close"
      >
        <BaseIcon icon="close" />
      </button>
    </div>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, ref } from "vue";
import store from "@/store";
import BaseIcon from "@/components/icon/BaseIcon.vue";
import router from "@/router";
import { retryImageUpload } from "@/composables/canvas/uploads/image-uploads";
import { history } from "@/composables/canvas/history";

export default defineComponent({
  name: "ToastMessage",
  components: { BaseIcon },

  setup() {
    const loading = ref(false);
    const { undo, undoStack } = history();
    const visible = computed(() => {
      return store.getters["toast/visible"];
    });
    const message = computed(() => {
      return store.getters["toast/message"];
    });
    const type = computed(() => {
      return store.getters["toast/type"];
    });
    const data = computed(() => {
      return store.getters["toast/data"];
    });
    // An error with Retry stays until it's used or closed here.
    const persistent = computed(() => store.getters["toast/persistent"]);
    const close = () => store.commit("toast/HIDE_TOAST");

    const toastAction = () => {
      switch (data.value.action) {
        case "open_project": {
          store.commit("toast/HIDE_TOAST");
          router.push({
            name: "Canvas",
            params: { id: data.value.body.projectId },
          });
          break;
        }
        case "undo_project": {
          loading.value = true;
          store
            .dispatch("projects/undoDeletedProject", data.value.body.projectId)
            .then(() => {
              store.dispatch("projects/getProjects").then(() => {
                loading.value = false;
                store.dispatch("toast/showToast", {
                  message: `Project restored.`,
                });
              });
            });
          break;
        }
        case "retry_image_upload": {
          store.commit("toast/HIDE_TOAST");
          retryImageUpload(data.value.body.uploadId);
          break;
        }
        case "undo_template": {
          store.commit("toast/HIDE_TOAST");
          // Only while the Template is still the last change: never undo something newer.
          const last = undoStack.value[undoStack.value.length - 1] as
            | { group?: string }
            | undefined;
          if (last?.group === data.value.body.group) undo();
          break;
        }
        case "undo_folder": {
          loading.value = true;
          store
            .dispatch("folders/undoDeletedFolder", data.value.body.folderId)
            .then(() => {
              store.dispatch("toast/showToast", {
                message: `Folder restored.`,
              });
              loading.value = false;
            });
          break;
        }
      }
    };

    return {
      visible,
      message,
      type,
      data,
      persistent,
      close,
      loading,
      toastAction,
    };
  },
});
</script>

<style scoped></style>
