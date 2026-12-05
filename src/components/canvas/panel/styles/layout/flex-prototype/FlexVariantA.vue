<!-- PROTOTYPE — Variant A "Compact": Figma auto-layout density. Everything in two rows. -->
<template>
  <PanelStyle modifier="flex-layout" title="Flex layout">
    <div class="fa">
      <div class="fa__top">
        <div class="fa__dir">
          <button
            title="flex-direction: row"
            :class="{ active: f.state.direction === 'row' }"
            @click="f.setDirection('row')"
          >
            →
          </button>
          <button
            title="flex-direction: column"
            :class="{ active: f.state.direction === 'column' }"
            @click="f.setDirection('column')"
          >
            ↓
          </button>
        </div>
        <label class="fa__gap" title="gap">
          <span class="fa__gap__icon">{{
            f.state.direction === "row" ? "⇹" : "⤓"
          }}</span>
          <input
            type="number"
            min="0"
            :value="f.state.gap"
            @input="f.setGap($event.target.value)"
          />
          <span class="fa__unit">PX</span>
        </label>
      </div>

      <div class="fa__bottom">
        <div
          class="fa__grid"
          :class="f.state.direction"
          title="justify-content / align-items"
        >
          <template v-for="row in f.axes" :key="row">
            <button
              v-for="col in f.axes"
              :key="col + row"
              class="fa__cell"
              :class="{ active: f.isCellActive(col, row) }"
              @click="f.pickCell(col, row)"
            >
              <span />
            </button>
          </template>
        </div>
        <div class="fa__dist">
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
            Space between
          </button>
        </div>
      </div>
      <p v-for="c in f.customValues.value" :key="c" class="fa__custom">
        Custom: {{ c }}
      </p>
    </div>
  </PanelStyle>
</template>
<script lang="ts">
import { defineComponent } from "vue";
import PanelStyle from "@/components/canvas/panel/styles/PanelStyle.vue";

export default defineComponent({
  name: "FlexVariantA",
  components: { PanelStyle },
  props: { f: { type: Object, required: true } },
});
</script>
<style scoped>
.fa {
  display: flex;
  flex-direction: column;
  row-gap: 8px;
}
.fa__top,
.fa__bottom {
  display: flex;
  column-gap: 8px;
}
.fa__dir {
  display: flex;
  background: #353843;
  border-radius: 4px;
  padding: 2px;
}
.fa__dir button {
  width: 36px;
  height: 36px;
  color: #848f9f;
  border-radius: 4px;
  font-size: 16px;
}
.fa__dir button.active {
  background: #454856;
  color: #fff;
}
.fa__gap {
  flex: 1;
  display: flex;
  align-items: center;
  background: #454856;
  border-radius: 4px;
  height: 40px;
  padding: 0 10px;
  column-gap: 6px;
  color: #848f9f;
}
.fa__gap input {
  flex: 1;
  min-width: 0;
  background: transparent;
  color: #fff;
  font-size: 14px;
}
.fa__unit {
  font-size: 10px;
}
.fa__grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  width: 84px;
  height: 84px;
  background: #353843;
  border-radius: 4px;
  padding: 4px;
}
.fa__cell {
  display: flex;
  align-items: center;
  justify-content: center;
}
.fa__cell span {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #848f9f;
}
.fa__cell.active span {
  background: #1873cd;
}
.fa__grid.row .fa__cell.active span {
  width: 16px;
  height: 6px;
  border-radius: 2px;
}
.fa__grid.column .fa__cell.active span {
  width: 6px;
  height: 16px;
  border-radius: 2px;
}
.fa__dist {
  flex: 1;
  display: flex;
  flex-direction: column;
  row-gap: 4px;
}
.fa__dist button {
  flex: 1;
  border-radius: 4px;
  background: #353843;
  color: #848f9f;
  font-size: 12px;
}
.fa__dist button.active {
  background: #454856;
  color: #fff;
}
.fa__custom {
  font-size: 11px;
  color: #e3a33b;
}
</style>
