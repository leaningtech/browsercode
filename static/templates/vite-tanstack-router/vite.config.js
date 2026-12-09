import { defineConfig } from "vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [
    // Builds src/routeTree.gen.js from the files in src/routes, and keeps it
    // updated as you add or rename routes. Must come before react().
    tanstackRouter({
      target: "react",
      autoCodeSplitting: true,
      disableTypes: true,
      generatedRouteTree: "./src/routeTree.gen.js",
    }),
    react(),
  ],
});
