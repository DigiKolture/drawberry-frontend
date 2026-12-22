<template>
  <section class="canvas__panel__grouped__styles">
    <div class="canvas__panel__tabs">
      <PanelTab
        :index="tabsStyles.layout.index"
        v-if="showTab(tabsStyles.layout)"
        @update="toggleTabContents"
        @close_tabs="closeAllTabs"
        :properties="tabsStyles.layout"
        :show-body="tabStates[tabsStyles.layout.index]"
      >
        <VisibilityStyle
          v-if="!isFocusedTheFirstElement && hasContent('visibility')"
        />
        <EdgeToEdgeStyle v-if="canGoEdgeToEdge(focusedElement)" />
        <FlexLayoutStyle v-if="isFocusedLayoutContainer" />
        <!-- A Layout container's own width sits in its Flex layout group. -->
        <WidthStyle v-if="isFocusedLayoutChild && !isFocusedLayoutContainer" />
        <!--        <HorizontalAlignStyle v-if="hasOwnAttribute('align')" />-->
        <!--        <template v-for="(child, idx) in focusedElement.children">-->
        <!--          <HorizontalAlignStyle-->
        <!--            v-if="childHasAttribute(idx as number, 'align')"-->
        <!--            :key="child"-->
        <!--            :child-id="child"-->
        <!--            :child-index="idx"-->
        <!--          />-->
        <!--        </template>-->
        <!--        <VerticalAlignStyle v-if="hasOwnAttribute('valign')" />-->
        <!--        <template v-for="(child, idx) in focusedElement.children">-->
        <!--          <VerticalAlignStyle-->
        <!--            v-if="childHasAttribute(idx as number, 'valign')"-->
        <!--            :key="child"-->
        <!--            :child-id="child"-->
        <!--            :child-index="idx"-->
        <!--          />-->
        <!--        </template>-->
      </PanelTab>
      <PanelTab
        :index="tabsStyles.spacing.index"
        v-if="showTab(tabsStyles.spacing)"
        @update="toggleTabContents"
        @close_tabs="closeAllTabs"
        :properties="tabsStyles.spacing"
        :show-body="tabStates[tabsStyles.spacing.index]"
      >
        <!-- One Spacing control per group (backlog 22): on its lead, or on the wrapper an
             image sits in, whose padding is the space around the image. -->
        <SpacingStyle
          v-if="controls.lead.spacing"
          :key="focusedElement.id"
          :has-padding="controls.lead.spacing.inner"
          :has-margin="controls.lead.spacing.outer"
          :is-image="!!controls.lead.aroundImage"
        />
        <template v-for="(child, idx) in focusedElement.children" :key="child">
          <SpacingStyle
            v-if="controls.members[idx as number]?.spacing"
            :child-id="child"
            :child-index="idx"
            :has-padding="controls.members[idx as number].spacing.inner"
            :has-margin="controls.members[idx as number].spacing.outer"
            :is-image="!!controls.members[idx as number].aroundImage"
          />
        </template>
      </PanelTab>

      <PanelTab
        :index="tabsStyles.typography.index"
        v-if="showTab(tabsStyles.typography)"
        @update="toggleTabContents"
        @close_tabs="closeAllTabs"
        :properties="tabsStyles.typography"
        :show-body="tabStates[tabsStyles.typography.index]"
      >
        <!-- Every element holding text gets the same Typography (backlog 22). -->
        <template v-if="controls.lead.typography">
          <FontStyle />
          <TextColorStyle />
          <div class="canvas__panel__styles__row">
            <FontSizeStyle />
            <FontWeightStyle />
            <LineHeightStyle />
            <LetterSpacingStyle />
          </div>
        </template>
        <TextAlignStyle v-if="controls.lead.align" />
        <template v-for="(child, idx) in focusedElement.children" :key="child">
          <template v-if="controls.members[idx as number]?.typography">
            <FontStyle :child-id="child" :child-index="idx" />
            <TextColorStyle :child-id="child" :child-index="idx" />
            <div class="canvas__panel__styles__row">
              <FontSizeStyle :child-id="child" :child-index="idx" />
              <FontWeightStyle :child-id="child" :child-index="idx" />
              <LineHeightStyle :child-id="child" :child-index="idx" />
              <LetterSpacingStyle :child-id="child" :child-index="idx" />
            </div>
          </template>
          <TextAlignStyle
            v-if="controls.members[idx as number]?.align"
            :child-id="child"
            :child-index="idx"
          />
        </template>
        <ContentStyle v-if="hasOwnContent('textContent')" />
        <template v-for="(child, idx) in focusedElement.children">
          <ContentStyle
            v-if="childHasContent(idx as number, 'textContent')"
            :key="child"
            :child-id="child"
            :child-index="idx"
          />
        </template>
      </PanelTab>
      <PanelTab
        :index="tabsStyles.background.index"
        v-if="showTab(tabsStyles.background)"
        @update="toggleTabContents"
        @close_tabs="closeAllTabs"
        :properties="tabsStyles.background"
        :show-body="tabStates[tabsStyles.background.index]"
      >
        <!-- Every container takes a background image and colour, whatever it stores. The
             image reads the CSS style or a cell's background attribute (backlog 21). -->
        <BackgroundImageStyle v-if="ownsBackground" />
        <template v-else>
          <template
            v-for="(child, idx) in focusedElement.children"
            :key="child"
          >
            <BackgroundImageStyle
              v-if="childOwnsBackground(idx as number)"
              :child-id="child"
              :child-index="idx"
            />
          </template>
        </template>
        <BackgroundColorStyle
          v-if="showOwnStyle('background-color') || ownsBackground"
        />
        <template v-for="(child, idx) in focusedElement.children">
          <BackgroundColorStyle
            v-if="
              childHasStyle(idx as number, 'background-color') ||
              (!ownsBackground && childOwnsBackground(idx as number))
            "
            :key="child"
            :child-id="child"
            :child-index="idx"
          />
        </template>
      </PanelTab>
      <PanelTab
        :index="tabsStyles.borders.index"
        v-if="showTab(tabsStyles.borders)"
        @update="toggleTabContents"
        @close_tabs="closeAllTabs"
        :properties="tabsStyles.borders"
        :show-body="tabStates[tabsStyles.borders.index]"
      >
        <!-- One Borders control: the element's own, or (for an image link) its image's. -->
        <BordersStyle v-if="canHaveBorders(focusedElement)" />
        <template v-else>
          <template
            v-for="(child, idx) in focusedElement.children"
            :key="child"
          >
            <BordersStyle
              v-if="canHaveBorders(focusedChildrenElements[idx as number])"
              :child-id="child"
              :child-index="idx"
            />
          </template>
        </template>
      </PanelTab>
      <PanelTab
        :index="tabsStyles.effects.index"
        v-if="showTab(tabsStyles.effects)"
        @update="toggleTabContents"
        @close_tabs="closeAllTabs"
        :properties="tabsStyles.effects"
        :show-body="tabStates[tabsStyles.effects.index]"
      >
        <ShadowStyle v-if="showOwnStyle('box-shadow')" />
        <template v-for="(child, idx) in focusedElement.children">
          <ShadowStyle
            v-if="childHasStyle(idx as number, 'box-shadow')"
            :key="child"
            :child-id="child"
            :child-index="idx"
          />
        </template>
      </PanelTab>
      <PanelTab
        :index="tabsStyles.link.index"
        v-if="showTab(tabsStyles.link)"
        @update="toggleTabContents"
        @close_tabs="closeAllTabs"
        :properties="tabsStyles.link"
        :show-body="tabStates[tabsStyles.link.index]"
      >
        <HrefAttribute v-if="hasOwnAttribute('href')" />
        <template v-for="(child, idx) in focusedElement.children">
          <HrefAttribute
            v-if="childHasAttribute(idx as number, 'href')"
            :key="child"
            :child-id="child"
            :child-index="idx"
          />
        </template>
      </PanelTab>
      <PanelTab
        :index="tabsStyles.media.index"
        v-if="showTab(tabsStyles.media)"
        @update="toggleTabContents"
        @close_tabs="closeAllTabs"
        :properties="tabsStyles.media"
        :show-body="tabStates[tabsStyles.media.index]"
      >
        <ImageAttribute v-if="hasOwnAttribute('src')" />
        <template v-for="(child, idx) in focusedElement.children">
          <ImageAttribute
            v-if="childHasAttribute(idx as number, 'src')"
            :key="child"
            :child-id="child"
            :child-index="idx"
          />
        </template>
      </PanelTab>
    </div>
  </section>
</template>
<script lang="ts">
import { computed, defineComponent } from "vue";
import store from "@/store";
import PanelTab from "@/components/canvas/panel/tabs/PanelTab.vue";
import SpacingStyle from "@/components/canvas/panel/styles/spacing/SpacingStyle.vue";
import FontSizeStyle from "@/components/canvas/panel/styles/FontSizeStyle.vue";
import FontWeightStyle from "@/components/canvas/panel/styles/FontWeightStyle.vue";
import LineHeightStyle from "@/components/canvas/panel/styles/LineHeightStyle.vue";
import LetterSpacingStyle from "@/components/canvas/panel/styles/LetterSpacingStyle.vue";
import FontStyle from "@/components/canvas/panel/styles/FontStyle.vue";
import TextAlignStyle from "@/components/canvas/panel/styles/TextAlignStyle.vue";
import ContentStyle from "@/components/canvas/panel/styles/ContentStyle.vue";
import BackgroundColorStyle from "@/components/canvas/panel/styles/BackgroundColorStyle.vue";
import HrefAttribute from "@/components/canvas/panel/styles/HrefAttribute.vue";
import ShadowStyle from "@/components/canvas/panel/styles/ShadowStyle.vue";
import TextColorStyle from "@/components/canvas/panel/styles/TextColorStyle.vue";
import BordersStyle from "@/components/canvas/panel/styles/BordersStyle.vue";
import ImageAttribute from "@/components/canvas/panel/styles/ImageAttribute.vue";
import { panel } from "@/composables/canvas/panel";
import { focus } from "@/composables/canvas/focus";
import BackgroundImageStyle from "@/components/canvas/panel/styles/BackgroundImageStyle.vue";
import { canHaveBackground } from "@/composables/canvas/panel/background-image";
import WidthStyle from "@/components/canvas/panel/styles/layout/WidthStyle.vue";
import VisibilityStyle from "@/components/canvas/panel/styles/layout/VisibilityStyle.vue";
import FlexLayoutStyle from "@/components/canvas/panel/styles/layout/FlexLayoutStyle.vue";
import EdgeToEdgeStyle from "@/components/canvas/panel/styles/layout/EdgeToEdgeStyle.vue";
import { canGoEdgeToEdge } from "@/composables/canvas/panel/edge-to-edge";

export default defineComponent({
  name: "CanvasPanelGroupedStyles",
  components: {
    EdgeToEdgeStyle,
    WidthStyle,
    FlexLayoutStyle,
    VisibilityStyle,
    BackgroundImageStyle,
    ImageAttribute,
    BordersStyle,
    TextColorStyle,
    ShadowStyle,
    HrefAttribute,
    BackgroundColorStyle,
    ContentStyle,
    TextAlignStyle,
    FontStyle,
    LetterSpacingStyle,
    LineHeightStyle,
    FontWeightStyle,
    FontSizeStyle,
    SpacingStyle,
    PanelTab,
  },
  setup() {
    const {
      showTab,
      hasAttributes,
      hasOwnAttribute,
      hasContent,
      hasOwnContent,
      tabsStyles,
      controls,
      showStyle,
      showOwnStyle,
      childHasStyle,
      childHasContent,
      childHasAttribute,
      isFocusedLayoutContainer,
      isFocusedLayoutChild,
      canHaveBorders,
    } = panel();

    const { isFocusedTheFirstElement } = focus();

    const focusedElement = computed(() => {
      return store.getters["canvas/focusedElement"];
    });

    /** The focused element takes its own Background image and colour. */
    const ownsBackground = computed(
      () =>
        canHaveBackground(focusedElement.value) || hasOwnAttribute("background")
    );
    const childOwnsBackground = (index: number) =>
      canHaveBackground(
        store.getters["canvas/focusedChildrenElements"]?.[index]
      ) || childHasAttribute(index, "background");

    const styles = computed(() => {
      return Object.keys(focusedElement.value.attributes?.style?.value || []);
    });

    const focusedChildrenElements = computed(
      () => store.getters["canvas/focusedChildrenElements"] ?? []
    );

    const tabStates = computed(() => {
      return store.getters["panel/tabStates"];
    });

    const toggleTabContents = (index: number) => {
      store.commit("panel/TOGGLE_TAB_STATE", index.toString());
    };

    const closeAllTabs = () => {
      store.commit("panel/CLOSE_ALL_TAB_STATES");
    };

    return {
      controls,
      styles,
      isFocusedTheFirstElement,
      isFocusedLayoutContainer,
      isFocusedLayoutChild,
      showStyle,
      showOwnStyle,
      childHasStyle,
      childHasAttribute,
      hasContent,
      hasOwnContent,
      toggleTabContents,
      showTab,
      focusedElement,
      hasAttributes,
      hasOwnAttribute,
      tabsStyles,
      childHasContent,
      tabStates,
      closeAllTabs,
      canHaveBorders,
      canGoEdgeToEdge,
      focusedChildrenElements,
      ownsBackground,
      childOwnsBackground,
    };
  },
});
</script>
