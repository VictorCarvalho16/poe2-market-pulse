import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // The files written by `price` are served as they are, locally and in a build.
  publicDir: "../data/public",
});
