import { computed } from "vue";
import store from "@/store";

// Subject line and Preview text soft limits: past these, most inboxes cut the text off.
export const SUBJECT_LINE_LIMIT = 60;
export const PREVIEW_TEXT_LIMIT = 90;
// Hard cap, matching the backend's validation.
export const SUBJECT_LINE_MAX = 255;

const SAVE_DELAY_MS = 500;

let timer: ReturnType<typeof setTimeout> | null = null;
let pending: { id: string; subjectLine: string } | null = null;
// Saves run one after another, so an older value can never land after a newer one.
let saving: Promise<void> = Promise.resolve();

const save = (): Promise<void> => {
  if (timer) clearTimeout(timer);
  timer = null;
  const next = pending;
  pending = null;
  if (next) {
    saving = saving
      .catch(() => undefined)
      .then(() => store.dispatch("projects/saveSubjectLine", next));
  }
  return saving;
};

/**
 * The project's Subject line: read from the loaded project, updated locally as the user
 * types, and saved shortly after they stop. `flush` saves now (before Export).
 */
export function subjectLineEditor() {
  const project = computed(() => store.getters["projects/project"]);

  const value = computed({
    get: (): string => project.value?.subjectLine || "",
    set: (subjectLine: string) => {
      if (!project.value) return;
      store.commit("projects/SET_SUBJECT_LINE", subjectLine);
      pending = { id: project.value.id, subjectLine };
      if (timer) clearTimeout(timer);
      timer = setTimeout(save, SAVE_DELAY_MS);
    },
  });

  return { subjectLine: value, flush: save };
}
