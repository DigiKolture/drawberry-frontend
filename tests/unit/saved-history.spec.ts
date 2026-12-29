import { historiesForSave } from "@/store/modules/history/saved-history";
import { HistoryActionTypes } from "@/store/modules/history/types";

describe("histories sent with a save", () => {
  it("leaves out undo groups, which the backend rejects", () => {
    const grouped = {
      type: HistoryActionTypes.COMPONENT_STYLE,
      modifier: "justify-content",
      previousValue: "",
      value: "center",
      breakpoint: "desktop",
      group: "6b02cd5522ea929125c268f2",
    } as any;
    const [saved] = historiesForSave([grouped]);
    expect(saved).not.toHaveProperty("group");
    expect(saved).toMatchObject({
      modifier: "justify-content",
      value: "center",
    });
    expect(grouped).toHaveProperty("group"); // the editor's own undo stack is untouched
  });

  it("leaves out the one-breakpoint flag, which the backend rejects too", () => {
    const linked = {
      type: HistoryActionTypes.COMPONENT_STYLE,
      modifier: "text-align",
      value: "center",
      breakpoint: "mobile",
      scoped: true,
      group: "6b02cd5522ea929125c268f2",
    } as any;
    const [saved] = historiesForSave([linked]);
    expect(saved).not.toHaveProperty("scoped");
    expect(saved).not.toHaveProperty("group");
    expect(saved).toMatchObject({
      modifier: "text-align",
      breakpoint: "mobile",
    });
  });

  it("keeps actions without a group as they are", () => {
    const plain = {
      type: HistoryActionTypes.COMPONENT_STYLE,
      value: "8px",
    } as any;
    expect(historiesForSave([plain])[0]).toBe(plain);
  });
});
