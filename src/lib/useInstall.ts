import { useEffect, useState } from "react";

interface InstallEvent extends Event { prompt: () => Promise<void> }

/** "Install app" support for browsers that offer it (Chrome, Edge, Android). */
export function useInstall() {
  const [event, setEvent] = useState<InstallEvent | null>(null);
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvent(e as InstallEvent);
    };
    const onInstalled = () => setEvent(null);
    addEventListener("beforeinstallprompt", onPrompt);
    addEventListener("appinstalled", onInstalled);
    return () => {
      removeEventListener("beforeinstallprompt", onPrompt);
      removeEventListener("appinstalled", onInstalled);
    };
  }, []);
  return {
    installed: matchMedia("(display-mode: standalone)").matches,
    canInstall: !!event,
    install: async () => {
      await event?.prompt();
      setEvent(null);
    },
  };
}
