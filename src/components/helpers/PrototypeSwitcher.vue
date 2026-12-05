<!-- PROTOTYPE — floating variant switcher. Updates ?variant= in the URL; ← / → keys cycle
     when no input is focused. Never rendered in production builds. -->
<template>
  <teleport to="body">
    <div v-if="enabled" class="proto__switcher">
      <button @click="step(-1)" aria-label="Previous variant">‹</button>
      <span>{{ label }}</span>
      <button @click="step(1)" aria-label="Next variant">›</button>
    </div>
  </teleport>
</template>
<script lang="ts">
import { computed, defineComponent, onBeforeUnmount, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";

export default defineComponent({
  name: "PrototypeSwitcher",
  props: {
    variants: { type: Array, required: true },
    current: { type: String, required: true },
  },
  setup(props) {
    const route = useRoute();
    const router = useRouter();
    const enabled = process.env.NODE_ENV !== "production";
    const list = computed(
      () => props.variants as { key: string; name?: string }[]
    );
    const index = computed(() =>
      Math.max(
        0,
        list.value.findIndex((v) => v.key === props.current)
      )
    );
    const label = computed(() => {
      const v = list.value[index.value];
      return v.name ? `${v.key} (${v.name})` : v.key;
    });
    const step = (d: number) => {
      const n = list.value.length;
      const next = list.value[(index.value + d + n) % n];
      router.replace({ query: { ...route.query, variant: next.key } });
    };
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.isContentEditable)
      )
        return;
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    };
    onMounted(() => enabled && window.addEventListener("keydown", onKey));
    onBeforeUnmount(() => window.removeEventListener("keydown", onKey));
    return { enabled, label, step };
  },
});
</script>
<style scoped>
.proto__switcher {
  position: fixed;
  left: 50%;
  bottom: 20px;
  transform: translateX(-50%);
  z-index: 10000;
  display: flex;
  align-items: center;
  column-gap: 12px;
  padding: 6px 10px;
  background: #fff;
  color: #111;
  border: 2px solid #e3a33b;
  border-radius: 999px;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35);
  font: 600 13px/1 system-ui, sans-serif;
}
.proto__switcher button {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: #f1f1f1;
  font-size: 18px;
  line-height: 1;
}
</style>
