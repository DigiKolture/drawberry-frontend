<template>
  <section
    class="start"
    :aria-labelledby="showTitle ? 'start-title' : undefined"
    :aria-label="showTitle ? undefined : 'Start a project'"
  >
    <h3 v-if="showTitle" id="start-title" class="start__title">
      Start a project
    </h3>
    <div class="start__cards" :class="{ single: fan.length === 0 }">
      <button type="button" class="start__card" @click="startBlank">
        <span class="start__card__text">
          <span class="start__card__name">Start from scratch</span>
          <span class="start__card__hint">Build from a blank email</span>
        </span>
        <span class="start__sheet start__art" aria-hidden="true">
          <span class="start__sheet__logo"></span>
          <span class="start__sheet__bar"></span>
          <span class="start__sheet__line"></span>
          <span class="start__sheet__boxes"><span></span><span></span></span>
        </span>
      </button>

      <button
        v-if="fan.length"
        type="button"
        class="start__card"
        @click="openGallery"
      >
        <span class="start__card__text">
          <span class="start__card__name">Start from a template</span>
          <span class="start__card__hint">Browse ready-made emails</span>
        </span>
        <span
          v-for="(item, i) in fan"
          :key="item.id"
          class="start__fan"
          :class="[`start__fan--${['left', 'right', 'front'][i]}`]"
          :style="{ backgroundColor: item.background }"
          aria-hidden="true"
        >
          <span class="start__fan__email" v-html="item.html"></span>
        </span>
      </button>
    </div>
    <TemplateGallery />
  </section>
</template>
<script lang="ts">
import { computed, defineComponent, onMounted } from "vue";
import store from "@/store";
import { templateHtml } from "@/composables/canvas/templates";
import { useStartProject } from "@/composables/project/start";
import TemplateGallery from "@/components/projects/start/TemplateGallery.vue";
import type { Template } from "@/store/modules/templates";

/**
 * "Start a project" on All Projects: Start from scratch makes an empty project; Start
 * from a template (shown once there are Templates) opens the Template gallery.
 */
export default defineComponent({
  name: "StartProjectCards",
  components: { TemplateGallery },
  props: {
    /** The "Start a project" label; the empty page has its own heading instead. */
    showTitle: { type: Boolean, default: true },
  },
  setup() {
    const { startBlank } = useStartProject();

    onMounted(() => {
      // Templates are optional: without them only Start from scratch shows.
      store.dispatch("templates/getTemplates").catch(() => undefined);
    });

    // Three real Templates fanned out: two behind, one in front (drawn last).
    const fan = computed(() => {
      const templates: Template[] = store.getters["templates/templates"];
      const firsts = store.getters["templates/categories"]
        .map((c: { templates: Template[] }) => c.templates[0])
        .filter(Boolean) as Template[];
      const picks = (firsts.length >= 3 ? firsts : templates).slice(0, 3);
      if (picks.length < 3) return [];
      return [picks[1], picks[2], picks[0]].map((t) => ({
        id: t._id,
        html: templateHtml(t),
        background: t.emailStyle?.backgroundColor,
      }));
    });

    const openGallery = () => store.commit("templates/SET_GALLERY_OPEN", true);

    return { fan, startBlank, openGallery };
  },
});
</script>

<style scoped>
.start {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.start__title {
  font-weight: 500;
  font-size: 14px;
  line-height: 18px;
  color: #e1e6ed;
}

.start__cards {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

.start__card {
  position: relative;
  display: block;
  width: 100%;
  height: 210px;
  border-radius: 8px;
  background: #353843;
  border: 1px solid #454856;
  overflow: hidden;
  text-align: center;
  transition: background 0.15s ease;
}

.start__card:hover {
  background: #494b57;
}

.start__card:focus-visible {
  outline: 2px solid #1873cd;
  outline-offset: 2px;
}

.start__card__text {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding-top: 26px;
}

.start__card__name {
  color: #ffffff;
  font-size: 18px;
  line-height: 24px;
  font-weight: 700;
}

.start__card__hint {
  color: #c2cbd6;
  font-size: 14px;
  line-height: 20px;
}

/* The blank email sheet, peeking up from the bottom centre. */
.start__sheet {
  position: absolute;
  left: 50%;
  bottom: -14px;
  width: 160px;
  height: 104px;
  margin-left: -80px;
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 12px 14px 0;
  box-sizing: border-box;
  border-radius: 6px 6px 0 0;
  background: #f4f6f9;
  box-shadow: 0 -6px 18px rgba(0, 0, 0, 0.3);
}

.start__sheet__logo {
  align-self: center;
  width: 14px;
  height: 14px;
  border-radius: 7px;
  background: #c2cbd6;
}

.start__sheet__bar {
  align-self: center;
  width: 80%;
  height: 7px;
  border-radius: 3px;
  background: #d6dce5;
}

.start__sheet__line {
  height: 5px;
  border-radius: 3px;
  background: #e1e6ed;
}

.start__sheet__boxes {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}

.start__sheet__boxes span {
  height: 22px;
  border-radius: 3px;
  background: #e1e6ed;
}

/* Three real Templates, fanned out. */
.start__fan {
  position: absolute;
  left: 50%;
  overflow: hidden;
  background: #ffffff;
  box-shadow: 0 -4px 14px rgba(0, 0, 0, 0.35);
}

.start__fan__email {
  display: block;
  width: 600px;
  pointer-events: none;
}

.start__fan--left,
.start__fan--right {
  bottom: -40px;
  width: 110px;
  height: 130px;
  border-radius: 5px;
}

.start__fan--left {
  margin-left: -150px;
  transform: rotate(-9deg);
}

.start__fan--right {
  margin-left: 40px;
  transform: rotate(9deg);
}

.start__fan--left .start__fan__email,
.start__fan--right .start__fan__email {
  zoom: 0.1834;
}

.start__fan--front {
  bottom: -14px;
  width: 132px;
  height: 112px;
  margin-left: -66px;
  border-radius: 6px 6px 0 0;
  box-shadow: 0 -6px 18px rgba(0, 0, 0, 0.4);
}

.start__fan--front .start__fan__email {
  zoom: 0.22;
}

.start__art,
.start__fan {
  transition: transform 0.2s ease;
}

.start__card:hover .start__art,
.start__card:hover .start__fan--front {
  transform: translateY(-8px);
}

.start__card:hover .start__fan--left {
  transform: translateY(-6px) rotate(-12deg);
}

.start__card:hover .start__fan--right {
  transform: translateY(-6px) rotate(12deg);
}

@media (prefers-reduced-motion: reduce) {
  .start__card,
  .start__art,
  .start__fan {
    transition: none;
  }

  .start__card:hover .start__art,
  .start__card:hover .start__fan--front {
    transform: none;
  }

  .start__card:hover .start__fan--left {
    transform: rotate(-9deg);
  }

  .start__card:hover .start__fan--right {
    transform: rotate(9deg);
  }
}

.start__cards.single {
  grid-template-columns: minmax(0, 1fr);
}
</style>
