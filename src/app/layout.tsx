import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { connection } from "next/server";
import { Encabezado } from "@/shared/ui/Encabezado";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Corte Limpio — Copiloto de cotización",
  description:
    "Convierte descripciones de vidriería y cancelería en cotizaciones estructuradas, trazables y editables.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await connection();
  return (
    <html lang="es" className={inter.variable}>
      <body className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900 antialiased">
        <Encabezado />
        <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </div>
      </body>
    </html>
  );
}
