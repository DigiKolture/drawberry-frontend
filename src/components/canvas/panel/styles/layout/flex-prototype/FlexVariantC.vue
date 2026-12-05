<!-- PROTOTYPE — Variant C "Labelled rows": one labelled control per row in plain
     English, with a caption that says what the current choice does. Beginner-first. -->
<template>
  <div class="fc">
    <PanelStyle modifier="flex-direction" title="Arrange items">
      <div class="panel__style__tabs__head">
        <button
          title="flex-direction: row"
          :class="{ active: f.state.direction === 'row' }"
          @click="f.setDirection('row')"
        >
          → Side by side
        </button>
        <button
          title="flex-direction: column"
          :class="{ active: f.state.direction === 'column' }"
          @click="f.setDirection('column')"
        >
          ↓ Stacked
        </button>
      </div>
    </PanelStyle>

    <PanelStyle modifier="gap" title="Space between items">
      <label class="fc__gap" title="gap">
        <input
          type="number"
          min="0"
          :value="f.state.gap"
          @input="f.setGap($event.target.value)"
        />
        <span class="fc__unit">PX</span>
      </label>
    </PanelStyle>

    <PanelStyle modifier="distribution" title="Distribute">
      <div class="panel__style__tabs__head">
        <button
          title="justify-content: start / center / end"
          :class="{ active: f.distribution.value === 'packed' }"
          @click="f.setDistribution('packed')"
        >
          Packed together
        </button>
        <button
          title="justify-content: space-between"
          :class="{ active: f.distribution.value === 'space-between' }"
          @click="f.setDistribution('space-between')"
        >
          Space between
        </button>
      </div>
    </PanelStyle>

    <PanelStyle modifier="alignment" title="Align items">
      <div class="fc__align">
        <div class="fc__grid" title="justify-content / align-items">
          <template v-for="row in f.axes" :key="row">
            <button
              v-for="col in f.axes"
              :key="col + row"
              class="fc__cell"
              :class="{ active: f.isCellActive(col, row) }"
              @click="f.pickCell(col, row)"
            />
          </template>
        </div>
        <p class="fc__caption">{{ caption }}</p>
      </div>
      <p v-for="c in f.customValues.value" :key="c" class="fc__custom">
        Custom: {{ c }} — pick a square to replace it
      </p>
    </PanelStyle>
  </div>
</template>
<script lang="ts">
import { computed, defineComponent } from "vue";
import PanelStyle from "@/components/canvas/panel/styles/PanelStyle.vue";

const words: Record<string, Record<string, string>> = {
  row: {
    "flex-start": "left",
    center: "centre",
    "flex-end": "right",
  },
  column: {
    "flex-start": "top",
    center: "middle",
    "flex-end": "bottom",
  },
};
const crossWords: Record<string, Record<string, string>> = {
  row: { "flex-start": "top", center: "middle", "flex-end": "bottom" },
  column: { "flex-start": "left", center: "centre", "flex-end": "right" },
};

export default defineComponent({
  name: "FlexVariantC",
  components: { PanelStyle },
  props: { f: { type: Object, required: true } },
  setup(props) {
    const caption = computed(() => {
      const s = props.f.state;
      const cross = crossWords[s.direction][s.align];
      const main =
        s.justify === "space-between"
          ? "spread edge to edge"
          : words[s.direction][s.justify];
      if (!cross || !main) return "Mixed — see below";
      return `Items sit ${cross}, ${main}.`;
    });
    return { caption };
  },
});
</script>
<style scoped>
.fc {
  display: flex;
  flex-direction: column;
  row-gap: 16px;
}
.fc__gap {
  display: flex;
  align-items: center;
  background: #454856;
  border-radius: 4px;
  height: 40px;
  padding: 0 12px;
  color: #848f9f;
}
.fc__gap input {
  flex: 1;
  min-width: 0;
  background: transparent;
  color: #fff;
  font-size: 14px;
}
.fc__unit {
  font-size: 10px;
}
.fc__align {
  display: flex;
  align-items: center;
  column-gap: 12px;
}
.fc__grid {
  display: grid;
  grid-template-columns: repeat(3, 28px);
  grid-auto-rows: 28px;
  gap: 2px;
}
.fc__cell {
  background: #353843;
  border-radius: 3px;
}
.fc__cell.active {
  background: #1873cd;
}
.fc__caption {
  font-size: 12px;
  color: #fff;
  line-height: 16px;
}
.fc__custom {
  font-size: 11px;
  color: #e3a33b;
}
</style>
