import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Camera, Check, Copy, Download, ExternalLink, LocateFixed, Phone, Share2, Sparkles, Trash2 } from "lucide-react";
import { AFECTACIONES, AUTORIDADES, Autoridad, CANTONES_MANABI, CERCA, Datos, PROVINCIAS, TIPOS, Tipo, VACIO, armarDenuncia, cedulaValida, comoTexto } from "./documento";
import { Foto, crearPdf, leerFoto } from "./pdf";

const STEPS = ["Qué viste", "Dónde y cuándo", "Los hechos", "Fotos", "Tus datos", "Tu denuncia"];
const MAX_FOTOS = 4;
const KEY = "eco_denuncias";

interface Guardada { id: string; fecha: string; asunto: string; canton: string; autoridad: string; tramite: string }
const loadSaved = (): Guardada[] => { try { const v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
const pad = (n: number) => String(n).padStart(2, "0");
const isoDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const input = "w-full min-h-12 rounded-xl border border-white/20 bg-slate-950 px-3.5 py-3 text-base text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none";
const primary = "inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3.5 text-base font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50 cursor-pointer disabled:cursor-default";
const secondary = "inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 px-4 py-3.5 text-base font-bold text-white transition hover:bg-white/10 disabled:opacity-50 cursor-pointer disabled:cursor-default";
const chip = (on: boolean) => `rounded-xl border px-3.5 py-2.5 text-left text-sm font-semibold transition cursor-pointer ${on ? "border-emerald-400 bg-emerald-500 text-slate-950" : "border-white/15 bg-white/5 text-white hover:bg-white/10"}`;

const Field: React.FC<{ label: string; htmlFor?: string; hint?: string; error?: string; children: React.ReactNode }> = ({ label, htmlFor, hint, error, children }) => (
  <div>
    {htmlFor ? <label htmlFor={htmlFor} className="block text-base font-semibold text-white">{label}</label> : <p className="text-base font-semibold text-white">{label}</p>}
    {hint && <p className="mt-0.5 text-sm text-slate-400">{hint}</p>}
    <div className="mt-2">{children}</div>
    {error && <p role="alert" className="mt-1.5 text-sm font-semibold text-red-300">{error}</p>}
  </div>
);

export default function Denuncia() {
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Datos>({ ...VACIO, fecha: isoDay() });
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<"gps" | "foto" | "ia" | "pdf" | null>(null);
  const [message, setMessage] = useState("");
  const [suggestion, setSuggestion] = useState("");
  const [saved, setSaved] = useState<Guardada[]>(loadSaved);
  const [copied, setCopied] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const set = (change: Partial<Datos>) => { setD((x) => ({ ...x, ...change })); setErrors({}); setMessage(""); };
  const toggle = (key: "afectaciones" | "cerca", value: string) => set({ [key]: d[key].includes(value) ? d[key].filter((x) => x !== value) : [...d[key], value] });
  const tipo = d.tipo ? TIPOS[d.tipo] : null;
  const autoridad: Autoridad = d.autoridad ?? tipo?.autoridad ?? "gad";
  const doc = useMemo(() => (step === 5 ? armarDenuncia(d, fotos.length, isoDay()) : null), [step, d, fotos.length]);

  // Deja listo el generador de PDF para que compartir funcione al primer toque
  useEffect(() => { if (step === 5) void import("jspdf"); }, [step]);
  useEffect(() => { if (step) topRef.current?.scrollIntoView({ block: "start" }); }, [step]);

  const validate = (): Record<string, string> => {
    const e: Record<string, string> = {};
    if (step === 0 && !d.tipo) e.tipo = "Elige qué problema viste.";
    if (step === 1) {
      if (!d.provincia) e.provincia = "Elige la provincia.";
      if (!d.canton.trim()) e.canton = "Escribe el cantón.";
      if (d.lugar.trim().length < 6) e.lugar = "Escribe la dirección o una referencia para que puedan llegar.";
      if (!d.fecha) e.fecha = "Indica la fecha: la ley la exige.";
      else if (d.fecha > isoDay()) e.fecha = "La fecha no puede ser futura.";
    }
    if (step === 2) {
      if (d.relato.trim().length < 40) e.relato = "Cuenta un poco más: qué viste y en qué estado está el lugar.";
      if (d.responsable === "si" && d.responsableNombre.trim().length < 3) e.responsableNombre = "Escribe a quién viste, o elige «No sé».";
    }
    if (step === 4 && !d.aMano) {
      if (d.nombres.trim().split(/\s+/).length < 2) e.nombres = "Escribe tus nombres y apellidos.";
      if (!cedulaValida(d.cedula)) e.cedula = "Revisa el número: no es una cédula válida.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.correo.trim())) e.correo = "Escribe un correo válido: ahí llegará la respuesta.";
      if (d.domicilio.trim().length < 5) e.domicilio = "Escribe tu domicilio.";
    }
    return e;
  };

  const next = () => {
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) { setTimeout(() => document.querySelector("[role=alert]")?.scrollIntoView({ block: "center" }), 50); return; }
    setMessage("");
    setStep(step + 1);
  };

  const locate = () => {
    if (!navigator.geolocation) { setMessage("Este dispositivo no permite obtener la ubicación. Escribe una referencia."); return; }
    setBusy("gps");
    navigator.geolocation.getCurrentPosition(
      (p) => { setBusy(null); set({ gps: { lat: p.coords.latitude, lng: p.coords.longitude } }); },
      () => { setBusy(null); setMessage("No se pudo obtener la ubicación. Revisa el permiso o escribe una referencia."); },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
    );
  };

  const addPhotos = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy("foto");
    setMessage("");
    let failed = 0;
    for (const f of Array.from(files).slice(0, MAX_FOTOS - fotos.length)) {
      try { const foto = await leerFoto(f); setFotos((all) => [...all, foto].slice(0, MAX_FOTOS)); } catch { failed++; }
    }
    setBusy(null);
    if (failed) setMessage("Una foto no se pudo abrir. Prueba con otra en formato JPG o PNG.");
    if (fileRef.current) fileRef.current.value = "";
  };

  const improve = async () => {
    setBusy("ia"); setMessage(""); setSuggestion("");
    try {
      const r = await fetch("/api/redactar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: d.relato }) });
      const data = await r.json().catch(() => null);
      if (r.ok && data?.text) setSuggestion(data.text);
      else setMessage(data?.error || "No se pudo corregir ahora. Puedes seguir con tu texto.");
    } catch { setMessage("Sin conexión: no se pudo corregir. Puedes seguir con tu texto."); }
    setBusy(null);
  };

  const persist = (list: Guardada[]) => { setSaved(list); try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* sin almacenamiento */ } };
  const remember = () => {
    const asunto = tipo?.nombre ?? "Denuncia";
    if (saved.some((s) => s.asunto === asunto && s.canton === d.canton.trim() && s.fecha === isoDay())) return;
    persist([{ id: `${Date.now()}`, fecha: isoDay(), asunto, canton: d.canton.trim(), autoridad: AUTORIDADES[autoridad].nombre, tramite: "" }, ...saved]);
  };

  const makeFile = async () => new File([await crearPdf(doc!, fotos)], `denuncia-ambiental-${isoDay()}.pdf`, { type: "application/pdf" });
  const download = async () => {
    setBusy("pdf"); setMessage("");
    try {
      const file = await makeFile();
      const url = URL.createObjectURL(file);
      const a = document.createElement("a");
      a.href = url; a.download = file.name; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      remember();
    } catch (e) { console.error(e); setMessage("No se pudo crear el PDF. Copia el texto mientras tanto."); }
    setBusy(null);
  };
  const share = async () => {
    setBusy("pdf"); setMessage("");
    try {
      const file = await makeFile();
      if (!navigator.canShare?.({ files: [file] })) { setMessage("Este navegador no permite compartir archivos. Descarga el PDF."); }
      else { await navigator.share({ files: [file], title: doc!.asunto }); remember(); }
    } catch (e: any) { if (e?.name !== "AbortError") setMessage("No se pudo compartir. Descarga el PDF."); }
    setBusy(null);
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(comoTexto(doc!)); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { setMessage("No se pudo copiar."); }
  };
  const restart = () => { setD({ ...VACIO, fecha: isoDay() }); setFotos([]); setSuggestion(""); setStep(0); };

  return (
    <div ref={topRef} className="mx-auto max-w-3xl scroll-mt-24 space-y-5">
      <div>
        <h2 className="font-display text-3xl font-extrabold tracking-tight text-white">Denuncia ciudadana</h2>
        <p className="mt-1 text-base text-slate-300">Responde unas preguntas y obtén un escrito formal, listo para firmar y presentar.</p>
      </div>

      {step === 0 && (
        <a href="tel:911" className="flex items-center gap-3 rounded-2xl border border-red-400/40 bg-red-950/60 p-4 text-base text-red-50 hover:bg-red-900/60">
          <Phone className="h-6 w-6 shrink-0" /><span><strong>¿Hay fuego o peligro ahora?</strong> Aléjate y llama al 911. La denuncia viene después.</span>
        </a>
      )}

      <div>
        <div className="flex justify-between text-sm"><span className="font-bold text-white">{STEPS[step]}</span><span className="text-slate-400">Paso {step + 1} de {STEPS.length}</span></div>
        <div className="mt-2 flex gap-1.5" aria-hidden="true">{STEPS.map((s, i) => <span key={s} className={`h-2 flex-1 rounded-full transition-colors ${i <= step ? "bg-emerald-400" : "bg-slate-700"}`} />)}</div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.18 }} className="space-y-6">
          {step === 0 && (
            <div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" role="radiogroup" aria-label="Tipo de problema">
                {(Object.keys(TIPOS) as Tipo[]).map((k) => (
                  <button key={k} type="button" role="radio" aria-checked={d.tipo === k} onClick={() => set({ tipo: k, autoridad: null })}
                    className={`flex flex-col items-start rounded-2xl border-2 p-3.5 text-left transition cursor-pointer ${d.tipo === k ? "border-emerald-400 bg-emerald-500/15" : "border-white/10 bg-slate-900/70 hover:border-white/30"}`}>
                    <span className="text-3xl leading-none" aria-hidden="true">{TIPOS[k].icon}</span>
                    <span className="mt-2 block text-base font-bold leading-tight text-white">{TIPOS[k].nombre}</span>
                    <span className="mt-1 block text-sm leading-snug text-slate-300">{TIPOS[k].ayuda}</span>
                  </button>
                ))}
              </div>
              {errors.tipo && <p role="alert" className="mt-2 text-sm font-semibold text-red-300">{errors.tipo}</p>}
            </div>
          )}

          {step === 1 && (
            <>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Provincia" htmlFor="dn-prov" error={errors.provincia}>
                  <select id="dn-prov" value={d.provincia} onChange={(e) => set({ provincia: e.target.value })} className={input}><option value="">Elige una</option>{PROVINCIAS.map((p) => <option key={p}>{p}</option>)}</select>
                </Field>
                <Field label="Cantón" htmlFor="dn-canton" error={errors.canton}>
                  <input id="dn-canton" list={d.provincia === "Manabí" ? "dn-cantones" : undefined} value={d.canton} maxLength={60} onChange={(e) => set({ canton: e.target.value })} className={input} />
                  <datalist id="dn-cantones">{CANTONES_MANABI.map((c) => <option key={c} value={c} />)}</datalist>
                </Field>
              </div>
              <Field label="Parroquia, barrio o comunidad (opcional)" htmlFor="dn-parr"><input id="dn-parr" value={d.parroquia} maxLength={80} onChange={(e) => set({ parroquia: e.target.value })} className={input} /></Field>
              <Field label="Dirección o referencia" htmlFor="dn-lugar" error={errors.lugar}>
                <input id="dn-lugar" value={d.lugar} maxLength={200} placeholder="Vía a La Laguna, frente a la cancha" onChange={(e) => set({ lugar: e.target.value })} className={input} />
                <button type="button" onClick={locate} disabled={busy === "gps"} className={`${secondary} mt-2.5 w-full`}>
                  {d.gps ? <Check className="h-5 w-5 text-emerald-400" /> : <LocateFixed className="h-5 w-5" />}
                  {busy === "gps" ? "Buscando ubicación…" : d.gps ? `Ubicación agregada: ${d.gps.lat.toFixed(5)}, ${d.gps.lng.toFixed(5)}` : "Agregar mi ubicación actual"}
                </button>
                {d.gps ? <button type="button" onClick={() => set({ gps: null })} className="mt-1 py-2 text-sm text-slate-300 underline underline-offset-4 cursor-pointer">Quitar ubicación</button> : <p className="mt-1.5 text-sm text-slate-400">Úsala solo si estás en el lugar del problema.</p>}
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Fecha" htmlFor="dn-fecha" error={errors.fecha}><input id="dn-fecha" type="date" max={isoDay()} value={d.fecha} onChange={(e) => set({ fecha: e.target.value })} className={`${input} [color-scheme:dark]`} /></Field>
                <Field label="Hora (opcional)" htmlFor="dn-hora"><input id="dn-hora" type="time" value={d.hora} onChange={(e) => set({ hora: e.target.value })} className={`${input} [color-scheme:dark]`} /></Field>
              </div>
              <Field label="¿Cuántas veces lo has visto?"><div className="flex flex-wrap gap-2">{([["una", "Una vez"], ["varias", "Varias veces"], ["siempre", "Casi todos los días"]] as const).map(([k, t]) => <button key={k} type="button" aria-pressed={d.frecuencia === k} onClick={() => set({ frecuencia: k })} className={chip(d.frecuencia === k)}>{t}</button>)}</div></Field>
              <Field label="¿El problema sigue hoy?"><div className="flex flex-wrap gap-2">{([[true, "Sí, sigue"], [false, "Ya no"]] as const).map(([k, t]) => <button key={t} type="button" aria-pressed={d.sigue === k} onClick={() => set({ sigue: k })} className={chip(d.sigue === k)}>{t}</button>)}</div></Field>
            </>
          )}

          {step === 2 && (
            <>
              <Field label="Cuenta lo que viste" htmlFor="dn-relato" hint="Solo hechos: qué había, cuánto y en qué estado. Sin insultos ni suposiciones." error={errors.relato}>
                <textarea id="dn-relato" rows={6} maxLength={2000} value={d.relato} onChange={(e) => { set({ relato: e.target.value }); setSuggestion(""); }} className={`${input} leading-relaxed`} placeholder="Hay un montón de fundas de basura al borde del estero. Ocupa unos diez metros y llega hasta el agua." />
                <button type="button" onClick={improve} disabled={busy === "ia" || d.relato.trim().length < 15} className={`${secondary} mt-2 w-full`}><Sparkles className="h-5 w-5 text-emerald-300" />{busy === "ia" ? "Corrigiendo…" : "Corregir redacción con IA"}</button>
                <p className="mt-1.5 text-sm text-slate-400">Se envía a Gemini solo este texto. No escribas aquí tu cédula ni tus datos.</p>
                {suggestion && (
                  <div className="mt-3 rounded-2xl border border-emerald-400/40 bg-emerald-950/60 p-4">
                    <p className="text-sm font-bold text-emerald-200">Texto corregido. Revisa que diga lo mismo:</p>
                    <p className="mt-2 text-base leading-relaxed text-white">{suggestion}</p>
                    <div className="mt-3 flex gap-2"><button type="button" onClick={() => { set({ relato: suggestion.slice(0, 2000) }); setSuggestion(""); }} className={`${primary} flex-1`}>Usar este</button><button type="button" onClick={() => setSuggestion("")} className={`${secondary} flex-1`}>Dejar el mío</button></div>
                  </div>
                )}
              </Field>
              <Field label="¿Qué se nota en el lugar?" hint="Marca solo lo que comprobaste."><div className="flex flex-wrap gap-2">{AFECTACIONES.map((a) => <button key={a} type="button" aria-pressed={d.afectaciones.includes(a)} onClick={() => toggle("afectaciones", a)} className={chip(d.afectaciones.includes(a))}>{a}</button>)}</div></Field>
              <Field label="¿Qué hay cerca?"><div className="flex flex-wrap gap-2">{CERCA.map((a) => <button key={a} type="button" aria-pressed={d.cerca.includes(a)} onClick={() => toggle("cerca", a)} className={chip(d.cerca.includes(a))}>{a}</button>)}</div></Field>
              <Field label="¿Sabes quién lo hizo?">
                <div className="flex gap-2">{([["no", "No sé"], ["si", "Sí, lo vi"]] as const).map(([k, t]) => <button key={k} type="button" aria-pressed={d.responsable === k} onClick={() => set({ responsable: k })} className={chip(d.responsable === k)}>{t}</button>)}</div>
                {d.responsable === "si" && (
                  <div className="mt-3">
                    <input aria-label="Persona, empresa o placa del vehículo" value={d.responsableNombre} maxLength={160} onChange={(e) => set({ responsableNombre: e.target.value })} placeholder="Persona, empresa o placa del vehículo" className={input} />
                    {errors.responsableNombre && <p role="alert" className="mt-1.5 text-sm font-semibold text-red-300">{errors.responsableNombre}</p>}
                    <p className="mt-1.5 text-sm text-amber-200">Escríbelo solo si lo viste. Acusar a alguien sin pruebas puede traerte problemas legales.</p>
                  </div>
                )}
              </Field>
            </>
          )}

          {step === 3 && (
            <>
              <p className="text-base leading-relaxed text-slate-200">Las fotos son tu mejor prueba. Toma una general y otra de cerca, sin ponerte en riesgo. Evita mostrar rostros de niños o de personas ajenas al hecho.</p>
              <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" aria-label="Elegir fotos" onChange={(e) => addPhotos(e.target.files)} />
              {fotos.length < MAX_FOTOS && (
                <button type="button" disabled={busy === "foto"} onClick={() => fileRef.current?.click()} className="flex w-full flex-col items-center gap-2 rounded-3xl border-2 border-dashed border-emerald-400/50 bg-emerald-950/30 py-9 text-base font-bold text-white hover:bg-emerald-950/60 cursor-pointer">
                  <Camera className="h-9 w-9 text-emerald-300" />{busy === "foto" ? "Preparando…" : fotos.length ? "Agregar otra foto" : "Agregar fotos"}<span className="text-sm font-normal text-slate-300">{fotos.length} de {MAX_FOTOS}</span>
                </button>
              )}
              <ul className="grid gap-4 sm:grid-cols-2">
                {fotos.map((f, i) => (
                  <li key={f.id} className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70">
                    <img src={f.url} alt={`Foto ${i + 1}`} className="h-44 w-full object-cover" />
                    <div className="flex gap-2 p-3"><input aria-label={`Descripción de la foto ${i + 1}`} value={f.nota} maxLength={120} placeholder="Qué se ve en la foto" onChange={(e) => setFotos(fotos.map((x) => (x.id === f.id ? { ...x, nota: e.target.value } : x)))} className={input} /><button type="button" aria-label={`Quitar foto ${i + 1}`} onClick={() => setFotos(fotos.filter((x) => x.id !== f.id))} className="rounded-xl border border-white/20 px-3.5 text-white hover:bg-white/10 cursor-pointer"><Trash2 className="h-5 w-5" /></button></div>
                  </li>
                ))}
              </ul>
              <p className="text-sm text-slate-400">Las fotos no se suben a internet: solo se agregan al PDF.</p>
            </>
          )}

          {step === 4 && (
            <>
              <p className="rounded-2xl border border-sky-400/30 bg-sky-500/10 p-4 text-base leading-relaxed text-sky-50">La ley pide identificar a quien denuncia. La app no guarda ni envía estos datos: solo se escriben en tu PDF.</p>
              <button type="button" role="checkbox" aria-checked={d.aMano} onClick={() => set({ aMano: !d.aMano })} className="flex w-full items-center gap-3 rounded-2xl border border-white/15 p-4 text-left text-base font-semibold text-white hover:bg-white/5 cursor-pointer">
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 ${d.aMano ? "border-emerald-400 bg-emerald-500 text-slate-950" : "border-white/40"}`}>{d.aMano && <Check className="h-5 w-5" strokeWidth={3} />}</span>Prefiero dejar los espacios en blanco y llenarlos a mano
              </button>
              {!d.aMano && (
                <div className="space-y-5">
                  <Field label="Nombres y apellidos" htmlFor="dn-nom" error={errors.nombres}><input id="dn-nom" autoComplete="name" maxLength={90} value={d.nombres} onChange={(e) => set({ nombres: e.target.value })} className={input} /></Field>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field label="Cédula" htmlFor="dn-ced" error={errors.cedula}><input id="dn-ced" inputMode="numeric" autoComplete="off" maxLength={10} value={d.cedula} onChange={(e) => set({ cedula: e.target.value.replace(/\D/g, "") })} className={input} /></Field>
                    <Field label="Teléfono (opcional)" htmlFor="dn-tel"><input id="dn-tel" type="tel" autoComplete="tel" maxLength={15} value={d.telefono} onChange={(e) => set({ telefono: e.target.value })} className={input} /></Field>
                  </div>
                  <Field label="Correo electrónico" htmlFor="dn-mail" error={errors.correo}><input id="dn-mail" type="email" autoComplete="email" maxLength={100} value={d.correo} onChange={(e) => set({ correo: e.target.value })} className={input} /></Field>
                  <Field label="Domicilio" htmlFor="dn-dom" error={errors.domicilio}><input id="dn-dom" autoComplete="street-address" maxLength={120} value={d.domicilio} onChange={(e) => set({ domicilio: e.target.value })} className={input} /></Field>
                </div>
              )}
              <button type="button" role="checkbox" aria-checked={d.reserva} onClick={() => set({ reserva: !d.reserva })} className="flex w-full items-center gap-3 rounded-2xl border border-white/15 p-4 text-left text-base font-semibold text-white hover:bg-white/5 cursor-pointer">
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 ${d.reserva ? "border-emerald-400 bg-emerald-500 text-slate-950" : "border-white/40"}`}>{d.reserva && <Check className="h-5 w-5" strokeWidth={3} />}</span>Pedir que mis datos se traten de forma reservada
              </button>
            </>
          )}

          {step === 5 && doc && (
            <>
              <Field label="¿A quién va dirigida?" hint="Te sugerimos una según el problema.">
                <div className="space-y-2" role="radiogroup" aria-label="Autoridad">
                  {(Object.keys(AUTORIDADES) as Autoridad[]).map((k) => (
                    <button key={k} type="button" role="radio" aria-checked={autoridad === k} onClick={() => set({ autoridad: k })} className={`w-full rounded-2xl border-2 p-3.5 text-left cursor-pointer ${autoridad === k ? "border-emerald-400 bg-emerald-500/15" : "border-white/10 hover:border-white/30"}`}>
                      <span className="block text-base font-bold text-white">{AUTORIDADES[k].nombre}{tipo?.autoridad === k && <span className="ml-2 text-sm font-semibold text-emerald-300">Sugerida</span>}</span><span className="mt-0.5 block text-sm leading-snug text-slate-300">{AUTORIDADES[k].porque}</span>
                    </button>
                  ))}
                </div>
              </Field>

              <div className="grid gap-2 sm:grid-cols-3">
                <button type="button" onClick={download} disabled={busy === "pdf"} className={primary}><Download className="h-5 w-5" />{busy === "pdf" ? "Creando…" : "Descargar PDF"}</button>
                <button type="button" onClick={share} disabled={busy === "pdf"} className={secondary}><Share2 className="h-5 w-5" />Compartir</button>
                <button type="button" onClick={copy} className={secondary}>{copied ? <Check className="h-5 w-5 text-emerald-400" /> : <Copy className="h-5 w-5" />}{copied ? "Copiado" : "Copiar texto"}</button>
              </div>

              <article className="max-h-[70vh] overflow-y-auto rounded-2xl bg-white px-5 py-7 font-serif text-[15px] leading-relaxed text-slate-900 sm:px-10" aria-label="Vista previa de la denuncia" tabIndex={0}>
                <h3 className="text-center text-lg font-bold">{doc.titulo}</h3>
                <p className="mt-4 text-right">{doc.lugarFecha}</p>
                <div className="mt-4">{doc.destinatario.map((l, i) => <p key={l} className={i < 2 ? "font-bold" : ""}>{l}</p>)}</div>
                <p className="mt-4 font-bold">Asunto: {doc.asunto}</p>
                <p className="mt-4">{doc.saludo}</p>
                {doc.secciones.map((s) => (
                  <section key={s.titulo} className="mt-4"><h4 className="font-bold">{s.titulo}</h4>{s.parrafos?.map((p, i) => <p key={i} className="mt-1 break-words">{p}</p>)}{s.lista && <ul className="mt-1 list-disc space-y-1 pl-5">{s.lista.map((x) => <li key={x}>{x}</li>)}</ul>}</section>
                ))}
                <div className="mt-6">{doc.firma.map((l, i) => <p key={i} className={l ? "break-words" : "h-10"}>{l}</p>)}</div>
              </article>

              <section className="rounded-3xl border border-white/10 bg-slate-900/70 p-5">
                <h3 className="font-display text-xl font-bold text-white">Cómo presentarla</h3>
                <ol className="mt-3 list-decimal space-y-2.5 pl-5 text-base leading-relaxed text-slate-200 marker:font-bold marker:text-emerald-300">
                  <li>Léela completa y corrige lo que no sea exacto.</li>
                  <li>Imprime dos copias, fírmalas y adjunta una copia de tu cédula.</li>
                  <li>Entrégala en la ventanilla de documentos de la institución. Pide que sellen tu copia con fecha y número de trámite.</li>
                  <li>Algunas instituciones la reciben por correo o en su web. Confirma el canal en su página oficial; pueden pedir firma electrónica o su propio formulario.</li>
                  <li>Si no responden, insiste con el número de trámite o acude a la Defensoría del Pueblo.</li>
                </ol>
                {d.provincia === "Manabí" && <a href="https://www.manabi.gob.ec/index.php/denuncia-de-contaminacion-ambiental/" target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 py-2 text-base font-semibold text-emerald-300 underline underline-offset-4">Formulario en línea de la Prefectura de Manabí <ExternalLink className="h-4 w-4" /></a>}
                <p className="mt-3 text-sm leading-relaxed text-slate-400">Este escrito es una ayuda y no reemplaza la asesoría de un abogado. Si hay un daño grave o un posible delito, acude también a la Fiscalía. Normas revisadas el 17 de diciembre de 2026.</p>
              </section>
              <button type="button" onClick={restart} className={`${secondary} w-full`}>Empezar otra denuncia</button>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      {message && <p role="status" className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-3.5 text-base text-amber-100">{message}</p>}

      <div className="flex gap-3">
        {step > 0 && <button type="button" onClick={() => { setErrors({}); setMessage(""); setStep(step - 1); }} className={secondary}><ArrowLeft className="h-5 w-5" /> Atrás</button>}
        {step < 5 && <button type="button" onClick={next} className={`${primary} flex-1`}>{step === 3 && !fotos.length ? "Seguir sin fotos" : step === 4 ? "Ver mi denuncia" : "Continuar"}</button>}
      </div>

      {step === 0 && saved.length > 0 && (
        <section aria-labelledby="dn-mis">
          <h3 id="dn-mis" className="font-display text-xl font-bold text-white">Tus denuncias</h3>
          <ul className="mt-3 space-y-2.5">
            {saved.map((s) => (
              <li key={s.id} className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
                <div className="flex items-start justify-between gap-3"><div><p className="text-base font-semibold text-white">{s.asunto}, {s.canton}</p><p className="text-sm text-slate-300">{s.autoridad}, {new Date(`${s.fecha}T12:00`).toLocaleDateString("es-EC", { day: "numeric", month: "long", year: "numeric" })}</p></div>
                  <button type="button" aria-label="Quitar de la lista" onClick={() => persist(saved.filter((x) => x.id !== s.id))} className="rounded-lg p-2.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"><Trash2 className="h-5 w-5" /></button></div>
                <input aria-label="Número de trámite" value={s.tramite} maxLength={60} placeholder="Número de trámite" onChange={(e) => persist(saved.map((x) => (x.id === s.id ? { ...x, tramite: e.target.value } : x)))} className={`${input} mt-2.5`} />
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-slate-400">Se guarda solo esta lista en tu dispositivo, sin tus datos personales ni el escrito.</p>
        </section>
      )}
    </div>
  );
}
