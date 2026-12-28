import express from "express";
import path from "node:path";
import { api } from "./api";
const app = express();
app.disable("x-powered-by");
app.use(api);
if (process.argv.includes("--dev")) {
  const { createServer } = await import("vite");
  const vite = await createServer({
    root: "frontend",
    server: { middlewareMode: true },
    appType: "spa",
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static(path.resolve("frontend/dist")));
  app.get("/{*path}", (_req, res) =>
    res.sendFile(path.resolve("frontend/dist/index.html")),
  );
}
const port = Number(process.env.PORT || 5173);
app.listen(port, process.env.HOST || "127.0.0.1", () =>
  console.log("HisabSaathi listening on port " + port),
);
