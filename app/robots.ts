import type { MetadataRoute } from 'next';

const SITIO = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

// La landing y los documentos legales se indexan; la app interna y el flujo de alta no.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/app', '/paywall', '/onboarding', '/api', '/gracias'] },
    sitemap: `${SITIO}/sitemap.xml`,
  };
}
