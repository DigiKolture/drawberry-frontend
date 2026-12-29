<template>
  <div class="component__items__entry">
    <div
      :draggable="true"
      class="component__items__list__item sm"
      data-testid="component-item-preview"
      v-html="previewHtml"
      @dragstart="dragComponentItemToCanvas($event, itemIndex)"
      @click="clickEvent($event)"
    ></div>
    <p v-if="componentItem.saved" class="component__items__caption">
      <span class="component__items__caption__name">{{
        componentItem.name
      }}</span>
      <span v-if="savedBy">{{ savedBy }}</span>
    </p>
  </div>
</template>
<script>
import { computed, defineComponent, onMounted, ref } from "vue";
import { drag_and_drop } from "@/composables/canvas/drag_and_drop";
import { useRoute } from "vue-router";
import store from "@/store";
import { focus } from "@/composables/canvas/focus";
import { ui } from "@/assets/js/canvas";
import { modifiersProjectActions } from "@/composables/canvas/modifiers/modifiers-project-actions";
import { updateDom } from "@/composables/canvas/update_dom";
import { savedByLabel } from "@/composables/workspace/saved-component-items";
const { dragComponentItemToCanvas } = drag_and_drop();

export default defineComponent({
  name: "ComponentItemsContainerListItem",

  props: {
    componentItem: {
      type: Object,
      required: true,
    },
    itemIndex: {
      type: [Number, String],
      required: true,
    },
  },

  setup(props, { emit }) {
    const route = useRoute();
    const { removeCurrentFocus, removeFocus } = focus();
    const { addProjectComponent } = modifiersProjectActions();
    const { updateComponentItemDom } = updateDom();

    // A library item's html already looks like its json. A Saved component item keeps
    // its template html with the Section's edits in json, so render those in.
    const previewHtml = computed(() => {
      const item = props.componentItem;
      if (!item.saved) return item.html;
      return updateComponentItemDom({
        defaultHtml: item.html,
        json: JSON.parse(JSON.stringify(item.json)),
      }).html;
    });

    const savedBy = computed(() => {
      const user = store.getters["auth/authUser"];
      return savedByLabel(props.componentItem, user?.id ?? user?._id);
    });

    onMounted(() => {
      store.commit("canvas/SET_DROP_LOADING", false);
    });

    const disabled = ref(false);

    const componentItems = computed(() => {
      return store.getters["components/componentItems"];
    });

    const workspaceComponents = computed(() => {
      return store.getters["canvas/workspaceComponents"];
    });

    const clickEvent = async (event) => {
      event.preventDefault();

      const projectId = route.params.id;

      const componentItem = componentItems.value[parseInt(props.itemIndex)];
      if (!componentItem || !projectId) return;

      ui.changeComponentItemsStatus(false);

      emit("disable");
      // scrollTo(workspaceComponents.value.length - 1, false);

      await new Promise((resolve) => {
        setTimeout(() => {
          store.commit("canvas/SET_DROP_LOADING", true);
          resolve();
        });
      });
      window.scrollTo(0, document.body.scrollHeight);

      removeCurrentFocus();
      removeFocus();

      addProjectComponent(componentItem, workspaceComponents.value.length);

      emit("enable");
      store.commit("canvas/SET_DROP_LOADING", false);
    };

    return {
      disabled,
      previewHtml,
      savedBy,
      dragComponentItemToCanvas,
      clickEvent,
    };
  },
});
</script>
