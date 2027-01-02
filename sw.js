// Exam Preparation Tracker — offline support
// Network-first for the page (always fresh when online), cache fallback offline.
const CACHE = "exam-tracker-v74";
const CORE = ["./", "./index.html", "./manifest.json", "./icon.svg", "./flowchart.json"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then((hit) => hit || caches.match("./index.html")))
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "#home";
  e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then((list) => {
    for (const c of list) { if ("focus" in c) { c.navigate(url.startsWith("http") ? url : "./" + url); return c.focus(); } }
    return clients.openWindow(url.startsWith("http") ? url : "./" + url);
  }));
});
self.addEventListener("push", (e) => {
  let d = {title:"Exam Tracker", body:"", url:"#home"};
  try { if (e.data) d = Object.assign(d, e.data.json()); } catch (_) {}
  e.waitUntil(self.registration.showNotification(d.title, {body:d.body, icon:"./icon.svg", data:{url:d.url}}));
});
