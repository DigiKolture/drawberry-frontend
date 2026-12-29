<template>
  <div v-if="sidebarNavContent" class="canvas__sidebar__nav__content">
    <div class="sidebar__nav__contents__header">
      <h4>{{ formatContentTitle }}</h4>
      <div class="sidebar__nav__contents__header__icons">
        <BaseButtonIcon
          @click="toggleSidebarDock"
          class="content__sidebar__dock__button"
          :class="{ active: sidebarDock }"
          icon="canvas/sidebar/content/dock"
        />
        <BaseButtonIcon
          @click="closeSidebarNavContent"
          icon="canvas/sidebar/content/close"
        />
      </div>
    </div>
    <div
      class="sidebar__nav__contents__body"
      :class="{
        has__modal: GENERAL_STYLE_TYPE_COLORS.includes(colorPicker),
      }"
    >
      <div
        v-if="showContent('assistant')"
        class="sidebar__nav__content__item assistant__item"
      >
        <AssistantDrawer />
      </div>
      <div
        v-if="showContent('add_component')"
        class="sidebar__nav__content__item lockable"
      >
        <BaseSegmentedControl
          v-if="hasTemplates"
          class="components__tabs"
          label="What to add"
          display="text"
          :model-value="panelTab"
          :options="panelTabs"
          @update:model-value="choosePanelTab"
        />
        <template v-if="panelTab === 'templates'">
          <TemplatesContainer />
          <TemplateItemsContainer />
        </template>
        <template v-else>
          <ComponentsContainer />
          <ComponentItemsContainer />
        </template>
      </div>
      <div
        v-if="showContent('style')"
        class="sidebar__nav__content__item lockable"
      >
        <StylesContainer />
      </div>
      <div
        v-if="showContent('layers')"
        class="sidebar__nav__content__item lockable"
      >
        <LayersContainer />
      </div>
    </div>
  </div>
</template>
<script lang="ts">
import { computed, defineComponent, watch } from "vue";
import BaseButtonIcon from "@/components/icon/BaseButtonIcon.vue";
import store from "@/store";
import ComponentsContainer from "@/components/canvas/sidebar/components/ComponentsContainer.vue";
import ComponentItemsContainer from "@/components/canvas/sidebar/component-items/ComponentItemsContainer.vue";
import LayersContainer from "@/components/canvas/sidebar/layers/LayersContainer.vue";
import StylesContainer from "@/components/canvas/sidebar/styles/StylesContainer.vue";
import AssistantDrawer from "@/components/assistant/AssistantDrawer.vue";
import { GENERAL_STYLE_TYPE_COLORS } from "@/store/modules/modals/types";
import BaseSegmentedControl from "@/components/canvas/panel/BaseSegmentedControl.vue";
import TemplatesContainer from "@/components/canvas/sidebar/templates/TemplatesContainer.vue";
import TemplateItemsContainer from "@/components/canvas/sidebar/templates/TemplateItemsContainer.vue";
import { ui } from "@/assets/js/canvas";
import { openingTab, PanelTab, shownTab } from "@/store/modules/templates";

export default defineComponent({
  name: "CanvasSidebarNavContent",
  components: {
    AssistantDrawer,
    BaseSegmentedControl,
    TemplatesContainer,
    TemplateItemsContainer,
    StylesContainer,
    LayersContainer,
    ComponentItemsContainer,
    ComponentsContainer,
    BaseButtonIcon,
  },
  setup() {
    const sidebarNavContent = computed(() => {
      return store.getters["canvas/sidebarNavContent"];
    });

    const colorPicker = computed(() => {
      return store.getters["modals/colorPicker"];
    });

    const sidebarDock = computed(() => {
      return store.getters["canvas/sidebarDock"];
    });

    const showContent = (name: string) => {
      return name === sidebarNavContent.value;
    };

    const formatContentTitle = computed(() => {
      if (!sidebarNavContent.value) return sidebarNavContent.value;

      const title = sidebarNavContent.value.split("_").join(" ");
      const [firstLetter, ...remLetters] = title;
      return firstLetter.toUpperCase() + remLetters.join("");
    });

    const workspaceComponents = computed(() => {
      return store.getters["canvas/workspaceComponents"];
    });

    watch(
      () => workspaceComponents.value.length,
      () => {
        store.commit("layers/RESET_TAB_STATES");
        // store.commit("panel/RESET_TAB_STATES");
        store.commit("panel/DELETE_ALL_TAB_STATES");
      },
      { deep: true }
    );

    // Components | Templates. The tabs show once there are Templates to offer.
    const hasTemplates = computed(
      () => (store.getters["templates/categories"] ?? []).length > 0
    );
    const panelTabs = [
      { value: "components", label: "Components" },
      { value: "templates", label: "Templates" },
    ];
    const panelTab = computed<PanelTab>(() =>
      shownTab(hasTemplates.value, store.getters["templates/tab"])
    );
    const choosePanelTab = (tab: PanelTab) => {
      ui.changeComponentItemsStatus(false);
      store.commit("templates/SET_TAB", tab);
    };
    // An empty design opens on Templates; otherwise the tab used last.
    watch(
      [sidebarNavContent, hasTemplates],
      ([content, has]) => {
        if (content !== "add_component") return;
        const tab = openingTab(
          has,
          workspaceComponents.value.length,
          store.getters["templates/tab"]
        );
        if (tab !== store.getters["templates/tab"])
          store.commit("templates/SET_TAB", tab);
      },
      { immediate: true }
    );

    const closeSidebarNavContent = () => {
      store.commit("canvas/SET_SIDEBAR_NAVBAR_CONTENT", null);
    };

    const toggleSidebarDock = () => {
      store.commit("canvas/SET_SIDEBAR_DOCK", !sidebarDock.value);
    };

    return {
      hasTemplates,
      panelTab,
      panelTabs,
      choosePanelTab,
      sidebarNavContent,
      sidebarDock,
      GENERAL_STYLE_TYPE_COLORS,
      showContent,
      colorPicker,
      closeSidebarNavContent,
      formatContentTitle,
      toggleSidebarDock,
    };
  },
});
</script>
