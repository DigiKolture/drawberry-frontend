<template>
  <section class="brand-kit__card">
    <h4>Fonts</h4>
    <label
      v-for="role in roles"
      :key="role.key"
      class="brand-kit__font"
      :for="`brand-kit-font-${role.key}-${uid}`"
    >
      <span>{{ role.label }}</span>
      <select
        :id="`brand-kit-font-${role.key}-${uid}`"
        class="canvas__select"
        :aria-label="`${role.label} font`"
        :value="brandKit.fonts[role.key]"
        :style="{ fontFamily: brandKit.fonts[role.key] || undefined }"
        @change="set(role.key, $event)"
      >
        <option value="">None</option>
        <option
          v-for="family in families(role.key)"
          :key="family"
          :value="family"
        >
          {{ family }}
        </option>
      </select>
    </label>
    <p class="brand-kit__hint">
      Email-safe fallbacks are added automatically, so emails stay readable
      where these fonts can't load.
    </p>
  </section>
</template>
<script lang="ts">
import { computed, defineComponent } from "vue";
import store from "@/store";
import { BrandFontRole } from "@/store/modules/workspace/types";
import { useBrandKit } from "@/composables/workspace/brand-kit";

let nextUid = 0;

export default defineComponent({
  name: "BrandKitFonts",
  setup() {
    const { brandKit, update } = useBrandKit();
    const uid = nextUid++;
    const roles: { key: BrandFontRole; label: string }[] = [
      { key: "heading", label: "Heading" },
      { key: "body", label: "Body" },
    ];

    const googleFamilies = computed<string[]>(() =>
      (store.getters["canvas/googleFonts"] || []).map(
        (font: { family: string }) => font.family
      )
    );

    // Keep the saved font listed even when it isn't (or isn't yet) in the font list.
    const families = (role: BrandFontRole): string[] => {
      const current = brandKit.value.fonts[role];
      return current && !googleFamilies.value.includes(current)
        ? [current, ...googleFamilies.value]
        : googleFamilies.value;
    };

    const set = (role: BrandFontRole, event: Event) =>
      update({
        fonts: { [role]: (event.target as HTMLSelectElement).value },
      });

    return { brandKit, roles, uid, families, set };
  },
});
</script>
