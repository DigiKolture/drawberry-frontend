<template>
  <div class="projects__body__item__header" :style="styles">
    <!-- The email is a picture of the project here: inert, so its links and buttons never
         fire or take keyboard focus, and a click anywhere opens the project (backlog 01). -->
    <div
      class="project__item__components__placeholder"
      inert
      aria-hidden="true"
      v-html="html"
    ></div>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent } from "vue";
import { projectHtml } from "@/composables/project/html";
export default defineComponent({
  name: "ProjectListItemPlaceholder",
  props: {
    project: {
      type: Object,
      required: true,
    },
  },

  setup(props) {
    const { getHTML } = projectHtml();

    const html = computed(() => {
      return props.project.components.length > 0
        ? getHTML(props.project)
        : null;
    });

    const styles = computed(() => {
      return {
        backgroundColor: props.project.style.backgroundColor,
        backgroundImage: `url('${props.project.style.backgroundImage}')`,
        backgroundSize: "cover",
      };
    });

    return { html, styles };
  },
});
</script>

<style></style>
