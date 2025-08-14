import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/issl": {
        // target: "https://api.issl.ng"
        target: `http://api.issl.ng:7777/`,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/issl/, ""),
        configure: (proxy) => {
          proxy.on("proxyReq", (_, req) => {
            console.log("Proxying:", req.url);
          });
        },
        secure: false
      }
    }
  }
})