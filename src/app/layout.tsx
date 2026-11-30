import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";

const jakartaSans = Plus_Jakarta_Sans({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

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
    <html
      lang="es"
      className={`${jakartaSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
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
