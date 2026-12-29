// The backend's CRUD list endpoints are paginated: without `limit` they return only the
// first 10 rows, with `total_pages` saying how many pages there are. Lists the user expects
// to see in full (their projects, folders, a folder's projects, a category's items) must
// fetch every page, or anything past the first 10 silently disappears (backlog 27).

/** The paginated list shape the backend returns under `data`. */
export interface PageData<T> {
  rows: T[];
  total_pages?: number;
  total?: number;
  [key: string]: unknown;
}

/** One GET of a list page: returns the response body (`{ data: PageData<T>, … }`). */
export type PageGetter<T> = (
  params: Record<string, unknown>
) => Promise<{ data: PageData<T>; [key: string]: unknown }>;

/** Rows per request. A large page keeps most users to one request. */
export const PAGE_SIZE = 100;

const rowId = (row: unknown): string | undefined => {
  if (!row || typeof row !== "object") return undefined;
  const r = row as Record<string, unknown>;
  const id = r.id ?? r._id;
  return id === undefined || id === null ? undefined : String(id);
};

/**
 * Fetch page 1, then pages 2..total_pages in parallel, and return the first response body
 * with every page's rows joined in order. Rows that appear twice (a row moved between pages
 * while we were fetching) are kept once.
 */
export const fetchAllPages = async <T>(
  get: PageGetter<T>,
  params: Record<string, unknown> = {}
): Promise<{ data: PageData<T>; [key: string]: unknown }> => {
  const first = await get({ ...params, limit: PAGE_SIZE, page: 1 });
  const totalPages = Number(first.data.total_pages) || 1;
  const rest =
    totalPages > 1
      ? await Promise.all(
          Array.from({ length: totalPages - 1 }, (_, i) =>
            get({ ...params, limit: PAGE_SIZE, page: i + 2 })
          )
        )
      : [];

  const seen = new Set<string>();
  const rows: T[] = [];
  for (const page of [first, ...rest]) {
    for (const row of page.data.rows || []) {
      const id = rowId(row);
      if (id !== undefined) {
        if (seen.has(id)) continue;
        seen.add(id);
      }
      rows.push(row);
    }
  }
  return { ...first, data: { ...first.data, rows } };
};
