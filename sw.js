/* Lets the site work without internet. The newest page always comes from the network first;
   the saved copy is used only when there is no connection or it is very slow.
   A page is saved when it is opened. Voice clips (/voice/) are saved when they are heard, other audio is not. */
const CACHE = "study-v1", WAIT = 5000;
const BASE = ["/", "/pages.json", "/manifest.json", "/icon.png?v=3", "/theme/pwa.js", "/theme/easy.js", "/theme/easy.css", "/theme/notebook.css", "/theme/custom.css", "/theme/words.css", "/track/recap.js"];
const FONTS = ["https://fonts.googleapis.com", "https://fonts.gstatic.com"];
const OFFLINE = `<!doctype html><html lang="he" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>אין אינטרנט</title>
<style>:root{color-scheme:light dark}body{margin:0;min-height:90vh;display:grid;place-content:center;gap:20px;padding:24px;font:20px/1.6 Rubik,Arial,sans-serif;text-align:center;background:#fdfdf9;color:#1d2f7a}h1{margin:0;font-size:30px}p{margin:0}a{justify-self:center;padding:14px 26px;border:2px solid;color:inherit;font-weight:700;text-decoration:none}@media(prefers-color-scheme:dark){body{background:#131a35;color:#e6ebff}}</style>
<h1>אין אינטרנט כרגע</h1><p>הדף הזה עוד לא נשמר במכשיר.<br>דפים שכבר פתחתם יעבדו גם עכשיו.</p><a href="/">לדף הבית</a></html>`;

const isFont = u => FONTS.includes(u.origin);
const savable = r => r.status === 200 && !r.redirected && r.type !== "opaque";
/* A page is stored without its ?query, so every link to it finds the same copy. */
const keyOf = (u, page) => page ? u.origin + u.pathname : u.href;

async function store(key, response) {
  try { await (await caches.open(CACHE)).put(key, response); } catch { /* storage is full: the site still works online */ }
}
async function save(address) {
  const u = new URL(address); if (u.origin !== location.origin && !isFont(u)) return;
  if (/\.(mp3|m4a|ogg|wav|mp4)$/i.test(u.pathname)) return;
  const r = await fetch(u.href, isFont(u) ? { mode: "cors", credentials: "omit" } : {});
  if (savable(r)) await store(keyOf(u, (r.headers.get("content-type") || "").includes("text/html")), r);
}

self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(Promise.allSettled(BASE.map(p => save(new URL(p, location.origin))))); });
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith("study-") && n !== CACHE) await caches.delete(n);
  await self.clients.claim();
})()));

/* On the first visit the page loads before this file runs, so the page sends the list of what it used. */
self.addEventListener("message", e => {
  if (!Array.isArray(e.data?.save)) return;
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.allSettled(e.data.save.slice(0, 300).map(async a => { const u = new URL(a); if (!await c.match(keyOf(u, u.pathname.endsWith("/")))) await save(a); }));
  })());
});

async function fontFirst(u) {
  const old = await caches.match(u.href); if (old) return old;
  const r = await fetch(u.href, { mode: "cors", credentials: "omit" });
  if (savable(r)) await store(u.href, r.clone());
  return r;
}
/* Clip names change with their content, so a saved clip is always right. iPhones ask for audio in ranges. */
async function clip(r, u) {
  let full = await caches.match(u.href);
  if (!full) { full = await fetch(u.href); if (!savable(full)) return full; await store(u.href, full.clone()); }
  const m = /^bytes=(\d+)-(\d*)$/.exec(r.headers.get("range") || ""); if (!m) return full;
  const b = await full.arrayBuffer(), from = +m[1], to = Math.min(m[2] ? +m[2] : Infinity, b.byteLength - 1);
  if (from > to) return new Response(null, { status: 416, headers: { "content-range": `bytes */${b.byteLength}` } });
  return new Response(b.slice(from, to + 1), { status: 206, headers: { "content-type": "audio/mpeg", "accept-ranges": "bytes", "content-length": String(to - from + 1), "content-range": `bytes ${from}-${to}/${b.byteLength}` } });
}
async function networkFirst(e, u, page) {
  const key = keyOf(u, page);
  const net = fetch(e.request).then(r => { if (savable(r)) e.waitUntil(store(key, r.clone())); return r; });
  net.catch(() => {});
  const old = await caches.match(key);
  try {
    if (!old) return await net;
    return await Promise.race([net, new Promise(ok => setTimeout(() => ok(old), WAIT))]);
  } catch (err) {
    if (old) return old;
    if (page) return new Response(OFFLINE, { status: 503, headers: { "content-type": "text/html; charset=utf-8" } });
    throw err;
  }
}
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET") return;
  if (u.origin === location.origin && u.pathname.startsWith("/voice/") && u.pathname.endsWith(".mp3")) return e.respondWith(clip(r, u));
  if (r.headers.has("range")) return;
  if (isFont(u)) e.respondWith(fontFirst(u));
  else if (u.origin === location.origin && u.pathname !== "/sw.js") e.respondWith(networkFirst(e, u, r.mode === "navigate"));
});
