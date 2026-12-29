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

    it("every group has one Spacing control; an image's is the space around it", () => {
      for (const lead of leads) {
        const members = membersOf(lead);
        const c = groupControls(lead, members, lead === json[0]);
        const withSpacing = [c.lead, ...c.members].filter((x) => x.spacing);
        expect(withSpacing).toHaveLength(1);
        if (lead.tag?.name === "img") {
          expect(withSpacing[0].aroundImage).toBe(true);
          const wrapped = members.some(
            (m: any) =>
              ["div", "a"].includes(m.tag?.name) &&
              !(m.types ?? []).includes("text")
          );
          expect(withSpacing[0].spacing).toEqual(
            wrapped
              ? { inner: true, outer: false }
              : { inner: false, outer: true }
          );
        }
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
