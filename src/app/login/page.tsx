"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import {
  User,
  Lock,
  Loader2,
  AlertCircle,
  Eye,
  EyeOff,
  Percent,
  ArrowRight,
  Scale,
  Radar,
  Calculator,
  Sparkles,
} from "lucide-react";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { user, loading: authLoading, loginWithEmail } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && user) {
      router.replace("/cotizaciones");
    }
  }, [user, authLoading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const trimmedUser = username.trim().toLowerCase();
    if (!trimmedUser || !password) {
      setError("Por favor ingresá tu usuario y contraseña.");
      return;
    }

    setLoading(true);
    try {
      const fullEmail = trimmedUser.includes("@")
        ? trimmedUser
        : `${trimmedUser}@equipo.local`;

      await loginWithEmail(fullEmail, password);
      router.replace("/cotizaciones");
    } catch (err: any) {
      const code = err?.code || "";
      if (
        code === "auth/invalid-credential" ||
        code === "auth/user-not-found" ||
        code === "auth/wrong-password"
      ) {
        setError("Usuario o contraseña incorrectos.");
      } else if (code === "auth/too-many-requests") {
        setError("Demasiados intentos. Esperá unos minutos.");
      } else if (code === "auth/network-request-failed") {
        setError("Sin conexión de red. Verificá tu internet.");
      } else {
        setError(err?.message || "No se pudo iniciar sesión.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen studio-theme grid grid-cols-1 lg:grid-cols-12">
      {/* Left Architectural Editorial Showcase */}
      <div className="hidden lg:flex lg:col-span-7 bg-[#111113] text-white p-12 xl:p-16 flex-col justify-between relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.18) 1px, transparent 0)",
            backgroundSize: "28px 28px",
          }}
        />
        <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-indigo-600/30 blur-[120px]" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-emerald-500/20 blur-[120px]" />

        {/* Brand */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-white text-[#111113] flex items-center justify-center font-black text-sm tracking-tighter">
            C&amp;H
          </div>
          <div>
            <span className="font-bold text-base tracking-tight block text-white">
              Compras Studio
            </span>
            <span className="text-xs text-zinc-400">Cinemark &amp; Hoyts Argentina</span>
          </div>
        </div>

        {/* Editorial Headline */}
        <div className="relative z-10 space-y-6 max-w-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-zinc-200">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>Espacio de trabajo renovado 2026</span>
          </div>
          <h1 className="text-5xl xl:text-6xl font-bold tracking-tight leading-[1.05] text-white">
            Cotizá, compará y decidí en segundos.
          </h1>
          <p className="text-base text-zinc-400 leading-relaxed">
            Todo tu flujo de compras en una interfaz minimalista y rápida: compulsas con dólar BNA automático, control de entregas, proveedores con IA y distribución por complejos.
          </p>

          <div className="grid grid-cols-3 gap-3 pt-2">
            {[
              { icon: Scale, label: "Cotizaciones", desc: "BNA automático + Entregas" },
              { icon: Radar, label: "Radar Vivo", desc: "Alertas y ahorro real" },
              { icon: Calculator, label: "Distribución", desc: "Prorrateo en 1 clic" },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.label}
                  className="p-4 rounded-2xl bg-white/[0.05] border border-white/10 space-y-1.5"
                >
                  <Icon className="w-4 h-4 text-indigo-400" />
                  <p className="text-xs font-bold text-white">{feat.label}</p>
                  <p className="text-[11px] text-zinc-400">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 text-xs text-zinc-500 font-mono">
          COMPRAS STUDIO • CINEMARK &amp; HOYTS
        </div>
      </div>

      {/* Right Crisp Login Panel */}
      <div className="lg:col-span-5 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-8">
          <div className="lg:hidden flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#111113] text-white flex items-center justify-center font-black text-xs">
              C&amp;H
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">Compras Studio</h1>
              <p className="text-xs opacity-60">Cinemark &amp; Hoyts</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-3xl font-bold tracking-tight">Bienvenido</h2>
            <p className="text-sm opacity-60">
              Ingresá con tu usuario del equipo para continuar.
            </p>
          </div>

          <div className="p-6 sm:p-7 rounded-3xl glass-card space-y-5">
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 flex items-start gap-2.5 text-xs text-rose-700 font-medium">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider opacity-60">
                  Usuario o Email
                </label>
                <div className="relative">
                  <User className="w-4 h-4 opacity-40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="ej: julian"
                    className="w-full h-11 pl-10 pr-4 text-sm"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider opacity-60">
                  Contraseña
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 opacity-40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-11 pl-10 pr-11 text-sm"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 opacity-50 hover:opacity-100 cursor-pointer"
                    aria-label="Mostrar u ocultar contraseña"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="studio-solid-btn w-full h-11 mt-2 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Ingresando...</span>
                  </>
                ) : (
                  <>
                    <span>Ingresar</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="pt-4 border-t border-black/8">
              <Link
                href="/distribucion"
                className="w-full h-10 rounded-xl bg-black/[0.04] hover:bg-black/[0.08] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Percent className="w-3.5 h-3.5 text-indigo-600" />
                <span>Acceder a Distribución Pública</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
