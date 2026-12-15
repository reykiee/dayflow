/// <reference lib="webworker" />
import { cleanupOutdatedCaches, createHandlerBoundToURL, matchPrecache, precacheAndRoute } from "workbox-precaching";
import { NavigationRoute, registerRoute, setCatchHandler } from "workbox-routing";

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: Array<string | { url: string; revision: string | null }> };

// The app shell and all assets are cached when the app is installed, so it opens without internet.
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
// Every page address is served by the single-page app. Supabase requests are not handled here at all,
// so account data is never stored in a cache: it always comes from (or goes to) the network.
registerRoute(new NavigationRoute(createHandlerBoundToURL("index.html")));
// Safety net: if the app shell itself is missing, show a plain offline page instead of the browser's error.
setCatchHandler(async ({ request }) => (request.destination === "document" ? ((await matchPrecache("offline.html")) ?? Response.error()) : Response.error()));
// The page asks for the update when the user taps "Reload".
self.addEventListener("message", (e) => {
  if (e.data?.type === "SKIP_WAITING") void self.skipWaiting();
});
