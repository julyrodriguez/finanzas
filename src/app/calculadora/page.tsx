"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { AppLayout } from "@/components/AppLayout";
import { fetchLiveBnaDolar } from "@/lib/bnaService";
import { 
  Calculator, 
  DollarSign, 
  TrendingUp, 
  Copy, 
  Check, 
  Trash2, 
  RefreshCw, 
  ArrowRightLeft,
  History,
  Delete,
  ArrowRight,
  Sparkles,
  Percent
} from "lucide-react";

interface CalculationHistoryItem {
  id: string;
  expression: string;
  result: string;
  date: string;
}

export default function CalculadoraPage() {
  const router = useRouter();
  // Calculator Display State
  const [display, setDisplay] = useState<string>("0");
  const [previousValue, setPreviousValue] = useState<number | null>(null);
  const [operation, setOperation] = useState<"+" | "-" | "*" | "/" | null>(null);
  const [waitingForNewValue, setWaitingForNewValue] = useState<boolean>(false);
  const [expression, setExpression] = useState<string>("");
  const [copied, setCopied] = useState<boolean>(false);

  // History State
  const [history, setHistory] = useState<CalculationHistoryItem[]>([]);

  // Dolar State
  const [dolarVenta, setDolarVenta] = useState<number>(1530);
  const [dolarCompra, setDolarCompra] = useState<number>(1480);
  const [dolarHora, setDolarHora] = useState<string>("");
  const [dolarFecha, setDolarFecha] = useState<string>("");
  const [loadingDolar, setLoadingDolar] = useState<boolean>(true);
  const [dolarType, setDolarType] = useState<"venta" | "compra" | "custom">("venta");
  const [customDolar, setCustomDolar] = useState<string>("1530");

  // Quick Converter State
  const [convertUsd, setConvertUsd] = useState<string>("100");
  const [convertArs, setConvertArs] = useState<string>("153000");

  // Variación / Inflación (Delta %) State
  const [precioAnterior, setPrecioAnterior] = useState<string>("");
  const [precioNuevo, setPrecioNuevo] = useState<string>("");

  const activeRate = dolarType === "venta" 
    ? dolarVenta 
    : dolarType === "compra" 
      ? dolarCompra 
      : (parseFloat(customDolar) || dolarVenta);

  // Fetch Dólar BNA via shared service
  const fetchDolar = async () => {
    setLoadingDolar(true);
    try {
      const data = await fetchLiveBnaDolar(true);
      if (data?.venta) {
        setDolarVenta(data.venta);
        setDolarCompra(data.compra || 1480);
        setDolarHora(data.horaActualizacion || "");
        setDolarFecha(data.fecha || "");
      }
    } catch (err) {
      console.error("Error fetching dólar:", err);
    } finally {
      setLoadingDolar(false);
    }
  };

  // Auto-recalculate quick converter when rate changes
  useEffect(() => {
    const usdNum = parseFloat(convertUsd);
    if (!isNaN(usdNum) && activeRate > 0) {
      setConvertArs((Math.round(usdNum * activeRate * 100) / 100).toString());
    }
  }, [activeRate]);

  // Support pasting Argentine-formatted numbers (e.g. "1.234,56" or "$ 1.250.000")
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const raw = e.clipboardData?.getData("text")?.trim();
      if (!raw) return;
      const cleaned = raw.replace(/[$\s]/g, "");
      let normalized = cleaned;
      if (cleaned.includes(",") && cleaned.includes(".")) {
        normalized = cleaned.replace(/\./g, "").replace(",", ".");
      } else if (cleaned.includes(",")) {
        normalized = cleaned.replace(",", ".");
      }
      const num = parseFloat(normalized);
      if (!isNaN(num) && isFinite(num)) {
        e.preventDefault();
        setDisplay(num.toString());
        setWaitingForNewValue(false);
      }
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, []);

  useEffect(() => {
    fetchDolar();
    // Load history from localStorage
    try {
      const stored = localStorage.getItem("finanzas_calc_history");
      if (stored) {
        setHistory(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Failed to parse history:", e);
    }
  }, []);

  // Save history to localStorage
  const saveHistory = (newHistory: CalculationHistoryItem[]) => {
    setHistory(newHistory);
    try {
      localStorage.setItem("finanzas_calc_history", JSON.stringify(newHistory));
    } catch (e) {
      console.error("Failed to save history:", e);
    }
  };

  const addHistoryItem = (expr: string, res: string) => {
    const item: CalculationHistoryItem = {
      id: Date.now().toString(),
      expression: expr,
      result: res,
      date: new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" }),
    };
    const updated = [item, ...history].slice(0, 30);
    saveHistory(updated);
  };

  // Safe number formatter helper
  const cleanNumber = (val: number): string => {
    if (isNaN(val) || !isFinite(val)) return "Error";
    const rounded = Math.round(val * 10000) / 10000;
    return rounded.toString();
  };

  // Calculator Engine
  const handleDigit = (digit: string) => {
    if (waitingForNewValue) {
      setDisplay(digit);
      setWaitingForNewValue(false);
    } else {
      if (display === "0" && digit !== ".") {
        setDisplay(digit);
      } else if (digit === "." && display.includes(".")) {
        return;
      } else {
        setDisplay(display + digit);
      }
    }
  };

  const handleClear = () => {
    setDisplay("0");
    setPreviousValue(null);
    setOperation(null);
    setWaitingForNewValue(false);
    setExpression("");
  };

  const handleBackspace = () => {
    if (waitingForNewValue) return;
    if (display.length === 1 || (display.length === 2 && display.startsWith("-"))) {
      setDisplay("0");
    } else {
      setDisplay(display.slice(0, -1));
    }
  };

  const handleToggleSign = () => {
    if (display === "0" || display === "Error") return;
    if (display.startsWith("-")) {
      setDisplay(display.slice(1));
    } else {
      setDisplay("-" + display);
    }
  };

  const handlePercent = () => {
    const val = parseFloat(display);
    if (isNaN(val)) return;
    if (previousValue !== null && operation !== null) {
      const percentVal = (previousValue * val) / 100;
      setDisplay(cleanNumber(percentVal));
    } else {
      setDisplay(cleanNumber(val / 100));
    }
    setWaitingForNewValue(true);
  };

  const executeOperation = (prev: number, current: number, op: "+" | "-" | "*" | "/"): number => {
    switch (op) {
      case "+": return prev + current;
      case "-": return prev - current;
      case "*": return prev * current;
      case "/": return current !== 0 ? prev / current : NaN;
      default: return current;
    }
  };

  const handleOperator = (op: "+" | "-" | "*" | "/") => {
    const currentValue = parseFloat(display);

    if (previousValue === null) {
      setPreviousValue(currentValue);
      setOperation(op);
      setExpression(`${cleanNumber(currentValue)} ${op === "*" ? "×" : op === "/" ? "÷" : op}`);
      setWaitingForNewValue(true);
    } else if (operation) {
      if (waitingForNewValue) {
        setOperation(op);
        setExpression(`${cleanNumber(previousValue)} ${op === "*" ? "×" : op === "/" ? "÷" : op}`);
      } else {
        const result = executeOperation(previousValue, currentValue, operation);
        const resultStr = cleanNumber(result);
        setDisplay(resultStr);
        setPreviousValue(result);
        setOperation(op);
        setExpression(`${resultStr} ${op === "*" ? "×" : op === "/" ? "÷" : op}`);
        setWaitingForNewValue(true);
      }
    }
  };

  const handleEquals = () => {
    if (previousValue === null || operation === null) return;
    const currentValue = parseFloat(display);
    const result = executeOperation(previousValue, currentValue, operation);
    const resultStr = cleanNumber(result);
    const opSymbol = operation === "*" ? "×" : operation === "/" ? "÷" : operation;
    const fullExpr = `${cleanNumber(previousValue)} ${opSymbol} ${cleanNumber(currentValue)} =`;

    setExpression(fullExpr);
    setDisplay(resultStr);
    addHistoryItem(fullExpr, resultStr);
    setPreviousValue(null);
    setOperation(null);
    setWaitingForNewValue(true);
  };

  // MULTIPLICAR POR DÓLAR
  const handleMultiplyByDolar = () => {
    const currentVal = parseFloat(display);
    if (isNaN(currentVal)) return;

    const rate = activeRate;
    const result = currentVal * rate;
    const resultStr = cleanNumber(result);
    const fullExpr = `${cleanNumber(currentVal)} × USD (${rate.toLocaleString("es-AR")}) =`;

    setExpression(fullExpr);
    setDisplay(resultStr);
    addHistoryItem(fullExpr, resultStr);
    setPreviousValue(null);
    setOperation(null);
    setWaitingForNewValue(true);
  };

  // DIVIDIR POR DÓLAR
  const handleDivideByDolar = () => {
    const currentVal = parseFloat(display);
    if (isNaN(currentVal) || currentVal === 0) return;

    const rate = activeRate;
    const result = currentVal / rate;
    const resultStr = cleanNumber(result);
    const fullExpr = `${cleanNumber(currentVal)} ÷ USD (${rate.toLocaleString("es-AR")}) =`;

    setExpression(fullExpr);
    setDisplay(resultStr);
    addHistoryItem(fullExpr, resultStr);
    setPreviousValue(null);
    setOperation(null);
    setWaitingForNewValue(true);
  };

  // APLICAR IVA O DESGLOSAR NETO
  const handleTaxOperation = (factor: number, label: string) => {
    const currentVal = parseFloat(display);
    if (isNaN(currentVal) || currentVal === 0) return;
    const result = currentVal * factor;
    const resultStr = cleanNumber(result);
    const fullExpr = `${cleanNumber(currentVal)} (${label}) =`;

    setExpression(fullExpr);
    setDisplay(resultStr);
    addHistoryItem(fullExpr, resultStr);
    setPreviousValue(null);
    setOperation(null);
    setWaitingForNewValue(true);
  };

  const handleCopyResult = () => {
    navigator.clipboard.writeText(display);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  // Keyboard support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (["INPUT", "TEXTAREA"].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.key >= "0" && e.key <= "9") {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === "." || e.key === ",") {
        e.preventDefault();
        handleDigit(".");
      } else if (e.key === "+") {
        e.preventDefault();
        handleOperator("+");
      } else if (e.key === "-") {
        e.preventDefault();
        handleOperator("-");
      } else if (e.key === "*") {
        e.preventDefault();
        handleOperator("*");
      } else if (e.key === "/") {
        e.preventDefault();
        handleOperator("/");
      } else if (e.key === "Enter" || e.key === "=") {
        e.preventDefault();
        handleEquals();
      } else if (e.key === "Backspace") {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === "Escape") {
        e.preventDefault();
        handleClear();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [display, previousValue, operation, waitingForNewValue]);

  // Handle Quick Currency Inputs
  const handleUsdChange = (val: string) => {
    setConvertUsd(val);
    const num = parseFloat(val);
    if (!isNaN(num)) {
      setConvertArs(cleanNumber(num * activeRate));
    } else {
      setConvertArs("");
    }
  };

  const handleArsChange = (val: string) => {
    setConvertArs(val);
    const num = parseFloat(val);
    if (!isNaN(num) && activeRate > 0) {
      setConvertUsd(cleanNumber(num / activeRate));
    } else {
      setConvertUsd("");
    }
  };

  const sendToCalculator = (val: string) => {
    setDisplay(val);
    setWaitingForNewValue(true);
  };

  const formattedDisplay = () => {
    if (display === "Error") return "Error";
    if (display.includes(".")) {
      const [intPart, decPart] = display.split(".");
      const formattedInt = Number(intPart).toLocaleString("es-AR");
      return `${formattedInt},${decPart}`;
    }
    const num = Number(display);
    return isNaN(num) ? display : num.toLocaleString("es-AR");
  };

  const prevPriceNum = parseFloat(precioAnterior) || 0;
  const newPriceNum = parseFloat(precioNuevo) || 0;
  const priceDiff = newPriceNum - prevPriceNum;
  const priceDeltaPct = prevPriceNum > 0 ? ((newPriceNum - prevPriceNum) / prevPriceNum) * 100 : null;
  const priceDiffUsd = activeRate > 0 ? priceDiff / activeRate : 0;

  return (
    <AppLayout
      title="Calculadora"
      subtitle="Calculadora comercial rápida y conversor integrado con el tipo de cambio oficial BNA"
    >
      <div className="max-w-7xl mx-auto space-y-6 pb-16">
        
        {/* ========================================================
            1. TOP HERO CURRENCY PANEL (Glass Panel with Ambient Glow)
            ======================================================== */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#111726]/90 to-[#0b0f19]/90 border border-white/10 p-5 sm:p-6 shadow-xl backdrop-blur-sm">
          <div className="absolute -top-24 -left-24 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -top-24 -right-24 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 shadow-inner">
                <DollarSign className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-white tracking-wide">Cotización Dólar Banco Nación</h3>
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                </div>
                <p className="text-xs text-slate-400 font-medium">
                  {dolarHora ? `Actualizado BNA: ${dolarHora}hs (${dolarFecha})` : "Obtenido desde apivacas.jariel.com.ar"}
                </p>
              </div>
            </div>

            {/* Dólar Rate Buttons & Manual Override */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setDolarType("venta")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  dolarType === "venta"
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 ring-2 ring-emerald-500/20 shadow-sm"
                    : "bg-[#0a0e18] text-slate-400 border-white/10 hover:text-white"
                }`}
              >
                Venta: ${dolarVenta.toLocaleString("es-AR")}
              </button>

              <button
                onClick={() => setDolarType("compra")}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  dolarType === "compra"
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 ring-2 ring-emerald-500/20 shadow-sm"
                    : "bg-[#0a0e18] text-slate-400 border-white/10 hover:text-white"
                }`}
              >
                Compra: ${dolarCompra.toLocaleString("es-AR")}
              </button>

              <div className="flex items-center gap-1.5 bg-[#0a0e18] border border-white/10 rounded-xl px-2.5 py-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Manual:</span>
                <input
                  type="number"
                  value={customDolar}
                  onChange={(e) => {
                    setCustomDolar(e.target.value);
                    setDolarType("custom");
                  }}
                  onFocus={() => setDolarType("custom")}
                  placeholder="Valor..."
                  className="w-20 bg-transparent text-xs font-mono font-bold text-white focus:outline-none text-right"
                />
              </div>

              <button
                onClick={fetchDolar}
                disabled={loadingDolar}
                title="Refrescar cotización del dólar"
                className="p-2 rounded-xl bg-[#0a0e18] hover:bg-slate-800 border border-white/10 text-slate-300 hover:text-white transition-all cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingDolar ? "animate-spin text-emerald-400" : ""}`} />
              </button>
            </div>
          </div>
        </div>

        {/* ========================================================
            2. MAIN GRID: CALCULATOR & CONVERTER TOOLS
            ======================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* LEFT: Commercial Calculator (lg:col-span-7) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="p-5 sm:p-6 rounded-2xl bg-[#0f1422] border border-white/10 shadow-xl space-y-5">
              
              {/* Header inside Calculator */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
                  <Calculator className="w-4 h-4 text-indigo-400" />
                  <span>Calculadora Comercial</span>
                </div>
                <button
                  onClick={handleCopyResult}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0a0e18] hover:bg-slate-800 border border-white/10 text-slate-300 hover:text-white text-xs font-medium transition-all cursor-pointer"
                  title="Copiar número actual en pantalla"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400 font-bold">¡Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const numeric = parseFloat(display);
                    if (!isNaN(numeric) && numeric > 0) {
                      router.push(`/distribucion?monto=${encodeURIComponent(numeric.toString())}`);
                    }
                  }}
                  title="Enviar este resultado directamente a Distribución por complejos"
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Percent className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Distribuir</span>
                </button>
              </div>

              {/* Calculator Screen / Display */}
              <div className="p-4 sm:p-5 rounded-xl bg-[#0a0e18] border border-white/10 shadow-inner flex flex-col justify-end items-end min-h-[110px] overflow-hidden">
                <div className="text-xs sm:text-sm font-mono text-slate-400 font-medium tracking-wide truncate max-w-full h-5">
                  {expression || "\u00A0"}
                </div>
                <div 
                  className={`font-mono font-black text-white tracking-tight break-all select-all transition-all ${
                    display.length > 12 ? "text-2xl sm:text-3xl" : display.length > 8 ? "text-3xl sm:text-4xl" : "text-4xl sm:text-5xl"
                  }`}
                >
                  {formattedDisplay()}
                </div>
              </div>

              {/* Special Dólar Action Buttons */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={handleMultiplyByDolar}
                  className="px-4 py-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer active:scale-[0.98] group"
                >
                  <TrendingUp className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
                  <span>× USD (${activeRate.toLocaleString("es-AR")})</span>
                </button>

                <button
                  onClick={handleDivideByDolar}
                  className="px-4 py-3 rounded-xl bg-[#0a0e18] hover:bg-slate-800 border border-white/10 text-slate-200 hover:text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.98]"
                  title="Dividir entre el dólar para obtener el monto en USD"
                >
                  <DollarSign className="w-4 h-4 text-emerald-400" />
                  <span>÷ USD (Monto en USD)</span>
                </button>
              </div>

              {/* Tax / IVA Commercial Action Buttons */}
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => handleTaxOperation(1.21, "+21% IVA")}
                  className="py-2 px-2 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/25 text-indigo-300 font-bold text-xs transition-all cursor-pointer active:scale-95"
                  title="Sumar 21% de IVA"
                >
                  +21% IVA
                </button>
                <button
                  type="button"
                  onClick={() => handleTaxOperation(1 / 1.21, "Neto ÷1.21")}
                  className="py-2 px-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/25 text-purple-300 font-bold text-xs transition-all cursor-pointer active:scale-95"
                  title="Extraer Neto sin IVA 21% (dividir por 1.21)"
                >
                  ÷1.21 (Neto)
                </button>
                <button
                  type="button"
                  onClick={() => handleTaxOperation(1.105, "+10.5% IVA")}
                  className="py-2 px-2 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/25 text-indigo-300 font-bold text-xs transition-all cursor-pointer active:scale-95"
                  title="Sumar 10.5% de IVA"
                >
                  +10.5% IVA
                </button>
                <button
                  type="button"
                  onClick={() => handleTaxOperation(1 / 1.105, "Neto ÷1.105")}
                  className="py-2 px-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/25 text-purple-300 font-bold text-xs transition-all cursor-pointer active:scale-95"
                  title="Extraer Neto sin IVA 10.5% (dividir por 1.105)"
                >
                  ÷1.105 (Neto)
                </button>
              </div>

              {/* Standard Keypad Grid */}
              <div className="grid grid-cols-4 gap-2.5 select-none">
                {/* Row 1 */}
                <button
                  onClick={handleClear}
                  className="py-3.5 sm:py-4 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-black text-sm transition-all cursor-pointer active:scale-95"
                >
                  AC
                </button>
                <button
                  onClick={handleBackspace}
                  className="py-3.5 sm:py-4 rounded-xl bg-[#0a0e18] hover:bg-slate-800 text-slate-300 border border-white/10 font-bold text-sm flex items-center justify-center transition-all cursor-pointer active:scale-95"
                  title="Borrar último dígito"
                >
                  <Delete className="w-4 h-4" />
                </button>
                <button
                  onClick={handlePercent}
                  className="py-3.5 sm:py-4 rounded-xl bg-[#0a0e18] hover:bg-slate-800 text-slate-300 border border-white/10 font-bold text-sm transition-all cursor-pointer active:scale-95"
                >
                  %
                </button>
                <button
                  onClick={() => handleOperator("/")}
                  className={`py-3.5 sm:py-4 rounded-xl font-bold text-base transition-all cursor-pointer active:scale-95 border ${
                    operation === "/"
                      ? "bg-indigo-600 text-white border-indigo-400 shadow-md shadow-indigo-600/30"
                      : "bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border-indigo-500/30"
                  }`}
                >
                  ÷
                </button>

                {/* Row 2 */}
                <button
                  onClick={() => handleDigit("7")}
                  className="py-3.5 sm:py-4 rounded-xl bg-[#0a0e18] hover:bg-slate-800 text-white font-bold text-lg border border-white/10 transition-all cursor-pointer active:scale-95 shadow-sm"
                >
                  7
                </button>
                <button
                  onClick={() => handleDigit("8")}
                  className="py-3.5 sm:py-4 rounded-xl bg-[#0a0e18] hover:bg-slate-800 text-white font-bold text-lg border border-white/10 transition-all cursor-pointer active:scale-95 shadow-sm"
                >
                  8
                </button>
                <button
                  onClick={() => handleDigit("9")}
                  className="py-3.5 sm:py-4 rounded-xl bg-[#0a0e18] hover:bg-slate-800 text-white font-bold text-lg border border-white/10 transition-all cursor-pointer active:scale-95 shadow-sm"
                >
                  9
                </button>
                <button
                  onClick={() => handleOperator("*")}
                  className={`py-3.5 sm:py-4 rounded-xl font-bold text-base transition-all cursor-pointer active:scale-95 border ${
                    operation === "*"
                      ? "bg-indigo-600 text-white border-indigo-400 shadow-md shadow-indigo-600/30"
                      : "bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border-indigo-500/30"
                  }`}
                >
                  ×
                </button>

                {/* Row 3 */}
                <button
                  onClick={() => handleDigit("4")}
                  className="py-3.5 sm:py-4 rounded-xl bg-[#0a0e18] hover:bg-slate-800 text-white font-bold text-lg border border-white/10 transition-all cursor-pointer active:scale-95 shadow-sm"
                >
                  4
                </button>
                <button
                  onClick={() => handleDigit("5")}
                  className="py-3.5 sm:py-4 rounded-xl bg-[#0a0e18] hover:bg-slate-800 text-white font-bold text-lg border border-white/10 transition-all cursor-pointer active:scale-95 shadow-sm"
                >
                  5
                </button>
                <button
                  onClick={() => handleDigit("6")}
                  className="py-3.5 sm:py-4 rounded-xl bg-[#0a0e18] hover:bg-slate-800 text-white font-bold text-lg border border-white/10 transition-all cursor-pointer active:scale-95 shadow-sm"
                >
                  6
                </button>
                <button
                  onClick={() => handleOperator("-")}
                  className={`py-3.5 sm:py-4 rounded-xl font-bold text-base transition-all cursor-pointer active:scale-95 border ${
                    operation === "-"
                      ? "bg-indigo-600 text-white border-indigo-400 shadow-md shadow-indigo-600/30"
                      : "bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border-indigo-500/30"
                  }`}
                >
                  −
                </button>

                {/* Row 4 */}
                <button
                  onClick={() => handleDigit("1")}
                  className="py-3.5 sm:py-4 rounded-xl bg-[#0a0e18] hover:bg-slate-800 text-white font-bold text-lg border border-white/10 transition-all cursor-pointer active:scale-95 shadow-sm"
                >
                  1
                </button>
                <button
                  onClick={() => handleDigit("2")}
                  className="py-3.5 sm:py-4 rounded-xl bg-[#0a0e18] hover:bg-slate-800 text-white font-bold text-lg border border-white/10 transition-all cursor-pointer active:scale-95 shadow-sm"
                >
                  2
                </button>
                <button
                  onClick={() => handleDigit("3")}
                  className="py-3.5 sm:py-4 rounded-xl bg-[#0a0e18] hover:bg-slate-800 text-white font-bold text-lg border border-white/10 transition-all cursor-pointer active:scale-95 shadow-sm"
                >
                  3
                </button>
                <button
                  onClick={() => handleOperator("+")}
                  className={`py-3.5 sm:py-4 rounded-xl font-bold text-base transition-all cursor-pointer active:scale-95 border ${
                    operation === "+"
                      ? "bg-indigo-600 text-white border-indigo-400 shadow-md shadow-indigo-600/30"
                      : "bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border-indigo-500/30"
                  }`}
                >
                  +
                </button>

                {/* Row 5 */}
                <button
                  onClick={handleToggleSign}
                  className="py-3.5 sm:py-4 rounded-xl bg-[#0a0e18] hover:bg-slate-800 text-slate-300 border border-white/10 font-bold text-sm transition-all cursor-pointer active:scale-95"
                >
                  ±
                </button>
                <button
                  onClick={() => handleDigit("0")}
                  className="py-3.5 sm:py-4 rounded-xl bg-[#0a0e18] hover:bg-slate-800 text-white font-bold text-lg border border-white/10 transition-all cursor-pointer active:scale-95 shadow-sm"
                >
                  0
                </button>
                <button
                  onClick={() => handleDigit(".")}
                  className="py-3.5 sm:py-4 rounded-xl bg-[#0a0e18] hover:bg-slate-800 text-white font-bold text-lg border border-white/10 transition-all cursor-pointer active:scale-95 shadow-sm"
                >
                  ,
                </button>
                <button
                  onClick={handleEquals}
                  className="py-3.5 sm:py-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-xl shadow-md shadow-blue-900/30 transition-all cursor-pointer active:scale-95 border border-blue-400/30"
                >
                  =
                </button>
              </div>

              {/* Keyboard Shortcut Help */}
              <div className="pt-2 text-center">
                <span className="text-[11px] text-slate-400">
                  💡 Tip: Puedes usar el teclado físico numérico, <kbd className="px-1.5 py-0.5 rounded bg-[#0a0e18] border border-white/10 text-slate-300 font-mono">Enter</kbd> para calcular y <kbd className="px-1.5 py-0.5 rounded bg-[#0a0e18] border border-white/10 text-slate-300 font-mono">Esc</kbd> para limpiar.
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT: Quick Dolar Converter, Variación Delta % & Tape History (lg:col-span-5) */}
          <div className="lg:col-span-5 space-y-6">

            {/* Quick Converter Box */}
            <div className="p-5 rounded-2xl bg-[#0f1422] border border-white/10 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
                  <ArrowRightLeft className="w-4 h-4 text-emerald-400" />
                  <span>Conversor Rápido USD ↔ ARS</span>
                </div>
                <span className="text-[11px] font-mono text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                  1 USD = ${activeRate.toLocaleString("es-AR")}
                </span>
              </div>

              <div className="space-y-3">
                {/* Input USD */}
                <div className="p-3.5 rounded-xl bg-[#0a0e18] border border-white/10 focus-within:border-emerald-500/50 transition-colors">
                  <div className="flex items-center justify-between text-xs text-slate-400 font-semibold mb-1">
                    <span>Monto en Dólares (USD)</span>
                    <button
                      onClick={() => sendToCalculator(convertUsd)}
                      className="text-[10px] text-blue-400 hover:text-blue-300 font-bold hover:underline cursor-pointer"
                    >
                      Cargar en calculadora →
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-emerald-400 font-bold font-mono text-base">USD $</span>
                    <input
                      type="number"
                      value={convertUsd}
                      onChange={(e) => handleUsdChange(e.target.value)}
                      placeholder="0.00"
                      className="w-full bg-transparent text-lg font-mono font-bold text-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* Input ARS */}
                <div className="p-3.5 rounded-xl bg-[#0a0e18] border border-white/10 focus-within:border-emerald-500/50 transition-colors">
                  <div className="flex items-center justify-between text-xs text-slate-400 font-semibold mb-1">
                    <span>Equivalente en Pesos (ARS)</span>
                    <button
                      onClick={() => sendToCalculator(convertArs)}
                      className="text-[10px] text-blue-400 hover:text-blue-300 font-bold hover:underline cursor-pointer"
                    >
                      Cargar en calculadora →
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 font-bold font-mono text-base">ARS $</span>
                    <input
                      type="number"
                      value={convertArs}
                      onChange={(e) => handleArsChange(e.target.value)}
                      placeholder="0.00"
                      className="w-full bg-transparent text-lg font-mono font-bold text-emerald-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Calculadora de Variación / Inflación (Delta %) */}
            <div className="p-5 rounded-2xl bg-[#0f1422] border border-white/10 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
                  <TrendingUp className="w-4 h-4 text-amber-400" />
                  <span>Calculadora de Variación / Ajuste (Δ%)</span>
                </div>
                {priceDeltaPct !== null && (
                  <span
                    className={`text-xs font-mono font-black px-2.5 py-0.5 rounded-lg border ${
                      priceDeltaPct > 0
                        ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                        : priceDeltaPct < 0
                        ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                        : "bg-slate-800 text-slate-300 border-white/10"
                    }`}
                  >
                    {priceDeltaPct > 0 ? `+${priceDeltaPct.toFixed(2)}%` : `${priceDeltaPct.toFixed(2)}%`}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-[#0a0e18] border border-white/10 focus-within:border-amber-500/50">
                  <span className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Precio Anterior ($)</span>
                  <input
                    type="number"
                    value={precioAnterior}
                    onChange={(e) => setPrecioAnterior(e.target.value)}
                    placeholder="Ej: 120000"
                    className="w-full bg-transparent text-sm font-mono font-bold text-white focus:outline-none"
                  />
                </div>
                <div className="p-3 rounded-xl bg-[#0a0e18] border border-white/10 focus-within:border-amber-500/50">
                  <span className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Precio Nuevo ($)</span>
                  <input
                    type="number"
                    value={precioNuevo}
                    onChange={(e) => setPrecioNuevo(e.target.value)}
                    placeholder="Ej: 155000"
                    className="w-full bg-transparent text-sm font-mono font-bold text-white focus:outline-none"
                  />
                </div>
              </div>

              {priceDeltaPct !== null && (
                <div className="p-3 rounded-xl bg-[#0a0e18]/80 border border-white/5 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Diferencia Nominal</span>
                    <span className={`font-mono font-bold ${priceDiff >= 0 ? "text-amber-300" : "text-emerald-300"}`}>
                      {priceDiff >= 0 ? "+" : ""}${priceDiff.toLocaleString("es-AR", { maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-400 block text-[10px] uppercase font-semibold">Equiv. Diferencia USD</span>
                    <span className="font-mono font-bold text-indigo-300">
                      {priceDiffUsd >= 0 ? "+" : ""}USD {priceDiffUsd.toLocaleString("es-AR", { maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Calculations Tape / History */}
            <div className="p-5 rounded-2xl bg-[#0f1422] border border-white/10 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
                  <History className="w-4 h-4 text-indigo-400" />
                  <span>Historial de Cálculos</span>
                </div>
                {history.length > 0 && (
                  <button
                    onClick={() => saveHistory([])}
                    className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Limpiar</span>
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs font-medium space-y-1">
                  <Calculator className="w-8 h-8 text-slate-600 mx-auto stroke-1" />
                  <p>Aún no hay cálculos realizados.</p>
                  <p className="text-[10px] text-slate-500">Los resultados aparecerán aquí automáticamente.</p>
                </div>
              ) : (
                <div className="max-h-[320px] overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                  {history.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => sendToCalculator(item.result)}
                      className="p-3 rounded-xl bg-[#0a0e18] hover:bg-[#12192b] border border-white/5 hover:border-indigo-500/30 transition-all cursor-pointer group"
                      title="Haz clic para cargar este resultado en la calculadora"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-400 mb-0.5">
                        <span className="font-mono text-[11px] text-slate-400 group-hover:text-slate-300 truncate max-w-[200px]">
                          {item.expression}
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">{item.date}</span>
                      </div>
                      <div className="font-mono font-bold text-emerald-400 text-sm text-right">
                        = {Number(item.result).toLocaleString("es-AR")}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

        </div>

      </div>
    </AppLayout>
  );
}
