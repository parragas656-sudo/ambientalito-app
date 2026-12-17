import React, { useState, useEffect, useRef } from "react";
import { 
  Upload, 
  Leaf, 
  CheckCircle2, 
  Trash2, 
  TrendingUp, 
  Sparkles, 
  AlertTriangle,
  RotateCcw,
  Footprints,
  Clock,
  ExternalLink,
  ChevronRight,
  Info,
  Car,
  Scale,
  TreePine,
  Calculator,
  Plus,
  Minus,
  PlusCircle,
  Lightbulb,
  MapPin,
  Camera,
  Mic,
  Coins,
  DollarSign
} from "lucide-react";
import RecyclingStats from "./components/RecyclingStats";
import CircularProjects from "./components/CircularProjects";
import AmbientalitoGame from "./components/AmbientalitoGame";
import EcuadorMap from "./components/EcuadorMap";
import { AnalysisResponse, ScanHistoryItem } from "./types";
import { CATEGORIES, CATEGORY_KEYS, MATERIALS, MaterialType, RecyclingCategory, canBeRecyclable, co2Factor, computeImpact, isSpecialHandling, resolveMaterial } from "../shared/residuos";
import type { ProfileId } from "../shared/perfiles";
import { MENUS, PROFILES, TabId, loadProfile, saveProfile } from "./lib/profile";
import Welcome from "./components/Welcome";
import Inicio from "./components/Inicio";
import Juegos from "./components/carrera/Juegos";
import Bitacora from "./components/carrera/Bitacora";
import Mezcla from "./components/carrera/Mezcla";
import Denuncia from "./components/denuncia/Denuncia";
import AgroGuide from "./components/AgroGuide";
import Normas from "./components/Normas";
import { loadHistory, HISTORY_KEY } from "./lib/history";
import InstallButton from "./components/InstallButton";
import { motion, AnimatePresence } from "motion/react";

import { SapoLogo } from "./components/SapoLogo";
import { AmbientalitoCompanion } from "./components/AmbientalitoCompanion";

// Categorization Theme Configurations
const CATEGORY_THEMES: Record<
  string, 
  { bg: string; text: string; border: string; accent: string; label: string; icon: string }
> = {
  plastic: {
    bg: "bg-blue-500/10 backdrop-blur-md",
    text: "text-blue-200",
    border: "border-blue-500/30 shadow-[0_0_15px_rgba(59,130,246,0.1)]",
    accent: "bg-blue-500",
    label: "Plástico",
    icon: "🥤"
  },
  glass: {
    bg: "bg-white/10 backdrop-blur-md",
    text: "text-white",
    border: "border-white/40 shadow-[0_0_15px_rgba(255,255,255,0.08)]",
    accent: "bg-white",
    label: "Vidrio",
    icon: "🍾"
  },
  metal: {
    bg: "bg-zinc-300/10 backdrop-blur-md",
    text: "text-zinc-100",
    border: "border-zinc-300/40 shadow-[0_0_15px_rgba(228,228,231,0.08)]",
    accent: "bg-zinc-300",
    label: "Metales",
    icon: "🥫"
  },
  paper: {
    bg: "bg-gray-500/20 backdrop-blur-md",
    text: "text-gray-200",
    border: "border-gray-400/40 shadow-[0_0_15px_rgba(156,163,175,0.1)]",
    accent: "bg-gray-500",
    label: "Papel y Cartón",
    icon: "📦"
  },
  organic: {
    bg: "bg-emerald-500/10 backdrop-blur-md",
    text: "text-emerald-250",
    border: "border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.1)]",
    accent: "bg-emerald-500",
    label: "Orgánico",
    icon: "🍎"
  },
  agro: {
    bg: "bg-orange-500/10 backdrop-blur-md",
    text: "text-orange-200",
    border: "border-orange-500/30 shadow-[0_0_15px_rgba(249,115,22,0.1)]",
    accent: "bg-orange-500",
    label: "Agrícola especial",
    icon: "🌾"
  },
  hazardous: {
    bg: "bg-red-500/10 backdrop-blur-md",
    text: "text-red-200",
    border: "border-red-500/30 shadow-[0_0_15px_rgba(239,68,68,0.1)]",
    accent: "bg-red-500",
    label: "Peligroso",
    icon: "🔋"
  },
  other: {
    bg: "bg-zinc-500/10 backdrop-blur-md",
    text: "text-zinc-200",
    border: "border-zinc-500/30 shadow-[0_0_15px_rgba(120,113,108,0.1)]",
    accent: "bg-zinc-500",
    label: "No reciclable",
    icon: "🗑️"
  }
};

type ManualCategory = "plastic" | "glass" | "metal" | "paper" | "organic" | "agro";
const MANUAL_CATEGORIES: ManualCategory[] = ["plastic", "glass", "metal", "paper", "organic", "agro"];

// Pesos aproximados: la persona puede ajustarlos. El material define el factor de CO2 (EPA WARM).
const MANUAL_PRESETS: Record<ManualCategory, Array<{ name: string; weight: number; material: MaterialType }>> = {
  plastic: [
    { name: "Botella PET chica (330ml-500ml)", weight: 20, material: "pet" },
    { name: "Botella PET grande (1.5L-2.5L)", weight: 45, material: "pet" },
    { name: "Envase de champú (HDPE)", weight: 60, material: "hdpe" },
    { name: "Bolsa de plástico común", weight: 5, material: "plastic_other" },
    { name: "Tapa de botella plástica", weight: 3, material: "plastic_other" },
    { name: "Envase multicapa (Tetra Pak 1L)", weight: 30, material: "multilayer" },
  ],
  glass: [
    { name: "Botella de vidrio pequeña", weight: 180, material: "glass" },
    { name: "Botella de vidrio estándar (750ml)", weight: 350, material: "glass" },
    { name: "Frasco de mermelada / conservas", weight: 200, material: "glass" },
  ],
  metal: [
    { name: "Lata de refresco (Aluminio)", weight: 15, material: "aluminum" },
    { name: "Lata de conserva (Acero)", weight: 50, material: "steel" },
    { name: "Tapa o chapa metálica", weight: 5, material: "steel" },
    { name: "Metales mezclados", weight: 100, material: "metal_other" },
  ],
  paper: [
    { name: "Caja de cartón mediana", weight: 180, material: "cardboard" },
    { name: "Caja de cartón pequeña", weight: 80, material: "cardboard" },
    { name: "Hoja de papel A4 o carta", weight: 5, material: "paper" },
    { name: "Periódico / Revista completa", weight: 120, material: "paper" },
  ],
  organic: [
    { name: "Restos de fruta / verdura", weight: 80, material: "food" },
    { name: "Cáscara de plátano o huevo", weight: 50, material: "food" },
    { name: "Restos de café / té filtrado", weight: 40, material: "food" },
    { name: "Cáscaras de cacao", weight: 500, material: "plant" },
    { name: "Hojas, tallos y poda", weight: 1000, material: "plant" },
  ],
  agro: [
    { name: "Envase de agroquímico 1L (con triple lavado)", weight: 80, material: "none" },
    { name: "Envase de agroquímico 20L (con triple lavado)", weight: 1000, material: "none" },
    { name: "Funda plástica de banano", weight: 30, material: "none" },
    { name: "Corbatines y protectores (1 kg)", weight: 1000, material: "none" },
    { name: "Plástico de invernadero (1 kg)", weight: 1000, material: "none" },
  ],
};

// Precios de ejemplo por kilo (USD), sin fuente oficial: la persona pone el de su centro de acopio
const EXAMPLE_PRICES: Record<ManualCategory, number> = { plastic: 0.38, glass: 0.03, metal: 1.1, paper: 0.12, organic: 0, agro: 0 };

const DISPOSAL_STEPS: Record<
  ManualCategory,
  Array<{ title: string; desc: string }>
> = {
  plastic: [
    { title: "Vaciar y Enjuagar", desc: "Retira restos de líquido o comida para evitar malos olores y bacterias." },
    { title: "Escurrir y Secar", desc: "Asegúrate de que no contenga agua acumulada para facilitar el pesaje doméstico o industrial." },
    { title: "Compactar al Máximo", desc: "Aplasta o dobla la botella/envase para que ocupe menos espacio." },
    { title: "Envasar con su Tapa", desc: "Coloca la tapa limpia encima, o sepárala si en tu localidad se procesan por separado." },
    { title: "Disposición Correcta", desc: "Deposítalo en el tacho azul (plástico y envases multicapa) o entrégalo a un reciclador de base." }
  ],
  glass: [
    { title: "Separar Tapas e Hilos", desc: "Quita tapones de corcho, tapas metálicas o plásticos que envuelven el cuello del frasco." },
    { title: "Enjuagar a Fondo", desc: "Limpia trazas de alimentos. Las grasas dificultan la fundición limpia del vidrio de alta pureza." },
    { title: "Mantener Entero", desc: "Procura no romper las botellas o tarros para proteger la integridad física de los recolectores." },
    { title: "Evitar Vidrio Templado", desc: "No mezcles focos, espejos, ventanas, vajilla o pirex; funden a temperaturas distintas." },
    { title: "Disposición Correcta", desc: "Coloca el envase entero y sin tapa en el tacho blanco (vidrio y metales)." }
  ],
  metal: [
    { title: "Enjuagar y Cuidar Filos", desc: "Limpia aceites de latas de conservas. Introduce la tapa cortada dentro de la misma lata para evitar heridas." },
    { title: "Remover Alimentos", desc: "Para latas con abre-fácil, ten cuidado en no cortarte al enjuagar y remover restos orgánicos." },
    { title: "Compactar Latas", desc: "Para latas de aluminio (gaseosas), aplástalas lateralmente para que ocupen menor espacio físico." },
    { title: "Prevenir Óxido", desc: "Seca ligeramente la lata tras enjuagarla para evitar procesos de corrosión degradante de metales." },
    { title: "Disposición Correcta", desc: "Deposítalo en el tacho blanco (vidrio y metales) o entrégalo a un reciclador de base." }
  ],
  paper: [
    { title: "Retirar Cintas y Grapas", desc: "Elimina cintas adhesivas plásticas, grapas metálicas o etiquetas grandes de embalajes." },
    { title: "Plegar por Completo", desc: "Desarma y aplana las cajas para que queden totalmente planas, maximizando el espacio de recolección." },
    { title: "Separar Papel Sucio", desc: "No recicles papel higiénico, servilletas usadas o cartón manchado de comida/aceite (ej. pizza)." },
    { title: "Mantener Seco", desc: "Almacena en un lugar protegido de la lluvia; el papel mojado pudre sus fibras de celulosa útiles." },
    { title: "Disposición Correcta", desc: "Deposítalo en el tacho gris (papel y cartón) o amárralo limpio para el reciclador de base." }
  ],
  organic: [
    { title: "Aprovechar Primero", desc: "Si todavía se puede comer, consúmelo, dónalo o dáselo a los animales. Compostar viene después." },
    { title: "Retirar Plásticos y Stickers", desc: "Quita las etiquetas plásticas pequeñas de las frutas, y grapas de bolsas de té antes de agregarlos." },
    { title: "Separar Origen Vegetal", desc: "Clasifica restos vegetales (frutas, verduras) de los restos cocidos o proteicos (que pueden fermentar mal)." },
    { title: "Escurrir Humedad Alta", desc: "Escurre jugos de frutas o agua excedente para evitar la rápida putrefacción anaeróbica pestilente." },
    { title: "Trocear o Picar", desc: "Pica cáscaras duras (por ejemplo de naranja, huevo o piña) para acelerar su descomposición bacteriana." },
    { title: "Disposición Correcta", desc: "Llévalo a tu compostera doméstica, entiérralo en macetas, o colócalo en el tacho verde (orgánicos)." }
  ],
  agro: [
    { title: "Triple Lavado", desc: "Solo para envases: lávalos tres veces, 30 segundos cada una, y usa el agua en el tanque de aspersión." },
    { title: "Perforar", desc: "Haz huecos en el fondo y los costados del envase para que nadie lo reutilice." },
    { title: "Separar", desc: "Pon las tapas lavadas en una funda aparte. Junta fundas y corbatines limpios de tierra y hojas." },
    { title: "Guardar con Cuidado", desc: "Mantenlos bajo techo, lejos de alimentos, animales y fuentes de agua." },
    { title: "Entregar en Acopio", desc: "Llévalos a un centro de acopio primario, a un gestor autorizado o a la campaña del fabricante. Nunca los quemes ni entierres." }
  ]
};

export default function App() {
  // Application states
  const [image, setImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisSteps, setAnalysisSteps] = useState<string>("");
  const [analysisResult, setAnalysisResult] = useState<AnalysisResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // History & Location
  const [history, setHistory] = useState<ScanHistoryItem[]>([]);
  // Copia siempre actual del historial, para no perder registros al guardar en paralelo
  const historyRef = useRef<ScanHistoryItem[]>([]);
  // Registro del historial que se está viendo, para guardar las correcciones
  const activeRecordId = useRef<string | null>(null);
  const [isCorrecting, setIsCorrecting] = useState(false);

  // Completed instructions checkboxes
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>({});
  const [manualCompletedSteps, setManualCompletedSteps] = useState<Record<string, boolean>>({});

  // Active item selection when multiple items are detected in one scan
  const [activeItemIndex, setActiveItemIndex] = useState<number>(0);
  const [showBoundingBoxes, setShowBoundingBoxes] = useState<boolean>(true);

  // File Upload Reference
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Layout Tab and Manual Calculator states
  const [activeTab, setActiveTab] = useState<TabId>("inicio");
  const [profile, setProfile] = useState<ProfileId | null>(loadProfile);
  // "full": logo y, si hace falta, elección · "choose": solo cambiar el perfil
  const [welcome, setWelcome] = useState<"full" | "choose" | null>("full");
  // Juego con el que abre la sección cuando se entra desde el inicio
  const [startGame, setStartGame] = useState<string | undefined>();
  const initialCalculator = PROFILES[profile ?? "invitado"].calculator;
  const [manualCategory, setManualCategory] = useState<ManualCategory>(initialCalculator);
  const [manualMaterial, setManualMaterial] = useState<MaterialType>(MANUAL_PRESETS[initialCalculator][0].material);
  const [prices, setPrices] = useState(EXAMPLE_PRICES);
  const [manualItemName, setManualItemName] = useState<string>(MANUAL_PRESETS[initialCalculator][0].name);
  const [manualUnitWeight, setManualUnitWeight] = useState<number>(MANUAL_PRESETS[initialCalculator][0].weight);
  const [manualQuantity, setManualQuantity] = useState<number>(0);
  const [showSuccessToast, setShowSuccessToast] = useState<boolean>(false);

  const selectManualCategory = (cat: ManualCategory) => {
    const first = MANUAL_PRESETS[cat][0];
    setManualCategory(cat);
    setManualItemName(first.name);
    setManualUnitWeight(first.weight);
    setManualMaterial(first.material);
  };

  const menu = MENUS[profile ?? "invitado"];
  const ownGames = profile === "agronomia" || profile === "agroecologia" ? profile : null;

  const openTab = (tab: TabId, game?: string) => {
    setStartGame(game);
    setActiveTab(tab);
    window.scrollTo(0, 0);
  };

  const handleSelectProfile = (id: ProfileId) => {
    saveProfile(id);
    setProfile(id);
    selectManualCategory(PROFILES[id].calculator);
    setActiveTab("inicio");
    window.scrollTo(0, 0);
  };

  // Reset manual completed steps when category changes
  useEffect(() => {
    setManualCompletedSteps({});
  }, [manualCategory]);

  // Carga el historial guardado en este dispositivo
  useEffect(() => {
    const loaded = loadHistory();
    historyRef.current = loaded;
    setHistory(loaded);
  }, []);

  // Permissions onboarding states
  const [showPermissionOverlay, setShowPermissionOverlay] = useState<boolean>(() => {
    return localStorage.getItem("eco_permisos_onboarded") !== "true";
  });
  const [geolocationStatus, setGeolocationStatus] = useState<"not_asked" | "requesting" | "granted" | "denied">("not_asked");
  const [cameraStatus, setCameraStatus] = useState<"not_asked" | "requesting" | "granted" | "denied">("not_asked");
  const [microphoneStatus, setMicrophoneStatus] = useState<"not_asked" | "requesting" | "granted" | "denied">("not_asked");
  const [permissionErrorText, setPermissionErrorText] = useState<string | null>(null);

  const handleTriggerGeolocation = () => {
    setGeolocationStatus("requesting");
    setPermissionErrorText(null);
    if (!navigator.geolocation) {
      setGeolocationStatus("denied");
      setPermissionErrorText("Tu dispositivo o explorador no soporta la API de Geolocalización.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        console.log("Onboarding GPS: exitoso", pos.coords);
        setGeolocationStatus("granted");
      },
      (err) => {
        console.warn("Onboarding GPS: fallido", err);
        setGeolocationStatus("denied");
        setPermissionErrorText(`Acceso a la ubicación denegado o inalcanzable. Puedes autorizarlo manualmente en la barra de direcciones del navegador.`);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  };

  const handleTriggerCamera = async () => {
    setCameraStatus("requesting");
    setPermissionErrorText(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraStatus("denied");
        setPermissionErrorText("Tu dispositivo o explorador no soporta accesos directos a la cámara.");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      // Stop tracks immediately to free hardware resources
      stream.getTracks().forEach((track) => track.stop());
      setCameraStatus("granted");
    } catch (err: any) {
      console.warn("Onboarding Cámara: fallido o denegado", err);
      setCameraStatus("denied");
      setPermissionErrorText(`Permiso de cámara rechazado. Puedes subir fotos desde tu galería.`);
    }
  };

  const handleTriggerMicrophone = async () => {
    setMicrophoneStatus("requesting");
    setPermissionErrorText(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setMicrophoneStatus("denied");
        setPermissionErrorText("Tu dispositivo o explorador no soporta accesos directos al micrófono.");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Stop tracks immediately to free hardware resources
      stream.getTracks().forEach((track) => track.stop());
      setMicrophoneStatus("granted");
    } catch (err: any) {
      console.warn("Onboarding Micrófono: fallido o denegado", err);
      setMicrophoneStatus("denied");
      setPermissionErrorText(`Permiso de micrófono rechazado o denegado. No te preocupes, puedes seguir dictando por texto tradicional o habilitarlo más tarde.`);
    }
  };

  const handleCompleteOnboarding = () => {
    localStorage.setItem("eco_permisos_onboarded", "true");
    setShowPermissionOverlay(false);
  };

  // Ubicación real del dispositivo, o null si no hay permiso o señal. Nunca se inventa.
  const getLocationAsync = (): Promise<{ lat: number; lng: number } | null> =>
    new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve(null);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        (err) => {
          console.warn("Sin ubicación para este registro:", err.message);
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    });

  // Guarda el registro de inmediato y agrega la ubicación después, si se consigue
  const addHistoryItem = (item: ScanHistoryItem) => {
    updateAndSaveHistory([item, ...historyRef.current]);
    getLocationAsync().then((location) => {
      if (!location || !historyRef.current.some((h) => h.id === item.id)) return;
      updateAndSaveHistory(historyRef.current.map((h) => (h.id === item.id ? { ...h, location } : h)));
    });
  };

  // Save history helper with QuotaExceeded exception protection
  const updateAndSaveHistory = (newHistory: ScanHistoryItem[]) => {
    const commit = (items: ScanHistoryItem[]) => {
      historyRef.current = items;
      setHistory(items);
    };
    commit(newHistory);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(newHistory));
    } catch (err: any) {
      console.warn("Storage quota exceeded or failed. Pruning image assets from older history items to save space:", err);
      try {
        // Fallback robust pruning: clear high-res base64 imageUrl from oldest entries
        let prunedHistory = [...newHistory];
        
        // Let's prune images from the oldest history entries first
        for (let i = prunedHistory.length - 1; i >= 0; i--) {
          if (prunedHistory[i].imageUrl && prunedHistory[i].imageUrl !== "manual" && prunedHistory[i].imageUrl.startsWith("data:")) {
            prunedHistory[i] = { ...prunedHistory[i], imageUrl: "manual" }; // replace base64 with placeholder/manual icon
            
            // Try saving again each time we prune an image
            try {
              localStorage.setItem(HISTORY_KEY, JSON.stringify(prunedHistory));
              console.log("Successfully saved history to localStorage after pruning oldest image.");
              commit(prunedHistory);
              return;
            } catch (innerErr) {
              // Still exceeds quota, keep pruning
            }
          }
        }
        
        // If still failing, keep only the latest 4 items
        if (prunedHistory.length > 4) {
          prunedHistory = prunedHistory.slice(0, 4);
          try {
            localStorage.setItem(HISTORY_KEY, JSON.stringify(prunedHistory));
            commit(prunedHistory);
            return;
          } catch (lastErr) {
            console.error("Critical failure to save to localStorage after severe pruning:", lastErr);
          }
        }
        
        setErrorMessage("No hay espacio en el dispositivo para guardar el historial.");
      } catch (pruningError) {
        console.error("Failed to prune history gracefully:", pruningError);
      }
    }
  };

  // Drag and drop events
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const compressAndResizeImage = (base64Str: string, maxWidth = 1600, maxHeight = 1600): Promise<string> => {
    return new Promise((resolve) => {
      if (!base64Str || !base64Str.startsWith("data:")) {
        resolve(base64Str);
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            // Resolución alta para que la IA distinga detalles; pesa menos de 4 MB
            resolve(canvas.toDataURL("image/jpeg", 0.88));
            return;
          }
        } catch (err) {
          console.warn("Error compressing image:", err);
        }
        resolve(base64Str);
      };
      img.onerror = () => {
        resolve(base64Str);
      };
      img.src = base64Str;
    });
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setErrorMessage("Por favor, selecciona un archivo de imagen válido (.png, .jpg, .webp).");
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === "string") {
        try {
          // Pre-compress and resize the image immediately to ensure lightning fast uploading & instant Gemini Vision responses!
          const optimizedImage = await compressAndResizeImage(reader.result);
          setImage(optimizedImage);
          setErrorMessage(null);
          // Auto trigger analysis
          triggerAnalysis(optimizedImage);
        } catch (err) {
          console.warn("Fallback due to optimization helper exception", err);
          setImage(reader.result);
          setErrorMessage(null);
          triggerAnalysis(reader.result);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  // Helper to resolve absolute URL paths consistently, even inside cross-origin/sandboxed WebKit iframes
  const getAbsoluteUrl = (path: string) => {
    try {
      const origin = window.location.origin;
      if (origin && origin !== "null") {
        return `${origin}${path}`;
      }
      const href = window.location.href;
      if (href && href.startsWith("http")) {
        const url = new URL(href);
        return `${url.protocol}//${url.host}${path}`;
      }
    } catch (err) {
      console.warn("Failed to construct absolute URL fallback:", err);
    }
    return path;
  };

  // Compress and downscale an image to a small base64 thumbnail to prevent QuotaExceededError in localStorage
  const createThumbnail = (base64Str: string, maxWidth = 120, maxHeight = 120): Promise<string> => {
    return new Promise((resolve) => {
      if (!base64Str || !base64Str.startsWith("data:")) {
        resolve(base64Str);
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            // Low-quality highly compressed JPEG thumbnail
            resolve(canvas.toDataURL("image/jpeg", 0.6));
            return;
          }
        } catch (err) {
          console.warn("Error creating thumbnail:", err);
        }
        resolve(base64Str);
      };
      img.onerror = () => {
        resolve(base64Str);
      };
      img.src = base64Str;
    });
  };

  // Envía la imagen a la IA. Si algo falla se informa el error: no se inventan resultados ni se guarda nada.
  const triggerAnalysis = async (imageDataUrl: string) => {
    setAnalysisResult(null);
    setErrorMessage(null);
    setCompletedSteps({});

    if (!navigator.onLine) {
      setErrorMessage("No tienes conexión a internet. El escáner necesita conexión; la calculadora y el juego funcionan sin ella.");
      return;
    }

    const steps = ["Enviando la foto...", "La IA está revisando la foto con detalle...", "Comparando materiales posibles... puede tardar hasta un minuto."];
    let currentStep = 0;
    setIsAnalyzing(true);
    setAnalysisSteps(steps[0]);
    const stepInterval = setInterval(() => {
      currentStep = Math.min(currentStep + 1, steps.length - 1);
      setAnalysisSteps(steps[currentStep]);
    }, 1800);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 130000);

    try {
      const response = await fetch(getAbsoluteUrl("/api/analyze"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: imageDataUrl, profile }),
        signal: controller.signal,
      });
      const data = await response.json().catch(() => null);

      if (!response.ok || !data || !Array.isArray(data.classifications)) {
        setErrorMessage(data?.error || "No se pudo analizar la imagen. Intenta de nuevo en unos minutos.");
        return;
      }

      const result = data as AnalysisResponse;
      setAnalysisResult(result);
      setActiveItemIndex(0);

      if (result.detected && result.classifications.length > 0) {
        const id = `scan-${Date.now()}`;
        activeRecordId.current = id;
        addHistoryItem({
          id,
          timestamp: new Date().toISOString(),
          imageUrl: await createThumbnail(imageDataUrl),
          detected: true,
          classifications: result.classifications,
        });
      }
    } catch (err: any) {
      console.warn("Falló el análisis:", err);
      setErrorMessage(
        err?.name === "AbortError"
          ? "La IA tardó demasiado en responder. Intenta de nuevo."
          : "No se pudo conectar con el servidor. Revisa tu internet e intenta de nuevo."
      );
    } finally {
      clearTimeout(timeout);
      clearInterval(stepInterval);
      setIsAnalyzing(false);
    }
  };

  // La persona confirma o corrige lo que dijo la IA; el tacho y el CO2 se recalculan
  const handleReview = (category: RecyclingCategory) => {
    if (!analysisResult) return;
    const classifications = analysisResult.classifications.map((c, i) => {
      if (i !== activeItemIndex) return c;
      const aiCategory = c.aiCategory ?? c.recyclingCategory;
      if (category === aiCategory && category === c.recyclingCategory) return { ...c, review: "confirmed" as const };
      const recyclable = canBeRecyclable(category);
      return {
        ...c,
        aiCategory,
        recyclingCategory: category,
        recyclable,
        review: category === aiCategory ? ("confirmed" as const) : ("corrected" as const),
        instructions: [...(c.instructions || []).slice(0, 2), `3. Entrega: ${CATEGORIES[category].binLabel}.`],
        ...computeImpact(category, c.weightGrams ?? 0, recyclable, resolveMaterial(category, undefined, `${c.spanishMaterialName} ${c.material}`)),
        isAgrochemical: isSpecialHandling(category) && c.isAgrochemical,
      };
    });
    setAnalysisResult({ ...analysisResult, classifications });
    setIsCorrecting(false);
    updateAndSaveHistory(historyRef.current.map((h) => (h.id === activeRecordId.current ? { ...h, classifications } : h)));
  };

  // Reset current workspace screen
  const handleReset = () => {
    setImage(null);
    setAnalysisResult(null);
    setErrorMessage(null);
    setCompletedSteps({});
    setActiveItemIndex(0);
  };

  const handleSelectItemFromLog = (item: ScanHistoryItem) => {
    setActiveTab("scanner");
    activeRecordId.current = item.id;
    setIsCorrecting(false);
    setImage(item.imageUrl);
    setAnalysisResult({
      detected: item.detected,
      classifications: item.classifications,
    });
    setCompletedSteps({});
    setActiveItemIndex(0);
    setErrorMessage(null);
  };

  const handleClearHistory = () => {
    updateAndSaveHistory([]);
    setImage(null);
    setAnalysisResult(null);
    setCompletedSteps({});
    setActiveItemIndex(0);
    setErrorMessage(null);
  };

  // Manual Calculator calculations
  const basePricePerKg = prices[manualCategory];

  const calculatedManualWeight = manualUnitWeight * manualQuantity;
  const manualImpact = computeImpact(manualCategory, calculatedManualWeight, canBeRecyclable(manualCategory), manualMaterial);
  const calculatedManualCo2 = manualImpact.co2OffsetGrams;
  const calculatedManualKm = manualImpact.equivalentKm;
  const calculatedManualTrees = manualImpact.equivalentTrees;
  const calculatedManualEarnings = parseFloat(((calculatedManualWeight / 1000) * basePricePerKg).toFixed(3));

  let degradationLabel = "450 años";
  if (manualCategory === "glass") degradationLabel = "4,000 años";
  else if (manualCategory === "metal") degradationLabel = "100 años";
  else if (manualCategory === "paper") degradationLabel = "2 a 5 meses";
  else if (manualCategory === "organic") degradationLabel = "Semanas a meses";
  else if (manualCategory === "agro") degradationLabel = "Décadas o más";

  const handleSaveManualRecord = () => {
    if (calculatedManualWeight <= 0) return;
    const randomId = `manual-${Date.now()}`;
    const timestampStr = new Date().toISOString();

    const newHistoryItem: ScanHistoryItem = {
      id: randomId,
      timestamp: timestampStr,
      imageUrl: "manual",
      detected: true,
      classifications: [
        {
          material: `MANUAL_${manualCategory.toUpperCase()}`,
          spanishMaterialName: manualItemName || `Residuos de ${CATEGORY_THEMES[manualCategory]?.label || "Otros"}`,
          confidence: 100,
          recyclable: canBeRecyclable(manualCategory),
          degradationTime: degradationLabel,
          instructions: DISPOSAL_STEPS[manualCategory].map((step, i) => `${i + 1}. ${step.title}: ${step.desc}`),
          benefits: manualCategory === "agro"
            ? "Entregarlo en un centro de acopio evita que contamine el suelo y el agua."
            : "Registrado manualmente. Separarlo permite que el material vuelva a aprovecharse.",
          recyclingCategory: manualCategory,
          summaryText: `Registraste ${manualQuantity} × ${manualItemName} (~${calculatedManualWeight} g).${manualImpact.co2OffsetGrams > 0 ? ` ${manualImpact.co2OffsetEstimate}.` : ""}`,
          weightGrams: calculatedManualWeight,
          ...manualImpact,
          isAgrochemical: manualCategory === "agro" && /agroqu/i.test(manualItemName),
          ambientalitoAdvice: manualCategory === "agro"
            ? "¡Bien hecho! Guarda todo bajo techo y entrégalo en el centro de acopio. Nunca lo quemes."
            : "¡Buen registro! Mantenlo limpio y seco hasta entregarlo."
        }
      ]
    };

    addHistoryItem(newHistoryItem);
    setShowSuccessToast(true);
    setTimeout(() => {
      setShowSuccessToast(false);
    }, 4000);
  };

  const toggleStepCompleted = (index: number) => {
    setCompletedSteps(prev => {
      const stepKey = `${activeItemIndex}-${index}`;
      return {
        ...prev,
        [stepKey]: !prev[stepKey]
      };
    });
  };

  // Visual categorization config lookup helper
  const activeClassification = analysisResult?.classifications?.[activeItemIndex] || null;
  const activeCategory = activeClassification?.recyclingCategory || "other";
  const theme = CATEGORY_THEMES[activeCategory] || CATEGORY_THEMES.other;

  return (
    <div className="min-h-screen bg-slate-950 text-white pb-16 antialiased relative overflow-clip selection:bg-emerald-500/30 selection:text-emerald-100">

      {/* Logo de inicio y elección de perfil */}
      <AnimatePresence>
        {welcome && (
          <Welcome
            needsProfile={!profile || welcome === "choose"}
            skipSplash={welcome === "choose"}
            onSelect={handleSelectProfile}
            onDone={() => setWelcome(null)}
          />
        )}
      </AnimatePresence>

      {/* Onboarding Dialog for Device Permissions */}
      <AnimatePresence>
        {showPermissionOverlay && !welcome && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-slate-950/95 backdrop-blur-md flex items-start justify-center p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: -15 }}
              transition={{ type: "spring", duration: 0.5 }}
              className="bg-slate-900 border border-white/10 rounded-3xl p-6 md:p-8 w-full max-w-xl my-auto shadow-2xl relative overflow-hidden text-white"
            >
              {/* Green/Emerald ambient light effect */}
              <div className="absolute top-0 left-1/4 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute bottom-0 right-1/4 w-48 h-48 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

              <div className="text-center relative z-10 mb-6">
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center mx-auto mb-4 hover:scale-110 transition-transform duration-300">
                  <SapoLogo className="w-10 h-10 text-emerald-450 animate-bounce" />
                </div>
                
                <span className="text-[10px] font-mono font-bold tracking-widest text-emerald-400 bg-emerald-550/10 px-3 py-1 rounded-full border border-emerald-500/20 uppercase">
                  Protección de Dispositivo & Sensores
                </span>
                
                <h2 className="text-xl md:text-2xl font-black tracking-tight text-white font-display mt-3">
                  Configuración Inicial de Permisos
                </h2>
                <p className="text-xs text-slate-300 mt-1 max-w-sm mx-auto leading-relaxed">
                  Estos permisos son opcionales. Puedes concederlos ahora o más tarde, cuando los necesites:
                </p>
              </div>

              {/* Status Section */}
              <div className="space-y-4 relative z-10 text-left">
                {/* 1. Geolocation Rule */}
                <div className="bg-slate-950/50 border border-white/5 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-emerald-500/20 transition-all duration-300">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 bg-emerald-600/15 border border-emerald-500/30 text-emerald-400 rounded-xl shrink-0">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white flex items-center gap-1.5 font-display">
                        Acceso Geográfico (GPS)
                        {geolocationStatus === "granted" && <span className="text-[9px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded-md font-mono uppercase font-black">Activo</span>}
                      </h4>
                      <p className="text-[10px] text-slate-400 max-w-xs mt-0.5 leading-relaxed">
                        Sirve para ubicar tus registros ecológicos y clasificaciones en el Ecomapa de Calor de Ecuador.
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 self-start sm:self-center w-full sm:w-auto">
                    {geolocationStatus === "not_asked" && (
                      <button
                        onClick={handleTriggerGeolocation}
                        className="bg-emerald-600 hover:bg-emerald-550 text-white text-[11px] font-bold px-3.5 py-2 rounded-xl transition cursor-pointer flex items-center gap-1 hover:shadow-lg shadow-emerald-500/10 w-full justify-center"
                      >
                        Autorizar Ubicación
                      </button>
                    )}
                    {geolocationStatus === "requesting" && (
                      <span className="text-[11px] text-slate-400 font-mono flex items-center justify-center gap-1 animate-pulse py-2">
                        ⌛ Reclamando GPS...
                      </span>
                    )}
                    {geolocationStatus === "granted" && (
                      <span className="text-[11px] text-emerald-400 font-bold bg-emerald-500/15 border border-emerald-500/30 px-3 py-1.5 rounded-xl flex items-center justify-center gap-1 select-none">
                        ✓ Concedido
                      </span>
                    )}
                    {geolocationStatus === "denied" && (
                      <button
                        onClick={handleTriggerGeolocation}
                        className="bg-amber-550/15 hover:bg-amber-550/25 border border-amber-550/30 text-amber-300 text-[11px] font-bold px-3.5 py-2 rounded-xl transition cursor-pointer flex items-center justify-center gap-1 w-full"
                        title="Reintentar"
                      >
                        Reintentar / Omitir
                      </button>
                    )}
                  </div>
                </div>

                {/* 2. Camera Access */}
                <div className="bg-slate-950/50 border border-white/5 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-emerald-500/20 transition-all duration-300">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 bg-blue-600/15 border border-blue-500/30 text-blue-400 rounded-xl shrink-0">
                      <Camera className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white flex items-center gap-1.5 font-display">
                        Cámara del Dispositivo
                        {cameraStatus === "granted" && <span className="text-[9px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded-md font-mono uppercase font-black">Activa</span>}
                      </h4>
                      <p className="text-[10px] text-slate-400 max-w-xs mt-0.5 leading-relaxed">
                        Permite usar la cámara de tu celular o PC de manera inmediata al subir o escanear tus botellas y envases.
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 self-start sm:self-center w-full sm:w-auto">
                    {cameraStatus === "not_asked" && (
                      <button
                        onClick={handleTriggerCamera}
                        className="bg-emerald-600 hover:bg-emerald-550 text-white text-[11px] font-bold px-3.5 py-2 rounded-xl transition cursor-pointer flex items-center gap-1 hover:shadow-lg shadow-emerald-500/10 w-full justify-center"
                      >
                        Autorizar Cámara
                      </button>
                    )}
                    {cameraStatus === "requesting" && (
                      <span className="text-[11px] text-slate-400 font-mono flex items-center justify-center gap-1 animate-pulse py-2">
                        ⌛ Probando cámara...
                      </span>
                    )}
                    {cameraStatus === "granted" && (
                      <span className="text-[11px] text-emerald-400 font-bold bg-emerald-500/15 border border-emerald-500/30 px-3 py-1.5 rounded-xl flex items-center justify-center gap-1 select-none">
                        ✓ Concedido
                      </span>
                    )}
                    {cameraStatus === "denied" && (
                      <button
                        onClick={handleTriggerCamera}
                        className="bg-amber-550/15 hover:bg-amber-550/25 border border-amber-550/30 text-amber-300 text-[11px] font-bold px-3.5 py-2 rounded-xl transition cursor-pointer flex items-center justify-center gap-1 w-full"
                        title="Puedes seguir subiendo tus archivos"
                      >
                        Reintentar / Omitir
                      </button>
                    )}
                  </div>
                </div>

                {/* 3. Microphone Access */}
                <div className="bg-slate-950/50 border border-white/5 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-emerald-500/20 transition-all duration-300">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 bg-rose-600/15 border border-rose-500/30 text-rose-400 rounded-xl shrink-0">
                      <Mic className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white flex items-center gap-1.5 font-display">
                        Micrófono del Dispositivo
                        {microphoneStatus === "granted" && <span className="text-[9px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded-md font-mono uppercase font-black">Activo</span>}
                      </h4>
                      <p className="text-[10px] text-slate-400 max-w-xs mt-0.5 leading-relaxed">
                        Esencial para dictar tus preguntas por voz a Ambientalito en el chat de consultas automatizadas.
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 self-start sm:self-center w-full sm:w-auto">
                    {microphoneStatus === "not_asked" && (
                      <button
                        onClick={handleTriggerMicrophone}
                        className="bg-emerald-600 hover:bg-emerald-550 text-white text-[11px] font-bold px-3.5 py-2 rounded-xl transition cursor-pointer flex items-center gap-1 hover:shadow-lg shadow-emerald-500/10 w-full justify-center"
                      >
                        Autorizar Micrófono
                      </button>
                    )}
                    {microphoneStatus === "requesting" && (
                      <span className="text-[11px] text-slate-400 font-mono flex items-center justify-center gap-1 animate-pulse py-2">
                        ⌛ Probando micrófono...
                      </span>
                    )}
                    {microphoneStatus === "granted" && (
                      <span className="text-[11px] text-emerald-400 font-bold bg-emerald-500/15 border border-emerald-500/30 px-3 py-1.5 rounded-xl flex items-center justify-center gap-1 select-none">
                        ✓ Concedido
                      </span>
                    )}
                    {microphoneStatus === "denied" && (
                      <button
                        onClick={handleTriggerMicrophone}
                        className="bg-amber-550/15 hover:bg-amber-550/25 border border-amber-550/30 text-amber-300 text-[11px] font-bold px-3.5 py-2 rounded-xl transition cursor-pointer flex items-center justify-center gap-1 w-full"
                        title="Puedes seguir escribiendo tus preguntas"
                      >
                        Reintentar / Omitir
                      </button>
                    )}
                  </div>
                </div>

                {/* Info Text Warning Area */}
                {permissionErrorText && (
                  <div className="p-3.5 bg-amber-500/10 border border-amber-500/25 rounded-xl text-[10px] text-amber-300 leading-relaxed font-sans animate-fade-in flex items-start gap-2">
                    <span>⚠️</span>
                    <p>{permissionErrorText}</p>
                  </div>
                )}

                {/* Sapo's speech bubble explaining fallbacks */}
                <div className="bg-emerald-950/20 border border-emerald-900/30 p-3 rounded-2xl flex items-start gap-2.5">
                  <span className="text-xl">🐸</span>
                  <div className="text-[10px] text-emerald-300 italic leading-relaxed">
                    "Ningún permiso es obligatorio. Si no compartes tu ubicación, tus registros se guardan igual, pero no aparecen en el mapa. Tu historial se queda en este dispositivo."
                  </div>
                </div>
              </div>

              {/* Bottom Complete Onboarding Button */}
              <div className="mt-8 pt-5 border-t border-white/5 relative z-10 flex flex-col gap-2 text-center">
                <button
                  onClick={handleCompleteOnboarding}
                  className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-550 hover:to-teal-550 text-white font-black py-3 rounded-2xl text-xs tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2 hover:scale-[1.01] hover:shadow-xl hover:shadow-emerald-950/20 font-display uppercase font-bold"
                >
                  <span>Iniciar Experiencia Ambientalito 🍀</span>
                </button>
                <p className="text-[9px] text-slate-500 text-center select-none mt-1">
                  Al continuar, aceptas la configuración y validación de sensores del navegador.
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Immersive Frosted Background Blurs */}
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-emerald-400 rounded-full blur-[120px] opacity-15 pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-sky-400 rounded-full blur-[120px] opacity-15 pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-teal-500 rounded-full blur-[160px] opacity-10 pointer-events-none" />

      {/* Upper Navigation Header */}
      <header className="relative md:sticky md:top-0 z-40 bg-slate-950/40 backdrop-blur-xl border-b border-white/10 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-1 bg-emerald-950/40 rounded-xl border border-emerald-500/30 shadow-md shadow-emerald-500/5 hover:scale-105 transition-transform duration-300">
              <SapoLogo className="w-8 h-8 select-none" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-white font-display flex items-center gap-1.5">
                Ambientalito <span className="text-emerald-400 text-sm animate-pulse">🍀</span> <span className="opacity-70 text-xs font-sans font-normal hidden sm:inline-block">| Diagnóstico & Gestión de Residuos</span>
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {profile && (
              <button
                type="button"
                onClick={() => setWelcome("choose")}
                aria-label={`Perfil: ${PROFILES[profile].name}. Cambiar`}
                className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
              >
                <span aria-hidden="true">{PROFILES[profile].icon}</span>
                <span className="hidden sm:inline">{PROFILES[profile].name}</span>
              </button>
            )}
            <InstallButton />
          </div>
        </div>
      </header>

      {/* Main Container Layout */}
      <main className="max-w-6xl mx-auto px-4 md:px-6 mt-8">
        
        {/* TAB CONTROLS (Pill-shape switcher) */}
        <nav className={`mb-6 grid gap-1 rounded-2xl border border-white/5 bg-slate-900/60 p-1.5 ${menu.length > 8 ? "grid-cols-5 md:grid-cols-9" : "grid-cols-4 md:grid-cols-8"}`} aria-label="Secciones">
          {menu.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => { setStartGame(undefined); setActiveTab(tab.id); }}
                aria-current={isActive ? "page" : undefined}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl px-1 py-2.5 text-xs font-semibold transition cursor-pointer ${
                  isActive ? "bg-emerald-600 text-white" : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                <span className="text-lg leading-none" aria-hidden="true">{tab.icon}</span>
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Section Grid or Upcycling Workspace */}
        {activeTab === "inicio" ? (
          <Inicio key={profile ?? "invitado"} profile={profile ?? "invitado"} onOpen={openTab} onChangeProfile={() => setWelcome("choose")} />
        ) : activeTab === "game" ? (
          ownGames ? <Juegos key={`${ownGames}-${startGame}`} career={ownGames} initial={startGame} /> : <AmbientalitoGame />
        ) : activeTab === "bitacora" ? (
          <Bitacora onOpenWash={() => openTab("agro")} />
        ) : activeTab === "mezcla" ? (
          <Mezcla />
        ) : activeTab === "denuncia" ? (
          <Denuncia />
        ) : activeTab === "agro" ? (
          <AgroGuide wasteFirst={profile === "agroecologia"} />
        ) : activeTab === "normas" ? (
          <Normas />
        ) : activeTab === "upcycling" ? (
          <CircularProjects career={ownGames ?? undefined} />
        ) : activeTab === "map" ? (
          <EcuadorMap 
            history={history} 
            onClearHistory={() => updateAndSaveHistory([])} 
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT PANEL: SCANNER + ANALYSIS RESULTS (8 Columns) */}
          <section className="lg:col-span-7 space-y-6">
            
            {activeTab === "scanner" ? (
              <>
                {/* Active Workspace Container */}
                <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 shadow-2xl overflow-hidden relative">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-4 bg-emerald-500 rounded-full" />
                  <h2 className="text-sm font-bold font-display text-white">
                    {image ? "Imagen Seleccionada" : "Escáner Óptico de Residuos"}
                  </h2>
                </div>
                {image && !isAnalyzing && (
                  <div className="flex items-center gap-3">
                    {/* Bounding Box Toggle Switch */}
                    {analysisResult?.detected && analysisResult.classifications && analysisResult.classifications.length > 0 && (
                      <button
                        onClick={() => setShowBoundingBoxes(!showBoundingBoxes)}
                        className={`text-xs font-semibold py-1 px-2.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer border ${
                          showBoundingBoxes 
                            ? "bg-slate-500/20 border-slate-500/35 text-teal-300 hover:bg-slate-500/30" 
                            : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/15"
                        }`}
                        title="Alternar etiquetas visuales sobre la imagen"
                      >
                        <span className="text-[11px]">🎯</span>
                        <span>{showBoundingBoxes ? "Ocultar Etiquetas" : "Mostrar Etiquetas"}</span>
                      </button>
                    )}
                    <button 
                      onClick={handleReset}
                      className="text-xs font-semibold text-emerald-450 hover:text-emerald-300 hover:underline flex items-center gap-1 cursor-pointer transition py-1 px-2.5 rounded-lg hover:bg-white/5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Nuevo Escaneo
                    </button>
                  </div>
                )}
              </div>

              {/* Work modes: Upload or Active Results View */}
              {!image && (
                <div 
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  className="border-2 border-white/10 border-dashed rounded-2xl p-8 hover:border-emerald-500 hover:bg-emerald-500/5 transition-all duration-200 flex flex-col items-center justify-center text-center cursor-pointer group"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*"
                    className="hidden"
                  />
                  
                  <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center justify-center mb-4 shadow-lg group-hover:scale-105 transition-all">
                    <Upload className="w-6 h-6 text-emerald-350" />
                  </div>

                  <h3 className="text-xs font-bold text-white mb-1 font-display">
                    Arrastra una foto aquí o haz clic para subir
                  </h3>
                  <p className="text-[10px] text-slate-400 max-w-[240px] mb-6 leading-relaxed">
                    Sube una foto clara de una botella, bolsa, cartón, metal u otro desperdicio para clasificarlo.
                  </p>
                </div>
              )}

              {/* Selected Image Preview with analysis overlay loading screen */}
              {image && (
                <div className="relative aspect-4/3 rounded-2xl overflow-hidden border border-white/10 shadow-xl bg-slate-950">
                  {image === "manual" ? (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-950 to-emerald-950/45 p-6 relative">
                      <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ backgroundImage: "radial-gradient(#10b981 1px, transparent 1px)", backgroundSize: "16px 16px" }} />
                      <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-3xl mb-4 shadow-[0_0_20px_rgba(16,185,129,0.1)] ${theme.bg} ${theme.border}`}>
                        <span className="leading-none">{theme.icon}</span>
                      </div>
                      <h4 className="text-sm font-bold font-display text-white mb-1">
                        Cálculo Manual Registrado
                      </h4>
                      <p className="text-[11px] text-slate-400 font-sans max-w-xs text-center leading-relaxed">
                        Este registro fue calculado utilizando la calculadora interactiva manual para {activeClassification?.spanishMaterialName || "tus residuos"}.
                      </p>
                      
                      <div className="mt-5 flex gap-4">
                        <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-2 flex flex-col items-center min-w-[80px]">
                          <span className="text-[9px] text-slate-400 uppercase font-mono tracking-wider font-semibold">Peso total</span>
                          <span className="text-xs font-bold text-white font-mono mt-0.5">{activeClassification?.weightGrams || 0}g</span>
                        </div>
                        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-2 flex flex-col items-center min-w-[80px]">
                          <span className="text-[9px] text-emerald-400 uppercase font-mono tracking-wider font-semibold">Ahorro CO₂</span>
                          <span className="text-xs font-bold text-emerald-300 font-mono mt-0.5">{Math.round(activeClassification?.co2OffsetGrams || 0)}g</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <img 
                      src={image} 
                      alt="Imagen de desecho" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  )}

                  {/* Bounding Boxes Layer */}
                  {!isAnalyzing && showBoundingBoxes && analysisResult?.detected && analysisResult.classifications && (
                    <div className="absolute inset-0 z-10 pointer-events-auto">
                      {analysisResult.classifications.map((item, idx) => {
                        if (!item.boundingBox || item.boundingBox.length !== 4) return null;
                        const [ymin, xmin, ymax, xmax] = item.boundingBox;
                        
                        // Normalized 0-1000 scale to percentages
                        const top = Math.max(0, Math.min(100, ymin / 10));
                        const left = Math.max(0, Math.min(100, xmin / 10));
                        const height = Math.max(1, Math.min(100, (ymax - ymin) / 10));
                        const width = Math.max(1, Math.min(100, (xmax - xmin) / 10));
                        const isActive = idx === activeItemIndex;
                        
                        const itemTheme = CATEGORY_THEMES[item.recyclingCategory] || CATEGORY_THEMES.other;
                        
                        // Select styling according to category
                        let borderClass = "";
                        let bgClass = "";
                        
                        switch (item.recyclingCategory) {
                          case "plastic":
                            borderClass = isActive ? "border-blue-400 ring-4 ring-blue-500/20 z-30 scale-[1.01]" : "border-blue-500/50 hover:border-blue-400";
                            bgClass = isActive ? "bg-blue-500/10" : "bg-blue-500/5 hover:bg-blue-500/10";
                            break;
                          case "glass":
                            borderClass = isActive ? "border-teal-400 ring-4 ring-teal-500/20 z-30 scale-[1.01]" : "border-teal-500/50 hover:border-teal-400";
                            bgClass = isActive ? "bg-teal-500/10" : "bg-teal-500/5 hover:bg-teal-500/10";
                            break;
                          case "metal":
                            borderClass = isActive ? "border-slate-300 ring-4 ring-slate-500/20 z-30 scale-[1.01]" : "border-slate-500/50 hover:border-slate-400";
                            bgClass = isActive ? "bg-slate-500/10" : "bg-slate-500/5 hover:bg-slate-500/10";
                            break;
                          case "paper":
                            borderClass = isActive ? "border-amber-400 ring-4 ring-amber-500/20 z-30 scale-[1.01]" : "border-amber-550/50 hover:border-amber-400";
                            bgClass = isActive ? "bg-amber-500/10" : "bg-amber-500/5 hover:bg-amber-500/10";
                            break;
                          case "organic":
                            borderClass = isActive ? "border-emerald-400 ring-4 ring-emerald-500/20 z-30 scale-[1.01]" : "border-emerald-500/50 hover:border-emerald-400";
                            bgClass = isActive ? "bg-emerald-500/10" : "bg-emerald-500/5 hover:bg-emerald-500/10";
                            break;
                          case "agro":
                            borderClass = isActive ? "border-orange-400 ring-4 ring-orange-500/20 z-30 scale-[1.01]" : "border-orange-500/50 hover:border-orange-400";
                            bgClass = isActive ? "bg-orange-500/10" : "bg-orange-500/5 hover:bg-orange-500/10";
                            break;
                          case "hazardous":
                            borderClass = isActive ? "border-red-400 ring-4 ring-red-500/20 z-30 scale-[1.01]" : "border-red-500/50 hover:border-red-400";
                            bgClass = isActive ? "bg-red-500/10" : "bg-red-500/5 hover:bg-red-500/10";
                            break;
                          default:
                            borderClass = isActive ? "border-zinc-450 ring-4 ring-zinc-500/20 z-30 scale-[1.01]" : "border-zinc-500/50 hover:border-zinc-400";
                            bgClass = isActive ? "bg-zinc-500/10" : "bg-zinc-500/5 hover:bg-zinc-500/10";
                        }
                        
                        return (
                          <div
                            key={idx}
                            style={{
                              top: `${top}%`,
                              left: `${left}%`,
                              height: `${height}%`,
                              width: `${width}%`,
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveItemIndex(idx);
                              setIsCorrecting(false);
                            }}
                            className={`absolute border-2 ${borderClass} ${bgClass} transition-all duration-300 rounded-lg cursor-pointer group/box flex flex-col justify-start`}
                            title={`${item.spanishMaterialName} (${item.confidence}%)`}
                          >
                            {/* Overlay Label on top of the box boundary */}
                            <div 
                              className={`absolute -top-7 left-0 flex items-center gap-1.5 px-2 py-1 rounded text-[10px] font-bold shadow-lg select-none pointer-events-none whitespace-nowrap z-35 transition-transform ${
                                isActive ? "scale-105 border border-emerald-500/30" : "scale-95 group-hover/box:scale-100 opacity-95 group-hover/box:opacity-100"
                              }`}
                              style={{
                                backgroundColor: isActive ? "#047857" : "#1e293b",
                                color: "#ffffff",
                              }}
                            >
                              <span>{itemTheme.icon}</span>
                              <span>{item.spanishMaterialName}</span>
                              <span className="opacity-80 text-[8px] font-mono">({item.confidence}%)</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Progressive loading overlay screen */}
                  {isAnalyzing && (
                    <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md flex flex-col items-center justify-center text-white p-6 z-40">
                      <div className="relative mb-6">
                        <div className="w-16 h-16 rounded-full border-4 border-emerald-550/20 border-t-emerald-400 animate-spin" />
                        <Leaf className="w-6 h-6 text-emerald-400 absolute inset-0 m-auto animate-pulse" />
                      </div>
                      <h3 className="text-xs font-bold font-mono text-emerald-350 uppercase tracking-widest animate-pulse">
                        Analizando residuo
                      </h3>
                      <p className="text-xs text-slate-300 font-sans mt-2.5 max-w-xs text-center leading-relaxed">
                        {analysisSteps}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Handle request errors */}
              {errorMessage && (
                <div role="alert" className="mt-4 p-4 bg-red-950/40 border border-red-500/20 rounded-xl text-red-200 text-xs flex gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                  <div className="space-y-2">
                    <p>{errorMessage}</p>
                    {image && image !== "manual" && !isAnalyzing && !analysisResult && (
                      <button
                        type="button"
                        onClick={() => triggerAnalysis(image)}
                        className="font-bold text-white bg-red-500/30 hover:bg-red-500/50 border border-red-400/40 rounded-lg px-3 py-1.5 cursor-pointer transition"
                      >
                        Reintentar
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* ANALYSIS RESPONSE RESULTS PANEL */}
            <AnimatePresence mode="wait">
              {analysisResult && !isAnalyzing && (
                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.3 }}
                  className="space-y-6"
                >
                  
                  {/* Outer Non-detected Alert Banner */}
                  {!analysisResult.detected || !analysisResult.classifications || analysisResult.classifications.length === 0 ? (
                    <div className="bg-emerald-500/5 backdrop-blur-md border border-emerald-500/20 rounded-3xl p-6 text-center shadow-lg max-w-lg mx-auto animate-fade-in">
                      <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-500/20">
                        <SapoLogo className="w-11 h-11 animate-bounce" />
                      </div>
                      <h3 className="text-base font-black font-display text-emerald-350 mb-2">
                        No reconocí ningún residuo en la foto
                      </h3>
                      <p className="text-xs text-slate-200 leading-relaxed font-medium mb-3">
                        Puede que no haya residuos, o que la imagen no se vea con suficiente claridad.
                      </p>
                      <p className="text-[11px] text-slate-400 leading-relaxed italic bg-emerald-950/20 py-2 px-3 rounded-xl border border-emerald-900/40">
                        💡 Acércate más, usa buena luz y centra el objeto. Luego toca "Nuevo Escaneo".
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Multi-item detection selector tab header */}
                      <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-3xl p-5 shadow-lg">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block mb-3 font-mono">
                          Residuos detectados simultáneamente ({analysisResult.classifications.length})
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {analysisResult.classifications.map((item, idx) => {
                            const itemTheme = CATEGORY_THEMES[item.recyclingCategory] || CATEGORY_THEMES.other;
                            const isActive = idx === activeItemIndex;
                            return (
                              <button
                                key={idx}
                                onClick={() => { setActiveItemIndex(idx); setIsCorrecting(false); }}
                                className={`px-3.5 py-2 rounded-xl text-xs font-bold font-display transition-all duration-200 border flex items-center gap-2 cursor-pointer ${
                                  isActive
                                    ? "bg-emerald-500/20 border-emerald-500/50 text-white shadow-md scale-105"
                                    : "bg-white/5 border-white/5 text-slate-300 hover:bg-white/10 hover:border-white/10"
                                }`}
                              >
                                <span className="text-[13px]">{itemTheme.icon}</span>
                                <span className="max-w-[120px] truncate">{item.spanishMaterialName}</span>
                                <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded ${
                                  isActive ? "bg-emerald-500/30 text-emerald-300" : "bg-white/10 text-slate-400"
                                }`}>
                                  {item.confidence}%
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {activeClassification && (() => {
                        const weightGrams = activeClassification.weightGrams ?? (
                          activeClassification.recyclingCategory === "plastic" ? 40 :
                          activeClassification.recyclingCategory === "glass" ? 350 :
                          activeClassification.recyclingCategory === "metal" ? 15 :
                          activeClassification.recyclingCategory === "paper" ? 180 :
                          activeClassification.recyclingCategory === "organic" ? 85 : 50
                        );

                        const impact = computeImpact(activeClassification.recyclingCategory, weightGrams, activeClassification.recyclable, activeClassification.materialType);
                        const material = MATERIALS[impact.materialType];
                        const co2OffsetGrams = activeClassification.co2OffsetGrams ?? impact.co2OffsetGrams;
                        const co2OffsetEstimate = activeClassification.co2OffsetEstimate ?? impact.co2OffsetEstimate;
                        const equivalentKm = activeClassification.equivalentKm ?? impact.equivalentKm;
                        const equivalentTrees = activeClassification.equivalentTrees ?? impact.equivalentTrees;
                        const binInfo = CATEGORIES[activeClassification.recyclingCategory] || CATEGORIES.other;
                        const bin = activeClassification.recyclable || isSpecialHandling(activeClassification.recyclingCategory) ? binInfo : CATEGORIES.other;

                        const adviceText = activeClassification.ambientalitoAdvice ?? (
                          activeClassification.recyclingCategory === "plastic" ? "¡Hola! Soy Ambientalito 🌱. Este plástico PET puede tardar o acumularse 450 años en descomponerse, ¡pero reciclado evitamos contaminar nuestros hermosos océanos! Aplástalo firmemente. ♻️" :
                          activeClassification.recyclingCategory === "glass" ? "¡Hola! Soy Ambientalito 🍾. ¡El vidrio reciclado ahorra suficiente energía para encender una bombilla por horas! No olvides quitar la chapa metálica antes de depositarlo. 🌍" :
                          activeClassification.recyclingCategory === "metal" ? "¡Hola! Soy Ambientalito 🥫. ¡El aluminio se recicla infinitas veces con un 95% de ahorro energético! Ideal para darle una segunda vida hoy mismo. ♻️" :
                          activeClassification.recyclingCategory === "paper" ? "¡Hola! Soy Ambientalito 📦. Si doblas esta caja de cartón y la mantienes seca, evitamos que ocupe espacio y protegemos valiosos recursos forestales. 🌱" :
                          "¡Hola! Soy Ambientalito 🌱. Cada desecho remediado y clasificado en su respectivo depósito es un voto de confianza por nuestro hermoso planeta. ¡Sigamos cuidando la Tierra juntos! 🌍♻️"
                        );

                        return (
                          <div className="space-y-6">
                            {/* Material Overview Panel */}
                            <div className={`rounded-3xl border p-6 shadow-xl ${theme.bg} ${theme.border} transition-colors duration-300`}>
                              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                                <span className="px-3.5 py-1 rounded-full text-xs font-bold border border-white/10 flex items-center gap-1.5 bg-white/10 text-white backdrop-blur-md shadow-sm font-display">
                                  <span>{theme.icon}</span>
                                  {theme.label}
                                </span>

                                <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${
                                  activeClassification.recyclable 
                                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 animate-pulse" 
                                    : "bg-red-500/20 text-red-350 border border-red-500/30"
                                }`}>
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  {activeClassification.recyclable ? "Aprovechable" : isSpecialHandling(activeClassification.recyclingCategory) ? "Manejo especial" : "No reciclable"}
                                </span>
                              </div>

                              <h2 className="text-xl font-bold font-display text-white mb-1">
                                {activeClassification.spanishMaterialName}
                              </h2>
                              <p className="text-xs text-emerald-300 font-mono italic mb-4">
                                Clasificación: {activeClassification.material} • Confianza: {activeClassification.confidence}%
                              </p>

                              {analysisResult.needsReview && (
                                <p className="text-[11px] text-amber-200 bg-amber-500/10 border border-amber-500/25 rounded-lg px-3 py-2 mb-3">
                                  Las revisiones de la IA no coincidieron del todo. Verifica este resultado antes de confirmarlo.
                                </p>
                              )}
                              {activeClassification.confidence < 60 && (
                                <p className="text-[11px] text-amber-200 bg-amber-500/10 border border-amber-500/25 rounded-lg px-3 py-2 mb-3">
                                  La IA no está segura de este resultado. Verifícalo o toma otra foto más clara.
                                </p>
                              )}

                              <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl p-3">
                                <span className="w-7 h-8 rounded-b-lg rounded-t-sm border-2 border-white/50 shrink-0" style={{ backgroundColor: bin.binHex }} aria-hidden="true" />
                                <div>
                                  <p className="text-xs font-bold text-white">{bin.binLabel}</p>
                                  <button type="button" onClick={() => setActiveTab("normas")} className="text-left text-xs text-emerald-300 underline underline-offset-2 cursor-pointer">Según {bin.standard}</button>
                                </div>
                              </div>

                              {activeClassification.isAgrochemical && (
                                <button type="button" onClick={() => setActiveTab("agro")} className="mt-3 flex w-full items-center justify-between gap-3 rounded-xl bg-orange-500 px-4 py-3 text-left text-sm font-bold text-slate-950 hover:bg-orange-400 cursor-pointer">
                                  Hacer el triple lavado paso a paso
                                  <ChevronRight className="h-5 w-5 shrink-0" />
                                </button>
                              )}

                              {!activeClassification.material.startsWith("MANUAL_") && (
                                <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs">
                                  {activeClassification.review && !isCorrecting ? (
                                    <div className="flex items-center justify-between gap-3">
                                      <span className="font-semibold text-emerald-200">
                                        {activeClassification.review === "confirmed" ? "✓ Confirmado por ti" : "✓ Corregido por ti"}
                                      </span>
                                      <button type="button" onClick={() => setIsCorrecting(true)} className="text-slate-300 underline cursor-pointer">Cambiar</button>
                                    </div>
                                  ) : isCorrecting ? (
                                    <>
                                      <p className="font-semibold text-white mb-2">¿Qué es en realidad?</p>
                                      <div className="flex flex-wrap gap-2">
                                        {CATEGORY_KEYS.map((key) => (
                                          <button key={key} type="button" onClick={() => handleReview(key)} className="px-3 py-2 rounded-lg border border-white/15 bg-white/10 hover:bg-white/20 text-white font-semibold cursor-pointer">
                                            {CATEGORY_THEMES[key].icon} {CATEGORIES[key].label}
                                          </button>
                                        ))}
                                      </div>
                                    </>
                                  ) : (
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-semibold text-white mr-auto">¿La IA acertó?</span>
                                      <button type="button" onClick={() => handleReview(activeClassification.recyclingCategory)} className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer">Sí</button>
                                      <button type="button" onClick={() => setIsCorrecting(true)} className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white font-bold cursor-pointer">No, corregir</button>
                                    </div>
                                  )}
                                </div>
                              )}

                              <div className="border-t border-white/10 my-4" />

                              <p className="text-xs leading-relaxed text-slate-200 font-sans">
                                {activeClassification.summaryText}
                              </p>
                            </div>

                            {/* Ambientalito chat recommendation bubble */}
                            <div className="relative bg-teal-500/10 backdrop-blur-md border border-teal-500/20 rounded-3xl p-5 flex items-start gap-4 shadow-xl overflow-hidden">
                              <div className="absolute top-0 right-0 w-24 h-24 bg-teal-500/5 rounded-full blur-2xl pointer-events-none" />
                              <div className="w-12 h-12 rounded-full bg-teal-500/20 border border-teal-500/30 flex items-center justify-center shrink-0 select-none shadow">
                                <SapoLogo className="w-9 h-9" />
                              </div>
                              <div className="space-y-1">
                                <h4 className="text-xs font-bold font-display text-emerald-300 flex items-center gap-1.5 leading-none">
                                  <span>Ambientalito dice... 💚</span>
                                  <span className="text-[9px] bg-emerald-400/20 text-emerald-200 px-1.5 py-0.5 rounded font-mono font-medium">IA</span>
                                </h4>
                                <p className="text-xs leading-relaxed text-slate-200 font-sans italic font-normal pt-1">
                                  "{adviceText}"
                                </p>
                              </div>
                            </div>

                            {/* Bento Grid: 4 Ecological Impact Metrics */}
                            <div className="space-y-3">
                              <h3 className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 mb-1 font-mono">
                                Reporte de Impacto Ambiental (Cálculos de Ambientalito)
                              </h3>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                
                                {/* 1. Tiempo de degradación */}
                                <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-2xl p-4.5 shadow-lg flex items-start gap-3 hover:border-white/20 transition-all duration-300">
                                  <div className="p-3 bg-teal-500/20 border border-teal-500/30 rounded-xl text-teal-350 shrink-0">
                                    <Clock className="w-5 h-5 text-teal-350" />
                                  </div>
                                  <div>
                                    <h4 className="text-[10px] uppercase font-bold text-teal-300 tracking-wider font-mono">Tiempo de Degradación</h4>
                                    <p className="text-sm font-bold font-display text-white mt-0.5">{activeClassification.degradationTime}</p>
                                    <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">
                                      Dato orientativo: cambia según el ambiente.
                                    </p>
                                  </div>
                                </div>

                                {/* 2. Peso Estimado */}
                                <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-2xl p-4.5 shadow-lg flex items-start gap-3 hover:border-white/20 transition-all duration-300">
                                  <div className="p-3 bg-purple-500/20 border border-purple-500/30 rounded-xl text-purple-350 shrink-0">
                                    <Scale className="w-5 h-5 text-purple-350" />
                                  </div>
                                  <div>
                                    <h4 className="text-[10px] uppercase font-bold text-purple-300 tracking-wider font-mono">Peso del Residuo</h4>
                                    <p className="text-sm font-bold font-display text-white mt-0.5">~{weightGrams} gramos</p>
                                    <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">
                                      Peso neto aproximado de este artículo para calcular las equivalencias de CO₂ evitado.
                                    </p>
                                  </div>
                                </div>

                                {/* 3. Mitigación CO2 */}
                                <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-2xl p-4.5 shadow-lg flex items-start gap-3 hover:border-white/20 transition-all duration-300">
                                  <div className="p-3 bg-emerald-500/20 border border-emerald-500/30 rounded-xl text-emerald-350 shrink-0">
                                    <Leaf className="w-5 h-5 text-emerald-305" />
                                  </div>
                                  <div>
                                    <h4 className="text-[10px] uppercase font-bold text-emerald-300 tracking-wider font-mono">Gases de Efecto Invernadero</h4>
                                    <p className="text-sm font-bold font-display text-white mt-0.5">{co2OffsetEstimate}</p>
                                    <p className="text-[9px] text-slate-400 mt-1 leading-normal">
                                      {activeClassification.recyclable && material.epaName
                                        ? `${material.label}: ${co2Factor(impact.materialType).toFixed(2)} kg de CO₂e por kg (EPA WARM v16).`
                                        : "La EPA no tiene un factor aplicable a este caso."}
                                      {activeClassification.recyclable && material.epaName && material.note ? ` ${material.note}` : ""}
                                    </p>
                                  </div>
                                </div>

                                {/* 4. Equivalencias */}
                                <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-2xl p-4.5 shadow-lg flex items-start gap-3 hover:border-white/20 transition-all duration-300">
                                  <div className="p-3 bg-sky-500/20 border border-sky-500/30 rounded-xl text-sky-350 shrink-0">
                                    <TreePine className="w-5 h-5 text-sky-350" />
                                  </div>
                                  <div>
                                    <h4 className="text-[10px] uppercase font-bold text-sky-300 tracking-wider font-mono">Huella Verde Equivalente</h4>
                                    <div className="mt-1 space-y-1">
                                      <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                                        <Car className="w-3.5 h-3.5 text-slate-400" />
                                        <span>{equivalentKm} km</span>
                                        <span className="text-[9.5px] text-slate-400 font-normal">en auto evitados</span>
                                      </div>
                                      <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                                        <TreePine className="w-3.5 h-3.5 text-emerald-450" />
                                        <span>{equivalentTrees} días-árbol</span>
                                        <span className="text-[9.5px] text-slate-400 font-normal">de absorción diaria</span>
                                      </div>
                                    </div>
                                    <p className="text-[8.5px] text-slate-400 mt-1 leading-normal">
                                      Con las equivalencias de la EPA.
                                    </p>
                                  </div>
                                </div>

                              </div>
                            </div>

                            {/* Step-by-Step interactive instructions */}
                            <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 shadow-lg">
                              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-4 flex items-center justify-between">
                                <span className="flex items-center gap-1.5">
                                  <span>Plan de Acción de 3 Pasos</span>
                                </span>
                                <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1 normal-case leading-none">
                                  <Info className="w-3.5 h-3.5 text-slate-400" />
                                  Marca para completar
                                </span>
                              </h3>
                              <div className="space-y-3">
                                {activeClassification.instructions?.map((step, idx) => {
                                  const stepKey = `${activeItemIndex}-${idx}`;
                                  const isCompleted = !!completedSteps[stepKey];
                                  return (
                                    <div 
                                      key={idx} 
                                      onClick={() => toggleStepCompleted(idx)}
                                      className={`p-3.5 rounded-xl border flex gap-3 cursor-pointer select-none transition-all duration-200 ${
                                        isCompleted 
                                          ? "bg-white/5 border-white/5 text-slate-500 line-through" 
                                          : "bg-emerald-500/5 border-white/10 text-slate-200 hover:border-emerald-500/30"
                                      }`}
                                    >
                                      <div className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition ${
                                        isCompleted 
                                          ? "bg-emerald-600 border-emerald-600 text-white" 
                                          : "bg-white/5 border-white/20 text-transparent"
                                      }`}>
                                        <CheckCircle2 className="w-3.5 h-3.5 text-current stroke-[3px]" />
                                      </div>
                                      <p className="text-xs leading-relaxed font-sans font-medium">{step}</p>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Benefits Section */}
                            <div className="bg-emerald-500/10 backdrop-blur-2xl border border-emerald-500/20 rounded-3xl p-6 shadow-lg relative overflow-hidden">
                              <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />
                              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300 mb-2.5 flex items-center gap-1.5 font-display">
                                <TrendingUp className="w-4 h-4 text-emerald-400" />
                                Beneficio Ecológico Circular
                              </h3>
                              <p className="text-xs leading-relaxed text-slate-200 font-sans">
                                {activeClassification.benefits}
                              </p>
                            </div>
                          </div>
                        );
                      })()}

                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
            </>
            ) : (
              <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 shadow-2xl relative overflow-hidden space-y-6 animate-fade-in">
                {/* Category Glow color background */}
                <div 
                  className="absolute top-0 right-0 w-32 h-32 rounded-full blur-[80px] opacity-15 pointer-events-none transition-all duration-500"
                  style={{ backgroundColor: manualCategory === "plastic" ? "#3b82f6" : manualCategory === "glass" ? "#ffffff" : manualCategory === "metal" ? "#d4d4d8" : manualCategory === "paper" ? "#9ca3af" : "#10b981" }}
                />

                {/* Toast notifier on success */}
                {showSuccessToast && (
                  <div className="p-4 bg-emerald-550/15 border border-emerald-500/30 text-emerald-200 rounded-2xl flex items-start gap-3 animate-pulse shadow-lg">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-bold font-display text-white">¡Residuo registrado con éxito! 🌱</h4>
                      <p className="text-[10px] mt-0.5 leading-relaxed text-emerald-300">
                        El impacto ecológico de {manualQuantity}x {manualItemName} se ha sumado a tus estadísticas acumuladas en el panel derecho.
                      </p>
                    </div>
                  </div>
                )}

                {/* Header title */}
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-2xl border flex items-center justify-center transition-all ${CATEGORY_THEMES[manualCategory]?.bg || "bg-emerald-500/10"} ${CATEGORY_THEMES[manualCategory]?.border || "border-emerald-500/30"} ${CATEGORY_THEMES[manualCategory]?.text || "text-emerald-200"}`}>
                    <Calculator className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold font-display text-white">Calculadora de Impacto Circular</h3>
                    <p className="text-xs text-slate-450 font-sans mt-0.5 leading-relaxed">
                      Determina el CO₂ evitado estimando el tipo, pesaje y unidades de tus residuos a la mano.
                    </p>
                  </div>
                </div>

                {/* 1. Category selector */}
                <div className="space-y-2.5">
                  <label className="text-[10px] font-mono tracking-wider uppercase font-semibold text-slate-450">1. Tipo de Residuo</label>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {MANUAL_CATEGORIES.map((cat) => {
                      const theme = CATEGORY_THEMES[cat];
                      const isSelected = manualCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            selectManualCategory(cat);
                          }}
                          className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all text-center cursor-pointer ${
                            isSelected 
                              ? `${theme.bg} ${theme.border} ${theme.text} scale-[1.02] ring-1 ring-emerald-500/20`
                              : "bg-white/5 border-white/5 text-slate-400 hover:bg-white/10 hover:text-slate-200"
                          }`}
                        >
                          <span className="text-lg leading-none">{theme.icon}</span>
                          <span className="text-[10px] font-bold tracking-tight">{theme.label.split(" ")[0]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Presets & details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Left sub-column: presets list & custom description */}
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-mono tracking-wider uppercase font-semibold text-slate-450">2. Preset de Residuos Comunes</label>
                      <div className="flex flex-wrap gap-1.5 p-2 bg-slate-950/50 rounded-xl border border-white/5 max-h-[140px] overflow-y-auto custom-scrollbar">
                        {MANUAL_PRESETS[manualCategory].map((preset, idx) => {
                          const isPresetSelected = manualItemName === preset.name && manualUnitWeight === preset.weight;
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                setManualItemName(preset.name);
                                setManualUnitWeight(preset.weight);
                                setManualMaterial(preset.material);
                              }}
                              className={`text-[9.5px] px-2.5 py-1.5 rounded-lg border font-medium transition cursor-pointer select-none leading-tight ${
                                isPresetSelected
                                  ? "bg-emerald-550 border-emerald-500 text-white shadow-md shadow-emerald-900/10"
                                  : "bg-white/5 border-white/5 text-slate-350 hover:bg-white/10"
                              }`}
                            >
                              {preset.name.split(" (")[0]} ({preset.weight}g)
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-mono text-slate-400">Nombre personalizado (opcional)</label>
                      <input
                        type="text"
                        value={manualItemName}
                        onChange={(e) => setManualItemName(e.target.value)}
                        placeholder="Ej. Mi residuo limpio"
                        className="w-full text-xs font-semibold bg-slate-950/60 border border-white/10 rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-all font-sans"
                      />
                    </div>
                  </div>

                  {/* Right sub-column: sliders & quantities */}
                  <div className="space-y-4">
                    {/* Weight sliders */}
                    <div className="space-y-3">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-mono text-slate-400">Peso Unitario Estimado</label>
                          <span className="text-xs font-mono font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">
                            {manualUnitWeight} g
                          </span>
                        </div>
                        <input
                          type="range"
                          min="1"
                          max="1000"
                          value={manualUnitWeight}
                          onChange={(e) => setManualUnitWeight(parseInt(e.target.value, 10))}
                          className="w-full h-1 bg-slate-900 rounded-lg appearance-none cursor-ew-resize accent-emerald-550"
                        />
                      </div>

                      <div className="flex items-center gap-2 bg-slate-950/30 p-2.5 border border-white/5 rounded-xl">
                        <Scale className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="text-[10px] text-slate-400 leading-tight">
                          Peso total: <strong className="text-white font-mono">{calculatedManualWeight}g</strong> ({manualQuantity}x × {manualUnitWeight}g)
                        </span>
                      </div>
                    </div>

                    {/* Quantity selectors stepper */}
                    <div className="space-y-2">
                      <label className="text-[10px] font-mono text-slate-400">Cantidad de Unidades</label>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setManualQuantity(Math.max(0, manualQuantity - 1))}
                          className="w-10 h-10 rounded-xl border border-white/10 bg-white/5 text-slate-200 hover:bg-white/10 flex items-center justify-center transition cursor-pointer shrink-0"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        
                        <input
                          type="number"
                          min="0"
                          max="1000"
                          value={manualQuantity === 0 ? "" : manualQuantity}
                          placeholder="0"
                          onChange={(e) => {
                            const val = e.target.value === "" ? 0 : parseInt(e.target.value, 10);
                            if (!isNaN(val)) {
                              setManualQuantity(Math.max(0, val));
                            }
                          }}
                          className="flex-1 text-center font-mono font-bold text-xs bg-slate-950/60 border border-white/10 rounded-xl py-2 text-white focus:outline-none focus:border-emerald-500 transition-all font-sans"
                        />

                        <button
                          type="button"
                          onClick={() => setManualQuantity(manualQuantity + 1)}
                          className="w-10 h-10 rounded-xl border border-white/10 bg-white/5 text-slate-200 hover:bg-white/10 flex items-center justify-center transition cursor-pointer shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                  </div>
                </div>

                {/* Calculated savings metrics results layout panel */}
                <div className="p-4.5 rounded-2xl bg-slate-950/60 border border-white/5 divide-y divide-white/10 space-y-3.5">
                  <div className="pb-3 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-350">Reducción CO₂ Calculada:</span>
                    <div className="text-right">
                      <span className="text-base font-black text-emerald-400 font-mono tracking-tight flex items-center gap-1 justify-end animate-pulse-once">
                        <Leaf className="w-4 h-4 text-emerald-400" />
                        ~{Math.round(calculatedManualCo2)} g CO₂
                      </span>
                      <span className="text-xs text-slate-400 block leading-tight mt-0.5">{MATERIALS[manualMaterial].epaName ? `${MATERIALS[manualMaterial].label}: ${co2Factor(manualMaterial).toFixed(2)} kg/kg, EPA` : "Sin factor de la EPA"}</span>
                    </div>
                  </div>

                  {/* Estimación de ganancia económica */}
                  <div className="py-3 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-350 flex flex-col items-start">
                      <span>Ganancia Estimada (Ecuador):</span>
                      {EXAMPLE_PRICES[manualCategory] > 0 && (
                        <label className="mt-1 flex items-center gap-1.5 text-xs font-normal text-slate-300">
                          USD por kilo
                          <input type="number" min="0" step="0.01" inputMode="decimal" value={basePricePerKg} onChange={(e) => setPrices({ ...prices, [manualCategory]: Math.max(0, Number(e.target.value) || 0) })} className="w-20 rounded-lg border border-white/15 bg-slate-950 px-2 py-1.5 font-mono text-white" />
                        </label>
                      )}
                    </span>
                    <div className="text-right">
                      {basePricePerKg > 0 ? (
                        <>
                          <span className="text-base font-black text-cyan-400 font-mono tracking-tight flex items-center gap-1 justify-end">
                            <Coins className="w-4 h-4 text-cyan-400 animate-pulse" />
                            ${calculatedManualEarnings >= 0.01 ? calculatedManualEarnings.toFixed(2) : calculatedManualEarnings.toFixed(3)} USD
                          </span>
                          <span className="text-[9.5px] text-slate-400 block leading-tight mt-0.5">Precio de ejemplo: pon el de tu centro</span>
                        </>
                      ) : (
                        <>
                          <span className="text-xs font-bold text-violet-400 font-sans tracking-tight flex items-center gap-1 justify-end">
                            {manualCategory === "agro" ? "Entrega en acopio" : "Compost"}
                          </span>
                          <span className="text-[9.5px] text-slate-400 block leading-tight mt-0.5">No se vende</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="pt-3.5 grid grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-450 font-medium">
                        <Scale className="w-3.5 h-3.5 text-slate-500" />
                        <span>Masa total</span>
                      </div>
                      <p className="text-xs font-bold text-white font-mono">{calculatedManualWeight} g</p>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-450 font-medium">
                        <Car className="w-3.5 h-3.5 text-slate-500" />
                        <span>Auto evitado</span>
                      </div>
                      <p className="text-xs font-bold text-white font-mono">~{calculatedManualKm} km</p>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-450 font-medium">
                        <TreePine className="w-3.5 h-3.5 text-slate-500" />
                        <span>Días Árbol</span>
                      </div>
                      <p className="text-xs font-bold text-white font-mono">~{calculatedManualTrees} d</p>
                    </div>
                  </div>

                  <div className="pt-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1 text-[10.5px] text-slate-400">
                    <span className="flex items-center gap-1 text-slate-450">
                      <span>⏱️ Degradación en vertedero:</span>
                      <strong className="text-amber-300 font-semibold">{degradationLabel}</strong>
                    </span>
                    <button type="button" onClick={() => setActiveTab("normas")} className="text-xs text-emerald-300 underline underline-offset-2 cursor-pointer">Ver cómo se calcula</button>
                  </div>
                </div>

                {/* Guía de Gestión y Disposición Final (Checklist) */}
                <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[11px] font-mono tracking-wider uppercase font-bold text-emerald-400 flex items-center gap-1.5">
                      <span>📌 Guía de Gestión y Disposición Final</span>
                    </h4>
                    <span className="text-[9px] font-mono text-slate-400">
                      Criterios de disposición
                    </span>
                  </div>

                  {(() => {
                    const steps = DISPOSAL_STEPS[manualCategory] || [];
                    const totalSteps = steps.length;
                    const completedStepsCount = steps.filter((_, idx) => manualCompletedSteps[`${manualCategory}-${idx}`]).length;
                    const pctProgress = Math.round((completedStepsCount / totalSteps) * 100) || 0;
                    const allDone = completedStepsCount === totalSteps;

                    return (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-[10px] text-slate-450 font-mono">
                          <span>Progreso de Preparación</span>
                          <span className="text-emerald-300 font-bold">{completedStepsCount} / {totalSteps} ({pctProgress}%)</span>
                        </div>
                        <div className="w-full bg-slate-900 border border-white/5 rounded-full overflow-hidden h-1.5 relative">
                          <div 
                            className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full transition-all duration-300"
                            style={{ width: `${pctProgress}%` }}
                          />
                        </div>

                        <div className="space-y-2 mt-3">
                          {steps.map((step, idx) => {
                            const stepKey = `${manualCategory}-${idx}`;
                            const isStepDone = !!manualCompletedSteps[stepKey];
                            return (
                              <div
                                key={idx}
                                onClick={() => {
                                  setManualCompletedSteps(prev => ({
                                    ...prev,
                                    [stepKey]: !prev[stepKey]
                                  }));
                                }}
                                className={`p-3 rounded-xl border transition-all duration-200 cursor-pointer flex items-start gap-3 select-none text-[11px] ${
                                  isStepDone 
                                    ? "bg-white/5 border-white/5 text-slate-500 line-through decoration-slate-650"
                                    : "bg-emerald-500/5 border-emerald-500/10 text-slate-200 hover:border-emerald-500/30"
                                }`}
                              >
                                <span className={`w-4.5 h-4.5 rounded-md border flex items-center justify-center shrink-0 text-[10px] transition-all ${
                                  isStepDone 
                                    ? "bg-emerald-600 border-emerald-500 text-white" 
                                    : "bg-slate-950/40 border-white/20 text-transparent"
                                }`}>
                                  ✓
                                </span>
                                
                                <div className="flex-1 leading-normal">
                                  <strong className={`${isStepDone ? 'text-slate-500' : 'text-emerald-300'} font-semibold mr-1`}>{step.title}:</strong>
                                  <span className={`${isStepDone ? 'text-slate-500' : 'text-slate-300'}`}>{step.desc}</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {allDone && (
                          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-[10px] text-emerald-300 flex items-center gap-2">
                            <span>🌱</span>
                            <span>¡Excelente! Residuo preparado correctamente para su disposición circular.</span>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* Submitting act button */}
                <div className="pt-2 flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={handleSaveManualRecord}
                    disabled={calculatedManualWeight <= 0}
                    className="disabled:opacity-50 disabled:cursor-not-allowed flex-1 bg-emerald-550 border border-emerald-500 hover:bg-emerald-500 text-white font-bold text-xs py-3.5 px-6 rounded-xl flex items-center justify-center gap-2 transition active:scale-[0.98] shadow-lg shadow-emerald-950/20 cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4 shrink-0 text-emerald-100" />
                    <span>{calculatedManualWeight > 0 ? "Registrar en el Diario de Reciclaje" : "Indica la cantidad para registrar"}</span>
                  </button>
                </div>

              </div>
            )}

          </section>

          {/* RIGHT PANEL: STATISTICS & RECYCLING HISTORY LOG (5 Columns) */}
          <section className="lg:col-span-5 space-y-6">
            
            {/* Quick Informational card */}
            <div className="bg-emerald-500/10 backdrop-blur-2xl border border-emerald-500/20 text-white rounded-3xl p-6 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-36 h-36 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center text-emerald-350 border border-white/10 shadow">
                  <Sparkles className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-xs font-bold tracking-tight text-emerald-300 uppercase font-mono">Consumo Responsable</h3>
                  <h2 className="text-sm font-bold font-display text-white">Ten en cuenta</h2>
                </div>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed font-sans">
                La IA puede equivocarse: usa el resultado como guía y verifica los casos dudosos. El CO₂ y los pesos son estimaciones referenciales. Tu historial se guarda solo en este dispositivo.
              </p>
            </div>

            {/* General historical statistics component */}
            <RecyclingStats 
              history={history}
              onClearHistory={handleClearHistory}
              onSelectItem={handleSelectItemFromLog}
            />

          </section>

        </div>
        )}

      </main>

      {/* Floating Animated Companion Overlay */}
      {/* Se oculta en los minijuegos y formularios para no tapar los botones; el chat conserva la conversación */}
      <div className={["game", "denuncia", "bitacora", "mezcla"].includes(activeTab) ? "hidden" : undefined}>
        <AmbientalitoCompanion profile={profile} />
      </div>
    </div>
  );
}
