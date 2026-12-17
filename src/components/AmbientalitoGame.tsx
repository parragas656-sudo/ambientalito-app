import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence, MotionConfig, useMotionValue, useSpring, useTransform, useVelocity } from "motion/react";
import Frog, { FrogState } from "./game/Frog";
import Pond from "./game/Pond";
import BinArt, { BinMood, BIN_PALETTES } from "./game/BinArt";
import { Confetti, DragGhost, Flight, FLIGHT_MS, FlyingItem } from "./game/Effects";
import { getAudioContext } from "./game/audio";
import { 
  Sparkles, 
  RotateCcw, 
  Star, 
  Trophy, 
  ChevronRight, 
  HelpCircle,
  Lightbulb,
  Award,
  Volume2,
  VolumeX,
  Flame,
  Trash2,
  Check,
  Zap,
  Info
} from "lucide-react";
import RecyclingWorkshop from "./RecyclingWorkshop";

interface GameItem {
  id: string;
  name: string;
  category: BinType;
  icon: string;
  hint: string;
  funFact: string;
  difficulty: "Fácil" | "Medio" | "Experto";
  degradation: string;
}

// Tachos según la NTE INEN 2841: el vidrio y los metales comparten el tacho blanco
type BinType = "plastic" | "glass_metal" | "paper" | "organic";

const BIN_ICONS: Record<BinType, string> = { plastic: "🥤", glass_metal: "🍾", paper: "📦", organic: "🍌" };

const RECYCLABLE_ITEMS: GameItem[] = [
  // Plásticos (Contenedor Azul)
  {
    id: "p1",
    name: "Botella de Agua PET",
    category: "plastic",
    icon: "🥤",
    hint: "Es el plástico reciclado más famoso. ¡Busca el triángulo con el número 1!",
    funFact: "¡Con solo 80 botellas de plástico recicladas se puede confeccionar un abrigo polar ecológico!",
    difficulty: "Fácil",
    degradation: "450 años"
  },
  {
    id: "p2",
    name: "Envase de Champú rígido",
    category: "plastic",
    icon: "🧴",
    hint: "Es muy resistente, catalogado como HDPE #2. ¡Suele transformarse en palas y toboganes!",
    funFact: "Se recicla para fabricar tuberías largas, macetas super resistentes y nuevos envases seguros.",
    difficulty: "Medio",
    degradation: "500 años"
  },
  {
    id: "p3",
    name: "Taparosca Plástica",
    category: "plastic",
    icon: "🟡",
    hint: "Son pequeñas pero abundantes. ¡Mantenlas limpias para hacer filamentos de impresión 3D!",
    funFact: "Las tapitas plásticas se donan en fundaciones para cofinanciar tratamientos de salud infantil.",
    difficulty: "Fácil",
    degradation: "300 años"
  },
  {
    id: "p4",
    name: "Vaso Plástico de Cumpleaños",
    category: "plastic",
    icon: "🥛",
    hint: "Hecho de Polipropileno. Debe estar libre de gaseosa o restos.",
    funFact: "Se muele y se funde para crear escobas, cajas de herramientas y hieleras ecológicas.",
    difficulty: "Experto",
    degradation: "400 años"
  },

  // Vidrio (tacho blanco)
  {
    id: "g1",
    name: "Botella de Vidrio de Gaseosa",
    category: "glass_metal",
    icon: "🍾",
    hint: "El rey del reciclaje interminable. ¡Se puede transformar infinitamente sin perder pureza!",
    funFact: "¡Reciclar una botella ahorra suficiente electricidad para prender una bombilla clásica por 4 horas!",
    difficulty: "Fácil",
    degradation: "4,000 años"
  },
  {
    id: "g2",
    name: "Frasco de Vidrio de Mermelada",
    category: "glass_metal",
    icon: "🫙",
    hint: "Quítale la tapa metálica y dale una enjuagada ligera. Las etiquetas se disuelven solas.",
    funFact: "El vidrio reciclado triturado se llama calcín; se derrite más rápido y reduce drásticamente el uso de gas.",
    difficulty: "Fácil",
    degradation: "4,000 años"
  },
  {
    id: "g3",
    name: "Botella de Vidrio de Jugo",
    category: "glass_metal",
    icon: "🧉",
    hint: "Enjuágala y quítale la tapa. Las copas y vasos no van aquí: se funden a otra temperatura.",
    funFact: "La arena de sílice virgen se conserva gracias a las miles de copas y botellas que devolvemos al ciclo.",
    difficulty: "Medio",
    degradation: "4,000 años"
  },

  // Metales (tacho blanco)
  {
    id: "m1",
    name: "Lata de Refresco (Aluminio)",
    category: "glass_metal",
    icon: "🥫",
    hint: "Súper ligera y reciclable muchas veces. ¡A aplastarla bien!",
    funFact: "¡Reciclar aluminio gasta un 95% MENOS de energía que extraer la roca de bauxita de la mina!",
    difficulty: "Fácil",
    degradation: "80 años"
  },
  {
    id: "m2",
    name: "Lata de Atún o Conservas",
    category: "glass_metal",
    icon: "🐟",
    hint: "Hecha de hojalata y acero protector. Un imán potente la separará solita en la planta.",
    funFact: "Las latas de atún recicladas vuelven a la vida en forma de vigas de puentes u otras latas.",
    difficulty: "Medio",
    degradation: "100 años"
  },
  {
    id: "m3",
    name: "Lata de Aerosol vacía",
    category: "glass_metal",
    icon: "💨",
    hint: "Asegúrate de gastar todo su contenido antes. ¡No intentes romperla bajo ningún motivo!",
    funFact: "El acero se funde en hornos gigantescos purificando todos los compuestos de manera ecológica.",
    difficulty: "Experto",
    degradation: "100 años"
  },

  // Papel y Cartón (Contenedor Gris)
  {
    id: "pa1",
    name: "Caja de Cartón de Envíos",
    category: "paper",
    icon: "📦",
    hint: "Desármala y aplástala por completo. ¡Ocupará menos espacio en el camión de recogida!",
    funFact: "Por cada tonelada de cartón salvada, evitamos cortar 17 árboles maduros y ahorramos 50,000L de agua.",
    difficulty: "Fácil",
    degradation: "2 meses"
  },
  {
    id: "pa2",
    name: "Periódico o Diario Viejo",
    category: "paper",
    icon: "📰",
    hint: "Las fibras de celulosa del papel de diario pueden renacer hasta 7 veces en papel nuevo.",
    funFact: "Fabricar con papel reciclado gasta menos energía que partir de madera virgen.",
    difficulty: "Fácil",
    degradation: "6 semanas"
  },
  {
    id: "pa3",
    name: "Cuaderno viejo (sin espiral)",
    category: "paper",
    icon: "📓",
    hint: "Quítale la parte de alambre o espiral de plástico antes de arrojar sus hojas.",
    funFact: "El papel blanco de oficina renace habitualmente convertido en servilletas suaves o papel higiénico.",
    difficulty: "Medio",
    degradation: "6 meses"
  },
  {
    id: "pa4",
    name: "Envase de Cartón Tetra Pak",
    category: "plastic",
    icon: "🧃",
    hint: "¡Cuidado! Tiene capas de cartón, plástico y aluminio: es un envase multicapa y va con los plásticos.",
    funFact: "¡Con el residuo prensado de Tetra Pak se fabrican láminas para techos escolares súper resistentes al sol!",
    difficulty: "Experto",
    degradation: "30 años"
  },

  // Orgánicos (tacho verde)
  {
    id: "o1",
    name: "Cáscara de Plátano",
    category: "organic",
    icon: "🍌",
    hint: "Viene de una planta y puede volver al suelo como abono.",
    funFact: "Con aire y humedad, las cáscaras se convierten en compost rico en nutrientes.",
    difficulty: "Fácil",
    degradation: "3 a 5 semanas"
  },
  {
    id: "o2",
    name: "Restos de Verdura",
    category: "organic",
    icon: "🥬",
    hint: "Sin fundas ni etiquetas, son el ingrediente perfecto de una compostera.",
    funFact: "En un botadero sin oxígeno, los restos orgánicos generan metano. En la compostera, mucho menos.",
    difficulty: "Fácil",
    degradation: "2 a 4 semanas"
  },
  {
    id: "o3",
    name: "Cáscara de Huevo",
    category: "organic",
    icon: "🥚",
    hint: "Es de origen biológico. ¡Tritúrala para que se integre más rápido!",
    funFact: "Aporta calcio al compost.",
    difficulty: "Medio",
    degradation: "Varios meses"
  },
  {
    id: "o4",
    name: "Mazorca de Maíz",
    category: "organic",
    icon: "🌽",
    hint: "Es un resto de cosecha: salió del suelo y puede volver a él.",
    funFact: "Los restos de cosecha sanos sirven como compost o como cobertura que protege el suelo.",
    difficulty: "Medio",
    degradation: "Varios meses"
  },
  {
    id: "o5",
    name: "Hojas y Ramas de Poda",
    category: "organic",
    icon: "🌿",
    hint: "Son material seco, ideal para equilibrar los restos húmedos de cocina.",
    funFact: "Quemar los restos de poda contamina el aire. Picados, mejoran el suelo.",
    difficulty: "Fácil",
    degradation: "Varios meses"
  }
];

const BINS_CONFIG: { type: BinType; name: string; label: string; badge: string; bodyColor: string; lidColor: string; accentColor: string; textColor: string; borderHighlight: string }[] = [
  {
    type: "plastic",
    name: "Tacho Azul",
    label: "Plásticos",
    badge: "🥤 Botellas/Envases",
    bodyColor: "bg-blue-600",
    lidColor: "bg-blue-800",
    accentColor: "bg-blue-500",
    textColor: "text-blue-100",
    borderHighlight: "border-blue-400 shadow-blue-500/50"
  },
  {
    type: "glass_metal",
    name: "Tacho Blanco",
    label: "Vidrio y metal",
    badge: "🍾 Botellas 🥫 Latas",
    bodyColor: "bg-white",
    lidColor: "bg-slate-200",
    accentColor: "bg-slate-100",
    textColor: "text-slate-900",
    borderHighlight: "border-slate-300 shadow-slate-300/50"
  },
  {
    type: "paper",
    name: "Tacho Gris",
    label: "Papel y cartón",
    badge: "📦 Cajas/Revistas",
    bodyColor: "bg-slate-500",
    lidColor: "bg-slate-750",
    accentColor: "bg-slate-400",
    textColor: "text-slate-100",
    borderHighlight: "border-slate-350 shadow-slate-500/50"
  },
  {
    type: "organic",
    name: "Tacho Verde",
    label: "Orgánicos",
    badge: "🍌 Restos de comida",
    bodyColor: "bg-green-600",
    lidColor: "bg-green-800",
    accentColor: "bg-green-500",
    textColor: "text-green-100",
    borderHighlight: "border-green-400 shadow-green-500/50"
  }
];

// Sound Synthesizer using Web Audio API (Nostalgic POU Sounds!)
const playPouSound = (type: "eat" | "correct" | "incorrect" | "click" | "drag_over", isMuted: boolean) => {
  if (isMuted) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (type === "eat") {
      const now = ctx.currentTime;
      for (let i = 0; i < 3; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(300 + Math.random() * 200, now + i * 0.12);
        osc.frequency.exponentialRampToValueAtTime(120, now + i * 0.12 + 0.08);
        gain.gain.setValueAtTime(0.08, now + i * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.12 + 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.12);
        osc.stop(now + i * 0.12 + 0.09);
      }
    } else if (type === "correct") {
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.50]; // retro C5 -> E5 -> G5 -> C6
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.06, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.005, now + idx * 0.08 + 0.15);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.2);
      });
    } else if (type === "incorrect") {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(110, now + 0.4);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.5);
    } else if (type === "click") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(350, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } else if (type === "drag_over") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(450, ctx.currentTime);
      gain.gain.setValueAtTime(0.03, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    }
  } catch (e) {
    console.warn("AudioContext not loaded or muted:", e);
  }
};

export default function AmbientalitoGame() {
  const [score, setScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [stars, setStars] = useState<number>(0);
  const [currentItemIndex, setCurrentItemIndex] = useState<number>(0);
  const [shuffledItems, setShuffledItems] = useState<GameItem[]>([]);
  const [muted, setMuted] = useState<boolean>(false);
  
  const [environmentPurity, setEnvironmentPurity] = useState<number>(() => {
    const saved = localStorage.getItem("ambientalito_pond_purity");
    return saved ? parseInt(saved, 10) : 10;
  });

  const [currentState, setCurrentState] = useState<FrogState>("normal");
  const [draggedOverMascot, setDraggedOverMascot] = useState<boolean>(false);
  const [draggedOverBin, setDraggedOverBin] = useState<string | null>(null);
  const [showTutorial, setShowTutorial] = useState<boolean>(() => localStorage.getItem("ambientalito_tutorial_visto") !== "si");
  const [activeTab, setActiveGameTab] = useState<"game" | "workshop" | "knowledge">("game");

  const handleWorkshopStars = (amount: number) => {
    setStars(prev => {
      const next = prev + amount;
      localStorage.setItem("ambientalito_total_stars", next.toString());
      return next;
    });
  };

  const handleWorkshopPurity = (amount: number) => {
    setEnvironmentPurity(prev => {
      const next = Math.min(100, prev + amount);
      localStorage.setItem("ambientalito_pond_purity", next.toString());
      return next;
    });
  };

  const [answersCount, setAnswersCount] = useState<{ total: number; correct: number }>({ total: 0, correct: 0 });

  // Cada acierto lanza un confeti nuevo
  const [burst, setBurst] = useState(0);
  const [feedback, setFeedback] = useState<{
    show: boolean;
    isCorrect: boolean;
    message: string;
    item?: GameItem;
  } | null>(null);

  // Mirada de la ranita: sigue el puntero sin volver a dibujar todo el juego
  const containerRef = useRef<HTMLDivElement>(null);
  const gazeTargetX = useMotionValue(0);
  const gazeTargetY = useMotionValue(0);
  const gazeX = useSpring(gazeTargetX, { stiffness: 180, damping: 18 });
  const gazeY = useSpring(gazeTargetY, { stiffness: 180, damping: 18 });

  // Arrastre del residuo
  const cardIconRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);
  const ghostX = useSpring(dragX, { stiffness: 700, damping: 38 });
  const ghostY = useSpring(dragY, { stiffness: 700, damping: 38 });
  const tilt = useTransform(useVelocity(ghostX), [-1800, 0, 1800], [-32, 0, 32], { clamp: true });

  // Vuelo del residuo hacia el tacho y reacción de cada tacho
  const [flight, setFlight] = useState<Flight | null>(null);
  const [binMood, setBinMood] = useState<{ type: string; mood: BinMood } | null>(null);
  const busy = flight !== null || !!feedback?.show;
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    localStorage.setItem("ambientalito_pond_purity", environmentPurity.toString());
  }, [environmentPurity]);

  useEffect(() => {
    shuffleNewGame();
    const savedHighScore = localStorage.getItem("ambientalito_high_score");
    const savedStars = localStorage.getItem("ambientalito_total_stars");
    if (savedHighScore) setHighScore(parseInt(savedHighScore, 10));
    if (savedStars) setStars(parseInt(savedStars, 10));

    const lookAt = (e: PointerEvent) => {
      const mouth = document.getElementById("frog-mouth")?.getBoundingClientRect();
      if (!mouth) return;
      const dx = e.clientX - (mouth.left + mouth.width / 2);
      const dy = e.clientY - (mouth.top - 40);
      const dist = Math.hypot(dx, dy) || 1;
      const reach = Math.min(1, dist / 120) * 6.5;
      gazeTargetX.set((dx / dist) * reach);
      gazeTargetY.set((dy / dist) * reach);
    };
    window.addEventListener("pointermove", lookAt);
    return () => window.removeEventListener("pointermove", lookAt);
  }, []);

  const shuffleNewGame = () => {
    const shuffled = [...RECYCLABLE_ITEMS].sort(() => Math.random() - 0.5);
    setShuffledItems(shuffled);
    setCurrentItemIndex(0);
    setStreak(0);
    setScore(0);
    setEnvironmentPurity(10);
    setCurrentState("normal");
    setFeedback(null);
    setFlight(null);
    setBinMood(null);
    timers.current.forEach(clearTimeout);
  };

  const centerOf = (el: Element | null | undefined) => {
    const r = el?.getBoundingClientRect();
    return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  };

  // El residuo vuela hasta el tacho (o la boca de la ranita) y después se muestra el resultado
  const handleClassification = (selectedCategory: string, options: { from?: { x: number; y: number }; toFrog?: boolean } = {}) => {
    if (busy || !currentItem) return;
    const item = currentItem;
    const isCorrect = item.category === selectedCategory;
    const bin = document.getElementById(`bin-${selectedCategory}`);
    const target = options.toFrog ? document.getElementById("frog-mouth") : bin?.querySelector("svg");
    const to = centerOf(target);
    if (!options.toFrog) to.y -= 18; // la boca del tacho está en la parte de arriba

    setFlight({ id: Date.now(), icon: item.icon, from: options.from ?? centerOf(cardIconRef.current), to, correct: isCorrect });
    if (!options.toFrog) setBinMood({ type: selectedCategory, mood: "open" });
    setCurrentState("hungry");

    later(() => {
      setAnswersCount(prev => ({ total: prev.total + 1, correct: prev.correct + (isCorrect ? 1 : 0) }));
      if (!options.toFrog) setBinMood({ type: selectedCategory, mood: isCorrect ? "gulp" : "reject" });
      if (isCorrect) {
        setFlight(null);
        setCurrentState("eating");
        playPouSound("eat", muted);
        setEnvironmentPurity(prev => Math.min(100, prev + 15));
      } else {
        playPouSound("incorrect", muted);
        setCurrentState("sad_error");
        setStreak(0);
        setEnvironmentPurity(prev => Math.max(0, prev - 15));
      }
    }, FLIGHT_MS);

    later(() => {
      setFlight(null);
      setBinMood(null);
      if (isCorrect) {
        playPouSound("correct", muted);
        setBurst(prev => prev + 1);
        setCurrentState(streak >= 2 ? "excited" : "love");
        const newScore = score + 1;
        setScore(newScore);
        if (newScore > highScore) {
          setHighScore(newScore);
          localStorage.setItem("ambientalito_high_score", newScore.toString());
        }
        setStreak(streak + 1);
        setStars(stars + 1);
        localStorage.setItem("ambientalito_total_stars", (stars + 1).toString());
        const successPhrases = [
          `¡YUM! ${item.name}: ¡al tacho correcto! 🐸`,
          "¡CHOMP! ¡Muy bien separado! 🌱💚",
          "¡ÑAM! ¡Así se recicla! ⭐"
        ];
        setFeedback({ show: true, isCorrect: true, message: successPhrases[Math.floor(Math.random() * successPhrases.length)], item });
      } else {
        const correctBin = BINS_CONFIG.find((b) => b.type === item.category)!;
        setFeedback({ show: true, isCorrect: false, message: `Casi. ${item.name} va en el ${correctBin.name} (${correctBin.label}).`, item });
      }
    }, FLIGHT_MS + 680);
  };

  const nextQuestion = () => {
    setFeedback(null);
    setCurrentState("normal");
    setDraggedOverMascot(false);
    
    if (currentItemIndex + 1 >= shuffledItems.length) {
      const reshuffled = [...RECYCLABLE_ITEMS].sort(() => Math.random() - 0.5);
      setShuffledItems(reshuffled);
      setCurrentItemIndex(0);
    } else {
      setCurrentItemIndex(prev => prev + 1);
    }
  };

  const currentItem = shuffledItems[currentItemIndex];

  // Helper function to check collision with both bins and the frog drop zone
  const checkCollision = (clientX: number, clientY: number) => {
    // Check bins
    for (const bin of BINS_CONFIG) {
      const el = document.getElementById(`bin-${bin.type}`);
      if (el) {
        const rect = el.getBoundingClientRect();
        if (
          clientX >= rect.left &&
          clientX <= rect.right &&
          clientY >= rect.top &&
          clientY <= rect.bottom
        ) {
          return { type: "bin", value: bin.type };
        }
      }
    }
    
    // Check mascot
    const mascotEl = document.getElementById("pou-mascot-dropzone");
    if (mascotEl) {
      const rect = mascotEl.getBoundingClientRect();
      if (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      ) {
        return { type: "mascot", value: "pou" };
      }
    }
    
    return null;
  };

  // Pointer based universal touch & mouse drag systems
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (busy || !currentItem) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragX.jump(e.clientX);
    dragY.jump(e.clientY - 24);
    ghostX.jump(e.clientX);
    ghostY.jump(e.clientY - 24);
    setIsDragging(true);
    setCurrentState("hungry");
    playPouSound("click", muted);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    dragX.set(e.clientX);
    dragY.set(e.clientY - 24);
    const collision = checkCollision(e.clientX, e.clientY);
    setDraggedOverBin(collision?.type === "bin" ? collision.value : null);
    setDraggedOverMascot(collision?.type === "mascot");
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>, dropped: boolean) => {
    if (!isDragging) return;
    setIsDragging(false);
    setDraggedOverBin(null);
    setDraggedOverMascot(false);
    setCurrentState("normal");
    const collision = dropped ? checkCollision(e.clientX, e.clientY) : null;
    if (!collision) return;
    const from = { x: e.clientX, y: e.clientY - 24 };
    if (collision.type === "bin") handleClassification(collision.value, { from });
    else if (currentItem) handleClassification(currentItem.category, { from, toFrog: true });
  };

  const pondMessage = environmentPurity < 33
    ? { text: "El estanque está contaminado. ¡Ayúdame a limpiarlo!", color: "text-red-700" }
    : environmentPurity < 66
      ? { text: "¡El estanque se recupera! Sigue así.", color: "text-amber-800" }
      : { text: "¡Agua cristalina y llena de vida! ✨", color: "text-emerald-700" };

  return (
    <MotionConfig reducedMotion="user">
    <div className="space-y-6 max-w-4xl mx-auto px-2" id="ambientalito-game-module">
      
      {/* 🏡 TOY PLAYROOM TOP NAVBAR */}
      <div className="bg-yellow-400 text-slate-950 border-4 border-slate-900 rounded-3xl p-4 md:p-5 flex flex-col md:flex-row items-center justify-between gap-4 shadow-[6px_6px_0px_rgba(15,23,42,1)] relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(#ffffff_15%,transparent_15%)] bg-[size:14px_14px] opacity-10 pointer-events-none" />

        <div className="flex items-center gap-3 z-10">
          <div className="relative w-14 h-14 rounded-2xl bg-white border-4 border-slate-900 flex items-center justify-center text-4xl shadow-[3px_3px_0px_rgba(15,23,42,1)] overflow-hidden shrink-0">
            <motion.span className="inline-block" animate={{ y: [0, -5, 0], rotate: [-5, 5, -5] }} transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}>🐸</motion.span>
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-900 uppercase tracking-widest font-sans flex items-center gap-1.5 leading-tight">
              El estanque de Ambientalito
            </h3>
            <p className="text-xs font-bold text-slate-900 leading-tight">
              ¡Clasifica y alimenta con residuos reciclables limpios! ♻️✨
            </p>
          </div>
        </div>

        {/* CUTE TOP COUNTERS */}
        <div className="flex flex-wrap justify-center items-center gap-2 z-10 w-full md:w-auto">
          {/* Flame streak */}
          <div className="bg-white border-4 border-slate-900 rounded-xl px-2.5 py-1 flex items-center gap-1 shadow-[2px_2px_0px_rgba(15,23,42,1)]">
            <Flame className={`w-4 h-4 text-orange-500 ${streak > 0 ? "animate-bounce" : ""}`} />
            <div>
              <span className="block text-[7px] font-black text-slate-500 uppercase leading-none">Racha</span>
              <span className="text-xs font-black text-slate-900 font-mono leading-none">{streak}</span>
            </div>
          </div>

          {/* Stars Collected */}
          <motion.div 
            key={stars}
            animate={{ scale: [1, 1.2, 1], rotate: [0, 10, 0] }}
            className="bg-yellow-50 border-4 border-slate-900 rounded-xl px-2.5 py-1 flex items-center gap-1 shadow-[2px_2px_0px_rgba(15,23,42,1)] text-slate-900"
          >
            <Star className="w-4 h-4 fill-yellow-400 text-yellow-600 animate-pulse" />
            <div>
              <span className="block text-[7px] font-black text-slate-500 uppercase leading-none">Estrellas</span>
              <span className="text-xs font-black font-mono leading-none">{stars}</span>
            </div>
          </motion.div>

          {/* High score crown */}
          <div className="bg-pink-100 border-4 border-slate-900 rounded-xl px-2.5 py-1 flex items-center gap-1 shadow-[2px_2px_0px_rgba(15,23,42,1)]">
            <Trophy className="w-4 h-4 text-pink-500" />
            <div>
              <span className="block text-[7px] font-black text-slate-500 uppercase leading-none">Máximo</span>
              <span className="text-xs font-black text-pink-700 font-mono leading-none">{highScore}</span>
            </div>
          </div>

          {/* Sound Toggle */}
          <button
            onClick={() => {
              setMuted(!muted);
              playPouSound("click", !muted);
            }}
            type="button"
            className="w-9 h-9 rounded-xl bg-white border-4 border-slate-900 flex items-center justify-center hover:bg-slate-100 shadow-[2px_2px_0px_rgba(15,23,42,1)] active:translate-x-0.5 active:translate-y-0.5"
          >
            {muted ? <VolumeX className="w-4 h-4 text-red-500" /> : <Volume2 className="w-4 h-4 text-slate-700" />}
          </button>
        </div>
      </div>

      {/* TABS SELECTION */}
      <div className="flex bg-slate-900/40 p-1.5 rounded-2xl border-4 border-slate-900 max-w-md mx-auto shadow-[3px_3px_0px_rgba(15,23,42,1)] gap-1">
        <button
          onClick={() => {
            playPouSound("click", muted);
            setActiveGameTab("game");
          }}
          type="button"
          className={`flex-1 py-1.5 text-[10.5px] font-black uppercase tracking-wider rounded-xl border-2 transition-all ${
            activeTab === "game" 
              ? "bg-emerald-500 border-slate-900 text-white shadow-[2px_2px_0px_rgba(0,0,0,1)]" 
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          🎮 Alimentar
        </button>
        <button
          onClick={() => {
            playPouSound("click", muted);
            setActiveGameTab("workshop");
          }}
          type="button"
          className={`flex-1 py-1.5 text-[10.5px] font-black uppercase tracking-wider rounded-xl border-2 transition-all ${
            activeTab === "workshop" 
              ? "bg-amber-500 border-slate-900 text-white shadow-[2px_2px_0px_rgba(0,0,0,1)]" 
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          🔧 Taller Eco
        </button>
        <button
          onClick={() => {
            playPouSound("click", muted);
            setActiveGameTab("knowledge");
          }}
          type="button"
          className={`flex-1 py-1.5 text-[10.5px] font-black uppercase tracking-wider rounded-xl border-2 transition-all ${
            activeTab === "knowledge" 
              ? "bg-emerald-500 border-slate-900 text-white shadow-[2px_2px_0px_rgba(0,0,0,1)]" 
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          📖 Recetario
        </button>
      </div>

      {activeTab === "game" ? (
        <div 
          ref={containerRef}
          className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 items-stretch"
        >
          {/* 🐸 LEFT CONTAINER: THE POU MASCOT (PLAYROOM GAME STAGE / ESTANQUE INTERACTIVO) */}
          <div 
            id="pou-mascot-dropzone"
            data-frog="true"
            className="border-4 border-slate-900 rounded-[32px] p-4 flex flex-col items-center justify-between min-h-[350px] md:min-h-[500px] relative shadow-[6px_6px_0px_rgba(15,23,42,1)] overflow-hidden bg-sky-200"
          >
            <Pond purity={environmentPurity} />

            {/* Top Toolbar overlay inside pond container */}
            <div className="w-full flex justify-between items-center z-10 mb-2 gap-2">
              {/* Water purity indicator bar */}
              <div className="flex-1 bg-white/95 border-2 border-slate-900 rounded-xl px-2 py-0.5 flex flex-col gap-0.5 shadow-[2px_2px_0px_rgba(15,23,42,1)]">
                <div className="flex justify-between items-center text-[7px] font-black text-slate-800">
                  <span className="truncate">🌊 PUREZA DEL AGUA</span>
                  <span className="font-mono text-emerald-700 font-extrabold">{environmentPurity}%</span>
                </div>
                <div className="h-2 w-full bg-slate-200 border border-slate-900 rounded-full overflow-hidden">
                  <motion.div 
                    animate={{ width: `${environmentPurity}%` }}
                    className="h-full bg-gradient-to-r from-emerald-500 to-cyan-500"
                  />
                </div>
              </div>

              <button
                onClick={() => setShowTutorial(!showTutorial)}
                type="button"
                className="w-7 h-7 rounded-full bg-white border-2 border-slate-900 flex items-center justify-center text-slate-900 hover:bg-slate-50 shadow-[1.5px_1.5px_0px_rgba(15,23,42,1)]"
              >
                <HelpCircle className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Status explanation label */}
            <div className="z-10 w-full mb-3 text-center">
              <span className={`text-[10px] px-3 py-1 rounded-full border-2 border-slate-900 bg-white/90 shadow-[2px_2px_0px_rgba(15,23,42,1)] font-black ${pondMessage.color}`}>
                {pondMessage.text}
              </span>
            </div>

            {/* RANITA */}
            <div className="relative z-10 w-full flex-1 flex items-end justify-center">
              {burst > 0 && <Confetti key={burst} />}
              <AnimatePresence>
                {(currentState === "love" || currentState === "excited") && feedback?.isCorrect && (
                  <motion.span
                    key={`mas-${burst}`}
                    initial={{ y: 10, scale: 0, opacity: 0 }}
                    animate={{ y: -60, scale: [0, 1.4, 1], opacity: [0, 1, 1, 0] }}
                    transition={{ duration: 1.5 }}
                    className="absolute top-[38%] z-40 text-3xl font-black text-yellow-300 drop-shadow-[0_3px_0_rgba(15,23,42,1)] pointer-events-none"
                  >
                    +1 ⭐
                  </motion.span>
                )}
              </AnimatePresence>
              <button
                type="button"
                aria-label="Acariciar a la ranita"
                className="w-[min(56%,250px)] md:w-[min(76%,290px)] cursor-pointer focus-visible:outline-4 focus-visible:outline-yellow-300 rounded-3xl"
                onClick={() => {
                  if (currentState !== "normal" || busy) return;
                  playPouSound("click", muted);
                  setCurrentState("love");
                  later(() => setCurrentState((s) => (s === "love" ? "normal" : s)), 1400);
                }}
              >
                <Frog state={currentState} over={draggedOverMascot} crown={streak >= 4} gazeX={gazeX} gazeY={gazeY} />
              </button>
            </div>

            {/* POU Bubble Dialog Box */}
            <div className="w-full bg-white border-4 border-slate-900 rounded-2xl p-3 relative shadow-[3px_3px_0px_rgba(15,23,42,1)] z-10 mb-2">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-5 h-5 bg-white border-t-4 border-l-4 border-slate-900 rotate-45" />
              <div className="text-center">
                <span className="text-[8px] font-black text-slate-400 block uppercase tracking-wider mb-0.5">
                  La ranita dice:
                </span>
                <p className="text-xs font-bold text-slate-900 leading-tight">
                  <motion.span key={currentState === "sad_error" ? "mal" : currentState === "eating" ? "come" : currentItem?.id} className="inline-block" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                    {currentState === "sad_error"
                      ? "Ese tacho no era. ¡Lee la pista y prueba con el siguiente!"
                      : currentState === "eating"
                        ? "¡Ñam! ¡Qué rico reciclaje limpio!"
                        : currentItem?.hint || "¿Sabes en qué tacho va esto?"}
                  </motion.span>
                </p>
              </div>
            </div>
          </div>

          {/* 🍽️ RIGHT CONTAINER: DIETARY CARD SHELF & TACHOS DE BASURA */}
          <div className="bg-amber-50 text-slate-950 border-4 border-slate-900 rounded-[32px] p-4 md:p-5 flex flex-col justify-between shadow-[6px_6px_0px_rgba(15,23,42,1)] relative overflow-hidden">
            <div className="absolute inset-0 bg-[#e67e22]/5 bg-[size:8px_8px] pointer-events-none" />

            {showTutorial && (
              <div className="mb-4 p-3 bg-yellow-200 border-4 border-slate-900 rounded-2xl font-bold text-[11px] text-slate-800 space-y-1 relative shadow-[3px_3px_0px_rgba(15,23,42,1)] z-10">
                <button 
                  onClick={() => {
                    playPouSound("click", muted);
                    setShowTutorial(false);
                    localStorage.setItem("ambientalito_tutorial_visto", "si");
                  }}
                  type="button"
                  className="absolute top-1 right-2 text-slate-600 hover:text-slate-950 font-black text-xs cursor-pointer"
                >
                  ✕
                </button>
                <p className="font-black text-slate-900 uppercase tracking-wider flex items-center gap-1 leading-none">
                  🌻 ¡A reciclar en los Tachos de Basura!
                </p>
                <p className="font-semibold text-slate-750">
                  Arrastra el residuo con tu <strong className="text-emerald-700">dedo/mouse</strong> directo a la boca de la ranita o al <strong className="text-blue-700">tacho de basura correspondiente</strong>. ¡También puedes pulsar el tacho directamente!
                </p>
              </div>
            )}

            {/* WOODEN SHELF CURRENT ITEM */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-black text-slate-900 uppercase tracking-widest flex items-center gap-1 leading-none">
                  🍩 Mesa de Residuos
                </span>
                <span className="text-[9px] font-black text-slate-900 bg-white border-2 border-slate-900 py-0.5 px-2 rounded-md shadow-[1px_1px_0px_rgba(0,0,0,1)] leading-none">
                  {currentItemIndex + 1} de {shuffledItems.length}
                </span>
              </div>

              {/* DRAG-AND-DROP ACTIVE WASTE CARD */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentItem?.id || "empty"}
                  initial={{ opacity: 0, scale: 0.9, y: 15 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: -15 }}
                  transition={{ duration: 0.25 }}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={(e) => endDrag(e, true)}
                  onPointerCancel={(e) => endDrag(e, false)}
                  style={{ touchAction: "none" }}
                  className={`border-4 rounded-2xl p-4 relative select-none cursor-grab active:cursor-grabbing transition-colors text-slate-950 ${
                    feedback 
                      ? feedback.isCorrect 
                        ? "bg-emerald-100 border-emerald-500 shadow-[3px_3px_0px_rgba(16,185,129,1)]"
                        : "bg-red-100 border-red-500 shadow-[3px_3px_0px_rgba(239,68,68,1)]"
                      : "bg-white border-slate-900 hover:border-slate-950 shadow-[4px_4px_0px_rgba(15,23,42,1)]"
                  }`}
                >
                  {!feedback && !busy && (
                    <div className="absolute top-2 right-2 px-1.5 py-0.5 bg-yellow-100 border-2 border-slate-900 rounded text-[7px] font-black text-slate-800 uppercase tracking-wider animate-pulse flex items-center gap-1">
                      <span>🍕 Arrastra al tacho</span>
                    </div>
                  )}

                  <div className="flex items-center gap-3">
                    <div ref={cardIconRef} className="w-16 h-16 rounded-2xl bg-gradient-to-b from-sky-100 to-emerald-100 border-4 border-slate-900 flex items-center justify-center text-4xl shrink-0 shadow-inner">
                      <motion.div
                        initial={false}
                        animate={isDragging || flight || currentState === "eating" ? { scale: 0, opacity: 0 } : { scale: 1, opacity: 1, y: feedback ? 0 : [0, -5, 0], rotate: feedback ? 0 : [-4, 4, -4] }}
                        transition={{ scale: { type: "spring", stiffness: 380, damping: 18 }, opacity: { duration: 0.12 }, default: { duration: feedback ? 0.3 : 2, repeat: feedback || isDragging || flight ? 0 : Infinity, ease: "easeInOut" } }}
                      >
                        {currentItem?.icon}
                      </motion.div>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1 mb-0.5">
                        <span className={`text-[7px] font-black uppercase border-2 border-slate-900 px-1 rounded ${
                          currentItem?.difficulty === "Fácil" 
                            ? "bg-emerald-300 text-slate-900"
                            : currentItem?.difficulty === "Medio"
                              ? "bg-yellow-300 text-slate-900"
                              : "bg-pink-300 text-slate-900"
                        }`}>
                          {currentItem?.difficulty}
                        </span>
                        <span className="text-[8px] font-bold text-slate-850 leading-none truncate">
                          ⏳ {currentItem?.degradation}
                        </span>
                      </div>

                      <h4 className="text-xs font-black text-slate-950 truncate leading-tight">
                        {currentItem?.name}
                      </h4>
                    </div>
                  </div>

                  {/* FEEDBACK EXPLOSION */}
                  {feedback?.show && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="mt-3 pt-3 border-t-2 border-dashed border-slate-900 space-y-2"
                    >
                      <div className={`p-2.5 rounded-xl text-xs flex items-start gap-2 border-2 border-slate-900 ${
                        feedback.isCorrect ? "bg-emerald-250 text-emerald-950" : "bg-red-200 text-red-950"
                      }`}>
                        {feedback.isCorrect ? <span className="text-sm shrink-0">🟢</span> : <span className="text-sm shrink-0">❌</span>}
                        <div>
                          <strong className="block text-[8px] uppercase font-black tracking-widest text-slate-950 mb-0.5">
                            {feedback.isCorrect ? "¡Logrado!" : "Sigue practicando"}
                          </strong>
                          <p className="text-[10px] font-bold leading-tight text-slate-950">{feedback.message}</p>
                        </div>
                      </div>

                      {/* Educational fact */}
                      <div className="bg-white border-2 border-slate-900 rounded-xl p-2.5 text-xs text-slate-900 leading-relaxed flex gap-2">
                        <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5 animate-bounce" />
                        <div>
                          <strong className="text-slate-950 font-black text-[9px] block uppercase tracking-wider mb-0.5">📚 ¿Sabías que?</strong>
                          <p className="text-[10px] font-medium leading-normal text-slate-900">{feedback.item?.funFact}</p>
                        </div>
                      </div>

                      {/* Siguiente Button */}
                      <div className="flex justify-end pt-1">
                        <button
                          onClick={() => {
                            playPouSound("click", muted);
                            nextQuestion();
                          }}
                          type="button"
                          className="bg-yellow-400 hover:bg-yellow-300 border-4 border-slate-900 text-slate-950 font-black text-[10px] py-1.5 px-3 rounded-xl flex items-center gap-1 shadow-[2px_2px_0px_rgba(15,23,42,1)] active:translate-x-0.5 active:translate-y-0.5 font-sans cursor-pointer uppercase tracking-wider"
                        >
                          <span>Siguiente Plato</span>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-950 stroke-[3]" />
                        </button>
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* TACHOS DE BASURA RECYCLING CONTAINERS ZONE */}
            <div className="mt-3 md:mt-5 space-y-2 md:space-y-3">
              <span className="text-[8px] font-black uppercase tracking-widest text-slate-400 block leading-none">
                🥫 Tachos de basura receptores:
              </span>

              {/* Tacho grid: 2x2. Perfect and ultra compact on cell phones! */}
              <div className="grid grid-cols-4 md:grid-cols-2 gap-2 md:gap-3">
                {BINS_CONFIG.map((bin) => {
                  const isOver = draggedOverBin === bin.type;
                  const isDisabled = busy;

                  return (
                    <button
                      key={bin.type}
                      id={`bin-${bin.type}`}
                      data-bin={bin.type}
                      onClick={() => {
                        if (!isDisabled) {
                          playPouSound("click", muted);
                          handleClassification(bin.type);
                        }
                      }}
                      type="button"
                      disabled={isDisabled}
                      className={`relative flex flex-col items-center justify-start p-1 md:p-2 rounded-2xl border-4 border-slate-900 cursor-pointer pt-2 transition-all bg-gradient-to-b from-white to-amber-100 select-none ${
                        isOver 
                          ? "ring-4 ring-emerald-500 scale-105 shadow-[0_0_15px_rgba(16,185,129,0.3)] bg-emerald-50" 
                          : "shadow-[3px_3px_0px_rgba(15,23,42,1)] hover:-translate-y-0.5 active:shadow-[1px_1px_0px_rgba(15,23,42,1)] active:translate-y-0.5"
                      } ${feedback?.show ? "opacity-60 cursor-not-allowed" : ""}`}
                    >
                      <svg viewBox="0 -22 100 142" className="w-full max-w-24 h-auto overflow-visible pointer-events-none" aria-hidden="true">
                        <BinArt palette={BIN_PALETTES[bin.type]} icon={BIN_ICONS[bin.type]} mood={binMood?.type === bin.type ? binMood.mood : isOver ? "open" : "idle"} />
                      </svg>

                      {/* Secondary textual label beneath the bin illustration */}
                      <div className="mt-2 text-center w-full">
                        <span className="text-[10px] font-black text-slate-800 block tracking-tight leading-tight">
                          {bin.label}
                        </span>
                        <span className="text-[8px] font-bold text-slate-500 block leading-tight mt-0.5">
                          {bin.name}
                        </span>
                      </div>

                      {/* Inside Magnet Indicator Drop feedback overlay text */}
                      {isOver && (
                        <div className="absolute inset-x-1 bottom-1 bg-emerald-500 border border-slate-900 py-0.5 rounded-lg text-[8px] font-black uppercase text-white animate-pulse">
                          🟢 Soltar
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Footer scorecard inside desk */}
            <div className="pt-3 mt-3 border-t-2 border-dashed border-slate-900/40 flex justify-between items-center text-[10px] font-black text-slate-800">
              <span className="flex items-center gap-1 leading-none">
                <Award className="w-3.5 h-3.5 text-slate-900" />
                <span>Precisión: </span>
                <strong className="text-emerald-700 font-extrabold">
                  {answersCount.total > 0 
                    ? Math.round((answersCount.correct / answersCount.total) * 100) 
                    : 100}%
                </strong>
              </span>

              <button
                onClick={() => {
                  playPouSound("click", muted);
                  shuffleNewGame();
                }}
                type="button"
                className="bg-white border-2 border-slate-900 py-1 px-2 rounded-lg text-[8px] font-black uppercase hover:bg-slate-50 cursor-pointer shadow-[1.5px_1.5px_0px_rgba(15,23,42,1)] active:translate-x-0.5 active:translate-y-0.5 leading-none flex items-center gap-1 font-sans"
              >
                <RotateCcw className="w-3 h-3 stroke-[3]" />
                <span>Reiniciar</span>
              </button>
            </div>

          </div>
        </div>
      ) : activeTab === "workshop" ? (
        <RecyclingWorkshop 
          onRewardStars={handleWorkshopStars} 
          onPurityChange={handleWorkshopPurity} 
        />
      ) : (
        /* 📖 ALBUM RECIPES BOOK */
        <div className="bg-[#f7eedc] text-slate-950 border-4 border-slate-900 rounded-[32px] p-5 space-y-6 shadow-[6px_6px_0px_rgba(15,23,42,1)] relative overflow-hidden">
          <div className="absolute inset-0 bg-[#e67e22]/5 bg-[size:8px_8px] pointer-events-none" />

          <div className="text-center max-w-xl mx-auto space-y-1 relative z-10">
            <h4 className="text-base font-black text-slate-900 uppercase tracking-wide">
              📖 Guía de residuos de la ranita
            </h4>
            <p className="text-[11px] font-bold text-slate-700 leading-relaxed">
              Descubre qué golosinas secas le encantan a Ambientalito y cómo fabrican materiales totalmente nuevos. Recuerda que no aceptamos restos orgánicos con líquidos, pues dañan el sistema.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 relative z-10">
            {BINS_CONFIG.map((bin) => {
              const matchedItems = RECYCLABLE_ITEMS.filter(item => item.category === bin.type);
              
              return (
                <div key={bin.type} className="bg-white border-4 border-slate-900 rounded-2xl p-4 space-y-3 shadow-[3px_3px_0px_rgba(15,23,42,1)]">
                  <div className="flex items-center justify-between border-b-2 border-dashed border-slate-900 pb-1.5">
                    <div>
                      <span className="text-[7.5px] font-black text-slate-400 uppercase tracking-widest">{bin.name}</span>
                      <h5 className="text-xs font-black text-slate-900 uppercase tracking-wider">{bin.label}</h5>
                    </div>
                    <span className="text-2xl bg-yellow-50 border-2 border-slate-900 p-1 rounded-xl block shadow-[1px_1px_0px_rgba(0,0,0,1)]">
                      {BIN_ICONS[bin.type]}
                    </span>
                  </div>

                  <p className="text-[10px] font-semibold text-slate-700 leading-tight">
                    Recetas sólidas limpias perfectas para fundición ecológica o co-procesado sin moho.
                  </p>

                  <div className="space-y-1.5 mt-2">
                    <span className="text-[7.5px] font-black uppercase text-slate-400 tracking-wider block">Menú Favorito:</span>
                    <div className="space-y-1.5">
                      {matchedItems.map(item => (
                        <div key={item.id} className="p-2 bg-yellow-50/50 border-2 border-slate-900 rounded-xl text-[10px] font-bold text-slate-800 flex items-start gap-2">
                          <span className="text-lg bg-white w-6.5 h-6.5 rounded-lg border border-slate-950 flex items-center justify-center shrink-0 shadow-[1px_1px_0px_rgba(0,0,0,1)]">
                            {item.icon}
                          </span>
                          <div>
                            <span className="font-extrabold text-slate-950 block">{item.name}</span>
                            <span className="text-[8.5px] font-semibold text-slate-500 block leading-tight">
                              Ciclo: {item.degradation}. {item.hint}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* FOOTER GENERAL RULES BADGE */}
      <div className="p-3.5 bg-lime-50 border-4 border-slate-900 rounded-2xl flex items-start gap-2.5 text-slate-800 text-[10.5px] leading-relaxed shadow-[3px_3px_0px_rgba(15,23,42,1)]">
        <span className="text-xl mt-0.5 shrink-0 select-none">💡</span>
        <div>
          <strong className="text-slate-900 font-black uppercase tracking-wider block mb-0.5 leading-none">Cuidado Alimentario Sanitario</strong>
          Entrega los envases limpios y secos: los restos de comida y la humedad pueden dañar el papel y los demás materiales. ¡Ayuda a la ranita a conservar su estanque! 🐸🌻
        </div>
      </div>

      {flight && <FlyingItem key={flight.id} flight={flight} />}
      {isDragging && currentItem && <DragGhost icon={currentItem.icon} x={ghostX} y={ghostY} tilt={tilt} />}
    </div>
    </MotionConfig>
  );
}
