import React, { useState } from "react";
import { Star, Volume2, VolumeX } from "lucide-react";
import AmbientalitoGame from "../AmbientalitoGame";
import { Art, ArtKind } from "./Art";
import DroneGame from "./DroneGame";
import AcopioGame from "./AcopioGame";
import CompostGame from "./CompostGame";
import CycleGame from "./CycleGame";
import { isMuted, loadBest, setMuted } from "./sfx";

/** Carreras con juegos propios. Las demás usan los juegos del estanque. */
export type GameCareer = "agronomia" | "agroecologia";

interface GameInfo { id: string; name: string; text: string; art: ArtKind; view: React.ComponentType }

export const CAREER_GAMES: Record<GameCareer, GameInfo[]> = {
  agronomia: [
    { id: "dron", name: "Dron recolector", text: "Limpia el cultivo antes de la lluvia", art: "drone", view: DroneGame },
    { id: "acopio", name: "Inspector de acopio", text: "Decide qué se recibe y qué no", art: "jugClean", view: AcopioGame },
  ],
  agroecologia: [
    { id: "compost", name: "Compostera viva", text: "Cuida la mezcla, el agua y el aire", art: "pile", view: CompostGame },
    { id: "ciclo", name: "Cierra el ciclo", text: "Une cada residuo con su destino", art: "worms", view: CycleGame },
  ],
};

const COMMON = { id: "estanque", name: "Reciclables", text: "El estanque y el Taller Eco", art: "binBlue" as ArtKind };

export default function Juegos({ career, initial }: { career: GameCareer; initial?: string }) {
  const games = CAREER_GAMES[career];
  const [active, setActive] = useState(initial ?? games[0].id);
  const [muted, setMutedState] = useState(isMuted);
  const Game = games.find((g) => g.id === active)?.view;

  return (
    <div className="space-y-5">
      <div className="mx-auto flex max-w-4xl items-center justify-between">
        <h2 className="font-display text-3xl font-extrabold tracking-tight text-white">Tus juegos</h2>
        {Game && (
          <button type="button" aria-label={muted ? "Activar sonido" : "Silenciar"} onClick={() => { setMuted(!muted); setMutedState(!muted); }} className="rounded-xl border border-white/15 p-3 text-white hover:bg-white/10 cursor-pointer">
            {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
        )}
      </div>
      <div className="mx-auto grid max-w-4xl grid-cols-3 gap-2 sm:gap-3" role="tablist" aria-label="Elegir juego">
        {[...games, COMMON].map((g) => {
          const on = active === g.id;
          const best = g.id === COMMON.id ? 0 : loadBest(g.id);
          return (
            <button key={g.id} type="button" role="tab" aria-selected={on} onClick={() => setActive(g.id)}
              className={`flex flex-col items-center gap-1 rounded-2xl border-2 p-2.5 text-center transition cursor-pointer sm:flex-row sm:gap-3 sm:p-3 sm:text-left ${on ? "border-amber-300 bg-amber-300/15" : "border-white/10 bg-slate-900/70 hover:border-white/30"}`}>
              <Art kind={g.art} className="h-11 w-11 shrink-0 sm:h-14 sm:w-14" />
              <span>
                <span className="block text-sm font-bold leading-tight text-white">{g.name}</span>
                <span className="mt-0.5 hidden text-sm leading-snug text-slate-300 sm:block">{g.text}</span>
                {best > 0 && <span className="mt-1 flex justify-center gap-0.5 sm:justify-start" role="img" aria-label={`Mejor marca: ${best} estrellas`}>{[1, 2, 3].map((n) => <Star key={n} className={`h-3.5 w-3.5 ${n <= best ? "fill-amber-300 text-amber-400" : "text-slate-600"}`} />)}</span>}
              </span>
            </button>
          );
        })}
      </div>
      {Game ? <Game key={active} /> : <AmbientalitoGame />}
    </div>
  );
}
