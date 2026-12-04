import type { Metadata, Viewport } from "next";
import { Big_Shoulders, Barlow } from "next/font/google";
import "./globals.css";
import { AvisoCookies } from "@/components/legal/AvisoCookies";
import { COLOR_FONDO } from "@/lib/tokens";
import { DEFAULT_PAIS, NOMBRE_APP, getPais } from "@/lib/plantilla";

const bigShoulders = Big_Shoulders({
  variable: "--font-big-shoulders",
  weight: ["700", "800"],
  subsets: ["latin"],
  // Next no conoce las métricas de esta fuente y avisa al compilar; el respaldo se define en globals.css.
  adjustFontFallback: false,
});

const barlow = Barlow({
  variable: "--font-barlow",
  weight: ["400", "600", "700"],
  subsets: ["latin"],
});

const TITULO = `${NOMBRE_APP} — Dicta el trabajo, manda la cotización`;
const DESCRIPCION =
  `${NOMBRE_APP} convierte lo que dictas en una cotización profesional con tu logo, lista para mandar por WhatsApp.`;

// Nombre, idioma y descripción salen de lib/plantilla.ts (NOMBRE_APP, DEFAULT_PAIS).
// Quien compre la plantilla pone su dominio en metadataBase (NEXT_PUBLIC_SITE_URL)
// y agrega una imagen 1200×630 en openGraph.images.
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: TITULO,
  description: DESCRIPCION,
  openGraph: { title: TITULO, description: DESCRIPCION, type: "website", locale: getPais(DEFAULT_PAIS).locale.replace("-", "_"), siteName: NOMBRE_APP },
  twitter: { card: "summary_large_image", title: TITULO, description: DESCRIPCION },
};

export const viewport: Viewport = {
  // Necesario para respetar las zonas seguras (notch, barra inferior) en iPhone con env(safe-area-inset-*).
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: COLOR_FONDO.claro },
    { media: "(prefers-color-scheme: dark)", color: COLOR_FONDO.oscuro },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="es"
      className={`${bigShoulders.variable} ${barlow.variable} h-full antialiased`}
    >
      <body className="min-h-dvh flex flex-col">
        {children}
        <AvisoCookies />
      </body>
    </html>
  );
}
