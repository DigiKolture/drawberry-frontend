// The API is cross-origin to the app. `Authorization` can't be wildcarded, so echo
// whatever the preflight asked for.
export const corsHeaders = (
  headers: Record<string, string | string[] | undefined>
): Record<string, string> => ({
  "Access-Control-Allow-Origin": String(headers["origin"] || "*"),
  "Access-Control-Allow-Credentials": "true",
  "Access-Control-Allow-Headers": String(
    headers["access-control-request-headers"] || "*"
  ),
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
});
