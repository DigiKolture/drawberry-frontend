<!-- PROTOTYPE — Variant B "Live diagram": the alignment grid IS a mini preview. Three
     stand-in children are laid out with the current settings; click anywhere in the box to
     move them there. Direction and gap sit on the box itself. -->
<template>
  <PanelStyle modifier="flex-layout" title="Flex layout">
    <div class="fb">
      <div class="fb__stage" title="justify-content / align-items">
        <div class="fb__preview" :style="previewStyle">
          <span
            v-for="n in 3"
            :key="n"
            class="fb__child"
            :class="[f.state.direction, 'n' + n]"
          />
        </div>
        <div class="fb__hits">
          <template v-for="row in f.axes" :key="row">
            <button
              v-for="col in f.axes"
              :key="col + row"
              class="fb__hit"
              :class="{ active: f.isCellActive(col, row) }"
              @click="f.pickCell(col, row)"
            />
          </template>
        </div>
        <button
          class="fb__dir"
          :title="`flex-direction: ${f.state.direction} (click to switch)`"
          @click="f.toggleDirection()"
        >
          {{ f.state.direction === "row" ? "→ Row" : "↓ Column" }}
        </button>
      </div>

      <div class="fb__controls">
        <label class="fb__gap" title="gap">
          <span>Gap</span>
          <input
            type="number"
            min="0"
            :value="f.state.gap"
            @input="f.setGap($event.target.value)"
          />
          <span class="fb__unit">PX</span>
        </label>
        <div class="panel__style__tabs__head fb__dist">
          <button
            title="justify-content: start / center / end"
            :class="{ active: f.distribution.value === 'packed' }"
            @click="f.setDistribution('packed')"
          >
            Packed
          </button>
          <button
            title="justify-content: space-between"
            :class="{ active: f.distribution.value === 'space-between' }"
            @click="f.setDistribution('space-between')"
          >
            Spread
          </button>
        </div>
      </div>
      <p v-for="c in f.customValues.value" :key="c" class="fb__custom">
        Custom: {{ c }}
      </p>
    </div>
  </PanelStyle>
</template>
<script lang="ts">
import { computed, defineComponent } from "vue";
import PanelStyle from "@/components/canvas/panel/styles/PanelStyle.vue";

export default defineComponent({
  name: "FlexVariantB",
  components: { PanelStyle },
  props: { f: { type: Object, required: true } },
  setup(props) {
    // Gap is scaled down so a 40px gap still fits the 112px stage.
    const previewStyle = computed(() => ({
      display: "flex",
      flexDirection: props.f.state.direction,
      gap: `${Math.min(props.f.state.gap / 3, 14)}px`,
      justifyContent: props.f.state.justify,
      alignItems: props.f.state.align,
    }));
    return { previewStyle };
  },
});
</script>
<style scoped>
.fb {
  display: flex;
  flex-direction: column;
  row-gap: 8px;
}
.fb__stage {
  position: relative;
  height: 112px;
  background: #353843;
  border-radius: 4px;
}
.fb__preview {
  position: absolute;
  inset: 10px;
  pointer-events: none;
}
.fb__child {
  background: #1873cd;
  border-radius: 2px;
  opacity: 0.9;
}
.fb__child.row {
  width: 22px;
  min-height: 14px;
}
.fb__child.row.n1 {
  height: 30px;
}
.fb__child.row.n2 {
  height: 18px;
}
.fb__child.row.n3 {
  height: 24px;
}
.fb__child.column {
  height: 12px;
  min-width: 14px;
}
.fb__child.column.n1 {
  width: 60px;
}
.fb__child.column.n2 {
  width: 36px;
}
.fb__child.column.n3 {
  width: 48px;
}
.fb__hits {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
}
.fb__hit:hover {
  background: rgba(255, 255, 255, 0.05);
}
.fb__dir {
  position: absolute;
  right: 6px;
  bottom: 6px;
  background: #454856;
  color: #fff;
  font-size: 11px;
  border-radius: 4px;
  padding: 3px 8px;
}
.fb__controls {
  display: flex;
  column-gap: 8px;
}
.fb__gap {
  width: 45%;
  display: flex;
  align-items: center;
  background: #454856;
  border-radius: 4px;
  height: 40px;
  padding: 0 10px;
  column-gap: 6px;
  color: #848f9f;
  font-size: 12px;
}
.fb__gap input {
  flex: 1;
  min-width: 0;
  background: transparent;
  color: #fff;
  font-size: 14px;
}
.fb__unit {
  font-size: 10px;
}
.fb__dist {
  flex: 1;
}
.fb__custom {
  font-size: 11px;
  color: #e3a33b;
}
</style>
