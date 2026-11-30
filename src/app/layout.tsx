import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://finanzas.jariel.com.ar";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#09090b",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Compras • Cinemark & Hoyts",
    template: "%s | Compras • Cinemark & Hoyts",
  },
  description:
    "Centro operativo de Compras de Cinemark & Hoyts: Cotizaciones, Pendientes, Proveedores, Distribución, Calculadora e Interbanking.",
  applicationName: "Compras • Cinemark & Hoyts",
  authors: [{ name: "Cinemark & Hoyts - Compras" }],
  generator: "Next.js",
  keywords: [
    "compras",
    "cotizaciones",
    "proveedores",
    "distribucion",
    "calculadora",
    "interbanking",
    "cinemark",
    "hoyts",
  ],
  referrer: "origin-when-cross-origin",
  creator: "Cinemark & Hoyts",
  publisher: "Cinemark & Hoyts",
  alternates: {
    canonical: "/cotizaciones",
  },
  openGraph: {
    type: "website",
    locale: "es_AR",
    url: "/cotizaciones",
    siteName: "Compras • Cinemark & Hoyts",
    title: "Compras • Cinemark & Hoyts",
    description:
      "Centro operativo de Compras: Cotizaciones, Pendientes, Proveedores, Distribución, Calculadora e Interbanking.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Compras • Cinemark & Hoyts",
    description:
      "Centro operativo de Compras: Cotizaciones, Pendientes, Proveedores, Distribución, Calculadora e Interbanking.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#09090b] text-zinc-100 selection:bg-emerald-500/30 selection:text-emerald-200">
        <AuthProvider>
          <ThemeProvider>
            <ToastProvider>{children}</ToastProvider>
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
