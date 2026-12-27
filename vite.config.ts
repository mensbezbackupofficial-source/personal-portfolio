import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
// VITE_BASE = "/<repo-name>/" on GitHub Pages (set in the workflow)
export default defineConfig({ base: process.env.VITE_BASE ?? "/", plugins: [react(), tailwind()] });
