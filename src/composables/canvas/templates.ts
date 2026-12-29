import { computed } from "vue";
import ObjectId from "bson-objectid";
import store from "@/store";
import { history } from "@/composables/canvas/history";
import { modifiersProjectActions } from "@/composables/canvas/modifiers/modifiers-project-actions";
import { HistoryActionTypes } from "@/store/modules/history/types";
import { arrange } from "@/composables/canvas/elements/arrange";
import type { Template } from "@/store/modules/templates";

/** The email-wide styles a Template sets on an empty Canvas. */
export const TEMPLATE_EMAIL_STYLES = [
  "backgroundColor",
  "buttonColor",
  "previewText",
] as const;

/** What kind of Section a Component item is: "Call to action 15" → "Call to action". */
export const sectionKind = (html: string): string =>
  (html.match(/component="([^"]+)"/)?.[1] ?? "Section")
    .replace(/\s*\d+$/, "")
    .trim();

/**
 * A Template drawn as the Canvas draws its Sections: each one's saved markup with its
 * json applied, so hidden and duplicated elements and edited content show as designed.
 */
export const templateHtml = (template: Template): string => {
  const { arrangeElementsInComponentHTML } = arrange();
  return template.sections
    .map((section) =>
      arrangeElementsInComponentHTML(section.html, section.json ?? [], true)
    )
    .join("");
};

/** A toast whose Undo is the same single history step as the undo button. */
const showUndoToast = (message: string, group: string) =>
  store.dispatch("toast/showToast", {
    message,
    data: { action: "undo_template", actionName: "Undo", body: { group } },
  });

/** Adds Templates to the design: their Sections, and on an empty Canvas their email-wide styles. */
export function useAddTemplate() {
  const { addProjectComponent, deleteProjectComponent } =
    modifiersProjectActions();
  const { updateHistory } = history();

  const workspaceComponents = computed(
    () => store.getters["canvas/workspaceComponents"]
  );
  const style = computed(() => store.getters["canvas/style"]);

  /** While the Assistant runs a Turn the backend owns the design: nothing goes in. */
  const locked = (): boolean => store.getters["assistant/locked"];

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
  const addTemplate = (
    template: Template,
    positionIndex: number,
    group = new ObjectId().toHexString()
  ) => {
    if (!template?.sections?.length) return;
    if (locked()) return;
    const sectionCount = workspaceComponents.value.length;
    const wasEmpty = sectionCount === 0;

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

    // On a design that already had Sections, say where it went and offer Undo.
    if (!wasEmpty)
      showUndoToast(
        positionIndex >= sectionCount
          ? `${template.name} added at the end.`
          : `${template.name} added.`,
        group
      );
  };

  /**
   * Replace design: removes every Section, then adds the Template's Sections and its
   * email-wide styles, as on an empty Canvas. All of it is one undo step.
   */
  const replaceDesign = (template: Template) => {
    if (!template?.sections?.length) return;
    if (locked()) return;
    const group = new ObjectId().toHexString();
    // From the end, so undo puts them back from the top, each at its own place.
    for (let i = workspaceComponents.value.length - 1; i >= 0; i--)
      deleteProjectComponent(i, group);
    addTemplate(template, 0, group);
    showUndoToast(`Design replaced with ${template.name}.`, group);
  };

  return { addTemplate, replaceDesign };
}
