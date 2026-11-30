"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { toast } from "@/context/ToastContext";
import { HomeSearchModal } from "@/components/home/HomeSearchModal";
import { CotizacionDetailModal } from "@/components/cotizaciones/CotizacionDetailModal";
import { AgentGlobalWidget } from "@/components/agent/AgentGlobalWidget";
import { RadarOperativoDrawer } from "@/components/RadarOperativoDrawer";
import { markFirestoreDisabled } from "@/lib/firebase";
import { fetchLiveBnaAll, BnaAllData } from "@/lib/bnaService";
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
  Briefcase,
  Search,
  UploadCloud,
  FileText,
  FileSpreadsheet,
  ArrowRight,
  RefreshCw,
  Radar,
  Palette,
} from "lucide-react";

interface AppLayoutProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  publicRoute?: boolean;
}

export function AppLayout({ title, subtitle, children, publicRoute = false }: AppLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme, toggleTheme } = useTheme();

  // Live BNA rates (USD, EUR, BRL) cycling in bottom-left pill
  const [bnaAll, setBnaAll] = useState<BnaAllData | null>(null);
  const [currencyIndex, setCurrencyIndex] = useState(0);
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

  const loadBnaRate = async (force = false) => {
    if (force) setRefreshingBna(true);
    try {
      const data = await fetchLiveBnaAll(force);
      if (data) setBnaAll(data);
    } finally {
      if (force) setRefreshingBna(false);
    }
  };

  useEffect(() => {
    loadBnaRate(false);
    const interval = setInterval(() => loadBnaRate(true), 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // Auto-cycle USD -> EUR -> BRL every 4.5 seconds
  useEffect(() => {
    const cycle = setInterval(() => {
      setCurrencyIndex((prev) => (prev + 1) % 3);
    }, 4500);
    return () => clearInterval(cycle);
  }, []);

  // Global keyboard shortcuts: ⌘K / Ctrl+K, Alt+R, Alt+1..5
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
      if (dragCounterRef.current === 1) setIsDraggingFile(true);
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
      if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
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
      if (dragCounterRef.current === 0) setIsDraggingFile(false);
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
      if (file) setDroppedFile(file);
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

  const navItems: {
    name: string;
    shortName: string;
    href: string;
    icon: React.ComponentType<{ className?: string }>;
    hideForOrders?: boolean;
    onlyJulian?: boolean;
  }[] = [
    { name: "Cotizaciones", shortName: "Cotizaciones", href: "/cotizaciones", icon: Scale },
    { name: "Pendientes", shortName: "Pendientes", href: "/pendientes", icon: ClipboardList, hideForOrders: true },
    { name: "Proveedores", shortName: "Proveedores", href: "/proveedores", icon: Briefcase, hideForOrders: true },
    { name: "Distribución", shortName: "Distribución", href: "/distribucion", icon: Percent, hideForOrders: true },
    { name: "Calculadora", shortName: "Calculadora", href: "/calculadora", icon: Calculator, hideForOrders: true },
    { name: "Interbanking", shortName: "Interbanking", href: "/interbanking", icon: Building2, hideForOrders: true, onlyJulian: true },
  ];

  const visibleNavItems = navItems.filter((item) => {
    if (isOrdenesUser && item.hideForOrders) return false;
    if (item.onlyJulian && !isJulian) return false;
    return true;
  });

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const isForbiddenForOrdenes =
    !loading && Boolean(user) && Boolean(isOrdenesUser) && pathname !== "/cotizaciones";

  const themeClass =
    theme === "midnight"
      ? "midnight-theme"
      : theme === "sand"
      ? "sand-theme"
      : "studio-theme";

  const isDarkSurface = theme === "midnight";

  if (loading || (!user && !publicRoute) || isForbiddenForOrdenes) {
    return (
      <div className={`min-h-screen flex flex-col items-center justify-center p-4 ${themeClass}`}>
        <div className="flex flex-col items-center gap-4 p-8 rounded-3xl glass-card text-center max-w-sm w-full">
          <div className="h-12 w-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-sm">Preparando Compras Studio</h3>
            <p className="text-xs opacity-60">Verificando sesión...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen antialiased flex flex-col ${themeClass}`}>
      {/* ============================================================
          FLOATING ARCHITECTURAL TOP DOCK (ZERO SIDEBAR)
          ============================================================ */}
      <div className="sticky top-0 z-30 px-3 sm:px-6 pt-3 pb-2 pointer-events-none">
        <header
          className={`relative pointer-events-auto max-w-[1680px] mx-auto h-14 px-2.5 sm:px-3.5 rounded-2xl border backdrop-blur-xl flex items-center justify-between gap-2 transition-all ${
            isDarkSurface
              ? "bg-[#0c0c10]/85 border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.65)]"
              : theme === "sand"
              ? "bg-[#faf8f4]/88 border-[#e2dbd0] shadow-[0_8px_28px_-6px_rgba(28,25,23,0.08)]"
              : "bg-white/88 border-[#e6e6e2] shadow-[0_8px_28px_-6px_rgba(17,17,19,0.08)]"
          }`}
        >
          {/* Left: Brand Monogram */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="xl:hidden p-2 rounded-xl border border-black/10 dark:border-white/10 cursor-pointer"
              aria-label="Menú"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

            <Link href="/cotizaciones" className="flex items-center gap-2.5 group">
              <div
                className={`h-9 w-9 rounded-xl flex items-center justify-center font-black text-xs tracking-tighter shadow-sm transition-transform group-hover:scale-105 ${
                  isDarkSurface
                    ? "bg-white text-[#09090b]"
                    : "bg-[#111113] text-white"
                }`}
              >
                C&amp;H
              </div>
              <div className="hidden sm:block leading-none">
                <span className="font-bold text-sm tracking-tight block">Compras</span>
                <span className="text-[10px] opacity-55 font-medium">Studio</span>
              </div>
            </Link>
          </div>

          {/* Center: Mathematically Centered Floating Pill Navigation (Desktop) */}
          <nav
            aria-label="Navegación principal"
            className={`hidden xl:flex xl:absolute xl:left-1/2 xl:-translate-x-1/2 items-center gap-1 p-1 rounded-xl border ${
              isDarkSurface
                ? "bg-white/[0.04] border-white/8"
                : theme === "sand"
                ? "bg-[#efeae1] border-[#e2dbd0]"
                : "bg-[#f3f3f0] border-[#e6e6e2]"
            }`}
          >
            {visibleNavItems.map((item) => {
              const active = pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={false}
                  className={`relative px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    active
                      ? "studio-nav-active"
                      : isDarkSurface
                      ? "text-zinc-400 hover:text-white"
                      : "text-zinc-600 hover:text-zinc-950"
                  }`}
                >
                  {active && (
                    <motion.div
                      layoutId="top-dock-pill"
                      transition={{ type: "spring", stiffness: 460, damping: 34 }}
                      className="dock-active-pill absolute inset-0 rounded-lg -z-0"
                    />
                  )}
                  <Icon className="w-3.5 h-3.5 relative z-10" />
                  <span className="relative z-10 whitespace-nowrap">{item.shortName}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: Radar + Search + Theme + User */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Radar Operativo Pill */}
            {!isOrdenesUser && !publicRoute && (
              <button
                type="button"
                onClick={() => setRadarOpen(true)}
                title="Radar Operativo (Alt+R)"
                className={`h-9 px-2.5 sm:px-3 rounded-xl border flex items-center gap-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  radarAlerts > 0
                    ? "bg-amber-500/15 border-amber-500/40 text-amber-700"
                    : isDarkSurface
                    ? "bg-white/[0.04] hover:bg-white/[0.08] border-white/10"
                    : "bg-[#f3f3f0] hover:bg-[#eaeae5] border-[#e5e5e0]"
                }`}
              >
                <Radar className={`w-3.5 h-3.5 ${radarAlerts > 0 ? "text-amber-500 animate-pulse" : "text-indigo-500"}`} />
                <span className="hidden lg:inline">Radar</span>
                {radarAlerts > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-white font-mono font-bold text-[10px]">
                    {radarAlerts}
                  </span>
                )}
              </button>
            )}

            {/* Quick Universal Search */}
            {!isOrdenesUser && (
              <button
                type="button"
                onClick={() => {
                  setOpenedByShortcut(false);
                  setCommandOpen(true);
                }}
                title="Buscador Universal & Solomon (⌘K)"
                className={`h-9 px-2.5 rounded-xl border flex items-center gap-1.5 text-xs transition-all cursor-pointer ${
                  isDarkSurface
                    ? "bg-white/[0.04] hover:bg-white/[0.08] border-white/10"
                    : "bg-[#f3f3f0] hover:bg-[#eaeae5] border-[#e5e5e0]"
                }`}
              >
                <Search className="w-3.5 h-3.5 opacity-70" />
                <kbd className="hidden sm:inline-block text-[10px] font-mono opacity-60">⌘K</kbd>
              </button>
            )}

            {/* 3-Theme Segmented Switcher */}
            <div
              className={`hidden sm:flex items-center p-0.5 rounded-xl border ${
                isDarkSurface
                  ? "bg-white/[0.04] border-white/10"
                  : "bg-[#f3f3f0] border-[#e5e5e0]"
              }`}
            >
              <button
                type="button"
                onClick={() => setTheme("studio")}
                title="Studio Claro (Default)"
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                  theme === "studio"
                    ? "studio-solid-btn shadow-sm"
                    : "opacity-55 hover:opacity-100"
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTheme("midnight")}
                title="Midnight Carbon (OLED)"
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                  theme === "midnight"
                    ? "studio-solid-btn shadow-sm"
                    : "opacity-55 hover:opacity-100"
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTheme("sand")}
                title="Editorial Arena"
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                  theme === "sand"
                    ? "studio-solid-btn shadow-sm"
                    : "opacity-55 hover:opacity-100"
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              title="Cambiar tema"
              className="sm:hidden p-2 rounded-xl border border-black/10 cursor-pointer"
            >
              {theme === "studio" ? <Sun className="w-4 h-4" /> : theme === "midnight" ? <Moon className="w-4 h-4" /> : <Palette className="w-4 h-4" />}
            </button>

            {/* User Pill + Logout */}
            <div
              className={`flex items-center gap-2 h-9 pl-1.5 pr-2 rounded-xl border ${
                isDarkSurface
                  ? "bg-white/[0.04] border-white/10"
                  : "bg-[#f3f3f0] border-[#e5e5e0]"
              }`}
            >
              <div className="h-6 w-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-[11px] shrink-0">
                {isOrdenesUser ? "OR" : user ? getCleanUsername()[0]?.toUpperCase() : "P"}
              </div>
              <span className="hidden md:inline text-xs font-semibold max-w-[90px] truncate">
                {isOrdenesUser ? "Órdenes" : user ? getCleanUsername() : "Público"}
              </span>
              {user && (
                <button
                  onClick={handleLogout}
                  title="Cerrar sesión"
                  aria-label="Cerrar sesión"
                  className="p-1 rounded-md opacity-60 hover:opacity-100 hover:text-rose-500 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Mobile Floating Dropdown Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.16 }}
              className={`xl:hidden pointer-events-auto mt-2 max-w-[1680px] mx-auto p-2 rounded-2xl border shadow-2xl grid grid-cols-2 sm:grid-cols-3 gap-1.5 ${
                isDarkSurface
                  ? "bg-[#0d0d11]/95 border-white/10"
                  : "bg-white/95 border-[#e6e6e2]"
              }`}
            >
              {visibleNavItems.map((item) => {
                const active = pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={false}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                      active
                        ? "studio-nav-active"
                        : isDarkSurface
                        ? "hover:bg-white/[0.06] text-zinc-300"
                        : "hover:bg-[#f3f3f0] text-zinc-700"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.name}</span>
                  </Link>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ============================================================
          ARCHITECTURAL EDITORIAL PAGE HEADER + FULL-WIDTH WORKSPACE
          ============================================================ */}
      <main id="main-content" className="flex-1 w-full max-w-[1680px] mx-auto px-3 sm:px-6 lg:px-8 pt-3 pb-14">
        <div className="mb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-black/[0.07] dark:border-white/[0.07]">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{title}</h1>
            {subtitle && <p className="text-xs sm:text-sm opacity-60 mt-0.5">{subtitle}</p>}
          </div>
          <div className="hidden md:flex items-center gap-2 text-[11px] font-mono opacity-50">
            <span>Alt+1..5 navegar</span>
            <span>•</span>
            <span>Alt+R radar</span>
            <span>•</span>
            <span>⌘K buscar</span>
          </div>
        </div>

        {children}
      </main>

      {/* Global Command Palette Modal */}
      <HomeSearchModal
        isOpen={commandOpen}
        openedByShortcut={openedByShortcut}
        isSubModalOpen={Boolean(selectedQuoteFromSearch)}
        onClose={() => setCommandOpen(false)}
        onSelectCotizacion={(quote) => setSelectedQuoteFromSearch(quote)}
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
            className="fixed inset-0 z-[90] bg-indigo-950/60 backdrop-blur-md border-4 border-dashed border-indigo-400 m-3 rounded-3xl flex flex-col items-center justify-center pointer-events-none select-none"
          >
            <div className="p-6 rounded-3xl bg-white text-[#111113] shadow-2xl flex flex-col items-center text-center max-w-md">
              <div className="w-14 h-14 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mb-3">
                <UploadCloud className="w-7 h-7 animate-bounce" />
              </div>
              <h3 className="text-base font-bold">Bandeja Inteligente</h3>
              <p className="text-xs text-zinc-500 mt-1">
                Soltá tu PDF o Excel para enviarlo directo a Cotizaciones o Proveedores.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Universal Dropped File Router Modal */}
      <AnimatePresence>
        {droppedFile && (
          <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              className="w-full max-w-lg rounded-3xl glass-card overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-black/8 flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                    {droppedFile.name.match(/\.(xlsx|xls|csv)$/i) ? (
                      <FileSpreadsheet className="w-5 h-5" />
                    ) : (
                      <FileText className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold truncate max-w-[280px]">{droppedFile.name}</h3>
                    <p className="text-[11px] opacity-60 font-mono">
                      {(droppedFile.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setDroppedFile(null)}
                  className="p-1.5 rounded-lg opacity-60 hover:opacity-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-2.5">
                <button
                  onClick={() => {
                    const f = droppedFile;
                    setDroppedFile(null);
                    toast.info("Abriendo Cotizaciones", `Usá Importar con IA para procesar ${f.name}`);
                    router.push("/cotizaciones");
                  }}
                  className="w-full p-3.5 rounded-2xl bg-indigo-500/10 hover:bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-between text-left transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <Scale className="w-5 h-5 text-indigo-600 shrink-0" />
                    <div>
                      <p className="text-xs font-bold">Procesar como Cotización (IA / Excel)</p>
                      <p className="text-[11px] opacity-65">Extraer ítems y precios en el comparador</p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-indigo-600" />
                </button>

                <button
                  onClick={() => {
                    setDroppedFile(null);
                    router.push("/proveedores");
                  }}
                  className="w-full p-3.5 rounded-2xl bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-between text-left transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <Sparkles className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div>
                      <p className="text-xs font-bold">Analizar en Proveedores IA</p>
                      <p className="text-[11px] opacity-65">Abrir el directorio y Copiloto IA</p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-emerald-600" />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Floating Bottom-Left Live BNA Currency Pill (USD ↔ EUR ↔ BRL) */}
      {(() => {
        const currencies = [
          { code: "USD", label: "Dólar BNA", value: bnaAll?.dolarVenta ?? 0, dot: "bg-emerald-500" },
          { code: "EUR", label: "Euro BNA", value: bnaAll?.euroVenta ?? 0, dot: "bg-indigo-500" },
          { code: "BRL", label: "Real BNA", value: bnaAll?.realVenta ?? 0, dot: "bg-amber-500" },
        ];
        const current = currencies[currencyIndex % currencies.length];
        const tooltip = bnaAll
          ? `Cotizaciones BNA Oficial (Venta)\nUSD: $${bnaAll.dolarVenta.toLocaleString("es-AR")} | EUR: $${bnaAll.euroVenta.toLocaleString("es-AR")} | BRL: $${bnaAll.realVenta.toLocaleString("es-AR")}${
              bnaAll.horaActualizacion ? `\nActualizado: ${bnaAll.horaActualizacion}hs` : ""
            }\nClic para cambiar moneda`
          : "Cargando cotizaciones BNA...";

        return (
          <div className="fixed bottom-4 left-4 z-30 flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCurrencyIndex((prev) => (prev + 1) % 3)}
              title={tooltip}
              className={`h-10 px-3.5 rounded-full border backdrop-blur-xl flex items-center gap-2.5 text-xs shadow-lg transition-all cursor-pointer overflow-hidden ${
                isDarkSurface
                  ? "bg-[#0d0d11]/90 border-white/12 hover:border-white/25"
                  : theme === "sand"
                  ? "bg-[#faf8f4]/95 border-[#ded6c8] hover:border-[#c8bfb0]"
                  : "bg-white/95 border-[#e4e4df] hover:border-zinc-300"
              }`}
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${current.dot} animate-pulse`} />
              <div className="relative h-5 min-w-[132px] flex items-center overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={current.code}
                    initial={{ y: 12, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -12, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className="flex items-center gap-2 whitespace-nowrap"
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider opacity-60">
                      {current.label}
                    </span>
                    <span className="font-mono font-extrabold text-emerald-600">
                      {current.value > 0 ? `$${current.value.toLocaleString("es-AR")}` : "—"}
                    </span>
                  </motion.div>
                </AnimatePresence>
              </div>
              <span className="flex items-center gap-0.5 shrink-0">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className={`w-1 h-1 rounded-full transition-all ${
                      currencyIndex === i ? "bg-indigo-500 scale-125" : "bg-zinc-400/40"
                    }`}
                  />
                ))}
              </span>
            </button>

            <button
              type="button"
              onClick={() => loadBnaRate(true)}
              title="Actualizar cotizaciones BNA"
              className={`h-10 w-10 rounded-full border backdrop-blur-xl flex items-center justify-center shadow-lg transition-all cursor-pointer ${
                isDarkSurface
                  ? "bg-[#0d0d11]/90 border-white/12 hover:border-white/25"
                  : theme === "sand"
                  ? "bg-[#faf8f4]/95 border-[#ded6c8]"
                  : "bg-white/95 border-[#e4e4df]"
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 opacity-60 ${refreshingBna ? "animate-spin text-indigo-500 opacity-100" : ""}`} />
            </button>
          </div>
        );
      })()}

      {/* Radar Operativo Slide-Over Drawer */}
      {!publicRoute && !isOrdenesUser && (
        <RadarOperativoDrawer
          isOpen={radarOpen}
          onClose={() => setRadarOpen(false)}
          bnaVenta={bnaAll?.dolarVenta || 1400}
          onAlertCountChange={setRadarAlerts}
        />
      )}

      {/* Asistente Global */}
      {!publicRoute && !isOrdenesUser && <AgentGlobalWidget />}
    </div>
  );
}
