import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: [
      // Demo build: swap the backend client for an offline stub so no request ever leaves the browser.
      { find: /^@\/integrations\/supabase\/client$/, replacement: path.resolve(__dirname, "./src/demo/supabaseStub.ts") },
      { find: "@", replacement: path.resolve(__dirname, "./src") },
    ],
  },
}));
