import AxiosClient from "@/services/api";
import store from "@/store";

// Suggest (ticket 13): options for a Subject line, Preview text or a Section's name, in
// the Workspace's Voice. The backend changes nothing; picking one is an ordinary edit.

export type SuggestField = "subjectLine" | "previewText" | "sectionName";

/** The open project's suggestions for `field`. Throws the backend's message. */
export async function suggest(
  field: SuggestField,
  sectionId?: string
): Promise<string[]> {
  const projectId =
    store.getters["projects/project"]?.id ||
    store.getters["projects/projectId"];
  if (!projectId) throw new Error("No project is open.");
  try {
    const res = await AxiosClient.post(`/projects/${projectId}/suggestions`, {
      field,
      ...(sectionId ? { sectionId } : {}),
    });
    return res.data.data.suggestions ?? [];
  } catch (err) {
    throw new Error(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (err as any)?.response?.data?.message ||
        "The Assistant couldn't suggest anything just now. Try again."
    );
  }
}
