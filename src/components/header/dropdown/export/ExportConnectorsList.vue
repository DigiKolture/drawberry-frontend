<template>
  <ActionDropdownItem
    @click="$emit('choose', connection.connectorKey)"
    v-for="connection in connections"
    :key="connection.id || connection.connectorKey"
    :type="connection.connectorKey"
    :title="`Send to ${capitalizeFirstLetter(connection.connectorKey)}`"
    :icon="`header/export/${connection.connectorKey}`"
    :subtitle="connection.accountEmail"
  />
</template>

<script lang="ts">
import { computed, defineComponent } from "vue";
import store from "@/store";
import ActionDropdownItem from "@/components/dropdown/ActionDropdownItem.vue";
import { helpers } from "@/composables/helpers";

// The user's connected apps. Picking one opens the Export confirm step.
export default defineComponent({
  name: "ExportConnectorsList",
  components: { ActionDropdownItem },
  emits: ["choose"],
  setup() {
    const { capitalizeFirstLetter } = helpers();

    const connections = computed(() => {
      return store.getters["connectors/connections"];
    });

    return {
      connections,
      capitalizeFirstLetter,
    };
  },
});
</script>

<style></style>
