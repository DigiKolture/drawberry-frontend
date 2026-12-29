export const ui = {
  mainIndex(): void {
    this.closeComponentItemsWhenWorkspaceIsClicked();
  },

  /** Shows the flyout with the given id; hiding hides both the Components and Templates ones. */
  changeComponentItemsStatus(show = true, id = "component-items"): void {
    if (!show && id === "component-items")
      this.changeComponentItemsStatus(false, "template-items");
    const componentItems = document.getElementById(id);
    if (componentItems) {
      if (show) {
        if (componentItems.classList.contains("hide")) {
          componentItems.classList.remove("hide");
        }
      } else {
        if (!componentItems.classList.contains("hide")) {
          componentItems.classList.add("hide");
        }
      }
    }
  },

  closeComponentItemsWhenWorkspaceIsClicked(): void {
    const workspace = document.getElementById("canvas-workspace");

    workspace?.addEventListener("click", () => {
      this.changeComponentItemsStatus(false);
    });
  },
};
