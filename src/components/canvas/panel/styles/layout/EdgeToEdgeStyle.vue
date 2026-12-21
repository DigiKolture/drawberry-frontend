<template>
  <section id="edge-to-edge" class="panel__style">
    <div class="panel__style__head">
      <h5 id="edge-to-edge-label">Edge to edge</h5>
      <button
        type="button"
        role="switch"
        class="panel__switch"
        :aria-checked="on ? 'true' : 'false'"
        aria-labelledby="edge-to-edge-label"
        @click="toggle"
      >
        <span class="panel__switch__knob" aria-hidden="true" />
      </button>
    </div>
  </section>
</template>
<script lang="ts">
import { computed, defineComponent } from "vue";
import ObjectId from "bson-objectid";
import store from "@/store";
import { modifiers } from "@/composables/canvas/panel/modifiers";
import {
  defaultElement,
  isEdgeToEdge,
  switchOffWrites,
  switchOnWrites,
} from "@/composables/canvas/panel/edge-to-edge";

/**
 * The Edge to edge switch, for a selected image the library marks: one switch for desktop and
 * mobile. On drops the padding around the image and squares its corners; off puts the
 * Section's defaults back.
 */
export default defineComponent({
  name: "EdgeToEdgeStyle",
  setup() {
    const { updateStyle } = modifiers();

    const image = computed(() => store.getters["canvas/focusedElement"]);
    const children = computed(
      () => store.getters["canvas/focusedChildrenElements"] ?? []
    );
    // The wrapper is the image's linked child.
    const wrapperIndex = computed(() =>
      children.value.findIndex(
        (child: { id: string }) => child?.id === image.value?.children?.[0]
      )
    );
    const wrapper = computed(() => children.value[wrapperIndex.value]);

    const on = computed(() => isEdgeToEdge(wrapper.value));

    const toggle = () => {
      if (!wrapper.value) return;
      const section =
        store.getters["canvas/workspaceComponents"]?.[
          store.getters["canvas/focusedIndex"]
        ];
      const writes = on.value
        ? switchOffWrites(image.value, wrapper.value, {
            image: defaultElement(section, image.value.id),
            wrapper: defaultElement(section, wrapper.value.id),
          })
        : switchOnWrites(image.value, wrapper.value);
      // One undo step for every write.
      const group = new ObjectId().toHexString();
      for (const write of writes)
        updateStyle(
          write.style,
          write.value,
          write.target === "wrapper" ? wrapperIndex.value : -1,
          group,
          write.breakpoint
        );
    };

    return { on, toggle };
  },
});
</script>
