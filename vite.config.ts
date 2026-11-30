import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { bolokhataApi } from "./server/viteApiPlugin";

const ALLOWED_HOSTS = [
  "affects-questionnaire-sacramento-muze.trycloudflare.com",
  "headers-ground-current-correspondence.trycloudflare.com",
  "dsc-reseller-vehicles-bonds.trycloudflare.com",
  ".trycloudflare.com",
];

export default defineConfig(({ mode }) => {
  // Prefix "" loads every key (server-only ones included), not just VITE_*.
  const env = loadEnv(mode, ".", "");

  return {
    plugins: [react(), bolokhataApi(env)],
    server: {
      host: "127.0.0.1",
      port: 5173,
      // Cloudflare quick tunnels in front of the dev server.
      allowedHosts: ALLOWED_HOSTS,
    },
    preview: {
      host: "127.0.0.1",
      port: 4173,
      allowedHosts: ALLOWED_HOSTS,
    },
  };
});
