import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import WorkshopStage from "./game/WorkshopStage";
import { Confetti } from "./game/Effects";
import { getAudioContext } from "./game/audio";
import { Droplet, ArrowRight, CheckCircle2, VolumeX, Volume2 } from "lucide-react";

// Web Audio API Retro Sound Effects Synthesizer
const playSynthSound = (type: "rinse" | "crush" | "cap" | "success" | "wrong" | "click", muted: boolean) => {
  if (muted) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (type === "click") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(380, now);
      osc.frequency.exponentialRampToValueAtTime(750, now + 0.08);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (type === "rinse") {
      // Sloshing bubbly water sound using frequency sweeps
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(150 + Math.random() * 80, now);
      osc.frequency.linearRampToValueAtTime(400 + Math.random() * 200, now + 0.15);
      gain.gain.setValueAtTime(0.03, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === "crush") {
      // Loud plastic crunchy sound
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc1.type = "triangle";
      osc1.frequency.setValueAtTime(80, now);
      osc1.frequency.exponentialRampToValueAtTime(40, now + 0.2);
      
      osc2.type = "sawtooth";
      osc2.frequency.setValueAtTime(120, now);
      osc2.frequency.setValueAtTime(60, now + 0.1);
      
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.25);
      osc2.stop(now + 0.25);
    } else if (type === "cap") {
      // Tight wooden snap
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.setValueAtTime(150, now + 0.05);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (type === "wrong") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.linearRampToValueAtTime(100, now + 0.35);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.35);
    } else if (type === "success") {
      // Success melody
      const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.05, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.18);
      });
    }
  } catch (e) {
    console.warn("AudioContext failed:", e);
  }
};

interface StepInfo {
  title: string;
  instruction: string;
  actionType: "rinse" | "crush" | "cap" | "uncap" | "fold_lid" | "sort" | "skip";
  helpTip: string;
}

interface WorkshopItem {
  id: string;
  name: string;
  icon: string;
  category: "plastic" | "glass" | "metal";
  binColor: string;
  binIcon: string;
  binName: string;
  initialState: {
    cleanPercent: number; // 0 to 100
    isCrushed: boolean;
    isCapped: boolean;
    lidIsFolded?: boolean;
  };
  steps: StepInfo[];
}

const WORKSHOP_ITEMS: WorkshopItem[] = [
  {
    id: "pet_bottle",
    name: "Refresco Pepito (Botella plástico PET)",
    icon: "🥤",
    category: "plastic",
    binColor: "bg-blue-500",
    binIcon: "🔵",
    binName: "Tacho azul (plásticos)",
    initialState: {
      cleanPercent: 20,
      isCrushed: false,
      isCapped: true,
    },
    steps: [
      {
        title: "Paso 1: Destapar",
        instruction: "La botella tiene su tapa puesta suelta. Haz clic en la tapa para quitarla y poder enjuagarla por dentro.",
        actionType: "uncap",
        helpTip: "¡Excelente! Siempre destapamos para poder lavar el interior de los envases adecuadamente.",
      },
      {
        title: "Paso 2: Enjuagar",
        instruction: "Mantén presionado el grifo de agua limpia para remover los restos de refresco dulce y pegajoso.",
        actionType: "rinse",
        helpTip: "¡Enjuagado al 100%! El azúcar residual atrae plagas y pudre los cargamentos de reciclaje.",
      },
      {
        title: "Paso 3: Compactar",
        instruction: "¡Aplasta la botella! Haz clic repetidamente para desinflarla y reducir su volumen.",
        actionType: "crush",
        helpTip: "¡Botella aplastada! Compactar reduce un 70% el volumen para optimizar el transporte.",
      },
      {
        title: "Paso 4: Roscar Tapa",
        instruction: "Haz clic en la tapa plástica limpia para colocarla de nuevo. Así la botella aplastada no se vuelve a inflar.",
        actionType: "cap",
        helpTip: "¡Tapada y segura! Las tapas plásticas también se reciclan y evitan que la botella recupere aire.",
      },
      {
        title: "Paso 5: Clasificar",
        instruction: "Arrastra o toca el tacho azul para depositar tu botella plástica PET en su lugar.",
        actionType: "sort",
        helpTip: "¡Ecológico! Los plásticos van al azul para ser triturados y fundidos en nuevas botellas.",
      }
    ]
  },
  {
    id: "glass_beer",
    name: "Mermelada Lupita (Frasco de Vidrio)",
    icon: "🍾",
    category: "glass",
    binColor: "bg-white text-slate-900!",
    binIcon: "⚪",
    binName: "Tacho blanco (vidrio y metales)",
    initialState: {
      cleanPercent: 10,
      isCrushed: false,
      isCapped: true,
    },
    steps: [
      {
        title: "Paso 1: Quitar la tapa",
        instruction: "¡Atención! Este frasco tiene una tapa de metal. Gírala haciendo clic sobre ella para separarla.",
        actionType: "uncap",
        helpTip: "¡Separada! El vidrio y el metal se funden a temperaturas muy diferentes, por eso se separan antes de depositarlos, aunque compartan el tacho blanco.",
      },
      {
        title: "Paso 2: Enjuagar",
        instruction: "Mantén presionado el grifo de agua para lavar la mermelada acumulada al fondo.",
        actionType: "rinse",
        helpTip: "¡Brillante y limpio! El vidrio limpio se funde infinitas veces sin perder calidad ni pureza.",
      },
      {
        title: "Paso 3: Compactar (¡Peligro!)",
        instruction: "¡Cuidado! El Vidrio NO se aplasta. Haz clic para avanzar de forma segura.",
        actionType: "skip",
        helpTip: "¡Exacto! El vidrio es muy frágil. Intentar aplastarlo es peligroso porque puede romperse, causar heridas o cortar a los recicladores.",
      },
      {
        title: "Paso 4: Clasificar envases",
        instruction: "Deposita el frasco de vidrio limpio sin tapa en el tacho blanco. La tapa metálica va en el mismo tacho, pero suelta.",
        actionType: "sort",
        helpTip: "¡Fantástico! Vidrio limpio en el tacho blanco. ¡Listo para convertirse en un nuevo vaso de vidrio de forma infinita!",
      }
    ]
  },
  {
    id: "tin_can",
    name: "Manolo la Conserva (Lata metálica)",
    icon: "🥫",
    category: "metal",
    binColor: "bg-white text-slate-900!",
    binIcon: "⚪",
    binName: "Tacho blanco (vidrio y metales)",
    initialState: {
      cleanPercent: 30,
      isCrushed: false,
      isCapped: true, // stands for lid attached
      lidIsFolded: false,
    },
    steps: [
      {
        title: "Paso 1: Enjuagar",
        instruction: "Mantén presionado el grifo para quitar los restos aceitosos de salsa de atún.",
        actionType: "rinse",
        helpTip: "¡Súper limpia! Remover grasa metálica permite fundidos uniformes sin emitir humos tóxicos.",
      },
      {
        title: "Paso 2: Doblar tapa filosa",
        instruction: "La tapa de metal cortada está suelta y es filosa. Haz clic en ella para doblarla hacia adentro de forma segura. ",
        actionType: "fold_lid",
        helpTip: "¡Tapa plegada! Plegar la tapa filosa hacia adentro previene que los operarios se corten las manos al clasificarla.",
      },
      {
        title: "Paso 3: Compactar",
        instruction: "Haz clic en la lata repetidas veces para aplastar su cuerpo de aluminio/acero lateralmente.",
        actionType: "crush",
        helpTip: "¡Lata compactada! Ahora ocupa muy poco espacio y está lista para el imán separador.",
      },
      {
        title: "Paso 4: Clasificar",
        instruction: "Envía la lata compactada de forma segura al tacho blanco (vidrio y metales).",
        actionType: "sort",
        helpTip: "¡Gran trabajo! El acero y aluminio se refunden para fabricar piezas de autos, bicicletas o nuevas latas de conserva.",
      }
    ]
  }
];

const ACTION_UI: Record<StepInfo["actionType"], { hint: string; button: string }> = {
  uncap: { hint: "Toca la tapa del envase o usa el botón.", button: "Quitar la tapa" },
  rinse: { hint: "Mantén presionado el grifo, el envase o este botón.", button: "Lavar" },
  crush: { hint: "Toca el envase 5 veces para aplastarlo.", button: "¡Aplastar!" },
  cap: { hint: "Toca la tapa que está sobre el mesón.", button: "Poner la tapa" },
  fold_lid: { hint: "Dobla la tapa hacia adentro para que nadie se corte.", button: "Doblar la tapa" },
  skip: { hint: "El vidrio no se aplasta: al romperse deja astillas que cortan.", button: "Entendido, sigo con cuidado" },
  sort: { hint: "Toca el tacho para depositar el envase limpio.", button: "Depositar" },
};

const REBORN: Record<string, { icon: string; text: string }> = {
  pet_bottle: { icon: "👕", text: "El PET reciclado puede convertirse en fibra para ropa o en nuevos envases." },
  glass_beer: { icon: "🫙", text: "El vidrio limpio se funde para fabricar nuevos frascos y botellas." },
  tin_can: { icon: "🚲", text: "El metal recuperado puede volver como latas nuevas, piezas o herramientas." },
};

export default function RecyclingWorkshop({ 
  onPurityChange, 
  onRewardStars 
}: { 
  onPurityChange: (newPurity: number) => void;
  onRewardStars: (amount: number) => void;
}) {
  const [muted, setMuted] = useState<boolean>(() => {
    return localStorage.getItem("ambientalito_muted") === "true";
  });
  
  const [activeItemIndex, setActiveItemIndex] = useState<number>(0);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  
  // Running material states
  const [cleanPercent, setCleanPercent] = useState<number>(20);
  const [isCapped, setIsCapped] = useState<boolean>(true);
  const [isCrushed, setIsCrushed] = useState<boolean>(false);
  const [lidIsFolded, setLidIsFolded] = useState<boolean>(false);
  const [crushClicks, setCrushClicks] = useState<number>(0);
  
  const [isRinsing, setIsRinsing] = useState<boolean>(false);
  const [showExplanation, setShowExplanation] = useState<boolean>(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string>("");
  const [gameFinished, setGameFinished] = useState<boolean>(false);

  // Load selected item
  const selectedItem = WORKSHOP_ITEMS[activeItemIndex] || WORKSHOP_ITEMS[0];
  const stepToUse = selectedItem.steps[currentStepIndex] ? currentStepIndex : 0;
  const currentStep = selectedItem.steps[stepToUse];

  const resetTo = (item: WorkshopItem) => {
    setCleanPercent(item.initialState.cleanPercent);
    setIsCapped(item.initialState.isCapped);
    setIsCrushed(item.initialState.isCrushed);
    setLidIsFolded(item.initialState.lidIsFolded || false);
    setCrushClicks(0);
    setIsRinsing(false);
    setCurrentStepIndex(0);
    setShowExplanation(false);
    setFeedbackMsg("");
    setGameFinished(false);
  };

  // Lavado: avanza mientras se mantiene presionado
  useEffect(() => {
    if (!isRinsing) return;
    let tick = 0;
    const interval = setInterval(() => {
      if (tick++ % 2 === 0) playSynthSound("rinse", muted);
      setCleanPercent((prev) => Math.min(100, prev + 4));
    }, 100);
    return () => clearInterval(interval);
  }, [isRinsing, muted]);

  const completeStep = () => {
    setFeedbackMsg(currentStep.helpTip);
    setShowExplanation(true);
  };

  useEffect(() => {
    if (cleanPercent < 100 || !isRinsing) return;
    setIsRinsing(false);
    playSynthSound("success", muted);
    completeStep();
  }, [cleanPercent, isRinsing]);

  const setRinse = (active: boolean) => {
    if (active && (currentStep.actionType !== "rinse" || showExplanation)) return;
    setIsRinsing(active);
  };

  const handleNextStep = () => {
    playSynthSound("click", muted);
    setShowExplanation(false);
    setFeedbackMsg("");

    if (currentStepIndex < selectedItem.steps.length - 1) {
      setCurrentStepIndex((prev) => prev + 1);
    } else {
      // Finished recycling this item!
      setGameFinished(true);
      playSynthSound("success", muted);
      
      // Award Stars
      onRewardStars(25);
      
      // Boost Pond Purity!
      onPurityChange(15);
    }
  };

  // Ejecuta la acción del paso actual; sirve para la escena y para los botones
  const performAction = () => {
    if (showExplanation || gameFinished) return;
    switch (currentStep.actionType) {
      case "uncap":
        setIsCapped(false);
        playSynthSound("cap", muted);
        completeStep();
        break;
      case "cap":
        setIsCapped(true);
        playSynthSound("cap", muted);
        completeStep();
        break;
      case "fold_lid":
        setLidIsFolded(true);
        playSynthSound("cap", muted);
        completeStep();
        break;
      case "crush":
        playSynthSound("crush", muted);
        if (crushClicks < 4) {
          setCrushClicks(crushClicks + 1);
        } else {
          setIsCrushed(true);
          playSynthSound("success", muted);
          completeStep();
        }
        break;
      case "skip":
      case "sort":
        playSynthSound("success", muted);
        completeStep();
        break;
    }
  };

  const resetItem = () => {
    playSynthSound("click", muted);
    resetTo(selectedItem);
  };

  // Cambiar de envase
  const handleItemSelect = (index: number) => {
    playSynthSound("click", muted);
    setActiveItemIndex(index);
    resetTo(WORKSHOP_ITEMS[index]);
  };

  return (
    <div className="bg-amber-50 text-slate-950 border-4 border-slate-900 rounded-[32px] p-5 space-y-6 shadow-[6px_6px_0px_rgba(15,23,42,1)] relative overflow-hidden">
      <div className="absolute inset-0 bg-[#e67e22]/5 bg-[size:8px_8px] pointer-events-none z-0" />

      {/* TOP INSTRUCTION BAR */}
      <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b-2 border-dashed border-slate-900">
        <div>
          <span className="text-[9px] font-black text-rose-800 bg-rose-100 border-2 border-slate-900 px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow-[1.5px_1.5px_0px_rgba(15,23,42,1)] inline-block mb-1">
            🔧 TALLER DE ECO-PREPARACIÓN
          </span>
          <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest font-sans leading-tight">
            ¿Cómo debemos reciclar correctamente?
          </h3>
          <p className="text-[10px] font-bold text-slate-600">
            Aprende a lavar, compactar, tapar y clasificar restos para proteger la laguna de Ambientalito. 🐸✨
          </p>
        </div>

        {/* Local Volume Toggle */}
        <button
          onClick={() => {
            const nextMute = !muted;
            setMuted(nextMute);
            localStorage.setItem("ambientalito_muted", nextMute.toString());
            playSynthSound("click", nextMute);
          }}
          type="button"
          className="w-8 h-8 rounded-xl bg-white border-2 border-slate-900 flex items-center justify-center hover:bg-slate-50 shadow-[1.5px_1.5px_0px_rgba(15,23,42,1)] active:translate-x-0.5 active:translate-y-0.5 self-end md:self-auto"
        >
          {muted ? <VolumeX className="w-3.5 h-3.5 text-red-500" /> : <Volume2 className="w-3.5 h-3.5 text-slate-700" />}
        </button>
      </div>

      {/* CHOOSE MATERIAL SHELF */}
      <div className="relative z-10 space-y-2">
        <span className="text-[8px] font-black text-slate-400 block uppercase tracking-wider">
          Selecciona un residuo sucio para preparar en la mesa de laboratorio:
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {WORKSHOP_ITEMS.map((item, idx) => {
            const isSelected = idx === activeItemIndex;
            return (
              <button
                key={item.id}
                onClick={() => handleItemSelect(idx)}
                type="button"
                className={`flex items-center gap-2 p-3 border-4 rounded-2xl text-left transition-all ${
                  isSelected 
                    ? "bg-yellow-400 border-slate-800 shadow-[3px_3px_0px_rgba(15,23,42,1)] scale-[1.02]" 
                    : "bg-white hover:bg-slate-50 border-slate-900 shadow-[1.5px_1.5px_0px_rgba(15,23,42,1)]"
                }`}
              >
                <span className="text-2xl bg-slate-100 rounded-xl px-1.5 py-1 border-2 border-slate-900 shadow-[1px_1px_0px_rgba(0,0,0,1)] select-none">
                  {item.icon}
                </span>
                <div className="min-w-0">
                  <h4 className="text-[11px] font-black text-slate-900 truncate leading-tight">
                    {item.name}
                  </h4>
                  <span className="text-[8px] font-semibold text-slate-500">
                    Clase: {item.category === "plastic" ? "Plástico" : item.category === "glass" ? "Vidrio" : "Metal"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* THE WORKBENCH LABORATORY */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        
        {/* ESCENA ILUSTRADA */}
        <div id="workbench-visual-stage" className="lg:col-span-5 bg-emerald-50 border-4 border-slate-900 rounded-[28px] relative shadow-[4px_4px_0px_rgba(15,23,42,1)] overflow-hidden self-start w-full max-w-md mx-auto">
          <WorkshopStage
            itemId={selectedItem.id}
            action={currentStep.actionType}
            clean={cleanPercent}
            capped={isCapped}
            crushed={isCrushed}
            crushClicks={crushClicks}
            folded={lidIsFolded}
            rinsing={isRinsing}
            stepDone={showExplanation || gameFinished}
            onAction={performAction}
            onRinse={setRinse}
          />
          {/* Avance y limpieza */}
          <div className="absolute top-2.5 inset-x-3 flex items-center justify-between gap-3 pointer-events-none">
            <div className="flex gap-1.5" aria-label={`Paso ${stepToUse + 1} de ${selectedItem.steps.length}`}>
              {selectedItem.steps.map((_, i) => (
                <motion.span
                  key={i}
                  className="h-2.5 rounded-full border-2 border-slate-900"
                  initial={false}
                  animate={{ width: i === stepToUse ? 26 : 10, backgroundColor: i < stepToUse || (i === stepToUse && showExplanation) || gameFinished ? "#22c55e" : i === stepToUse ? "#fbbf24" : "#ffffff" }}
                />
              ))}
            </div>
            <div className="flex items-center gap-1.5 bg-white/90 border-2 border-slate-900 rounded-full pl-2 pr-2.5 py-1">
              <Droplet className="w-3.5 h-3.5 text-sky-500 fill-sky-400" />
              <div className="w-16 h-2 bg-slate-200 rounded-full overflow-hidden">
                <motion.div className="h-full bg-gradient-to-r from-sky-400 to-emerald-400 rounded-full" initial={false} animate={{ width: `${cleanPercent}%` }} transition={{ duration: 0.2 }} />
              </div>
              <span className="text-[10px] font-black text-slate-800 tabular-nums">{cleanPercent}%</span>
            </div>
          </div>

          {/* Celebración final */}
          {gameFinished && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 bg-gradient-to-b from-emerald-500 to-teal-700 flex flex-col items-center justify-center p-5 text-center z-30 overflow-hidden"
            >
              <motion.div
                aria-hidden="true"
                className="absolute left-1/2 top-[34%] w-[680px] h-[680px] -ml-[340px] -mt-[340px] opacity-25"
                style={{ background: "repeating-conic-gradient(#fef08a 0deg 12deg, transparent 12deg 24deg)", borderRadius: "50%" }}
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 40, ease: "linear" }}
              />
              <Confetti count={44} spread={200} />
              <div className="relative flex items-center justify-center gap-3 mb-3 text-5xl">
                <motion.span initial={{ scale: 0, rotate: -120 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 170, damping: 11 }}>{selectedItem.icon}</motion.span>
                <motion.span className="text-3xl text-white font-black" initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.35 }}>➜</motion.span>
                <motion.span className="text-6xl" initial={{ scale: 0 }} animate={{ scale: [0, 1.4, 1] }} transition={{ delay: 0.6, duration: 0.55 }}>{REBORN[selectedItem.id].icon}</motion.span>
              </div>
              <h4 className="relative text-lg font-black text-white leading-tight">¡Listo para reciclar!</h4>
              <p className="relative text-xs font-semibold text-emerald-50 max-w-[230px] leading-relaxed mt-1">
                {REBORN[selectedItem.id].text}
              </p>
              <div className="relative flex gap-2 my-3">
                {["⭐ +25 estrellas", "🌊 +15 % pureza"].map((t, i) => (
                  <motion.span key={t} initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.85 + i * 0.15, type: "spring", stiffness: 260, damping: 14 }} className="text-[11px] font-black text-slate-900 bg-yellow-300 border-2 border-slate-900 px-3 py-1.5 rounded-full shadow-[2px_2px_0px_rgba(15,23,42,1)]">
                    {t}
                  </motion.span>
                ))}
              </div>
              <div className="relative flex gap-2 w-full max-w-xs">
                <button
                  onClick={resetItem}
                  type="button"
                  className="flex-1 py-2.5 px-2.5 bg-slate-800 text-white rounded-xl border-2 border-slate-900 text-[11px] font-bold uppercase hover:bg-slate-650 cursor-pointer shadow-[1.5px_1.5px_0px_rgba(0,0,0,1)] active:translate-x-0.5 active:translate-y-0.5 leading-none"
                >
                  Nuevo Intento
                </button>
                <button
                  onClick={() => handleItemSelect((activeItemIndex + 1) % WORKSHOP_ITEMS.length)}
                  type="button"
                  className="flex-1 py-2.5 px-2.5 bg-yellow-400 text-slate-900 rounded-xl border-2 border-slate-900 text-[11px] font-black uppercase hover:bg-yellow-350 cursor-pointer shadow-[1.5px_1.5px_0px_rgba(0,0,0,1)] active:translate-x-0.5 active:translate-y-0.5 leading-none"
                >
                  Siguiente envase
                </button>
              </div>
            </motion.div>
          )}
        </div>

        {/* CONTROLS AREA - 7 COLS */}
        <div className="lg:col-span-7 flex flex-col justify-between py-2 space-y-4">
          
          {/* STEP HEADER */}
          <div className="bg-white border-4 border-slate-900 rounded-2xl p-4 shadow-[3px_3px_0px_rgba(15,23,42,1)] space-y-1">
            <div className="flex justify-between items-center">
              <span className="text-[8px] font-black uppercase tracking-widest text-[#e67e22]">
                PASO {stepToUse + 1} DE {selectedItem.steps.length}
              </span>
              <span className="text-xs font-black text-slate-900 uppercase">
                {currentStep.title}
              </span>
            </div>
            <h4 className="text-xs font-extrabold text-slate-900 leading-snug">
              {currentStep.instruction}
            </h4>
          </div>

          {/* INTERACTIVE CONTROLS CENTER PANEL */}
          <div className="bg-amber-100/50 border-4 border-slate-900 rounded-3xl p-5 min-h-[160px] flex flex-col items-center justify-center relative shadow-[3px_3px_0px_rgba(15,23,42,1)] overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(#d3c1a3_15%,transparent_15%)] bg-[size:10px_10px] opacity-10 pointer-events-none" />

            {showExplanation ? (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full text-center space-y-4 relative z-10"
              >
                <div className="bg-emerald-500 border-2 border-slate-900 p-2.5 rounded-2xl inline-flex items-center gap-2 shadow-[2px_2px_0px_rgba(0,0,0,1)] text-white select-none">
                  <CheckCircle2 className="w-5 h-5" />
                  <span className="text-[10px] font-black uppercase tracking-wider">¡PASO COMPLETADO CON ÉXITO!</span>
                </div>

                <div className="bg-white border-2 border-slate-900 p-3 rounded-xl text-left shadow-[2px_2px_0px_rgba(15,23,42,1)]">
                  <p className="text-[10.5px] font-medium text-slate-800 leading-relaxed">
                    💡 <strong>Consejo:</strong> {feedbackMsg}
                  </p>
                </div>

                <button
                  onClick={handleNextStep}
                  type="button"
                  className="w-full py-2.5 bg-[#e67e22] text-white border-4 border-slate-900 rounded-xl text-xs font-black uppercase tracking-wider hover:bg-[#d35400] transition-colors shadow-[3px_3px_0px_rgba(15,23,42,1)] active:translate-x-0.5 active:translate-y-0.5 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <span>Siguiente paso</span>
                  <ArrowRight className="w-4 h-4 stroke-[3]" />
                </button>
              </motion.div>
            ) : (
              <div className="w-full flex flex-col items-center gap-3 relative z-10 text-center">
                <p className="text-xs font-bold text-slate-700 leading-snug">{ACTION_UI[currentStep.actionType].hint}</p>

                {currentStep.actionType === "crush" && (
                  <div className="flex gap-1.5" aria-label={`${crushClicks} de 5 golpes`}>
                    {[0, 1, 2, 3, 4].map((i) => (
                      <motion.span key={i} className="w-7 h-3 rounded-full border-2 border-slate-900" initial={false} animate={{ backgroundColor: i < crushClicks ? "#f97316" : "#ffffff", scale: i === crushClicks - 1 ? [1, 1.35, 1] : 1 }} />
                    ))}
                  </div>
                )}

                {currentStep.actionType === "rinse" ? (
                  <motion.button
                    onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setRinse(true); }}
                    onPointerUp={() => setRinse(false)}
                    onPointerCancel={() => setRinse(false)}
                    onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") setRinse(true); }}
                    onKeyUp={() => setRinse(false)}
                    onContextMenu={(e) => e.preventDefault()}
                    style={{ touchAction: "none", WebkitTouchCallout: "none" } as React.CSSProperties}
                    animate={{ scale: isRinsing ? 0.93 : 1 }}
                    type="button"
                    className="relative w-28 h-28 rounded-full bg-gradient-to-b from-sky-300 to-sky-500 border-4 border-slate-900 flex flex-col items-center justify-center shadow-[4px_4px_0px_rgba(15,23,42,1)] select-none cursor-pointer overflow-hidden"
                  >
                    <motion.span className="absolute inset-x-0 bottom-0 bg-sky-700/50" initial={false} animate={{ height: `${cleanPercent}%` }} transition={{ duration: 0.2 }} />
                    <Droplet className="relative w-9 h-9 text-white fill-white" />
                    <span className="relative text-xs font-black text-slate-950 mt-1">{isRinsing ? "Lavando…" : "Mantén aquí"}</span>
                  </motion.button>
                ) : (
                  <motion.button
                    whileTap={{ scale: 0.92 }}
                    onClick={performAction}
                    type="button"
                    className={`py-3.5 px-7 border-4 border-slate-900 rounded-2xl text-sm font-black cursor-pointer shadow-[3px_3px_0px_rgba(15,23,42,1)] ${currentStep.actionType === "sort" ? selectedItem.binColor + (selectedItem.category === "plastic" ? " text-white" : "") : "bg-yellow-400 text-slate-900"}`}
                  >
                    {currentStep.actionType === "sort" ? `Depositar en el ${selectedItem.binName.toLowerCase()}` : ACTION_UI[currentStep.actionType].button}
                  </motion.button>
                )}
              </div>
            )}
          </div>

          {/* DYNAMIC HELP CARD INFORMATION */}
          <div className="bg-white border-4 border-slate-900 rounded-2xl p-4 flex gap-3 shadow-[1.5px_1.5px_0px_rgba(15,23,42,1)]">
            <span className="text-2xl select-none mt-0.5">🌟</span>
            <div>
              <strong className="text-slate-950 text-[10px] uppercase font-black tracking-wide block mb-0.5">La Regla de Oro</strong>
              <p className="text-[10px] text-slate-700 leading-snug">
                Un envase con restos de comida puede ensuciar el papel y los demás materiales del tacho. Enjuágalo con poca agua y reduce su volumen siempre que sea seguro.
              </p>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
