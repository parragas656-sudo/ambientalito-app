import React, { useState } from "react";
import { Check, Download, Minus, Plus, Trash2, Undo2 } from "lucide-react";
import { Art } from "./Art";
import { BigButton } from "./GameUi";

type Kind = "envase" | "plastico";
interface Entry {
  id: string;
  date: string;
  kind: Kind;
  product: string;
  /** Litros por envase */
  size?: number;
  /** Envases, o kilos si es plástico */
  amount: number;
  plot: string;
  clean: boolean;
  pierced: boolean;
  delivered: boolean;
}

const KEY = "eco_bitacora_agricola";
const PRODUCTS = ["Herbicida", "Insecticida", "Fungicida", "Fertilizante"];
const PLASTICS = ["Fundas", "Corbatines", "Protectores", "Plástico de invernadero"];
const SIZES = [0.25, 0.5, 1, 4, 10, 20];

const load = (): Entry[] => {
  try { const v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; }
};
const num = (n: number) => n.toLocaleString("es-EC", { maximumFractionDigits: 1 });
const isReady = (e: Entry) => e.clean && (e.kind === "plastico" || e.pierced);
/** Triple lavado: un cuarto del envase, tres veces */
const washWater = (e: Entry) => (e.kind === "envase" && !e.clean && !e.delivered ? (e.size ?? 0) * 0.25 * 3 * e.amount : 0);

export default function Bitacora({ onOpenWash }: { onOpenWash: () => void }) {
  const [entries, setEntries] = useState<Entry[]>(load);
  const [undo, setUndo] = useState<Entry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [kind, setKind] = useState<Kind>("envase");
  const [product, setProduct] = useState(PRODUCTS[0]);
  const [size, setSize] = useState(1);
  const [amount, setAmount] = useState(1);
  const [plot, setPlot] = useState("");

  const save = (next: Entry[], previous: Entry[] | null = null) => {
    setEntries(next);
    setUndo(previous);
    try { localStorage.setItem(KEY, JSON.stringify(next)); setFailed(false); } catch { setFailed(true); }
  };
  const add = () =>
    save([{ id: `${Date.now()}`, date: new Date().toISOString(), kind, product, size: kind === "envase" ? size : undefined, amount, plot: plot.trim(), clean: false, pierced: false, delivered: false }, ...entries]);
  const patch = (id: string, change: Partial<Entry>) => save(entries.map((e) => (e.id === id ? { ...e, ...change } : e)));

  const count = (list: Entry[]) => list.filter((e) => e.kind === "envase").reduce((s, e) => s + e.amount, 0);
  const pending = entries.filter((e) => !e.delivered);
  const water = entries.reduce((s, e) => s + washWater(e), 0);

  const exportCsv = () => {
    const q = (v: unknown) => { const s = String(v); return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
    const rows = [["Fecha", "Tipo", "Producto", "Litros por envase", "Cantidad", "Unidad", "Lote", "Lavado o limpio", "Perforado", "Entregado"],
      ...entries.map((e) => [new Date(e.date).toLocaleDateString("es-EC"), e.kind === "envase" ? "Envase" : "Plástico agrícola", e.product, e.size ?? "", e.amount, e.kind === "envase" ? "envases" : "kg", e.plot, e.clean ? "Sí" : "No", e.kind === "envase" ? (e.pierced ? "Sí" : "No") : "No aplica", e.delivered ? "Sí" : "No"])];
    const url = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(q).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = "bitacora-agricola.csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const chip = (on: boolean) => `rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition cursor-pointer ${on ? "border-amber-300 bg-amber-300 text-slate-950" : "border-white/15 bg-white/5 text-white hover:bg-white/10"}`;
  const round = "flex h-12 w-12 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white hover:bg-white/10 cursor-pointer";

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-extrabold tracking-tight text-white">Bitácora de campo</h2>
        <p className="mt-1 max-w-2xl text-base text-slate-300">Anota envases y plásticos del cultivo hasta que los entregues en el acopio.</p>
      </div>

      <dl className="grid grid-cols-3 divide-x divide-white/10 rounded-3xl border border-white/10 bg-slate-900/70 py-4 text-center">
        <div className="flex flex-col-reverse px-2"><dt className="text-sm leading-tight text-slate-300">envases por entregar</dt><dd className="font-display text-3xl font-extrabold text-amber-300">{count(pending)}</dd></div>
        <div className="flex flex-col-reverse px-2"><dt className="text-sm leading-tight text-slate-300">litros para lavarlos</dt><dd className="font-display text-3xl font-extrabold text-sky-300">{num(water)}</dd></div>
        <div className="flex flex-col-reverse px-2"><dt className="text-sm leading-tight text-slate-300">envases entregados</dt><dd className="font-display text-3xl font-extrabold text-emerald-300">{count(entries.filter((e) => e.delivered))}</dd></div>
      </dl>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-3xl border border-white/10 bg-slate-900/70 p-5" aria-label="Nuevo registro">
          <h3 className="font-display text-xl font-bold text-white">Nuevo registro</h3>
          <div className="grid grid-cols-2 gap-2">
            {([["envase", "Envases", "jugClean"], ["plastico", "Plásticos", "funda"]] as const).map(([id, label, art]) => (
              <button key={id} type="button" aria-pressed={kind === id} onClick={() => { setKind(id); setProduct((id === "envase" ? PRODUCTS : PLASTICS)[0]); }} className={`flex items-center justify-center gap-2 rounded-2xl border-2 py-2 text-base font-bold text-white cursor-pointer ${kind === id ? "border-amber-300 bg-amber-300/15" : "border-white/10 hover:border-white/30"}`}>
                <Art kind={art} className="h-11 w-11" />{label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Producto">{(kind === "envase" ? PRODUCTS : PLASTICS).map((p) => <button key={p} type="button" aria-pressed={product === p} onClick={() => setProduct(p)} className={chip(product === p)}>{p}</button>)}</div>
          {kind === "envase" && (
            <div><p className="mb-2 text-sm text-slate-300">Tamaño de cada envase</p><div className="flex flex-wrap gap-2">{SIZES.map((s) => <button key={s} type="button" aria-pressed={size === s} onClick={() => setSize(s)} className={chip(size === s)}>{s < 1 ? `${s * 1000} ml` : `${s} L`}</button>)}</div></div>
          )}
          <div>
            <label htmlFor="bit-cant" className="mb-2 block text-sm text-slate-300">{kind === "envase" ? "Cuántos envases" : "Kilos aproximados"}</label>
            <div className="flex gap-2">
              <button type="button" aria-label="Menos" className={round} onClick={() => setAmount(Math.max(1, amount - 1))}><Minus className="h-5 w-5" /></button>
              <input id="bit-cant" type="number" inputMode="numeric" min={1} max={9999} value={amount} onFocus={(e) => e.target.select()} onChange={(e) => setAmount(Math.min(9999, Math.max(1, Math.round(Number(e.target.value)) || 1)))} className="h-12 min-w-0 flex-1 rounded-xl border border-white/15 bg-slate-950 text-center font-mono text-lg font-bold text-white" />
              <button type="button" aria-label="Más" className={round} onClick={() => setAmount(Math.min(9999, amount + 1))}><Plus className="h-5 w-5" /></button>
            </div>
          </div>
          <div>
            <label htmlFor="bit-lote" className="mb-2 block text-sm text-slate-300">Lote o cultivo (opcional)</label>
            <input id="bit-lote" value={plot} maxLength={60} onChange={(e) => setPlot(e.target.value)} placeholder="Cacao, lote norte" className="h-12 w-full rounded-xl border border-white/15 bg-slate-950 px-3.5 text-base text-white placeholder-slate-500" />
          </div>
          <BigButton className="w-full" onClick={add}>Guardar en la bitácora</BigButton>
          {failed && <p role="alert" className="text-sm text-red-300">No se pudo guardar: este navegador no tiene espacio o bloquea el almacenamiento.</p>}
        </section>

        <section aria-label="Registros">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-display text-xl font-bold text-white">Registros</h3>
            {entries.length > 0 && <button type="button" onClick={exportCsv} className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3.5 py-2.5 text-sm font-bold text-white hover:bg-white/10 cursor-pointer"><Download className="h-4 w-4" /> Descargar</button>}
          </div>
          {undo && <button type="button" onClick={() => save(undo)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 py-3 text-sm font-bold text-white hover:bg-white/15 cursor-pointer"><Undo2 className="h-4 w-4" /> Deshacer: recuperar el registro borrado</button>}
          {entries.length === 0 ? (
            <div className="mt-3 rounded-3xl border border-dashed border-white/20 p-6 text-center">
              <Art kind="jugDirty" className="mx-auto h-16 w-16" /><p className="mt-2 text-base text-slate-200">Aún no hay registros. Anota el primer envase apenas lo vacíes.</p>
            </div>
          ) : (
            <ul className="mt-3 space-y-3">
              {entries.map((e) => {
                const steps: [keyof Entry, string, boolean][] = e.kind === "envase"
                  ? [["clean", "Lavado", true], ["pierced", "Perforado", e.clean], ["delivered", "Entregado", isReady(e)]]
                  : [["clean", "Limpio", true], ["delivered", "Entregado", isReady(e)]];
                return (
                  <li key={e.id} className={`rounded-2xl border p-4 ${e.delivered ? "border-emerald-400/30 bg-emerald-950/40" : "border-white/10 bg-slate-900/70"}`}>
                    <div className="flex items-start gap-3">
                      <Art kind={e.kind === "plastico" ? "funda" : e.clean ? "jugClean" : "jugDirty"} className="h-12 w-12 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold leading-snug text-white">{e.kind === "envase" ? `${e.amount} ${e.amount === 1 ? "envase" : "envases"} de ${e.product.toLowerCase()}` : `${num(e.amount)} kg de ${e.product.toLowerCase()}`}</p>
                        <p className="text-sm text-slate-300">{[e.size ? (e.size < 1 ? `${e.size * 1000} ml` : `${e.size} L`) : "", e.plot, new Date(e.date).toLocaleDateString("es-EC", { day: "numeric", month: "short" })].filter(Boolean).join(", ")}</p>
                        {washWater(e) > 0 && <button type="button" onClick={onOpenWash} className="py-1 text-sm font-semibold text-sky-300 underline underline-offset-4 cursor-pointer">Lavarlos con {num(washWater(e))} L de agua</button>}
                      </div>
                      <button type="button" aria-label={`Borrar registro de ${e.product}`} onClick={() => save(entries.filter((x) => x.id !== e.id), entries)} className="rounded-lg p-2.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"><Trash2 className="h-5 w-5" /></button>
                    </div>
                    <div className="mt-3 flex gap-2">
                      {steps.map(([field, label, enabled]) => {
                        const on = Boolean(e[field]);
                        return (
                          <button key={field} type="button" aria-pressed={on} disabled={!enabled && !on}
                            onClick={() => patch(e.id, field === "clean" && on ? { clean: false, pierced: false, delivered: false } : field === "pierced" && on ? { pierced: false, delivered: false } : { [field]: !on })}
                            className={`flex flex-1 items-center justify-center gap-1 rounded-xl border px-1 py-3 text-sm font-bold transition ${on ? "border-emerald-400 bg-emerald-500 text-slate-950 cursor-pointer" : enabled ? "border-amber-300/60 text-amber-200 hover:bg-amber-300/10 cursor-pointer" : "border-white/10 text-slate-500"}`}>
                            {on && <Check className="h-4 w-4" strokeWidth={3} />}{label}
                          </button>
                        );
                      })}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
      <p className="text-sm text-slate-400">Se guarda solo en este dispositivo. Descarga una copia si cambias de celular.</p>
    </div>
  );
}
