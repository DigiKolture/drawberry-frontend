import { BrowserContext, Request, Route } from "@playwright/test";
import { APP_ORIGIN, FAKE_API_URL } from "./env";
import {
  fakeBrandKit,
  fakeConversation,
  fakeGoogleFont,
  FakeProject,
  FakeUser,
} from "./data";
import { corsHeaders } from "./cors";
import { SseEvent, SseStream, StreamServer } from "./sse";

export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

// A request the app sent to the API, as the fake saw it. `path` is relative to /api/v1.
export interface FakeRequest {
  method: string;
  path: string;
  params: Record<string, string>;
  query: Record<string, string>;
  headers: Record<string, string>;
  body: unknown;
}

export interface FakeResponse {
  status?: number;
  json?: unknown;
  body?: string | Buffer;
  contentType?: string;
}

export type Reply =
  | FakeResponse
  | ((request: FakeRequest) => FakeResponse | Promise<FakeResponse>);

interface ApiHandler {
  method: string;
  matches: (path: string) => Record<string, string> | null;
  reply: Reply | { redirectTo: string };
}

interface ExternalHandler {
  matches: (url: URL) => boolean;
  reply: FakeResponse;
}

// "/projects/:id/turns" -> matcher returning { id } for "/projects/p1/turns".
const pathMatcher = (pattern: string) => {
  const names: string[] = [];
  const source = pattern
    .split("/")
    .map((part) => {
      if (!part.startsWith(":"))
        return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      names.push(part.slice(1));
      return "([^/]+)";
    })
    .join("/");
  const regex = new RegExp(`^${source}$`);
  return (path: string): Record<string, string> | null => {
    const match = regex.exec(path);
    if (!match) return null;
    return Object.fromEntries(
      names.map((name, i) => [name, decodeURIComponent(match[i + 1])])
    );
  };
};

const TRANSPARENT_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64"
);

// Fakes every backend call at the network. Requests to the dev server pass through;
// anything else must be answered by a handler, or it is aborted and fails the test.
// Later handlers win, so a test can override a default by registering its own.
export class FakeBackend {
  readonly apiUrl = FAKE_API_URL;
  readonly unexpected: string[] = [];
  private readonly api: ApiHandler[] = [];
  private readonly external: ExternalHandler[] = [];
  private readonly log: FakeRequest[] = [];

  constructor(private readonly streams: StreamServer) {
    // Third-party noise the app pulls in on its own: the Google sign-in script (an inert
    // stub, so Google sign-in never starts), web fonts and Section images.
    this.onExternal((url) => url.href === "https://apis.google.com/js/api.js", {
      contentType: "text/javascript",
      body: "window.gapi = { load: function () {} };",
    });
    this.onExternal((url) => url.hostname === "fonts.googleapis.com", {
      contentType: "text/css",
      body: "",
    });
    this.onExternal((url) => url.hostname === "fonts.gstatic.com", {
      status: 404,
      body: "",
    });
    this.onExternal(
      (url) => /\.(png|jpe?g|gif|webp|svg)$/i.test(url.pathname),
      { contentType: "image/png", body: TRANSPARENT_PNG }
    );
  }

  async install(context: BrowserContext): Promise<void> {
    await context.route("**/*", (route, request) => this.route(route, request));
  }

  // Answer `method path` (relative to /api/v1, with :params) with a response or function.
  on(method: Method, pattern: string, reply: Reply): this {
    return this.handle(method, pattern, reply);
  }

  // Answer with the backend's success envelope: { error: false, message, data }.
  ok(method: Method, pattern: string, data: unknown, status = 200): this {
    return this.on(method, pattern, {
      status,
      json: { error: false, message: null, data },
    });
  }

  // Answer with the backend's error envelope.
  fail(
    method: Method,
    pattern: string,
    status: number,
    message = "Error"
  ): this {
    return this.on(method, pattern, {
      status,
      json: { error: true, message },
    });
  }

  // Answer with a stream of Server-Sent Events. By default it sends `events` and ends.
  // With keepOpen, it stays open until the test calls close() on the returned handle,
  // and send() pushes more events (e.g. to hold a Turn mid-way).
  stream(
    method: Method,
    pattern: string,
    events: SseEvent[],
    { keepOpen = false } = {}
  ): SseStream {
    const stream = new SseStream(events, keepOpen);
    this.handle(method, pattern, { redirectTo: this.streams.add(stream) });
    return stream;
  }

  // Answer a request outside the API (CDNs, fonts, images) by URL.
  onExternal(matches: (url: URL) => boolean, reply: FakeResponse): this {
    this.external.push({ matches, reply });
    return this;
  }

  // Requests the app sent to the API, optionally filtered by `method pattern`.
  requests(method?: Method, pattern?: string): FakeRequest[] {
    const matches = pattern ? pathMatcher(pattern) : () => ({});
    return this.log
      .filter((r) => !method || r.method === method)
      .filter((r) => matches(r.path))
      .map((r) => (pattern ? { ...r, params: matches(r.path) || {} } : r));
  }

  // --- Ready-made fakes for the editor ----------------------------------------------

  signedInAs(user: FakeUser): this {
    return this.ok("GET", "/auth/user", { user });
  }

  // Everything the editor loads on open, for this project. The stock Sections use DM Sans,
  // and the Canvas needs a font it uses in the list to load its weights.
  project(project: FakeProject): this {
    return this.ok("GET", "/components", { components: [] })
      .ok("GET", "/templates", { categories: [] })
      .ok("GET", "/relays/google/fonts", { fonts: [fakeGoogleFont("DM Sans")] })
      .ok("GET", "/connectors/catalog", { catalog: [] })
      .ok("GET", "/connectors", { connections: [] })
      .ok("GET", `/projects/${project.id}`, { project })
      .ok("GET", "/workspaces/:workspaceId/brand-kit", {
        brandKit: fakeBrandKit(),
        workspace: { name: "Test Workspace" },
      })
      .ok("GET", "/workspaces/:workspaceId/saved-component-items", {
        savedComponentItems: [],
      })
      .ok("GET", `/projects/${project.id}/conversation`, {
        conversation: fakeConversation(),
      })
      .noSuggestions(project);
  }

  // No AI behind the fake: Suggest (the Save section popover asks for a name) has
  // nothing to offer unless a test says otherwise.
  noSuggestions(project: FakeProject): this {
    return this.fail(
      "POST",
      `/projects/${project.id}/suggestions`,
      502,
      "The Assistant couldn't suggest anything just now. Try again."
    );
  }

  // ----------------------------------------------------------------------------------

  private handle(method: Method, pattern: string, reply: ApiHandler["reply"]) {
    this.api.push({ method, matches: pathMatcher(pattern), reply });
    return this;
  }

  private async route(route: Route, request: Request): Promise<void> {
    const url = new URL(request.url());

    if (url.origin === APP_ORIGIN) return route.continue();
    if (request.url().startsWith(`${FAKE_API_URL}/`))
      return this.routeApi(route, request, url);

    const handler = [...this.external].reverse().find((h) => h.matches(url));
    if (handler) return this.fulfill(route, request, handler.reply);

    return this.reject(route, request);
  }

  private async routeApi(
    route: Route,
    request: Request,
    url: URL
  ): Promise<void> {
    if (request.method() === "OPTIONS") {
      return route.fulfill({
        status: 204,
        headers: corsHeaders(request.headers()),
      });
    }

    const path = url.pathname.slice(new URL(FAKE_API_URL).pathname.length);
    const found = this.findApiHandler(request.method(), path);
    if (!found) return this.reject(route, request);
    const { handler, params } = found;

    const fake: FakeRequest = {
      method: request.method(),
      path,
      params,
      query: Object.fromEntries(url.searchParams),
      headers: request.headers(),
      body: this.parseBody(request),
    };
    this.log.push(fake);

    const { reply } = handler;
    if ("redirectTo" in reply) return route.continue({ url: reply.redirectTo });
    const response = typeof reply === "function" ? await reply(fake) : reply;
    return this.fulfill(route, request, response);
  }

  private findApiHandler(method: string, path: string) {
    for (const handler of [...this.api].reverse()) {
      if (handler.method !== method) continue;
      const params = handler.matches(path);
      if (params) return { handler, params };
    }
    return null;
  }

  private fulfill(route: Route, request: Request, response: FakeResponse) {
    const { status = 200, json, body, contentType } = response;
    return route.fulfill({
      status,
      headers: corsHeaders(request.headers()),
      contentType: json !== undefined ? "application/json" : contentType,
      body: json !== undefined ? JSON.stringify(json) : body,
    });
  }

  private reject(route: Route, request: Request) {
    this.unexpected.push(`${request.method()} ${request.url()}`);
    return route.abort("blockedbyclient");
  }

  private parseBody(request: Request): unknown {
    const raw = request.postData();
    if (raw === null) return undefined;
    try {
      return JSON.parse(raw);
    } catch {
      return raw;
    }
  }
}
