<template>
  <router-view />
  <ToastMessage />
  <BaseTooltip />
</template>

<style lang="scss"></style>
<script setup lang="ts">
import store from "@/store";

import ToastMessage from "@/components/helpers/ToastMessage.vue";
import BaseTooltip from "@/components/helpers/BaseTooltip.vue";
import { onMounted } from "vue";

onMounted(() => {
  store.commit("toast/HIDE_TOAST");
});
</script>
