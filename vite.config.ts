import path from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin } from "vite"

// connect-src 'none': the browser itself forbids the page from sending data anywhere.
// 'wasm-unsafe-eval' is only needed for Argon2id (WebAssembly); regular eval stays blocked.
const csp = [
  "default-src 'none'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "img-src 'self' data:",
  "connect-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ")

const cspPlugin: Plugin = {
  name: "csp",
  apply: "build",
  transformIndexHtml: () => [
    { tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: csp }, injectTo: "head-prepend" },
  ],
}

export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss(), cspPlugin],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
  build: { modulePreload: { polyfill: false }, assetsInlineLimit: 0 },
})
