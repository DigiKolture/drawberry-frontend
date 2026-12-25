<template>
  <section class="brand-kit__card">
    <h4>Voice <small>how you write</small></h4>
    <BrandKitWords
      variant="chips"
      label="Tone words"
      placeholder="Add a tone word"
      :max-length="40"
      :items="brandKit.voice.tone"
      @change="update({ voice: { tone: $event } })"
    />
    <div class="brand-kit__dodont">
      <div>
        <b class="brand-kit__do">Do</b>
        <BrandKitWords
          label="Do rules"
          placeholder="Add a Do rule"
          :items="brandKit.voice.do"
          @change="update({ voice: { do: $event } })"
        />
      </div>
      <div>
        <b class="brand-kit__dont">Don't</b>
        <BrandKitWords
          label="Don't rules"
          placeholder="Add a Don't rule"
          :items="brandKit.voice.dont"
          @change="update({ voice: { dont: $event } })"
        />
      </div>
    </div>
    <label class="brand-kit__example">
      <span>Example copy</span>
      <textarea
        class="brand-kit__input"
        aria-label="Example copy"
        rows="3"
        maxlength="2000"
        placeholder="A line or two that sounds like you"
        v-saved="brandKit.voice.example"
        @change="setExample"
      />
    </label>
  </section>
</template>
<script lang="ts">
import { defineComponent } from "vue";
import BrandKitWords from "./BrandKitWords.vue";
import { useBrandKit, vSaved } from "@/composables/workspace/brand-kit";

export default defineComponent({
  name: "BrandKitVoice",
  components: { BrandKitWords },
  directives: { saved: vSaved },
  setup() {
    const { brandKit, update } = useBrandKit();

    const setExample = (event: Event) => {
      const example = (event.target as HTMLTextAreaElement).value;
      if (example !== brandKit.value.voice.example)
        update({ voice: { example } });
    };

    return { brandKit, update, setExample };
  },
});
</script>
