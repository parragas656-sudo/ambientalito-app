import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Flame, Leaf, MapPin, Plus, Trash2 } from "lucide-react";
import { ScanHistoryItem } from "../types";
import { RecyclingCategory, computeImpact } from "../../shared/residuos";
import { MAINLAND, MAP_SIZE, NEIGHBORS, PROVINCES, REGION_BORDERS, locate, type Province, type Region } from "../lib/ecuador";

interface EcuadorMapProps {
  history: ScanHistoryItem[];
  onClearHistory: () => void;
}

const REGIONS: { id: Region; color: string }[] = [
  { id: "Costa", color: "#2a9d8f" },
  { id: "Sierra", color: "#b0834a" },
  { id: "Oriente", color: "#4a8a4f" },
  { id: "Galápagos", color: "#4a90c2" },
];
const COLOR = Object.fromEntries(REGIONS.map((r) => [r.id, r.color])) as Record<Region, string>;
const REGION_LABELS: { id: Region; x: number; y: number }[] = [{ id: "Costa", x: 158, y: 215 }, { id: "Sierra", x: 250, y: 345 }, { id: "Oriente", x: 415, y: 270 }];
/** Ajustes de los nombres que no entran bien en el centro de su provincia; "|" separa líneas */
const LABELS: Record<string, { text?: string; x?: number; y?: number; size?: number }> = {
  "Bolívar": { y: 283, size: 10 }, "Carchi": { x: 318, y: 78 }, "Cañar": { x: 246, y: 367, size: 11 }, "Chimborazo": { x: 267, y: 311, size: 10 },
  "Cotopaxi": { y: 226 }, "El Oro": { x: 170 }, "Esmeraldas": { x: 214 }, "Galápagos": { x: 74, y: 24 }, "Guayas": { x: 148, y: 305 },
  "Imbabura": { x: 284, y: 112, size: 11 }, "Los Ríos": { x: 188, y: 262, size: 11 }, "Manabí": { x: 155, y: 205 }, "Morona Santiago": { text: "Morona|Santiago", x: 335, y: 360 },
  "Napo": { x: 335, y: 200 }, "Pichincha": { x: 280, y: 152 }, "Santa Elena": { text: "Santa|Elena", x: 104, y: 320, size: 11 },
  "Santo Domingo": { text: "Santo|Domingo", x: 228, y: 163, size: 10 }, "Tungurahua": { x: 284, y: 259, size: 10 }, "Zamora Chinchipe": { text: "Zamora|Chinchipe", x: 260, y: 498, size: 11 },
};
const kg = (grams: number) => (grams >= 1000 ? `${(grams / 1000).toLocaleString("es-EC", { maximumFractionDigits: 2 })} kg` : `${Math.round(grams)} g`);

const WASTE_TEMPLATES: { name: string; cat: RecyclingCategory; weight: number }[] = [
  { name: "Botella plástica PET", cat: "plastic", weight: 35 },
  { name: "Lata de refresco de aluminio", cat: "metal", weight: 15 },
  { name: "Restos de fruta", cat: "organic", weight: 150 },
  { name: "Caja de cartón", cat: "paper", weight: 220 },
  { name: "Envase de vidrio", cat: "glass", weight: 300 }
];

export default function EcuadorMap({ history, onClearHistory }: EcuadorMapProps) {
  // Puntos de práctica: viven solo aquí, no se guardan ni se mezclan con los registros reales
  const [simulated, setSimulated] = useState<ScanHistoryItem[]>([]);
  const isSimulating = simulated.length > 0;
  const source = isSimulating ? simulated : history;
  const [mapMode, setMapMode] = useState<"heatmap" | "pins">("heatmap");
  const [selectedPin, setSelectedPin] = useState<ScanHistoryItem | null>(null);
  const [selectedProvince, setSelectedProvince] = useState<string | null>(null);
  const [regionFilter, setRegionFilter] = useState<Region | "all">("all");

  const handleSimulateInProvince = (prov: Province) => {
    const template = WASTE_TEMPLATES[Math.floor(Math.random() * WASTE_TEMPLATES.length)];
    // Pequeño desvío para que los puntos no queden uno encima de otro
    const spread = prov.region === "Galápagos" ? 0.06 : 0.22;
    let lat = prov.lat, lng = prov.lng;
    for (let i = 0; i < 12; i++) {
      const la = prov.lat + (Math.random() - 0.5) * 2 * spread, ln = prov.lng + (Math.random() - 0.5) * 2 * spread;
      if (locate(la, ln)?.province.name === prov.name) { lat = la; lng = ln; break; }
    }
    const item: ScanHistoryItem = {
      id: `sim-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      imageUrl: "manual",
      detected: true,
      classifications: [{
        material: template.name.toUpperCase().replace(/ /g, "_"),
        spanishMaterialName: template.name,
        confidence: 0,
        recyclable: true,
        degradationTime: "Ejemplo",
        instructions: ["Acondicionar y reciclar de forma usual."],
        benefits: "Ejemplo para practicar.",
        recyclingCategory: template.cat,
        summaryText: `Ejemplo simulado en ${prov.name}. No es un registro real.`,
        weightGrams: template.weight,
        ...computeImpact(template.cat, template.weight),
      }],
      location: { lat, lng },
    };
    setSelectedPin(null);
    setSelectedProvince(prov.name);
    setRegionFilter("all");
    setSimulated((prev) => [item, ...prev]);
  };

  // Registros con ubicación, puestos en su provincia. Los de fuera del país se cuentan aparte
  const { validScanLocations, outside } = useMemo(() => {
    const withPlace = source.filter((i) => i.detected && i.location && i.classifications?.[0]);
    const inEcuador = withPlace.flatMap((item) => {
      const place = locate(item.location!.lat, item.location!.lng);
      return place ? [{
        ...item, ...place,
        weight: item.classifications.reduce((sum, c) => sum + (c.weightGrams ?? 0), 0),
        co2: item.classifications.reduce((sum, c) => sum + (c.co2OffsetGrams ?? 0), 0),
      }] : [];
    });
    return { validScanLocations: inEcuador, outside: withPlace.length - inEcuador.length };
  }, [source]);

  const totals = useMemo(() => ({
    totalWeight: validScanLocations.reduce((s, l) => s + l.weight, 0),
    totalCo2: validScanLocations.reduce((s, l) => s + l.co2, 0),
  }), [validScanLocations]);

  const visible = regionFilter === "all" ? validScanLocations : validScanLocations.filter((l) => l.province.region === regionFilter);
  const province = PROVINCES.find((p) => p.name === selectedProvince);
  const inProvince = validScanLocations.filter((l) => l.province.name === selectedProvince);
  const pinPlace = selectedPin && validScanLocations.find((l) => l.id === selectedPin.id);
  const dim = (r: Region) => regionFilter !== "all" && regionFilter !== r;
  const choose = (item: ScanHistoryItem, name: string) => { setSelectedPin(item); setSelectedProvince(name); };

  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-5 text-white shadow-2xl md:p-6">
      <div className="mb-5 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h2 className="text-3xl font-extrabold text-white">Mapa de tus residuos</h2>
          <p className="mt-1 max-w-xl text-base leading-relaxed text-slate-300">
            Aquí ves los residuos que registraste en este dispositivo con la ubicación activada. No incluye datos de otras personas.
          </p>
        </div>
        <div className="flex self-start rounded-xl border border-white/10 bg-slate-900 p-1 md:self-center">
          {([["heatmap", "Mapa de calor", Flame], ["pins", "Marcadores", MapPin]] as const).map(([id, label, Icon]) => (
            <button key={id} type="button" aria-pressed={mapMode === id} onClick={() => setMapMode(id)}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-2 text-sm font-bold min-[380px]:px-3 transition cursor-pointer ${mapMode === id ? "bg-emerald-600 text-white shadow-md" : "text-slate-300 hover:text-white"}`}>
              <Icon className="h-4 w-4" aria-hidden="true" /> {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-white/10 bg-slate-950/60 p-3 sm:p-4 lg:col-span-7">
          {/* Regiones: filtran y a la vez son la leyenda de colores */}
          <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por región">
            {[{ id: "all" as const, color: "" }, ...REGIONS].map((r) => (
              <button key={r.id} type="button" aria-pressed={regionFilter === r.id} onClick={() => { setRegionFilter(r.id); setSelectedPin(null); setSelectedProvince(null); }}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-sm font-semibold transition cursor-pointer ${regionFilter === r.id ? "border-white/40 bg-white/15 text-white" : "border-white/10 text-slate-300 hover:text-white"}`}>
                {r.color && <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: r.color }} aria-hidden="true" />}
                {r.id === "all" ? "Todo" : r.id}
              </button>
            ))}
          </div>

          <svg viewBox={`0 0 ${MAP_SIZE} ${MAP_SIZE}`} className="block w-full select-none rounded-2xl" role="img" aria-label={`Mapa del Ecuador con sus 24 provincias y ${validScanLocations.length} registros`}>
            <defs>
              <radialGradient id="heat-grad">
                <stop offset="0%" stopColor="#ef1d1d" stopOpacity=".95" /><stop offset="30%" stopColor="#f97316" stopOpacity=".8" />
                <stop offset="62%" stopColor="#fde047" stopOpacity=".5" /><stop offset="100%" stopColor="#fde047" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="sea-grad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#0c2f4a" /><stop offset="1" stopColor="#0a1f35" /></linearGradient>
            </defs>
            <rect width={MAP_SIZE} height={MAP_SIZE} fill="url(#sea-grad)" onClick={() => { setSelectedPin(null); setSelectedProvince(null); }} />
            {NEIGHBORS.map((d) => <path key={d.slice(0, 20)} d={d} fill="#1a2434" stroke="#3b4a60" strokeWidth="1" className="pointer-events-none" />)}
            {/* Aguas cercanas a la costa */}
            <path d={MAINLAND} fill="none" stroke="#38bdf8" strokeOpacity=".12" strokeWidth="16" strokeLinejoin="round" className="pointer-events-none" />
            <path d={MAINLAND} fill="none" stroke="#38bdf8" strokeOpacity=".14" strokeWidth="8" strokeLinejoin="round" className="pointer-events-none" />
            <rect x="6" y="6" width="136" height="138" rx="10" fill="#0a2740" stroke="#7dd3fc" strokeOpacity=".45" className="pointer-events-none" />

            {PROVINCES.map((p) => (
              <path key={p.name} d={p.d} fill={COLOR[p.region]} fillOpacity={dim(p.region) ? 0.22 : 1} stroke="#f1f5f9" strokeOpacity={p.region === "Galápagos" ? 0.9 : 0.5} strokeWidth=".8" strokeLinejoin="round"
                onClick={() => { setSelectedPin(null); setSelectedProvince(p.name === selectedProvince ? null : p.name); }}
                className="cursor-pointer transition-[fill-opacity,filter] duration-200 hover:brightness-125"><title>{p.name}</title></path>
            ))}
            <g fill="none" stroke="#f8fafc" strokeLinejoin="round" className="pointer-events-none">
              {REGION_BORDERS.map((d) => <path key={d.slice(0, 20)} d={d} strokeWidth="1.5" strokeOpacity=".85" />)}
              <path d={MAINLAND} strokeWidth="2" />
              {province && <path d={province.d} stroke="#fde047" strokeWidth="3" />}
            </g>

            {mapMode === "heatmap" && visible.map((l) => (
              <circle key={`h-${l.id}`} cx={l.x} cy={l.y} r={Math.min(52, 26 + l.weight / 12)} fill="url(#heat-grad)" className="pointer-events-none" />
            ))}

            {/* Rótulos: en pantallas chicas van las regiones; en grandes, cada provincia */}
            <g className="pointer-events-none" textAnchor="middle" fill="#fff" stroke="#0b1b2b" strokeLinejoin="round" style={{ paintOrder: "stroke" }}>
              <g fill="#93c5dd" stroke="none" fontWeight="600">
                <text x="54" y="412" className="text-[23px] sm:text-[15px]">Océano</text><text x="54" y="436" className="text-[23px] sm:text-[15px]">Pacífico</text>
              </g>
              <g fill="#94a3b8" stroke="none" fontWeight="600" className="text-[23px] sm:text-[15px]"><text x="500" y="62">Colombia</text><text x="440" y="480">Perú</text></g>
              <text x="74" y="27" fontWeight="700" strokeWidth="3" className="text-[21px] sm:text-[14px]">Galápagos</text>
              <g className="sm:hidden" fontSize="25" fontWeight="700" strokeWidth="5">{REGION_LABELS.map((r) => <text key={r.id} x={r.x} y={r.y} opacity={dim(r.id) ? 0.3 : 1}>{r.id}</text>)}</g>
              <g className="hidden sm:block" fontWeight="600" strokeWidth="2.6">
                {PROVINCES.filter((p) => p.region !== "Galápagos").map((p) => {
                  const l = LABELS[p.name] ?? {}, lines = (l.text ?? p.name).split("|"), size = l.size ?? 12;
                  return <text key={p.name} fontSize={size} opacity={dim(p.region) ? 0.3 : 1}>{lines.map((t, i) => <tspan key={t} x={l.x ?? p.x} y={(l.y ?? p.y) + i * size * 1.1}>{t}</tspan>)}</text>;
                })}
              </g>
            </g>

            {visible.map((l) => {
              const active = selectedPin?.id === l.id;
              return (
                <g key={l.id} role="button" tabIndex={0} aria-label={`${l.classifications[0].spanishMaterialName}, ${l.province.name}`} className="cursor-pointer" onClick={() => choose(l, l.province.name)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(l, l.province.name); } }}>
                  <circle cx={l.x} cy={l.y} r="18" fill="transparent" />
                  {mapMode === "heatmap"
                    ? <circle cx={l.x} cy={l.y} r={active ? 8 : 5} fill={active ? "#fde047" : "#fff"} stroke="#7f1d1d" strokeWidth="2" />
                    : <path transform={`translate(${l.x} ${l.y}) scale(${active ? 1.35 : 1})`} d="M0 0C-3-7-11-12-11-20A11 11 0 0 1 11-20C11-12 3-7 0 0ZM0-24.500A4.500 4.500 0 1 0 0-15.500A4.500 4.500 0 1 0 0-24.500Z" fillRule="evenodd" fill={active ? "#fde047" : "#fb7185"} stroke="#3f0d18" strokeWidth="1.500" strokeLinejoin="round" />}
                </g>
              );
            })}
          </svg>

          {mapMode === "heatmap" && visible.length > 0 && (
            <div className="mt-3 flex items-center gap-2 text-sm text-slate-300"><span>Menos</span><span className="h-2.5 w-32 rounded-full" style={{ background: "linear-gradient(90deg,#fde04755,#fde047,#f97316,#ef1d1d)" }} aria-hidden="true" /><span>Más residuos</span></div>
          )}
          <div role="status" className="mt-3 min-h-14 rounded-2xl border border-white/10 bg-slate-900/70 px-4 py-3">
            {province ? (
              <>
                <p className="text-lg font-bold leading-tight text-white">{province.name} <span className="text-sm font-normal text-slate-300">{province.region !== province.name && province.region}</span></p>
                <p className="mt-0.5 text-sm text-slate-300">
                  {pinPlace ? `${pinPlace.classifications[0].spanishMaterialName}, ${kg(pinPlace.weight)}` : inProvince.length ? `${inProvince.length} ${inProvince.length === 1 ? "registro" : "registros"}, ${kg(inProvince.reduce((s, l) => s + l.weight, 0))}` : "Sin registros en esta provincia"}
                </p>
              </>
            ) : validScanLocations.length === 0 ? (
              <p className="text-sm leading-relaxed text-slate-300"><strong className="text-white">Aún no hay registros con ubicación.</strong> Escanea un residuo con el GPS activado o usa el modo de práctica.</p>
            ) : <p className="text-sm leading-relaxed text-slate-300">Toca una provincia o un punto para ver sus datos.</p>}
            {outside > 0 && <p className="mt-1 text-sm text-amber-200">{outside === 1 ? "1 registro está" : `${outside} registros están`} fuera del Ecuador y no se {outside === 1 ? "muestra" : "muestran"}.</p>}
          </div>
          <p className="mt-2 text-xs text-slate-400">Límites: Natural Earth. Mapa general, sin valor de deslinde. Galápagos va a otra escala.</p>
        </div>

        {/* Right Column: Simulated triggers & Province stats summaries (5 columns) */}
        <div className="lg:col-span-5 flex flex-col gap-6 pointer-events-auto">
          
          {/* A. Dynamic Info Card showing selected Item attributes or national totals */}
          <div className="bg-slate-900/60 border border-white/5 p-4.5 rounded-3xl relative overflow-hidden flex-1 flex flex-col justify-between shadow-md">
            
            <AnimatePresence mode="wait">
              {selectedPin ? (
                <motion.div
                  key="selected"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4 flex-1 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs tabular-nums font-bold text-orange-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                        Detalle del registro
                      </span>
                      <button 
                        onClick={() => setSelectedPin(null)}
                        className="text-xs text-slate-400 hover:text-white cursor-pointer hover:underline"
                      >
                        Desmarcar
                      </button>
                    </div>

                    <h4 className="text-base font-bold text-white">
                      {selectedPin.classifications[0].spanishMaterialName}
                    </h4>

                    <p className="text-sm text-slate-300 leading-relaxed">
                      {selectedPin.classifications[0].summaryText}
                    </p>

                    <div className="grid grid-cols-2 gap-2 pt-2.5">
                      <div className="bg-white/5 border border-white/5 rounded-xl p-2 flex flex-col">
                        <span className="text-xs text-slate-400 tabular-nums">Fecha</span>
                        <span className="text-xs text-stone-200 mt-0.5 truncate font-semibold">
                          {new Date(selectedPin.timestamp).toLocaleString("es-EC", { dateStyle: "short", timeStyle: "short" })}
                        </span>
                      </div>
                      <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-2 flex flex-col">
                        <span className="text-xs text-emerald-400 tabular-nums">CO₂ evitado</span>
                        <span className="text-xs text-emerald-300 mt-0.5 font-bold tabular-nums">
                          {Math.round(selectedPin.classifications.reduce((sum, c) => sum + (c.co2OffsetGrams ?? 0), 0))} g
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-emerald-950/20 border border-emerald-900/30 p-2.5 rounded-2xl flex items-start gap-2.5">
                    <span className="text-lg">🐸</span>
                    <p className="text-xs text-emerald-300 italic leading-relaxed">
                      {isSimulating ? "Este es un ejemplo para practicar con el mapa." : "¡Bien hecho! Separar este residuo ayuda a que pueda aprovecharse."}
                    </p>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="totals"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="space-y-4 flex-1 flex flex-col justify-between min-h-[220px]"
                >
                  <div className="space-y-2">
                    <h3 className="text-xl font-bold text-white">
                      {isSimulating ? "Datos de ejemplo" : "Resumen de tus registros"}
                    </h3>
                    
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {isSimulating ? "Estos puntos son ejemplos. No se guardan ni suman a tus estadísticas." : "Toca un marcador del mapa para ver su ficha. Solo se cuentan los registros con ubicación."}
                    </p>

                    <div className="grid grid-cols-2 gap-3 pt-3">
                      <div className="bg-white/5 border border-white/5 rounded-2xl p-3 flex flex-col justify-between">
                        <span className="text-xs tabular-nums text-slate-400">Registros</span>
                        <span className="text-xl font-bold text-white tabular-nums mt-1">{validScanLocations.length}</span>
                      </div>
                      <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-3 flex flex-col justify-between">
                        <span className="text-xs tabular-nums text-emerald-400 font-semibold">CO₂ evitado</span>
                        <span className="text-xl font-bold text-emerald-300 tabular-nums mt-1">
                          {Math.round(totals.totalCo2)} g
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-950 p-3 rounded-2xl border border-white/5 flex items-center justify-between">
                    <div>
                      <span className="text-xs text-slate-400 tabular-nums block">Sólidos recuperados</span>
                      <span className="text-sm font-bold text-emerald-400 tabular-nums mt-0.5">
                        {kg(totals.totalWeight)} de residuos
                      </span>
                    </div>
                    <Leaf className="w-5 h-5 text-emerald-500 animate-pulse" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* B. Simular scans triggers list */}
          <div className="bg-slate-900/60 border border-white/5 p-4 rounded-3xl space-y-3 shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-lg font-bold text-white">
                Modo de práctica
              </span>
              {isSimulating ? (
                <button
                  onClick={() => { setSimulated([]); setSelectedPin(null); }}
                  className="text-xs font-bold text-emerald-300 hover:underline cursor-pointer"
                >
                  Volver a mis registros
                </button>
              ) : history.length > 0 && (
                <button
                  onClick={() => { if (window.confirm("¿Borrar todo tu historial de este dispositivo? No se puede deshacer.")) onClearHistory(); }}
                  className="text-xs font-bold text-rose-400 hover:underline cursor-pointer transition flex items-center gap-1"
                >
                  <Trash2 className="w-2.5 h-2.5" /> Borrar historial
                </button>
              )}
            </div>
            
            <p className="text-sm text-slate-300 leading-relaxed">
              Toca una provincia para agregar un punto de ejemplo y ver cómo cambia el mapa. No se guarda ni se mezcla con tus registros.
            </p>

            {/* Quick trigger layout list */}
            <div className="grid grid-cols-2 md:grid-cols-2 gap-2 max-h-[220px] overflow-y-auto p-1 border border-white/5 rounded-xl bg-slate-950/40 custom-scrollbar select-none">
              {PROVINCES.map((prov) => (
                <button
                  key={prov.name}
                  onClick={() => handleSimulateInProvince(prov)}
                  className="bg-slate-900 hover:bg-emerald-950/40 border border-white/5 hover:border-emerald-500/30 text-slate-300 hover:text-emerald-300 py-2.5 px-2 min-[380px]:px-3 rounded-xl text-sm font-semibold text-left transition-all truncate flex items-center justify-between cursor-pointer group"
                >
                  <span className="truncate group-hover:translate-x-0.5 transition-transform">{prov.name}</span>
                  <Plus className="w-3 h-3 text-slate-400 group-hover:text-emerald-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
