/**
 * bnaService.ts
 * Servicio centralizado y con caché en memoria para cotizaciones BNA Oficial.
 */

export interface BnaDolarData {
  venta: number;
  compra: number;
  fecha?: string;
  horaActualizacion?: string;
  fetchedAt: number;
}

export interface BnaAllData {
  dolarVenta: number;
  dolarCompra: number;
  euroVenta: number;
  realVenta: number;
  fecha?: string;
  horaActualizacion?: string;
  fetchedAt: number;
}

let cachedDolar: BnaDolarData | null = null;
let cachedAll: BnaAllData | null = null;
const CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutos

export function getCachedBnaDolar(): BnaDolarData | null {
  return cachedDolar;
}

export async function fetchLiveBnaDolar(force = false): Promise<BnaDolarData | null> {
  if (!force && cachedDolar && Date.now() - cachedDolar.fetchedAt < CACHE_TTL_MS) {
    return cachedDolar;
  }

  const endpoints = [
    "https://apivacas.jariel.com.ar/api/bna/dolar",
    "https://apivacas.jariel.com.ar/bna/dolar",
    "https://apivacas.jariel.com.ar/api/bna/cotizaciones",
  ];

  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (!res.ok) continue;
      const data = await res.json();

      const venta = Number(
        data?.venta ??
          data?.cotizaciones?.dolar?.venta ??
          data?.valor ??
          data?.rate ??
          0
      );
      const compra = Number(
        data?.compra ??
          data?.cotizaciones?.dolar?.compra ??
          (venta > 0 ? Math.max(0, venta - 40) : 0)
      );

      if (venta > 0 && !Number.isNaN(venta)) {
        cachedDolar = {
          venta,
          compra: compra > 0 ? compra : venta,
          fecha: data?.fecha || "",
          horaActualizacion: data?.horaActualizacion || data?.horaActualizacionBNA || "",
          fetchedAt: Date.now(),
        };
        return cachedDolar;
      }
    } catch {
      // try next fallback endpoint
    }
  }

  return cachedDolar;
}

export async function fetchLiveBnaAll(force = false): Promise<BnaAllData | null> {
  if (!force && cachedAll && Date.now() - cachedAll.fetchedAt < CACHE_TTL_MS) {
    return cachedAll;
  }

  const endpoints = [
    "https://apivacas.jariel.com.ar/api/bna/cotizaciones",
    "https://apivacas.jariel.com.ar/bna/cotizaciones",
  ];

  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (!res.ok) continue;
      const json = await res.json();
      const dolarVenta = Number(json?.cotizaciones?.dolar?.venta ?? 0);
      if (dolarVenta > 0) {
        const dolarCompra = Number(json?.cotizaciones?.dolar?.compra ?? dolarVenta);
        const euroVenta = Number(json?.cotizaciones?.euro?.venta ?? 0);
        const realVenta = Number(
          json?.cotizaciones?.real?.ventaUnitaria ??
            (json?.cotizaciones?.real?.venta ? json.cotizaciones.real.venta / 100 : 0)
        );
        cachedAll = {
          dolarVenta,
          dolarCompra,
          euroVenta,
          realVenta,
          fecha: json?.fecha || "",
          horaActualizacion: json?.horaActualizacion || json?.horaActualizacionBNA || "",
          fetchedAt: Date.now(),
        };
        cachedDolar = {
          venta: dolarVenta,
          compra: dolarCompra,
          fecha: cachedAll.fecha,
          horaActualizacion: cachedAll.horaActualizacion,
          fetchedAt: cachedAll.fetchedAt,
        };
        return cachedAll;
      }
    } catch {
      // try fallback
    }
  }

  return cachedAll;
}
