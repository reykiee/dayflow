import { useEffect } from "react";
import { toast } from "sonner";
import { useRegisterSW } from "virtual:pwa-register/react";

/** Registers the service worker, checks for a new version every hour and offers to reload when there is one. */
export function PwaPrompt() {
  const { needRefresh: [needRefresh], offlineReady: [offlineReady], updateServiceWorker } = useRegisterSW({
    onRegisteredSW: (_url, registration) => {
      if (registration) setInterval(() => void registration.update(), 60 * 60 * 1000);
    },
  });
  useEffect(() => {
    if (needRefresh) toast("A new version of dayflow. is ready.", { id: "update", duration: Infinity, action: { label: "Reload", onClick: () => void updateServiceWorker(true) } });
  }, [needRefresh, updateServiceWorker]);
  useEffect(() => {
    if (offlineReady) toast.success("dayflow. can now open without internet.");
  }, [offlineReady]);
  return null;
}
