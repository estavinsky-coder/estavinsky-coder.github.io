/* Makes every page installable and available without internet. The work itself is in /sw.js. */
(()=>{
if(!document.querySelector('link[rel="manifest"]')){const l=document.createElement("link");l.rel="manifest";l.href="/manifest.json";document.head.append(l)}
if(!document.querySelector('link[rel="apple-touch-icon"]')){const l=document.createElement("link");l.rel="apple-touch-icon";l.href="/apple-touch-icon.png";document.head.append(l)}
if(!("serviceWorker" in navigator))return;
const start=async()=>{try{
  await navigator.serviceWorker.register("/sw.js");
  const sw=(await navigator.serviceWorker.ready).active;
  sw.postMessage({save:[location.href.split("#")[0],...performance.getEntriesByType("resource").map(x=>x.name).filter(n=>n.startsWith("http"))]});
}catch{/* private window or old browser: the site works as a regular site */}};
document.readyState==="complete"?start():addEventListener("load",start);
})();
