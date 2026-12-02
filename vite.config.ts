import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { handleFeedback } from "./api/_lib/feedback";

/**
 * Serves POST /api/feedback during `npm run dev`, using the same code as the Vercel function.
 * With GITHUB_TOKEN in .env it really creates issues; without it, it logs the issue and pretends it worked.
 */
function feedbackApi(env: Record<string, string>): Plugin {
  return {
    name: "makan-mana-feedback-api",
    configureServer(server) {
      server.middlewares.use("/api/feedback", (req, res) => {
        if (req.method !== "POST") {
          res.statusCode = 405;
          res.end();
          return;
        }
        let raw = "";
        req.on("data", (chunk) => (raw += chunk));
        req.on("end", async () => {
          let body: unknown = null;
          try {
            body = JSON.parse(raw);
          } catch {
            // handled below as invalid input
          }
          const result = await handleFeedback(body, req.socket.remoteAddress ?? "local", {
            token: env.GITHUB_TOKEN || undefined,
            repo: env.GITHUB_REPO || "MuizKmz/makan-mana-picker",
            allowDryRun: true,
          });
          res.statusCode = result.status;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(result.body));
        });
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), feedbackApi(loadEnv(mode, process.cwd(), ""))],
}));
