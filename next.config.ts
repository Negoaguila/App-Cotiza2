import type { NextConfig } from "next";

// Cabeceras de seguridad básicas. Si añades analítica, mapas, pagos embebidos u otros
// orígenes, agrégalos aquí (y define una Content-Security-Policy ajustada a tu caso).
// Content-Security-Policy. Solo orígenes propios: la plantilla no carga nada externo.
// Si conectas Supabase, Resend o analítica, añade su origen en connect-src (o en script-src/img-src) aquí.
// 'unsafe-inline' en scripts y estilos lo necesita Next.js sin nonces; 'unsafe-eval' solo en desarrollo.
const desarrollo = process.env.NODE_ENV !== "production";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${desarrollo ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self'${desarrollo ? " ws:" : ""}`,
  "media-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const cabeceras = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // El micrófono es necesario para el dictado; cámara y ubicación no.
  { key: "Permissions-Policy", value: "microphone=(self), camera=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // React Compiler: memoiza componentes automáticamente (requiere babel-plugin-react-compiler).
  reactCompiler: true,
  // La raíz es esta carpeta: sin esto Turbopack avisa de un package-lock.json de un directorio padre.
  turbopack: { root: process.cwd() },
  async headers() {
    return [{ source: "/:path*", headers: cabeceras }];
  },
};

export default nextConfig;
