import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { connection } from "next/server";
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
      <body className="min-h-screen overflow-x-hidden bg-fondo text-texto antialiased">
        {children}
      </body>
    </html>
  );
}
