import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// The app opens the built files from its own folder, so their addresses are relative.
export default defineConfig({
  base: "./",
  plugins: [react()],
  // the styles are laid over each other in a fixed order, which the minifier changes; read from the disk, their size doesn't matter
  build: { target: "chrome120", chunkSizeWarningLimit: 2000, cssMinify: false },
  // without this a test gets every style sheet empty
  test: { css: true },
});
