import {
  fetchAllPages,
  PAGE_SIZE,
  PageData,
} from "@/services/api/fetch-all-pages";

// A fake paginated endpoint that behaves like the backend's CRUD list: `limit` rows per
// page (10 when not given), `total_pages` from the total.
const fakeEndpoint = (all: Array<{ id: string; name: string }>) => {
  const calls: Array<Record<string, unknown>> = [];
  const get = async (params: Record<string, unknown>) => {
    calls.push(params);
    const limit = Number(params.limit) || 10;
    const page = Number(params.page) || 1;
    const data: PageData<{ id: string; name: string }> = {
      rows: all.slice((page - 1) * limit, page * limit),
      total: all.length,
      total_pages: Math.ceil(all.length / limit),
    };
    return { message: "ok", data };
  };
  return { get, calls };
};

const projects = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Project ${i}` }));

describe("fetchAllPages", () => {
  it("returns every row when there are more than one page", async () => {
    const all = projects(PAGE_SIZE * 2 + 12);
    const { get, calls } = fakeEndpoint(all);
    const result = await fetchAllPages(get, { sort: "-updatedAt" });
    expect(result.data.rows).toHaveLength(all.length);
    expect(result.data.rows[result.data.rows.length - 1].name).toBe(
      `Project ${all.length - 1}`
    );
    expect(calls).toHaveLength(3);
    expect(calls.every((c) => c.sort === "-updatedAt")).toBe(true);
    expect(result.message).toBe("ok");
  });

  it("finds a user's 12 projects, the oldest included", async () => {
    const { get } = fakeEndpoint(projects(12));
    const result = await fetchAllPages(get);
    expect(result.data.rows).toHaveLength(12);
    expect(result.data.rows.some((p) => p.name === "Project 11")).toBe(true);
  });

  it("makes one request when everything fits on the first page", async () => {
    const { get, calls } = fakeEndpoint(projects(3));
    const result = await fetchAllPages(get);
    expect(result.data.rows).toHaveLength(3);
    expect(calls).toHaveLength(1);
  });

  it("handles an empty list", async () => {
    const { get } = fakeEndpoint([]);
    const result = await fetchAllPages(get);
    expect(result.data.rows).toEqual([]);
  });

  it("keeps a row once when it shows up on two pages", async () => {
    const get = async (params: Record<string, unknown>) => ({
      data: {
        rows: params.page === 1 ? [{ id: "a" }, { id: "b" }] : [{ id: "b" }],
        total_pages: 2,
      },
    });
    const result = await fetchAllPages(get);
    expect(result.data.rows.map((r) => r.id)).toEqual(["a", "b"]);
  });
});
