"use client";

import { useEffect, useState } from "react";
import { TrendingUp, Clock } from "lucide-react";
import { fetchLiveBnaAll, BnaAllData } from "@/lib/bnaService";

export function CotizacionesTicker({ isExpanded }: { isExpanded: boolean }) {
  const [data, setData] = useState<BnaAllData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async (force = false) => {
    try {
      const result = await fetchLiveBnaAll(force);
      if (result) setData(result);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const interval = setInterval(() => load(true), 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  if (!isExpanded) return null;

  if (loading && !data) {
    return (
      <div className="w-full px-3 py-2 rounded-xl bg-white/[0.03] border border-white/8 flex items-center justify-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
        <span className="text-[10px] text-zinc-400 font-mono">BNA Oficial...</span>
      </div>
    );
  }

  const items = [
    { symbol: "USD", val: data?.dolarVenta ?? 0 },
    { symbol: "EUR", val: data?.euroVenta ?? 0 },
    { symbol: "BRL", val: data?.realVenta ?? 0 },
  ].filter((i) => i.val > 0);

  if (items.length === 0) return null;

  const tickerItems = [...items, ...items, ...items, ...items];

  const tooltipText = `Cotizaciones BNA Oficial (Venta)\n${items
    .map((i) => `${i.symbol}: $${i.val.toLocaleString("es-AR")}`)
    .join(" | ")}${
    data?.horaActualizacion ? `\nActualizado: ${data.horaActualizacion}hs (${data.fecha})` : ""
  }`;

  return (
    <div
      title={tooltipText}
      onClick={() => load(true)}
      className="relative w-full rounded-xl bg-white/[0.03] border border-white/10 p-2 overflow-hidden select-none cursor-pointer hover:border-emerald-500/35 transition-colors"
    >
      <div className="flex items-center justify-between mb-1 text-[9px] font-semibold tracking-wider text-zinc-400 uppercase">
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          <span className="text-zinc-300 font-semibold">BNA Oficial</span>
        </div>
        <div className="flex items-center gap-1 text-[9px] text-emerald-400 font-mono">
          <TrendingUp className="w-2.5 h-2.5" />
          <span>VENTA</span>
        </div>
      </div>

      <div className="relative w-full overflow-hidden ticker-fade-mask py-0.5">
        <div className="animate-broker-ticker flex items-center whitespace-nowrap">
          {tickerItems.map((item, idx) => (
            <div
              key={idx}
              className="inline-flex items-center gap-1.5 mx-2 font-mono text-[11px]"
            >
              <span className="font-semibold text-zinc-400 text-[10px]">{item.symbol}</span>
              <span className="text-emerald-400 font-bold">
                ${item.val.toLocaleString("es-AR")}
              </span>
              <span className="text-zinc-700 text-xs ml-1">•</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-1 pt-1 border-t border-white/5 flex items-center justify-between text-[9px] font-mono text-zinc-400">
        <span className="flex items-center gap-1">
          <Clock className="w-2.5 h-2.5" />
          <span>Actualizado:</span>
        </span>
        <span className="text-zinc-300 font-medium">
          {data?.horaActualizacion ? `${data.horaActualizacion} hs` : "En vivo"}
        </span>
      </div>
    </div>
  );
}
