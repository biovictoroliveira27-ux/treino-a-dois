import { defineConfig } from "vite";

// O app roda num WebView em https://appassets.androidplatform.net/assets/.
// Saída em script clássico (IIFE), sem module/crossorigin, para funcionar em WebViews antigos.
export default defineConfig({
  base: "./",
  build: {
    outDir: "../app/src/main/assets",
    emptyOutDir: true,
    target: "chrome70",
    cssTarget: "chrome70",
    modulePreload: false,
    rollupOptions: { output: { format: "iife", entryFileNames: "app.js", assetFileNames: "[name][extname]" } }
  },
  plugins: [{
    name: "script-classico", enforce: "post",
    transformIndexHtml: { order: "post", handler: (h: string) => h.replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/, '<script defer src="$1"></script>').replace(/ crossorigin/g, "") }
  }]
});
