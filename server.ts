// Servidor para desarrollo local y Google AI Studio.
// En Vercel no se usa: allí las funciones de /api se publican directamente.
import express from "express";
import path from "path";
import dotenv from "dotenv";
import analyzeHandler from "./api/analyze.js";
import contornoHandler from "./api/contorno.js";
import chatHandler from "./api/chat.js";
import redactarHandler from "./api/redactar.js";

dotenv.config({ path: [".env.local", ".env"] });

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "5mb" }));
app.all("/api/analyze", analyzeHandler);
app.all("/api/contorno", contornoHandler);
app.all("/api/chat", chatHandler);
app.all("/api/redactar", redactarHandler);

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Servidor listo en http://localhost:${PORT}`);
  });
}

startServer();
