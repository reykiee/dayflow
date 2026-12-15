export const canNotify = () => typeof Notification !== "undefined" && Notification.permission === "granted";

/** System notification. Android Chrome only allows these through the service worker, so use it when there is one. */
export async function notify(title: string, body: string) {
  if (!canNotify()) return;
  const reg = await navigator.serviceWorker?.getRegistration();
  if (reg) await reg.showNotification(title, { body, icon: "/pwa-192x192.png", tag: `${title}:${body}` });
  else new Notification(title, { body });
}
