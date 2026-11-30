import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://finanzas.jariel.com.ar";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f7f7f5",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Compras Studio • Cinemark & Hoyts",
    template: "%s | Compras Studio",
  },
  description:
    "Plataforma moderna de Compras de Cinemark & Hoyts: Cotizaciones, Pendientes, Proveedores, Distribución, Calculadora e Interbanking.",
  applicationName: "Compras Studio",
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
    siteName: "Compras Studio • Cinemark & Hoyts",
    title: "Compras Studio • Cinemark & Hoyts",
    description:
      "Plataforma moderna de Compras: Cotizaciones, Pendientes, Proveedores, Distribución, Calculadora e Interbanking.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Compras Studio • Cinemark & Hoyts",
    description:
      "Plataforma moderna de Compras: Cotizaciones, Pendientes, Proveedores, Distribución, Calculadora e Interbanking.",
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
          href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#f7f7f5] text-[#111113] selection:bg-indigo-600/15 selection:text-indigo-900">
        <AuthProvider>
          <ThemeProvider>
            <ToastProvider>{children}</ToastProvider>
          </ThemeProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
