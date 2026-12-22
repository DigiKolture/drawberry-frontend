import {
  groupControls,
  holdsText,
} from "@/composables/canvas/panel/element-controls";
import * as fs from "fs";
import * as path from "path";

const fixture = (name: string) =>
  JSON.parse(
    fs.readFileSync(path.resolve(__dirname, "../golden/fixtures", name), "utf8")
  );

// Backlog 22 across every Library and stock item: each element that can be selected gets
// its type's controls, whatever its component stores.
const items: any[] = [
  ...fixture("library-components.json"),
  ...fixture("stock-components.json"),
];

describe.each(items.map((item) => [item.name, item]))(
  "element controls standard: %s",
  (_name, item: any) => {
    const json: any[] = item.json;
    const membersOf = (lead: any) =>
      lead.children
        .map((id: string) => json.find((e) => e.id === id))
        .filter((e: any) => e && e.parent === lead.id);
    const leads = json.filter((e) => !e.parent);

    it("every element that holds words gets Typography", () => {
      const missing: string[] = [];
      for (const lead of leads) {
        const members = membersOf(lead);
        const c = groupControls(lead, members, lead === json[0]);
        if (
          holdsText(lead) &&
          (lead.types ?? []).includes("text") &&
          !c.lead.typography
        )
          missing.push(lead.id);
        members.forEach((m: any, i: number) => {
          if (
            holdsText(m) &&
            (m.types ?? []).includes("text") &&
            !c.members[i].typography
          )
            missing.push(m.id);
        });
      }
      expect(missing).toEqual([]);
    });

    it("every selectable element gets Spacing; an image outer only, its group nothing else", () => {
      for (const lead of leads) {
        const c = groupControls(lead, membersOf(lead), lead === json[0]);
        expect(c.lead.spacing).not.toBeNull();
        if (lead.tag?.name === "img")
          expect(c.lead.spacing).toEqual({ inner: false, outer: true });
        expect(c.members.every((m) => m.spacing === null)).toBe(true);
      }
    });

    it("every member is reached from its lead", () => {
      const reached = new Set(
        leads.flatMap((l) => membersOf(l).map((m: any) => m.id))
      );
      const orphans = json
        .filter((e) => e.parent && !reached.has(e.id))
        .map((e) => e.id);
      expect(orphans).toEqual([]);
    });
  }
);
