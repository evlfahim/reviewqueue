import { defineConfig, type Plugin } from "vite";
import type { IncomingMessage, ServerResponse } from "node:http";
import { Store, rank, review, syncSources } from "./src/core/index.js";
import type { ActionType } from "./src/core/types.js";

const DB_PATH = process.env.REVIEWQUEUE_DB ?? "reviewqueue.db";
const FIXTURES = process.env.REVIEWQUEUE_FIXTURES ?? "tests/fixtures";

function apiPlugin(): Plugin {
  return {
    name: "reviewqueue-api",
    configureServer(server) {
      server.middlewares.use("/api", (req: IncomingMessage, res: ServerResponse, next) => {
        const url = new URL(req.url ?? "/", "http://localhost");
        const send = (code: number, body: unknown) => {
          res.statusCode = code;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(body));
        };
        const readBody = () => new Promise<any>((resolve) => {
          let raw = "";
          req.on("data", (c) => (raw += c));
          req.on("end", () => { try { resolve(JSON.parse(raw || "{}")); } catch { resolve({}); } });
        });
        (async () => {
          const store = new Store(DB_PATH);
          try {
            if (req.method === "GET" && url.pathname === "/items") {
              send(200, { items: rank(store.listItems()) });
            } else if (req.method === "POST" && url.pathname === "/act") {
              const { id, action, note, snoozeUntil } = await readBody();
              if (!id || !action) return send(400, { error: "id and action required" });
              const res2 = review(store, id, { type: action as ActionType, note, snoozeUntil });
              send(200, { item: res2.item, ranked: res2.ranked });
            } else if (req.method === "POST" && url.pathname === "/sync") {
              const r = syncSources(store, { fixturesDir: FIXTURES });
              send(200, { ...r, items: rank(store.listItems()) });
            } else if (req.method === "POST" && url.pathname === "/seed") {
              const r = syncSources(store, { fixturesDir: FIXTURES });
              send(200, { ...r, items: rank(store.listItems()) });
            } else next();
          } catch (err: any) {
            send(400, { error: err?.message ?? String(err) });
          } finally {
            store.close();
          }
        })();
      });
    },
  };
}

export default defineConfig({
  root: "web",
  plugins: [apiPlugin()],
  server: { port: 5173, strictPort: true },
});
