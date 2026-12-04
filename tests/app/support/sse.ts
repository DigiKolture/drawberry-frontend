import * as http from "http";
import { AddressInfo } from "net";
import { corsHeaders } from "./cors";

export interface SseEvent {
  event?: string;
  data: unknown;
  id?: string;
}

export const formatSse = ({ event, data, id }: SseEvent): string =>
  (id ? `id: ${id}\n` : "") +
  (event ? `event: ${event}\n` : "") +
  `data: ${JSON.stringify(data)}\n\n`;

// Controls one faked streamed response. Every request that reaches it gets the events
// sent so far; `send` reaches every open request too, and `close` ends them all.
export class SseStream {
  private readonly events: SseEvent[];
  private readonly open = new Set<http.ServerResponse>();
  private closed: boolean;

  constructor(events: SseEvent[], keepOpen: boolean) {
    this.events = [...events];
    this.closed = !keepOpen;
  }

  send(event: SseEvent): void {
    if (this.closed) throw new Error("send() after close()");
    this.events.push(event);
    this.open.forEach((res) => res.write(formatSse(event)));
  }

  close(): void {
    this.closed = true;
    this.open.forEach((res) => res.end());
    this.open.clear();
  }

  serve(res: http.ServerResponse): void {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });
    this.events.forEach((event) => res.write(formatSse(event)));
    if (this.closed) {
      res.end();
      return;
    }
    this.open.add(res);
    res.on("close", () => this.open.delete(res));
  }
}

// Playwright can only fulfil a route with a whole body, so streamed responses are served
// by a tiny server in the test process and the faked request is redirected to it. It
// listens on 127.0.0.1 only: nothing leaves the machine.
export class StreamServer {
  private server?: http.Server;
  private readonly streams = new Map<string, SseStream>();
  private next = 0;

  async start(): Promise<void> {
    this.server = http.createServer((req, res) => {
      Object.entries(corsHeaders(req.headers)).forEach(([name, value]) =>
        res.setHeader(name, value)
      );
      if (req.method === "OPTIONS") {
        res.writeHead(204).end();
        return;
      }
      const stream = this.streams.get(req.url || "");
      if (!stream) {
        res.writeHead(404).end();
        return;
      }
      req.resume();
      stream.serve(res);
    });
    await new Promise<void>((resolve) =>
      this.server?.listen(0, "127.0.0.1", resolve)
    );
  }

  add(stream: SseStream): string {
    const path = `/streams/${this.next++}`;
    this.streams.set(path, stream);
    const { port } = this.server?.address() as AddressInfo;
    return `http://127.0.0.1:${port}${path}`;
  }

  async stop(): Promise<void> {
    this.streams.forEach((stream) => stream.close());
    await new Promise<void>((resolve) => {
      if (!this.server) return resolve();
      this.server.closeAllConnections();
      this.server.close(() => resolve());
    });
  }
}
