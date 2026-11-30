"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  Radar,
  AlertTriangle,
  PackageCheck,
  Package,
  Clock,
  Check,
  Trophy,
  TrendingDown,
  RefreshCw,
  ArrowRight,
  Percent,
  Copy,
  Building2,
  Calculator,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import {
  fetchCotizacionesFromMongo,
  fetchPendientesFromMongo,
  syncCotizacionToMongo,
  syncPendienteToMongo,
  getTimestampSeconds,
} from "@/lib/serverSync";
import { getFirebaseDb, isFirestoreDisabled } from "@/lib/firebase";
import { doc, setDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { INITIAL_COMPLEJOS, OFICINA_CENTRAL } from "@/lib/complejos";
import { toast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import { isCreatedByUser } from "@/lib/cotizacionesUtils";

interface RadarOperativoDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  bnaVenta: number;
  onAlertCountChange?: (count: number) => void;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

function calcProviderTotalARS(prov: any, items: any[], rate: number): number {
  if (!prov?.quotes || typeof prov.quotes !== "object") return 0;
  let total = 0;
  let quoted = 0;
  items.forEach((item) => {
    const q = prov.quotes[item.id];
    if (!q) return;
    const rawPrice = typeof q === "number" ? q : Number(q.price ?? q.cost ?? 0);
    if (rawPrice <= 0) return;
    const discount = Number(q.discount || 0);
    const netPrice = discount > 0 ? rawPrice * (1 - discount / 100) : rawPrice;
    const qty = Number(item.targetQuantity ?? 1);
    const cost =
      q.presentationType === "package" && Number(q.unitsPerPresentation) > 0
        ? (qty / Number(q.unitsPerPresentation)) * netPrice
        : qty * netPrice;
    const curr = String(q.currency || "ARS").toUpperCase();
    total += curr === "USD" ? cost * (rate || 1400) : cost;
    quoted++;
  });
  return quoted > 0 ? total : 0;
}

export function RadarOperativoDrawer({
  isOpen,
  onClose,
  bnaVenta,
  onAlertCountChange,
}: RadarOperativoDrawerProps) {
  const router = useRouter();
  const { user } = useAuth();
  const [scope, setScope] = useState<"mios" | "equipo">("mios");
  const [activeTab, setActiveTab] = useState<"alertas" | "pulso" | "herramientas">("alertas");
  const [loading, setLoading] = useState(false);
  const [quotes, setQuotes] = useState<any[]>([]);
  const [pendientes, setPendientes] = useState<any[]>([]);

  // Mini converter state
  const [miniAmount, setMiniAmount] = useState<string>("1000");
  const [miniMode, setMiniMode] = useState<"usd_to_ars" | "ars_to_usd">("usd_to_ars");
  const [includeIva, setIncludeIva] = useState(false);

  // Quick Solomon filter
  const [solomonFilter, setSolomonFilter] = useState("");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const loadRadarData = async () => {
    setLoading(true);
    try {
      const [qRes, pRes] = await Promise.allSettled([
        fetchCotizacionesFromMongo(),
        fetchPendientesFromMongo(),
      ]);
      if (qRes.status === "fulfilled" && Array.isArray(qRes.value)) {
        setQuotes(qRes.value);
      }
      if (pRes.status === "fulfilled" && pRes.value?.pendientes) {
        setPendientes(pRes.value.pendientes);
      }
    } finally {
      setLoading(false);
    }
  };

  // Initial background fetch for header badge + refresh whenever drawer opens
  useEffect(() => {
    loadRadarData();
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadRadarData();
    }
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  const intelligence = useMemo(() => {
    const todayStr = new Date().toISOString().split("T")[0];
    const nowSec = Math.floor(Date.now() / 1000);
    const sevenDaysSec = 7 * 24 * 60 * 60;

    const scopedQuotes =
      scope === "mios" && user
        ? quotes.filter((q) => isCreatedByUser(q.createdBy, user))
        : quotes;
    const scopedPendientes =
      scope === "mios" && user
        ? pendientes.filter((p) => isCreatedByUser(p.creadoPor, user))
        : pendientes;

    // 1. Urgent Pendientes (overdue or today)
    const urgentPendientes = scopedPendientes
      .filter((p) => !p.completado && p.fechaLimite && p.fechaLimite <= todayStr)
      .sort((a, b) => String(a.fechaLimite).localeCompare(String(b.fechaLimite)));

    // 2. Finalized/Awarded quotes NOT delivered yet
    const pendingDelivery = scopedQuotes
      .filter((q) => {
        const isFin = q.status === "finalizada" || Boolean(q.isFinalized);
        return isFin && !q.entregado;
      })
      .slice(0, 12);

    // 3. Stale drafts (>7 days old)
    const staleDrafts = scopedQuotes
      .filter((q) => {
        const st = (q.status || (q.isFinalized ? "finalizada" : "borrador")).toLowerCase();
        if (st !== "borrador") return false;
        const created = getTimestampSeconds(q.createdAt);
        return created > 0 && nowSec - created > sevenDaysSec;
      })
      .slice(0, 8);

    // 4. Savings & Top Winners analytics
    let totalSavingsARS = 0;
    let quotesWithSavings = 0;
    let totalFinalized = 0;
    let totalDelivered = 0;
    const winnerCounts: Record<string, number> = {};

    scopedQuotes.forEach((q) => {
      const isFin = q.status === "finalizada" || Boolean(q.isFinalized);
      if (isFin) totalFinalized++;
      if (q.entregado) totalDelivered++;

      const items = Array.isArray(q.items) ? q.items : [];
      const providers = Array.isArray(q.providers) ? q.providers : [];
      const rate = Number(q.exchangeRate || bnaVenta || 1400);

      if (isFin && q.winningProviderId) {
        const wp = providers.find((p: any) => p.id === q.winningProviderId);
        if (wp?.name) {
          const cleanName = wp.name.trim();
          winnerCounts[cleanName] = (winnerCounts[cleanName] || 0) + 1;
        }
      }

      if (items.length > 0 && providers.length >= 2) {
        const totals = providers
          .map((p: any) => ({
            id: p.id,
            total: calcProviderTotalARS(p, items, rate),
          }))
          .filter((t: any) => t.total > 0);

        if (totals.length >= 2) {
          const avg = totals.reduce((acc: number, t: any) => acc + t.total, 0) / totals.length;
          const chosen =
            totals.find((t: any) => t.id === q.winningProviderId)?.total ||
            Math.min(...totals.map((t: any) => t.total));
          if (avg > chosen) {
            totalSavingsARS += avg - chosen;
            quotesWithSavings++;
          }
        }
      }
    });

    const topProviders = Object.entries(winnerCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const deliveryRate =
      totalFinalized > 0 ? Math.round((totalDelivered / totalFinalized) * 100) : 0;

    return {
      urgentPendientes,
      pendingDelivery,
      staleDrafts,
      totalSavingsARS,
      quotesWithSavings,
      totalFinalized,
      totalDelivered,
      deliveryRate,
      topProviders,
      alertCount: urgentPendientes.length + pendingDelivery.length,
    };
  }, [quotes, pendientes, bnaVenta, scope, user]);

  useEffect(() => {
    onAlertCountChange?.(intelligence.alertCount);
  }, [intelligence.alertCount, onAlertCountChange]);

  const handleMarkQuoteDelivered = async (q: any) => {
    const qId = q.id || q.firebaseId || q._id;
    if (!qId) return;
    const todayStr = new Date().toISOString().split("T")[0];
    setQuotes((prev) =>
      prev.map((item) =>
        (item.id || item.firebaseId || item._id) === qId
          ? { ...item, entregado: true, entregadoAt: todayStr }
          : item
      )
    );
    try {
      await syncCotizacionToMongo({ ...q, id: qId, entregado: true, entregadoAt: todayStr });
      const db = getFirebaseDb();
      if (db && !isFirestoreDisabled() && !String(qId).startsWith("local-")) {
        setDoc(
          doc(db, "cotizaciones", qId),
          { entregado: true, entregadoAt: todayStr, updatedAt: serverTimestamp() },
          { merge: true }
        ).catch(() => {});
      }
      toast.success("Entrega registrada", `"${q.name}" marcada como entregada`);
    } catch {
      toast.error("No se pudo actualizar la entrega");
    }
  };

  const handleCompletePendiente = async (p: any) => {
    const pId = p.id || p.firebaseId;
    if (!pId) return;
    setPendientes((prev) =>
      prev.map((item) => (item.id === pId ? { ...item, completado: true } : item))
    );
    try {
      await syncPendienteToMongo({ id: pId, completado: true, completedAt: new Date().toISOString() });
      const db = getFirebaseDb();
      if (db && !isFirestoreDisabled()) {
        updateDoc(doc(db, "pendientes", pId), {
          completado: true,
          completedAt: serverTimestamp(),
        }).catch(() => {});
      }
      toast.success("Pendiente completado", p.titulo);
    } catch {
      toast.error("Error completando pendiente");
    }
  };

  // Mini converter calculation
  const numericMini = parseFloat(miniAmount.replace(",", ".")) || 0;
  const activeRate = bnaVenta > 0 ? bnaVenta : 1400;
  const baseConverted =
    miniMode === "usd_to_ars" ? numericMini * activeRate : numericMini / activeRate;
  const finalConverted = includeIva ? baseConverted * 1.21 : baseConverted;

  const filteredComplexes = useMemo(() => {
    const all = [
      ...INITIAL_COMPLEJOS.map((c) => ({
        nombre: c.nombre.replace(/\s+ARG$|\s+RDLP$/i, ""),
        cuenta: c.codigoCuenta,
        cadena: c.cadena,
      })),
      {
        nombre: OFICINA_CENTRAL.nombre,
        cuenta: OFICINA_CENTRAL.codigoCuenta,
        cadena: OFICINA_CENTRAL.cadena,
      },
    ];
    if (!solomonFilter.trim()) return all.slice(0, 8);
    const term = solomonFilter.toLowerCase().trim();
    return all.filter(
      (c) =>
        c.nombre.toLowerCase().includes(term) ||
        c.cuenta.includes(term) ||
        c.cadena.toLowerCase().includes(term)
    );
  }, [solomonFilter]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[80] flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
          />

          {/* Slide-Over Panel */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.28, ease: EASE_OUT }}
            className="relative z-10 w-full max-w-md h-full bg-[#0d0d10] border-l border-white/10 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between bg-[#0a0a0d]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-emerald-400">
                  <Radar className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <span>Radar Operativo</span>
                    <kbd className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-zinc-300">
                      Alt+R
                    </kbd>
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    Alertas en vivo, ahorro y utilidades express
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={loadRadarData}
                  disabled={loading}
                  title="Actualizar radar"
                  className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-zinc-400 hover:text-white cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-emerald-400" : ""}`} />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Cerrar Radar"
                  className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Segmented Tabs + Scope Switch */}
            <div className="px-4 pt-3 pb-2 border-b border-white/8 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-zinc-400 font-medium">Mostrando:</span>
                <div className="inline-flex p-0.5 rounded-lg bg-white/[0.04] border border-white/10">
                  <button
                    type="button"
                    onClick={() => setScope("mios")}
                    className={`px-2.5 py-0.5 rounded-md font-bold transition-colors cursor-pointer ${
                      scope === "mios" ? "bg-emerald-600 text-white" : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Mis registros
                  </button>
                  <button
                    type="button"
                    onClick={() => setScope("equipo")}
                    className={`px-2.5 py-0.5 rounded-md font-bold transition-colors cursor-pointer ${
                      scope === "equipo" ? "bg-emerald-600 text-white" : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Todo el equipo
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/8">
                {(
                  [
                    { id: "alertas", label: `Alertas (${intelligence.alertCount})` },
                    { id: "pulso", label: "Pulso & Ahorro" },
                    { id: "herramientas", label: "Express" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      activeTab === t.id
                        ? "bg-emerald-600 text-white shadow-sm"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {activeTab === "alertas" && (
                <>
                  {/* 1. Urgent Pendientes */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Pendientes Vencidos / Hoy ({intelligence.urgentPendientes.length})</span>
                      </h4>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          router.push("/pendientes");
                        }}
                        className="text-[10px] font-semibold text-zinc-400 hover:text-emerald-400 flex items-center gap-0.5 cursor-pointer"
                      >
                        Ver todos <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>

                    {intelligence.urgentPendientes.length === 0 ? (
                      <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>¡Al día! No tenés pendientes vencidos ni para hoy.</span>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {intelligence.urgentPendientes.map((p) => (
                          <div
                            key={p.id}
                            className="p-3 rounded-xl bg-white/[0.03] border border-rose-500/25 flex items-center justify-between gap-2.5"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-white truncate">{p.titulo}</p>
                              <p className="text-[10px] font-mono text-rose-300 mt-0.5">
                                Vence: {p.fechaLimite}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCompletePendiente(p)}
                              title="Marcar completado"
                              className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/35 text-[10px] font-bold flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
                            >
                              <Check className="w-3 h-3" />
                              <span>Listo</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 2. Awarded quotes pending delivery */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                        <Package className="w-3.5 h-3.5" />
                        <span>Adjudicadas Sin Entregar ({intelligence.pendingDelivery.length})</span>
                      </h4>
                    </div>

                    {intelligence.pendingDelivery.length === 0 ? (
                      <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/8 text-xs text-zinc-400">
                        Todas las cotizaciones finalizadas ya figuran entregadas.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {intelligence.pendingDelivery.map((q) => {
                          const qId = q.id || q.firebaseId || q._id;
                          return (
                            <div
                              key={qId}
                              className="p-3 rounded-xl bg-white/[0.03] border border-amber-500/25 flex items-center justify-between gap-2.5"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-white truncate">{q.name}</p>
                                <p className="text-[10px] text-zinc-400 mt-0.5 truncate">
                                  {q.categoria || "Sin área"} • {q.items?.length || 0} ítems
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleMarkQuoteDelivered(q)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/35 text-[10px] font-bold flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
                              >
                                <PackageCheck className="w-3 h-3" />
                                <span>Entregado</span>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* 3. Stale Drafts */}
                  {intelligence.staleDrafts.length > 0 && (
                    <div className="space-y-2.5">
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-sky-400" />
                        <span>Borradores Estancados (+7 días)</span>
                      </h4>
                      <div className="space-y-1.5">
                        {intelligence.staleDrafts.map((q) => (
                          <button
                            key={q.id || q._id}
                            type="button"
                            onClick={() => {
                              onClose();
                              router.push("/cotizaciones");
                            }}
                            className="w-full p-2.5 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/8 flex items-center justify-between text-left transition-colors cursor-pointer"
                          >
                            <span className="text-xs text-zinc-200 truncate">{q.name}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {activeTab === "pulso" && (
                <div className="space-y-4">
                  {/* Savings Highlight Card */}
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/15 via-teal-500/10 to-transparent border border-emerald-500/30 space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                      <span className="flex items-center gap-1.5">
                        <TrendingDown className="w-4 h-4" />
                        Ahorro Estimado Acumulado
                      </span>
                      <Sparkles className="w-3.5 h-3.5" />
                    </div>
                    <p className="text-2xl font-extrabold font-mono text-white">
                      ${Math.round(intelligence.totalSavingsARS).toLocaleString("es-AR")}
                    </p>
                    <p className="text-[11px] text-zinc-300">
                      ≈ USD {Math.round(intelligence.totalSavingsARS / activeRate).toLocaleString("es-AR")} ahorrados vs promedio en{" "}
                      <strong className="text-emerald-300">{intelligence.quotesWithSavings}</strong> compulsas comparadas.
                    </p>
                  </div>

                  {/* Delivery Rate Bar */}
                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/8 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-zinc-300 flex items-center gap-1.5">
                        <PackageCheck className="w-4 h-4 text-emerald-400" />
                        Tasa de Entrega
                      </span>
                      <span className="font-mono font-bold text-emerald-400">
                        {intelligence.deliveryRate}% ({intelligence.totalDelivered}/{intelligence.totalFinalized})
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                        style={{ width: `${Math.min(100, intelligence.deliveryRate)}%` }}
                      />
                    </div>
                  </div>

                  {/* Top Awarded Suppliers */}
                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/8 space-y-3">
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                      <Trophy className="w-3.5 h-3.5" />
                      <span>Top Proveedores Adjudicados</span>
                    </h4>
                    {intelligence.topProviders.length === 0 ? (
                      <p className="text-xs text-zinc-500">
                        Adjudicá cotizaciones para ver el ranking de proveedores ganadores.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {intelligence.topProviders.map(([name, wins], idx) => (
                          <div
                            key={name}
                            className="flex items-center justify-between text-xs py-1.5 border-b border-white/5 last:border-0"
                          >
                            <span className="flex items-center gap-2 text-zinc-200 truncate">
                              <span className="w-5 h-5 rounded-md bg-amber-500/15 text-amber-300 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                                #{idx + 1}
                              </span>
                              <span className="truncate">{name}</span>
                            </span>
                            <span className="font-mono font-bold text-emerald-400 shrink-0">
                              {wins} {wins === 1 ? "ganada" : "ganadas"}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === "herramientas" && (
                <div className="space-y-5">
                  {/* Express USD/ARS + IVA Converter */}
                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Calculator className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Conversor Express (BNA ${activeRate.toLocaleString("es-AR")})</span>
                      </h4>
                      <button
                        type="button"
                        onClick={() =>
                          setMiniMode((m) => (m === "usd_to_ars" ? "ars_to_usd" : "usd_to_ars"))
                        }
                        className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 cursor-pointer"
                      >
                        {miniMode === "usd_to_ars" ? "USD → ARS" : "ARS → USD"}
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        value={miniAmount}
                        onChange={(e) => setMiniAmount(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-xl bg-[#09090b] border border-white/10 text-sm font-mono font-bold text-white"
                        placeholder="Monto..."
                      />
                      <button
                        type="button"
                        onClick={() => setIncludeIva((v) => !v)}
                        className={`px-2.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          includeIva
                            ? "bg-emerald-600 text-white border-emerald-400"
                            : "bg-white/[0.04] text-zinc-400 border-white/10 hover:text-white"
                        }`}
                      >
                        +21% IVA
                      </button>
                    </div>

                    <div className="p-3 rounded-xl bg-[#09090b] border border-emerald-500/25 flex items-center justify-between">
                      <div>
                        <p className="text-[10px] text-zinc-400 uppercase font-bold">
                          Resultado {includeIva ? "(con IVA 21%)" : "(neto)"}
                        </p>
                        <p className="text-lg font-extrabold font-mono text-emerald-400">
                          {miniMode === "usd_to_ars" ? "$ " : "USD "}
                          {finalConverted.toLocaleString("es-AR", { maximumFractionDigits: 2 })}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const arsVal =
                            miniMode === "usd_to_ars"
                              ? finalConverted
                              : finalConverted * activeRate;
                          onClose();
                          router.push(`/distribucion?monto=${encodeURIComponent(Math.round(arsVal).toString())}`);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Percent className="w-3.5 h-3.5" />
                        <span>Distribuir</span>
                      </button>
                    </div>
                  </div>

                  {/* Quick Solomon Account Copier */}
                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2.5">
                    <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-teal-400" />
                      <span>Cuentas Solomon en 1 Clic</span>
                    </h4>
                    <input
                      type="text"
                      value={solomonFilter}
                      onChange={(e) => setSolomonFilter(e.target.value)}
                      placeholder="Filtrar complejo o cuenta (ej: Unicenter, 702)..."
                      className="w-full px-3 py-1.5 rounded-xl bg-[#09090b] border border-white/10 text-xs text-white"
                    />
                    <div className="space-y-1 max-h-52 overflow-y-auto pr-1">
                      {filteredComplexes.map((c) => (
                        <button
                          key={c.cuenta + c.nombre}
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(c.cuenta);
                            setCopiedCode(c.cuenta);
                            toast.success("Cuenta copiada", `${c.nombre}: ${c.cuenta}`);
                            setTimeout(() => setCopiedCode(null), 1500);
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white/[0.02] hover:bg-white/[0.07] border border-white/5 flex items-center justify-between text-xs cursor-pointer transition-colors"
                        >
                          <span className="text-zinc-200 truncate">{c.nombre}</span>
                          <span className="inline-flex items-center gap-1 font-mono font-bold text-emerald-400 shrink-0">
                            <span>{c.cuenta}</span>
                            {copiedCode === c.cuenta ? (
                              <Check className="w-3 h-3" />
                            ) : (
                              <Copy className="w-3 h-3 opacity-60" />
                            )}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Keyboard Shortcuts Hint */}
            <div className="px-4 py-2.5 border-t border-white/8 bg-[#0a0a0d] flex items-center justify-between text-[10px] text-zinc-500 font-mono">
              <span>Atajos: Alt+1..5 módulos</span>
              <span>Alt+R radar • ⌘K buscar</span>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
