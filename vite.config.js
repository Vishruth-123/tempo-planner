import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// During development /api requests go to FastAPI; production can serve both together.
export default defineConfig({
  plugins: [react()],
  server: { host: "0.0.0.0", proxy: { "/api": "http://127.0.0.1:8000" } },
});
