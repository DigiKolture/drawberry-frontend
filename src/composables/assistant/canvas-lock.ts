import { ref } from "vue";

// Clicking the Canvas while a Turn runs: a short note by the click says why nothing
// happens, and the status pill nudges.

export interface LockNote {
  x: number;
  y: number;
  /** New for every click, so the note's fade starts over. */
  key: number;
}

const NOTE_MS = 1800;

export const lockNote = ref<LockNote | null>(null);
/** Goes up with every click on the locked Canvas. */
export const pillNudges = ref(0);

let hideNote: ReturnType<typeof setTimeout> | null = null;

export const showLockNote = (event: MouseEvent): void => {
  lockNote.value = {
    x: event.clientX,
    y: event.clientY,
    key: (lockNote.value?.key ?? 0) + 1,
  };
  pillNudges.value += 1;
  if (hideNote) clearTimeout(hideNote);
  hideNote = setTimeout(() => (lockNote.value = null), NOTE_MS);
};
