const { Hono } = require("hono");
const { serve } = require("@hono/node-server");
const { serveStatic } = require("@hono/node-server/serve-static");
const path = require("path");
const fs = require("fs");

const app = new Hono();
const PORT = 4000;
const PUBLIC = path.join(__dirname, "public");

// Auto-refresh: a fingerprint of public/ (name + size + mtime — no crypto). The
// page polls this and reloads when it changes.
function publicVersion() {
  let v = "";
  for (const name of fs.readdirSync(PUBLIC).sort()) {
    const file = path.join(PUBLIC, name);
    const stat = fs.statSync(file);
    if (stat.isFile()) v += `${name}:${stat.size}:${stat.mtimeMs};`;
  }
  return v;
}

// Don't cache responses, so a reload always fetches the latest edit.
app.use(async (c, next) => {
  await next();
  c.header("Cache-Control", "no-store");
});

app.get("/api/hello", (c) =>
  c.json({ message: "Hello from Hono!", runtime: "Node.js on BrowserPod" }),
);

app.get("/api/time", (c) =>
  c.json({ now: new Date().toISOString(), uptime: process.uptime() }),
);

app.post("/api/echo", async (c) => {
  const body = await c.req.json().catch(() => null);
  return c.json({ youSent: body });
});

app.get("/__version", (c) => c.json({ v: publicVersion() }));

app.use(
  "/*",
  serveStatic({ root: path.relative(process.cwd(), PUBLIC) || "." }),
);

serve({ fetch: app.fetch, port: PORT, hostname: "0.0.0.0" }, () => {
  console.log(`Hono server listening on http://0.0.0.0:${PORT}`);
});
