<template>
  <section class="brand-kit__card">
    <h4>
      Colours <small v-if="colors.length">{{ colors.length }}</small>
    </h4>
    <ul class="brand-kit__colors" aria-label="Colours">
      <li
        v-for="(color, index) in colors"
        :key="index"
        class="brand-kit__color"
      >
        <input
          type="color"
          class="brand-kit__swatch"
          :aria-label="`Colour ${index + 1}`"
          :value="color.value.slice(0, 7)"
          @change="setSwatch(index, $event)"
        />
        <input
          type="text"
          class="brand-kit__input brand-kit__color-name"
          :aria-label="`Name of colour ${index + 1}`"
          v-saved="color.name"
          maxlength="40"
          @change="setName(index, $event)"
          @keydown.enter="blurTarget"
        />
        <input
          type="text"
          class="brand-kit__input brand-kit__color-hex"
          :aria-label="`Hex of colour ${index + 1}`"
          v-saved="color.value"
          maxlength="9"
          @change="setHex(index, $event)"
          @keydown.enter="blurTarget"
        />
        <button
          type="button"
          class="brand-kit__remove"
          :aria-label="`Remove colour ${index + 1}`"
          @click="remove(index)"
        >
          ✕
        </button>
      </li>
    </ul>
    <button type="button" class="brand-kit__add" @click="add">
      ＋ Add colour
    </button>
  </section>
</template>
<script lang="ts">
import { computed, defineComponent } from "vue";
import {
  BrandColor,
  nextBrandColorName,
} from "@/store/modules/workspace/types";
import {
  normalizeHex,
  useBrandKit,
  vSaved,
} from "@/composables/workspace/brand-kit";

export default defineComponent({
  name: "BrandKitColors",
  directives: { saved: vSaved },
  setup() {
    const { brandKit, update } = useBrandKit();
    const colors = computed(() => brandKit.value.colors);

    const save = (next: BrandColor[]) => update({ colors: next });

    const replace = (index: number, part: Partial<BrandColor>) =>
      save(
        colors.value.map((color, i) =>
          i === index ? { ...color, ...part } : color
        )
      );

    const setSwatch = (index: number, event: Event) => {
      const hex = normalizeHex((event.target as HTMLInputElement).value);
      if (hex) replace(index, { value: hex });
    };

    const blurTarget = (event: KeyboardEvent) =>
      (event.target as HTMLInputElement).blur();

    const setHex = (index: number, event: Event) => {
      const input = event.target as HTMLInputElement;
      const hex = normalizeHex(input.value);
      if (!hex) {
        input.value = colors.value[index].value;
        return;
      }
      input.value = hex;
      if (hex !== colors.value[index].value) replace(index, { value: hex });
    };

    const setName = (index: number, event: Event) => {
      const input = event.target as HTMLInputElement;
      const name = input.value.trim();
      if (!name) {
        input.value = colors.value[index].name;
        return;
      }
      if (name !== colors.value[index].name) replace(index, { name });
    };

    const add = () =>
      save([
        ...colors.value,
        { name: nextBrandColorName(colors.value), value: "#000000" },
      ]);

    const remove = (index: number) =>
      save(colors.value.filter((_, i) => i !== index));

    return { colors, setSwatch, blurTarget, setHex, setName, add, remove };
  },
});
</script>
