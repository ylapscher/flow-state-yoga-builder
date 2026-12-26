import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

/** Same job as the /neon-auth rewrite in vercel.json, for local development. */
function authProxy(databaseUrl: string | undefined) {
  if (!databaseUrl) return undefined;
  const { hostname, pathname } = new URL(databaseUrl);
  const [endpoint, ...rest] = hostname.split(".");
  return {
    "/neon-auth": {
      target: `https://${endpoint}.neonauth.${rest.join(".")}`,
      changeOrigin: true,
      rewrite: (path: string) => path.replace(/^\/neon-auth/, `${pathname.replace(/\/$/, "")}/auth`),
    },
  };
}

export default defineConfig(({ mode }) => {
  const proxy = authProxy(loadEnv(mode, process.cwd(), "VITE_").VITE_NEON_DATABASE_URL);
  return {
    server: { port: 8080, proxy },
    preview: { port: 8080, proxy },
    plugins: [react()],
    resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
    test: { include: ["tests/*.test.ts"] },
  };
});
