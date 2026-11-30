"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { toast } from "@/context/ToastContext";
import { CotizacionesTicker } from "@/components/CotizacionesTicker";
import { HomeSearchModal } from "@/components/home/HomeSearchModal";
import { CotizacionDetailModal } from "@/components/cotizaciones/CotizacionDetailModal";
import { AgentGlobalWidget } from "@/components/agent/AgentGlobalWidget";
import { RadarOperativoDrawer } from "@/components/RadarOperativoDrawer";
import { markFirestoreDisabled } from "@/lib/firebase";
import { fetchLiveBnaDolar, BnaDolarData } from "@/lib/bnaService";
import {
  Building2,
  Menu,
  X,
  LogOut,
  Loader2,
  Percent,
  Calculator,
  ClipboardList,
  Scale,
  Moon,
  Sun,
  Sparkles,
  PanelLeftClose,
  PanelLeft,
  Briefcase,
  Search,
  UploadCloud,
  FileText,
  FileSpreadsheet,
  ArrowRight,
  RefreshCw,
  Crown,
  Radar,
} from "lucide-react";

interface AppLayoutProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  publicRoute?: boolean;
}

export function AppLayout({ title, subtitle, children, publicRoute = false }: AppLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const isExpanded = isPinned || isHovered;
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme, toggleTheme } = useTheme();

  // Live BNA USD rate in top command bar
  const [bnaDolar, setBnaDolar] = useState<BnaDolarData | null>(null);
  const [refreshingBna, setRefreshingBna] = useState(false);

  // Global Command Palette (⌘K) & Radar Operativo (Alt+R)
  const [commandOpen, setCommandOpen] = useState(false);
  const [openedByShortcut, setOpenedByShortcut] = useState(false);
  const [selectedQuoteFromSearch, setSelectedQuoteFromSearch] = useState<any | null>(null);
  const [radarOpen, setRadarOpen] = useState(false);
  const [radarAlerts, setRadarAlerts] = useState(0);

  // Universal Dropzone state
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [droppedFile, setDroppedFile] = useState<File | null>(null);
  const dragCounterRef = useRef(0);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("sidebar_pinned");
      if (saved !== null) {
        setIsPinned(saved === "true");
      }
    } catch {
      // ignore
    }
  }, []);

  // Load live BNA USD rate on mount & every 5 min
  const loadBnaRate = async (force = false) => {
    if (force) setRefreshingBna(true);
    try {
      const data = await fetchLiveBnaDolar(force);
      if (data) setBnaDolar(data);
    } finally {
      if (force) setRefreshingBna(false);
    }
  };

  useEffect(() => {
    loadBnaRate(false);
    const interval = setInterval(() => loadBnaRate(true), 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // Global ⌘K / Ctrl+K + Alt+R (Radar) + Alt+1..5 module shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpenedByShortcut(true);
        setCommandOpen((prev) => !prev);
        return;
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const key = e.key.toLowerCase();
        if (key === "r") {
          e.preventDefault();
          setRadarOpen((prev) => !prev);
        } else if (key === "1") {
          e.preventDefault();
          router.push("/cotizaciones");
        } else if (key === "2") {
          e.preventDefault();
          router.push("/pendientes");
        } else if (key === "3") {
          e.preventDefault();
          router.push("/proveedores");
        } else if (key === "4") {
          e.preventDefault();
          router.push("/distribucion");
        } else if (key === "5") {
          e.preventDefault();
          router.push("/calculadora");
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [router]);

  // Global Drag & Drop detection
  useEffect(() => {
    const hasFiles = (e: DragEvent) =>
      Array.from(e.dataTransfer?.types || []).includes("Files");

    const onDragEnter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-local-dropzone='true']")) {
        dragCounterRef.current = 0;
        setIsDraggingFile(false);
        return;
      }
      e.preventDefault();
      dragCounterRef.current += 1;
      if (dragCounterRef.current === 1) {
        setIsDraggingFile(true);
      }
    };

    const onDragOver = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-local-dropzone='true']")) {
        dragCounterRef.current = 0;
        setIsDraggingFile(false);
        return;
      }
      e.preventDefault();
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = "copy";
      }
    };

    const onDragLeave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
      if (
        e.clientX <= 0 ||
        e.clientY <= 0 ||
        e.clientX >= window.innerWidth ||
        e.clientY >= window.innerHeight ||
        !e.relatedTarget
      ) {
        dragCounterRef.current = 0;
        setIsDraggingFile(false);
        return;
      }
      if (dragCounterRef.current === 0) {
        setIsDraggingFile(false);
      }
    };

    const onDrop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-local-dropzone='true']")) {
        dragCounterRef.current = 0;
        setIsDraggingFile(false);
        return;
      }
      e.preventDefault();
      dragCounterRef.current = 0;
      setIsDraggingFile(false);
      const file = e.dataTransfer?.files?.[0];
      if (file) {
        setDroppedFile(file);
      }
    };

    const onDragEnd = () => {
      dragCounterRef.current = 0;
      setIsDraggingFile(false);
    };

    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    window.addEventListener("dragend", onDragEnd);
    return () => {
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
      window.removeEventListener("dragend", onDragEnd);
    };
  }, []);

  // Global Firestore quota guard
  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event?.reason;
      const msg = String(reason?.message || reason || "").toLowerCase();
      const code = String(reason?.code || "").toLowerCase();
      if (
        code.includes("resource-exhausted") ||
        msg.includes("quota exceeded") ||
        msg.includes("quota") ||
        (msg.includes("firestore") && (msg.includes("exhausted") || msg.includes("quota")))
      ) {
        try {
          event.preventDefault();
          event.stopImmediatePropagation?.();
        } catch {}
        markFirestoreDisabled(reason);
      }
    };

    const handleError = (event: ErrorEvent) => {
      const msg = String(event?.message || "").toLowerCase();
      const errorMsg = String(event?.error?.message || "").toLowerCase();
      const code = String(event?.error?.code || "").toLowerCase();
      if (
        code.includes("resource-exhausted") ||
        msg.includes("quota exceeded") ||
        errorMsg.includes("quota exceeded") ||
        msg.includes("quota") ||
        (msg.includes("firestore") && (msg.includes("exhausted") || msg.includes("quota")))
      ) {
        try {
          event.preventDefault();
          event.stopImmediatePropagation?.();
        } catch {}
        markFirestoreDisabled(event.error);
      }
    };

    window.addEventListener("unhandledrejection", handleUnhandledRejection);
    window.addEventListener("error", handleError);
    return () => {
      window.removeEventListener("unhandledrejection", handleUnhandledRejection);
      window.removeEventListener("error", handleError);
    };
  }, []);

  const togglePin = () => {
    setIsPinned((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("sidebar_pinned", String(next));
      } catch {}
      return next;
    });
  };

  const { user, loading, logout } = useAuth();
  const isOrdenesUser = Boolean(
    user?.email?.toLowerCase().startsWith("ordenes") ||
      user?.displayName?.toLowerCase().includes("ordenes")
  );

  const getCleanUsername = () => {
    if (!user) return "Usuario";
    if (user.displayName) return user.displayName;
    if (user.email) return user.email.split("@")[0];
    return "Usuario";
  };

  const isJulian = user ? getCleanUsername().toLowerCase() === "julian" : false;

  useEffect(() => {
    if (!loading && !user && !publicRoute) {
      router.push("/login");
      return;
    }
    if (!loading && user && isOrdenesUser && pathname !== "/cotizaciones") {
      router.push("/cotizaciones");
    }
  }, [user, loading, router, publicRoute, isOrdenesUser, pathname]);

  const navigationSections: {
    title: string;
    items: {
      name: string;
      href: string;
      icon: React.ComponentType<{ className?: string }>;
      exact: boolean;
      badge?: string;
      hideForOrders?: boolean;
    }[];
  }[] = [
    {
      title: "Gestión",
      items: [
        {
          name: "Compras - Cotizaciones",
          href: "/cotizaciones",
          icon: Scale,
          exact: false,
        },
        {
          name: "Pendientes",
          href: "/pendientes",
          icon: ClipboardList,
          exact: false,
          hideForOrders: true,
        },
        {
          name: "Proveedores",
          href: "/proveedores",
          icon: Briefcase,
          exact: false,
          hideForOrders: true,
          badge: "IA",
        },
      ],
    },
    {
      title: "Herramientas",
      items: [
        {
          name: "Distribución",
          href: "/distribucion",
          icon: Percent,
          exact: false,
          hideForOrders: true,
        },
        {
          name: "Calculadora",
          href: "/calculadora",
          icon: Calculator,
          exact: false,
          hideForOrders: true,
        },
        {
          name: "Interbanking",
          href: "/interbanking",
          icon: Building2,
          exact: false,
          hideForOrders: true,
        },
      ],
    },
  ];

  const isActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  };

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const isForbiddenForOrdenes =
    !loading && Boolean(user) && Boolean(isOrdenesUser) && pathname !== "/cotizaciones";

  const [pressedHref, setPressedHref] = useState<string | null>(null);

  useEffect(() => {
    setPressedHref(null);
  }, [pathname]);

  if (loading || (!user && !publicRoute) || isForbiddenForOrdenes) {
    return (
      <div className="min-h-screen bg-[#09090b] flex flex-col items-center justify-center p-4">
        <div className="flex flex-col items-center gap-4 p-8 rounded-2xl bg-[#111114] border border-white/10 text-center max-w-sm w-full shadow-2xl">
          <div className="h-11 w-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
          <div className="space-y-1">
            <h3 className="text-white font-semibold text-sm">Cargando workspace...</h3>
            <p className="text-xs text-zinc-400">Preparando tu sesión de Compras</p>
          </div>
        </div>
      </div>
    );
  }

  const renderSidebarContent = (expanded: boolean, variant: "desktop" | "mobile" = "desktop") => (
    <div className="flex flex-col h-full bg-[#0d0d10] border-r border-white/8 text-zinc-300 overflow-hidden select-none">
      {/* Brand Header */}
      <div className="h-16 px-3 border-b border-white/8 shrink-0 flex items-center justify-between overflow-hidden">
        <div className="flex items-center min-w-0">
          <button
            onClick={togglePin}
            className="h-10 w-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-600/20 hover:brightness-110 transition-all flex items-center justify-center shrink-0 cursor-pointer group"
            title={
              expanded
                ? isPinned
                  ? "Desfijar barra lateral"
                  : "Fijar barra lateral abierta"
                : "Expandir barra lateral"
            }
            aria-label="Abrir o fijar menú"
          >
            {expanded && isPinned ? (
              <PanelLeftClose className="w-4 h-4 group-hover:scale-105 transition-transform" />
            ) : (
              <PanelLeft className="w-4 h-4 group-hover:scale-105 transition-transform" />
            )}
          </button>

          <div
            className={`ml-3 min-w-0 transition-all duration-300 ease-in-out ${
              expanded
                ? "opacity-100 max-w-[160px] translate-x-0"
                : "opacity-0 max-w-0 -translate-x-2 pointer-events-none"
            }`}
          >
            <div className="flex items-center gap-1.5">
              <h1 className="font-extrabold text-sm text-white tracking-tight truncate whitespace-nowrap">
                COMPRAS
              </h1>
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                PRO
              </span>
            </div>
            <p className="text-[10px] text-zinc-400 font-medium truncate whitespace-nowrap">
              Cinemark &amp; Hoyts
            </p>
          </div>
        </div>

        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg bg-white/5 text-zinc-400 hover:text-white shrink-0"
          aria-label="Cerrar menú"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main Navigation */}
      <div className="flex-1 min-h-0 overflow-y-auto py-3 px-2.5 space-y-5">
        {navigationSections.map((section, sIdx) => {
          const visibleItems = section.items.filter((item) => {
            if (isOrdenesUser) return !item.hideForOrders;
            if (item.href === "/interbanking") return isJulian;
            return true;
          });

          if (visibleItems.length === 0) return null;

          return (
            <div key={section.title} className="space-y-1">
              <div
                className={`overflow-hidden transition-all duration-300 ${
                  expanded ? "max-h-6 opacity-100 mb-1.5" : "max-h-0 opacity-0 mb-0 pointer-events-none"
                }`}
              >
                <div className="px-2.5 text-[10px] font-bold text-zinc-500 uppercase tracking-widest truncate whitespace-nowrap">
                  {section.title}
                </div>
              </div>

              {!expanded && sIdx > 0 && <div className="my-2 border-t border-white/8 mx-1" />}

              <nav aria-label={section.title} className="space-y-1">
                {visibleItems.map((item) => {
                  const routeActive = isActive(item.href, item.exact);
                  const active = pressedHref ? pressedHref === item.href : routeActive;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      prefetch={false}
                      onClick={() => {
                        setPressedHref(item.href);
                        setSidebarOpen(false);
                      }}
                      title={!expanded ? item.name : undefined}
                      className={`group flex items-center h-10 px-2.5 rounded-xl text-[13px] font-medium transition-all duration-150 relative overflow-hidden ${
                        active
                          ? "text-white font-semibold"
                          : "text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.05]"
                      }`}
                    >
                      {active && (
                        <motion.div
                          layoutId={`sidebar-active-pill-${variant}`}
                          transition={{ type: "spring", stiffness: 480, damping: 34, mass: 0.7 }}
                          className="absolute inset-0 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 shadow-md shadow-emerald-600/20 -z-0"
                        />
                      )}

                      <div className="w-5 h-5 shrink-0 flex items-center justify-center relative z-10">
                        <Icon
                          className={`w-4 h-4 transition-transform duration-150 group-hover:scale-105 ${
                            active ? "text-white" : "text-zinc-400 group-hover:text-emerald-400"
                          }`}
                        />
                      </div>

                      <div
                        className={`flex items-center justify-between flex-1 min-w-0 ml-3 relative z-10 transition-all duration-200 ${
                          expanded ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-2 pointer-events-none"
                        }`}
                      >
                        <span className="truncate whitespace-nowrap">{item.name}</span>
                        {item.badge && (
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md shrink-0 ml-1.5 ${
                              active
                                ? "bg-white/20 text-white"
                                : "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </div>

                      {!expanded && item.badge && (
                        <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-emerald-400 z-10" />
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>
          );
        })}
      </div>

      {/* Footer: Ticker + Theme + User */}
      <div className="p-2.5 border-t border-white/8 space-y-2.5 shrink-0 bg-[#0a0a0d] overflow-hidden">
        {/* BNA Marquee Ticker */}
        <div
          className={`overflow-hidden transition-all duration-300 ${
            expanded ? "max-h-24 opacity-100" : "max-h-0 opacity-0 pointer-events-none"
          }`}
        >
          <CotizacionesTicker isExpanded={expanded} />
        </div>

        {/* User Profile */}
        <div className="flex items-center h-11 px-1.5 rounded-xl bg-white/[0.03] border border-white/8 overflow-hidden">
          <div className="h-8 w-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center font-bold text-emerald-400 text-xs shrink-0">
            {isOrdenesUser ? "OR" : user ? getCleanUsername()[0]?.toUpperCase() : "P"}
          </div>

          <div
            className={`flex items-center justify-between flex-1 min-w-0 ml-2.5 transition-all duration-200 ${
              expanded ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-2 pointer-events-none"
            }`}
          >
            <div className="min-w-0 pr-1">
              <p className="text-xs font-semibold text-zinc-100 truncate whitespace-nowrap leading-tight">
                {isOrdenesUser ? "Usuario Órdenes" : user ? getCleanUsername() : "Público"}
              </p>
              <p className="text-[10px] text-zinc-400 truncate whitespace-nowrap flex items-center gap-1 leading-tight mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" /> Conectado
              </p>
            </div>

            {user ? (
              <button
                onClick={handleLogout}
                title="Cerrar Sesión"
                aria-label="Cerrar Sesión"
                className="p-1.5 rounded-lg hover:bg-red-500/15 text-zinc-400 hover:text-red-400 transition-colors shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );

  const themeClass =
    theme === "light"
      ? "light-theme"
      : theme === "gold"
      ? "gold-theme"
      : "obsidian-theme";

  return (
    <div className={`min-h-screen bg-transparent text-zinc-100 antialiased ${themeClass}`}>
      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden fixed inset-0 z-[45] bg-black/70 backdrop-blur-sm transition-opacity"
        />
      )}

      {/* Desktop Sidebar */}
      <aside
        aria-label="Barra lateral de navegación"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`hidden lg:flex fixed inset-y-0 left-0 z-[45] flex-col bg-[#0d0d10] border-r border-white/8 shadow-2xl transition-[width] duration-300 ease-in-out overflow-hidden ${
          isExpanded ? "w-64" : "w-[68px]"
        }`}
      >
        {renderSidebarContent(isExpanded, "desktop")}
      </aside>

      {/* Mobile Sliding Drawer */}
      <aside
        aria-label="Barra lateral móvil"
        className={`lg:hidden fixed inset-y-0 left-0 w-72 max-w-[85vw] z-50 transform transition-transform duration-200 ease-in-out shadow-2xl ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {renderSidebarContent(true, "mobile")}
      </aside>

      {/* Main Content Area */}
      <div
        className={`flex flex-col min-h-screen min-w-0 transition-[padding] duration-300 ease-in-out ${
          isPinned ? "lg:pl-64" : "lg:pl-[68px]"
        }`}
      >
        {/* Unified Executive Top Command Header */}
        <header className="sticky top-0 z-20 bg-[#09090b]/85 backdrop-blur-xl border-b border-white/8 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-white/5 border border-white/10 text-zinc-300 hover:text-white cursor-pointer"
              aria-label="Abrir menú"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white tracking-tight truncate">
                {title}
              </h2>
              {subtitle && (
                <p className="hidden sm:block text-[11px] text-zinc-400 truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {/* Right Utilities: Live BNA Pill + Command Search + Theme Switcher */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Radar Operativo Button (Alertas + Ahorro + Express) */}
            {!isOrdenesUser && !publicRoute && (
              <button
                type="button"
                onClick={() => setRadarOpen(true)}
                title="Abrir Radar Operativo: alertas, ahorro y herramientas express (Alt+R)"
                className={`h-9 px-2.5 sm:px-3 rounded-xl border flex items-center gap-2 text-xs font-semibold transition-all cursor-pointer ${
                  radarAlerts > 0
                    ? "bg-amber-500/12 hover:bg-amber-500/20 border-amber-500/35 text-amber-200"
                    : "bg-white/[0.04] hover:bg-white/[0.08] border-white/10 text-zinc-300 hover:text-white"
                }`}
              >
                <Radar
                  className={`w-3.5 h-3.5 ${
                    radarAlerts > 0 ? "text-amber-400 animate-pulse" : "text-emerald-400"
                  }`}
                />
                <span className="hidden lg:inline">Radar</span>
                {radarAlerts > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-zinc-950 font-mono font-extrabold text-[10px]">
                    {radarAlerts}
                  </span>
                )}
              </button>
            )}

            {/* Live BNA Dolar Pill */}
            <button
              type="button"
              onClick={() => loadBnaRate(true)}
              title={
                bnaDolar
                  ? `Dólar BNA Oficial — Venta: $${bnaDolar.venta.toLocaleString("es-AR")} | Compra: $${bnaDolar.compra.toLocaleString("es-AR")}${
                      bnaDolar.horaActualizacion ? ` (${bnaDolar.horaActualizacion}hs)` : ""
                    }\nClic para actualizar`
                  : "Actualizar cotización Dólar BNA"
              }
              className="hidden md:inline-flex items-center gap-2 h-9 px-3 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/25 text-xs transition-all cursor-pointer"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                USD BNA
              </span>
              <span className="font-mono font-bold text-emerald-400">
                {bnaDolar ? `$${bnaDolar.venta.toLocaleString("es-AR")}` : "—"}
              </span>
              <RefreshCw
                className={`w-3 h-3 text-emerald-400/70 ${refreshingBna ? "animate-spin" : ""}`}
              />
            </button>

            {/* Quick Universal Search */}
            {!isOrdenesUser && (
              <button
                type="button"
                onClick={() => {
                  setOpenedByShortcut(false);
                  setCommandOpen(true);
                }}
                title="Buscador Universal y Cuentas Solomon (⌘K)"
                className="h-9 px-2.5 sm:px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 flex items-center gap-2 text-zinc-300 hover:text-white transition-all cursor-pointer"
              >
                <Search className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden sm:inline text-xs font-medium text-zinc-400">
                  Buscar / Solomon...
                </span>
                <kbd className="hidden sm:inline-block text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-black/40 border border-white/10 text-zinc-400">
                  ⌘K
                </kbd>
              </button>
            )}

            {/* Compact 3-Theme Switcher */}
            <div className="hidden sm:flex items-center p-0.5 rounded-xl bg-white/[0.04] border border-white/10">
              <button
                type="button"
                onClick={() => setTheme("dark")}
                title="Tema Nocturno (Obsidian Emerald)"
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                  theme === "dark"
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTheme("light")}
                title="Tema Claro (Ejecutivo)"
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                  theme === "light"
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTheme("gold")}
                title="Tema Cinema Gold"
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                  theme === "gold"
                    ? "bg-amber-600 text-white shadow-sm"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Crown className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              title="Cambiar tema visual"
              className="sm:hidden p-2 rounded-xl bg-white/5 border border-white/10 text-zinc-300 cursor-pointer"
            >
              {theme === "dark" ? (
                <Moon className="w-4 h-4 text-emerald-400" />
              ) : theme === "light" ? (
                <Sun className="w-4 h-4 text-amber-500" />
              ) : (
                <Crown className="w-4 h-4 text-amber-400" />
              )}
            </button>
          </div>
        </header>

        {/* Main Workspace Content */}
        <main id="main-content" className="flex-1 p-4 sm:p-6 lg:p-8 w-full max-w-[1800px] mx-auto">
          {children}
        </main>
      </div>

      {/* Global Command Palette Modal */}
      <HomeSearchModal
        isOpen={commandOpen}
        openedByShortcut={openedByShortcut}
        isSubModalOpen={Boolean(selectedQuoteFromSearch)}
        onClose={() => setCommandOpen(false)}
        onSelectCotizacion={(quote) => {
          setSelectedQuoteFromSearch(quote);
        }}
      />

      {selectedQuoteFromSearch && (
        <CotizacionDetailModal
          quote={selectedQuoteFromSearch}
          onClose={() => setSelectedQuoteFromSearch(null)}
        />
      )}

      {/* Global Drag Overlay */}
      <AnimatePresence>
        {isDraggingFile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-[90] bg-emerald-950/70 backdrop-blur-md border-4 border-dashed border-emerald-400/70 m-3 rounded-3xl flex flex-col items-center justify-center pointer-events-none select-none [&_*]:pointer-events-none"
          >
            <div className="p-6 rounded-3xl bg-[#0d1110]/95 border border-emerald-400/30 shadow-2xl flex flex-col items-center text-center max-w-md">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 mb-3">
                <UploadCloud className="w-7 h-7 animate-bounce" />
              </div>
              <h3 className="text-base font-bold text-white">Bandeja de Entrada Inteligente</h3>
              <p className="text-xs text-zinc-300 mt-1">
                Soltá tu archivo (PDF, Excel o presupuesto) para enviarlo a Cotizaciones o Proveedores.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Universal Dropped File Router Modal */}
      <AnimatePresence>
        {droppedFile && (
          <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
              className="w-full max-w-lg rounded-2xl bg-[#111114] border border-white/15 shadow-2xl overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between bg-[#0d0d10]">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    {droppedFile.name.match(/\.(xlsx|xls|csv)$/i) ? (
                      <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <FileText className="w-5 h-5 text-emerald-400" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-white truncate max-w-[280px]">
                      {droppedFile.name}
                    </h3>
                    <p className="text-[11px] text-zinc-400 font-mono">
                      {(droppedFile.size / 1024).toFixed(1)} KB • Bandeja Inteligente
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setDroppedFile(null)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-2.5">
                <p className="text-xs text-zinc-300 mb-3">¿Qué querés hacer con este archivo?</p>

                <button
                  onClick={() => {
                    const f = droppedFile;
                    setDroppedFile(null);
                    toast.info(
                      "Abriendo Cotizaciones",
                      `Usá el botón Importar con IA para procesar ${f.name}`
                    );
                    router.push("/cotizaciones");
                  }}
                  className="w-full p-3.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-between text-left transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-3">
                    <Scale className="w-5 h-5 text-emerald-400 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-white">
                        Procesar como Cotización (IA / Excel)
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        Extraer ítems, precios y proveedor automáticamente en el comparador
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-emerald-400 group-hover:translate-x-0.5 transition-transform" />
                </button>

                <button
                  onClick={() => {
                    setDroppedFile(null);
                    router.push("/proveedores");
                  }}
                  className="w-full p-3.5 rounded-xl bg-teal-500/10 hover:bg-teal-500/20 border border-teal-500/30 flex items-center justify-between text-left transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-3">
                    <Sparkles className="w-5 h-5 text-teal-400 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-white">Analizar en Proveedores IA</p>
                      <p className="text-[11px] text-zinc-400">
                        Abrir el directorio y Copiloto IA de proveedores
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-teal-400 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Radar Operativo Slide-Over Drawer */}
      {!publicRoute && !isOrdenesUser && (
        <RadarOperativoDrawer
          isOpen={radarOpen}
          onClose={() => setRadarOpen(false)}
          bnaVenta={bnaDolar?.venta || 1400}
          onAlertCountChange={setRadarAlerts}
        />
      )}

      {/* Asistente Global */}
      {!publicRoute && !isOrdenesUser && <AgentGlobalWidget />}
    </div>
  );
}
