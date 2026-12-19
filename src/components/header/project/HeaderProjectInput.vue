<template>
  <div class="header__middle__input__skeleton" v-if="canvasLoading"></div>
  <div v-else class="header__middle__input__container">
    <input
      v-if="project"
      v-model="project.name"
      type="text"
      ref="inputField"
      @keyup.enter="updateProjectName"
      :disabled="isDisabled"
    />
    <a
      v-if="isCanvas"
      v-tooltip="CanvasSaveStatusDescriptions[saveStatus.toUpperCase()]"
      href="#"
      :aria-label="CanvasSaveStatusDescriptions[saveStatus.toUpperCase()]"
      @click.prevent
    >
      <BaseIcon :icon="`canvas/save/${saveStatus}`" />
    </a>
  </div>
</template>

<script>
import { computed, defineComponent, onMounted, ref } from "vue";

import store from "@/store";
import BaseIcon from "@/components/icon/BaseIcon.vue";
import { CanvasSaveStatusDescriptions } from "@/store/modules/canvas/types";
import { canvas } from "@/composables/canvas/canvas";
export default defineComponent({
  name: "HeaderProjectInput",
  computed: {
    CanvasSaveStatusDescriptions() {
      return CanvasSaveStatusDescriptions;
    },
  },
  components: { BaseIcon },
  props: {
    isDisabled: {
      type: Boolean,
      required: false,
      default: false,
    },
    isCanvas: {
      type: Boolean,
      required: false,
      default: true,
    },
  },

  setup(props) {
    const inputField = ref(null);
    const { canvasLoading } = canvas();

    const scrollInputToStart = () => {
      if (inputField.value) {
        inputField.value.scrollLeft = 0;
      }
    };

    onMounted(() => {
      scrollInputToStart();
    });

    const project = computed(() => {
      return store.getters["projects/project"];
    });

    const saveStatus = computed(() => {
      return store.getters["canvas/saveStatus"];
    });

    const updateProjectName = () => {
      if (props.isDisabled) {
        return;
      }
      store.dispatch("projects/updateProject", {
        id: project.value.id,
        data: {
          name: project.value.name,
        },
      });
      scrollInputToStart();
    };

    return {
      canvasLoading,
      project,
      inputField,
      updateProjectName,
      saveStatus,
      scrollInputToStart,
    };
  },
});
</script>
