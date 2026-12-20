import { computed } from "vue";
import ObjectId from "bson-objectid";
import store from "@/store";
import { history } from "@/composables/canvas/history";
import { modifiersProjectActions } from "@/composables/canvas/modifiers/modifiers-project-actions";
import { HistoryActionTypes } from "@/store/modules/history/types";
import type { Template } from "@/store/modules/templates";

/** The email-wide styles a Template sets on an empty Canvas. */
export const TEMPLATE_EMAIL_STYLES = [
  "backgroundColor",
  "buttonColor",
  "previewText",
] as const;

/** Adds Templates to the design: their Sections, and on an empty Canvas their email-wide styles. */
export function useAddTemplate() {
  const { addProjectComponent } = modifiersProjectActions();
  const { updateHistory } = history();

  const workspaceComponents = computed(
    () => store.getters["canvas/workspaceComponents"]
  );
  const style = computed(() => store.getters["canvas/style"]);

  /** The Component item a Template Section is linked to, from the Component library. */
  const libraryItem = (id: string) => {
    for (const category of store.getters["components/components"] ?? [])
      for (const item of category.items ?? [])
        if ((item.id ?? item._id) === id) return item;
    return null;
  };

  /**
   * Inserts every Section of the Template at positionIndex, in order, as one undo step.
   * An empty Canvas also takes the Template's background, button colour and Preview text.
   */
  const addTemplate = (template: Template, positionIndex: number) => {
    if (!template?.sections?.length) return;
    const group = new ObjectId().toHexString();
    const wasEmpty = workspaceComponents.value.length === 0;

    template.sections.forEach((section, i) => {
      // The Component item stays the Section's default, so a Library upgrade keeps the
      // Template's content as if it were the user's own edit.
      const item = libraryItem(section.componentItem) ?? {
        id: section.componentItem,
        name: template.name,
        html: section.html,
        json: section.json,
      };
      addProjectComponent(item, positionIndex + i, {
        content: { html: section.html, json: section.json },
        group,
        save: false,
      });
    });

    if (wasEmpty) {
      for (const key of TEMPLATE_EMAIL_STYLES) {
        const value = template.emailStyle?.[key];
        if (!value || style.value[key] === value) continue;
        updateHistory({
          type: HistoryActionTypes.PROJECT_STYLE,
          modifier: key,
          previousValue: style.value[key] ?? "",
          value,
          group,
        });
        style.value[key] = value;
      }
      store.dispatch("canvas/updateProjectStyle", style.value).then();
    }

    store.dispatch("canvas/updateProjectComponentsAndStyles").then();
  };

  return { addTemplate };
}
