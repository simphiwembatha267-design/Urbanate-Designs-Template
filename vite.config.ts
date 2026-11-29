// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
    // Static-hosting build (e.g. GitHub Pages): GH_PAGES=true prerenders a single
    // SPA shell and serves every route client-side; nitro's server packaging is
    // skipped because a static host runs no server. Leave unset for normal
    // Lovable hosting (SSR on Cloudflare) — untouched.
    spa: process.env['GH_PAGES'] === "true" ? { enabled: true } : undefined,
    nitro: process.env['GH_PAGES'] === "true" ? false : undefined,
  },
});
