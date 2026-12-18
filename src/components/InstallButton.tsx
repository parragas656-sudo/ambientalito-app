import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone === true;

const isIos = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/** Botón para instalar la PWA. En iPhone muestra los pasos, porque iOS no permite instalar con un botón. */
export default function InstallButton() {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(isStandalone);
  const [showIosHelp, setShowIosHelp] = useState(false);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPromptEvent(e as InstallPromptEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed || (!promptEvent && !isIos())) return null;

  const handleClick = async () => {
    if (!promptEvent) {
      setShowIosHelp((v) => !v);
      return;
    }
    await promptEvent.prompt();
    await promptEvent.userChoice;
    setPromptEvent(null);
  };

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={handleClick}
        aria-label="Instalar la app"
        className="flex h-11 min-w-11 items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold px-2.5 sm:px-3 rounded-xl transition cursor-pointer"
      >
        <Download className="w-4 h-4" />
        <span className="hidden sm:inline">Instalar</span>
      </button>
      {showIosHelp && (
        <div role="dialog" aria-label="Cómo instalar en iPhone" className="absolute right-0 top-full mt-2 w-64 bg-slate-900 border border-white/15 rounded-2xl p-4 shadow-2xl text-sm text-slate-200 leading-relaxed">
          <button type="button" onClick={() => setShowIosHelp(false)} aria-label="Cerrar" className="absolute top-2 right-2 p-1 text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
          <p className="font-bold text-white mb-2">Instalar en iPhone o iPad</p>
          <ol className="list-decimal pl-4 space-y-1">
            <li>Abre esta página en Safari.</li>
            <li>Toca Compartir <Share className="w-3.5 h-3.5 inline -mt-0.5" aria-hidden="true" />.</li>
            <li>Elige "Agregar a inicio".</li>
          </ol>
        </div>
      )}
    </div>
  );
}
