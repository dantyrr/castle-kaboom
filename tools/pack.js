/* Packs the whole game into one file (dist/castle-kaboom.html) and refreshes the offline list (sw.js).
   Run this after every change: node tools/pack.js */
const fs = require("fs"), path = require("path"), crypto = require("crypto"), root = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(root, f), "utf8"), page = read("index.html");
const css = read("css/style.css").replace(/url\(\.\.\/(fonts\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(root, f)).toString("base64")})`);
const html = page.replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]+>\n/g, "").replace(/<link rel="stylesheet"[^>]+>/, () => `<style>\n${css}</style>`).replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${read(f)}</script>`);
fs.mkdirSync(path.join(root, "dist"), { recursive: true }); fs.writeFileSync(path.join(root, "dist/castle-kaboom.html"), html);
const files = ["index.html", "css/style.css", "manifest.webmanifest", ...[...page.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]), ...["fonts", "icons"].flatMap(d => fs.readdirSync(path.join(root, d)).filter(f => !f.endsWith(".txt")).map(f => d + "/" + f))].filter(f => fs.existsSync(path.join(root, f)));
const sum = crypto.createHash("sha1"); files.forEach(f => sum.update(fs.readFileSync(path.join(root, f))));
fs.writeFileSync(path.join(root, "sw.js"), `/* Made by tools/pack.js. Saves the game on the device so it plays with no internet. */
const NAME = "castle-kaboom-${sum.digest("hex").slice(0, 10)}", FILES = ${JSON.stringify(["./", ...files])};
self.addEventListener("install", e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("castle-kaboom-") && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => { if (e.request.method === "GET" && e.request.url.startsWith(self.registration.scope)) e.respondWith(caches.open(NAME).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
`);
console.log("dist/castle-kaboom.html", (html.length / 1024).toFixed(0) + " KB,", files.length, "files saved for offline play");
