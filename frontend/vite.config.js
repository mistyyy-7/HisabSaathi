import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { api } from "../backend/api";
export default defineConfig({
  plugins: [
    react(),
    {
      name: "bookkeeping-api",
      configureServer(server) {
        server.middlewares.use(api);
      },
      configurePreviewServer(server) {
        server.middlewares.use(api);
      },
    },
    {
      name: "offline-shell",
      generateBundle(_, bundle) {
        const assets = [
          "/",
          "/index.html",
          "/manifest.webmanifest",
          "/icon.svg",
          "/icon-192.png",
          "/icon-512.png",
          "/sample-bill.png",
          ...Object.keys(bundle).map((k) => "/" + k),
        ];
        const cache = "hisab-shell-" + Date.now();
        this.emitFile({
          type: "asset",
          fileName: "sw.js",
          source: `
const name=${JSON.stringify(cache)};
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(${JSON.stringify(assets)})).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('hisab-shell-')&&k!==name).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin||new URL(e.request.url).pathname.startsWith('/api/'))return;
e.respondWith(caches.open(name).then(async c=>(await c.match(e.request.mode==='navigate'?'/index.html':e.request))||fetch(e.request)));});`,
        });
      },
    },
  ],
});
