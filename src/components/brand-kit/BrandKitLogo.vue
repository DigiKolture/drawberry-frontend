<template>
  <section class="brand-kit__card">
    <h4>Logo <small>PNG, JPG or GIF</small></h4>
    <div class="brand-kit__logo">
      <img v-if="logo" :src="logo" alt="Logo" />
      <span v-else class="brand-kit__logo-empty">No logo yet</span>
    </div>
    <div class="brand-kit__row-actions">
      <button
        type="button"
        class="brand-kit__button"
        :disabled="uploading"
        @click="input?.click()"
      >
        {{ uploading ? "Uploading…" : logo ? "Replace logo" : "Upload logo" }}
      </button>
      <button
        v-if="logo"
        type="button"
        class="brand-kit__button brand-kit__button--quiet"
        @click="update({ logo: '' })"
      >
        Remove logo
      </button>
    </div>
    <input
      ref="input"
      type="file"
      class="hidden"
      accept=".png, .jpg, .jpeg, .gif"
      @change="upload"
    />
  </section>
</template>
<script lang="ts">
import { computed, defineComponent, ref } from "vue";
import store from "@/store";
import { useBrandKit } from "@/composables/workspace/brand-kit";

const MAX_MB = 10;

const readAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

export default defineComponent({
  name: "BrandKitLogo",
  setup() {
    const { brandKit, update } = useBrandKit();
    const logo = computed(() => brandKit.value.logo);
    const input = ref<HTMLInputElement | null>(null);
    const uploading = ref(false);

    const fail = (message: string) =>
      store.dispatch("toast/showToast", { message, type: "error" });

    const upload = async (event: Event) => {
      const target = event.target as HTMLInputElement;
      const file = target.files?.[0];
      target.value = "";
      if (!file) return;
      if (file.size > MAX_MB * 1024 * 1024)
        return fail(`File size exceeds ${MAX_MB} MB`);

      uploading.value = true;
      try {
        const res = await store.dispatch("canvas/uploadImageToCloudinary", {
          image: await readAsDataUrl(file),
          folder: "brand-kit",
        });
        if (res?.error || !res?.url) throw new Error("No URL");
        await update({ logo: res.url });
      } catch {
        fail("Logo failed to upload.");
      } finally {
        uploading.value = false;
      }
    };

    return { logo, input, uploading, upload, update };
  },
});
</script>
