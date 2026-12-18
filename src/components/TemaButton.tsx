import React, { useEffect, useRef, useState } from "react";
import { Check, Moon, Palette, Sun } from "lucide-react";
import { applyTema, loadTema, type Tema } from "../lib/tema";

const OPTIONS = [
  { id: "normal", label: "Normal", icon: Palette, dots: ["#020617", "#022c22", "#059669"] },
  { id: "oscuro", label: "Oscuro", icon: Moon, dots: ["#0a0a0a", "#2a2a2a", "#059669"] },
  { id: "claro", label: "Claro", icon: Sun, dots: ["#eef3f1", "#ffffff", "#059669"] },
] as const;

export default function TemaButton() {
  const [tema, setTema] = useState<Tema>(loadTema);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const current = OPTIONS.find((o) => o.id === tema)!;

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, [open]);

  return (
    <div ref={box} className="relative shrink-0">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-haspopup="true" aria-expanded={open} aria-label={`Colores: ${current.label}. Cambiar`} title="Cambiar colores"
        className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white hover:bg-white/10 cursor-pointer">
        <current.icon className="h-5 w-5" aria-hidden="true" />
      </button>
      {open && (
        <div role="radiogroup" aria-label="Colores de la app" className="absolute right-0 top-full z-50 mt-2 w-52 rounded-2xl border border-white/15 bg-slate-900 p-1.5 shadow-2xl">
          {OPTIONS.map((o) => (
            <button key={o.id} type="button" role="radio" aria-checked={tema === o.id} onClick={() => { applyTema(o.id); setTema(o.id); setOpen(false); }}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-base font-semibold text-white cursor-pointer ${tema === o.id ? "bg-white/10" : "hover:bg-white/5"}`}>
              <o.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="flex-1">{o.label}</span>
              {tema === o.id ? <Check className="h-5 w-5 text-emerald-400" aria-hidden="true" /> : (
                <span className="flex" aria-hidden="true">{o.dots.map((d) => <span key={d} className="-ml-1.5 h-4 w-4 rounded-full border border-white/30" style={{ backgroundColor: d }} />)}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
