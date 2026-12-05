// Configuración de la PLANTILLA: país, moneda, impuesto y dictado. Es el único
// lugar donde viven estos valores por defecto. Quien compre la plantilla cambia
// DEFAULT_PAIS (o deja que cada negocio lo elija en /app/negocio); nada más en
// el código asume Colombia ni pesos. Funciones puras: se prueban sin navegador.

export interface PaisConfig {
  codigo: string;
  nombre: string;
  moneda: string;
  /** Locale para formatear montos y fechas (Intl). */
  locale: string;
  /** Prefijo telefónico internacional, solo dígitos (sin "+"). */
  prefijoTelefono: string;
  impuestoNombre: string;
  /** Tasa SUGERIDA en %, editable por el negocio. Verifícala con tu contador. */
  impuestoSugerido: number;
  /** Idioma del reconocimiento de voz del navegador (BCP 47). */
  idiomaVoz: string;
  /** Decimales de la moneda (COP y CLP no usan centavos). */
  decimales: number;
}

/** Mercado: Latinoamérica hispanohablante (orden alfabético). Las tasas son SUGERIDAS (tasa general de cada país,
 * consultada en diciembre de 2026): cada negocio la ajusta en Negocio. Verifícalas con un contador. */
export const PAISES: PaisConfig[] = [
  { codigo: 'AR', nombre: 'Argentina', moneda: 'ARS', locale: 'es-AR', prefijoTelefono: '54', impuestoNombre: 'IVA', impuestoSugerido: 21, idiomaVoz: 'es-AR', decimales: 2 },
  { codigo: 'BO', nombre: 'Bolivia', moneda: 'BOB', locale: 'es-BO', prefijoTelefono: '591', impuestoNombre: 'IVA', impuestoSugerido: 13, idiomaVoz: 'es-BO', decimales: 2 },
  { codigo: 'CL', nombre: 'Chile', moneda: 'CLP', locale: 'es-CL', prefijoTelefono: '56', impuestoNombre: 'IVA', impuestoSugerido: 19, idiomaVoz: 'es-CL', decimales: 0 },
  { codigo: 'CO', nombre: 'Colombia', moneda: 'COP', locale: 'es-CO', prefijoTelefono: '57', impuestoNombre: 'IVA', impuestoSugerido: 19, idiomaVoz: 'es-CO', decimales: 0 },
  { codigo: 'CR', nombre: 'Costa Rica', moneda: 'CRC', locale: 'es-CR', prefijoTelefono: '506', impuestoNombre: 'IVA', impuestoSugerido: 13, idiomaVoz: 'es-CR', decimales: 2 },
  { codigo: 'EC', nombre: 'Ecuador', moneda: 'USD', locale: 'es-EC', prefijoTelefono: '593', impuestoNombre: 'IVA', impuestoSugerido: 15, idiomaVoz: 'es-EC', decimales: 2 },
  { codigo: 'SV', nombre: 'El Salvador', moneda: 'USD', locale: 'es-SV', prefijoTelefono: '503', impuestoNombre: 'IVA', impuestoSugerido: 13, idiomaVoz: 'es-SV', decimales: 2 },
  { codigo: 'GT', nombre: 'Guatemala', moneda: 'GTQ', locale: 'es-GT', prefijoTelefono: '502', impuestoNombre: 'IVA', impuestoSugerido: 12, idiomaVoz: 'es-GT', decimales: 2 },
  { codigo: 'HN', nombre: 'Honduras', moneda: 'HNL', locale: 'es-HN', prefijoTelefono: '504', impuestoNombre: 'ISV', impuestoSugerido: 15, idiomaVoz: 'es-HN', decimales: 2 },
  { codigo: 'MX', nombre: 'México', moneda: 'MXN', locale: 'es-MX', prefijoTelefono: '52', impuestoNombre: 'IVA', impuestoSugerido: 16, idiomaVoz: 'es-MX', decimales: 2 },
  { codigo: 'NI', nombre: 'Nicaragua', moneda: 'NIO', locale: 'es-NI', prefijoTelefono: '505', impuestoNombre: 'IVA', impuestoSugerido: 15, idiomaVoz: 'es-NI', decimales: 2 },
  { codigo: 'PA', nombre: 'Panamá', moneda: 'USD', locale: 'es-PA', prefijoTelefono: '507', impuestoNombre: 'ITBMS', impuestoSugerido: 7, idiomaVoz: 'es-PA', decimales: 2 },
  { codigo: 'PY', nombre: 'Paraguay', moneda: 'PYG', locale: 'es-PY', prefijoTelefono: '595', impuestoNombre: 'IVA', impuestoSugerido: 10, idiomaVoz: 'es-PY', decimales: 0 },
  { codigo: 'PE', nombre: 'Perú', moneda: 'PEN', locale: 'es-PE', prefijoTelefono: '51', impuestoNombre: 'IGV', impuestoSugerido: 18, idiomaVoz: 'es-PE', decimales: 2 },
  { codigo: 'DO', nombre: 'República Dominicana', moneda: 'DOP', locale: 'es-DO', prefijoTelefono: '1', impuestoNombre: 'ITBIS', impuestoSugerido: 18, idiomaVoz: 'es-DO', decimales: 2 },
  { codigo: 'UY', nombre: 'Uruguay', moneda: 'UYU', locale: 'es-UY', prefijoTelefono: '598', impuestoNombre: 'IVA', impuestoSugerido: 22, idiomaVoz: 'es-UY', decimales: 2 },
  { codigo: 'VE', nombre: 'Venezuela', moneda: 'VES', locale: 'es-VE', prefijoTelefono: '58', impuestoNombre: 'IVA', impuestoSugerido: 16, idiomaVoz: 'es-VE', decimales: 2 },
];

/** País por defecto de la plantilla (país piloto). */
export const DEFAULT_PAIS = 'CO';

/** Moneda de cotización para TODOS los países: precios, importes y cotizaciones se muestran en USD.
 * El país solo define impuesto, prefijo de WhatsApp, idioma de voz y locale; no define la moneda. */
export const MONEDA_PLANTILLA = 'USD';

/** Idiomas de dictado que ofrece la pantalla Negocio: uno por país de PAISES. */
export const IDIOMAS_VOZ = PAISES.map((p) => p.idiomaVoz);

/** Nombre legible del idioma de dictado (el código técnico solo lo usa el navegador). */
export const ETIQUETAS_IDIOMA: Record<string, string> = Object.fromEntries(PAISES.map((p) => [p.idiomaVoz, `Español (${p.nombre})`]));

export const VIGENCIA_DEFAULT_DIAS = 15;

/** Enlace para que quien pagó administre o cancele su plan (p. ej. el portal de compras de Hotmart).
 * Vacío = no se muestra nada: la plantilla no promete una cancelación que no puede ejecutar. */
export const URL_GESTION_PLAN = process.env.NEXT_PUBLIC_HOTMART_GESTION ?? '';

/** Nombre de la app tal como sale en el pie opcional del documento. */
export const NOMBRE_APP = 'Cotivak';

/** Pie "Hecha con Cotivak" del documento que recibe el cliente final. Es un
 * motor de crecimiento: el comprador de la plantilla lo activa aquí (activo:
 * true) y puede cambiar el texto o el nombre. Viene apagado por defecto. */
export const PIE_HECHA_CON = { activo: false, texto: `Hecha con ${NOMBRE_APP}` } as const;

/** Días sin respuesta tras los que una cotización enviada entra a "Para seguir hoy". */
export const SEGUIMIENTO_DIAS = 2;

/** Días de la garantía de devolución. Debe ser IGUAL a la garantía configurada en Hotmart
 * (lo habitual: 7 días, el mínimo que ofrece Hotmart). Se usa en landing, paywall y documentos legales. */
export const GARANTIA_DIAS = 7;

/** Días de prueba gratis de los planes pagos: 8 (decisión del dueño de Cotivak). Se muestra en la oferta de la landing
 * (`trialDias={PRUEBA_DIAS || undefined}` en app/page.tsx) y en el paywall. Con 0 no hay prueba y no se muestra.
 * Confirma en Hotmart que tu oferta tiene esa misma prueba antes de vender. */
export const PRUEBA_DIAS = 8;

/** Cotizaciones gratis por mes calendario (plan gratis). Un solo lugar: pantallas, landing y legales lo leen de aquí. */
export const CUPO_GRATIS = 3;

/** Precios de venta de la plantilla, en USD. Un solo lugar: landing y paywall los leen de aquí.
 * Al cambiar de precio, edita SOLO este objeto (y los precios de tus ofertas en Hotmart).
 * Precios sugeridos: confirma tu oferta en Hotmart antes de vender. Cámbialos aquí y en Hotmart para que coincidan.
 * Regla: el anual equivale a 10 mensualidades (dos meses gratis): ano = mensual × 10 y mes = ano / 12.
 * diaTope: tope de la frase «menos de X al día» (7,99 / 30 = 0,27; se redondea hacia arriba a 0,30). */
export const PLANES = {
  anual: { mes: 79.9 / 12, ano: 79.9, mesesGratis: 2 },
  mensual: { mes: 7.99, diaTope: 0.3 },
} as const;

/** Lo que costaría un año pagando el plan mensual (12 × mensual): la referencia honesta del ahorro anual. */
export const MENSUAL_POR_ANO = Math.round(PLANES.mensual.mes * 12 * 100) / 100;
/** Cuánto ahorra quien paga el año de una vez frente a pagar 12 meses (= los meses gratis). */
export const AHORRO_ANUAL = Math.round((MENSUAL_POR_ANO - PLANES.anual.ano) * 100) / 100;

/** Zonas horarias de cada país de PAISES (IANA). Sirve para proponer el país al empezar; la persona lo confirma. */
const ZONAS_PAIS: Record<string, string[]> = {
  AR: ['America/Argentina/', 'America/Buenos_Aires', 'America/Cordoba', 'America/Mendoza'],
  BO: ['America/La_Paz'],
  CL: ['America/Santiago', 'America/Punta_Arenas', 'Pacific/Easter'],
  CO: ['America/Bogota'],
  CR: ['America/Costa_Rica'],
  EC: ['America/Guayaquil', 'Pacific/Galapagos'],
  SV: ['America/El_Salvador'],
  GT: ['America/Guatemala'],
  HN: ['America/Tegucigalpa'],
  MX: ['America/Mexico_City', 'America/Cancun', 'America/Merida', 'America/Monterrey', 'America/Matamoros', 'America/Chihuahua',
    'America/Ciudad_Juarez', 'America/Ojinaga', 'America/Mazatlan', 'America/Bahia_Banderas', 'America/Hermosillo', 'America/Tijuana'],
  NI: ['America/Managua'],
  PA: ['America/Panama'],
  PY: ['America/Asuncion'],
  PE: ['America/Lima'],
  DO: ['America/Santo_Domingo'],
  UY: ['America/Montevideo'],
  VE: ['America/Caracas'],
};

/** Propone el país del negocio con la zona horaria del teléfono y, si no alcanza, con la región del idioma
 * (es-MX → MX). Si ninguno es de PAISES, DEFAULT_PAIS. No sale nada del dispositivo. */
export function paisDetectado(zonaHoraria?: string, idioma?: string): string {
  if (zonaHoraria) {
    for (const [codigo, zonas] of Object.entries(ZONAS_PAIS)) {
      if (zonas.some((z) => (z.endsWith('/') ? zonaHoraria.startsWith(z) : zonaHoraria === z))) return codigo;
    }
  }
  const region = idioma?.split('-')[1]?.toUpperCase();
  if (region && PAISES.some((p) => p.codigo === region)) return region;
  return DEFAULT_PAIS;
}

/** "US$12,99" o "US$129,90": formato fijo de los precios de venta (no depende del navegador). Siempre dos decimales. */
export function USD(n: number): string {
  // El margen de 1e-6 evita que 10,825 (129,90 / 12) se redondee a la baja por el error binario de coma flotante.
  const centavos = Math.round(n * 100 + 1e-6);
  const enteros = Math.floor(centavos / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `US$${enteros},${String(centavos % 100).padStart(2, '0')}`;
}

/** Enlaces de checkout de Hotmart (variables NEXT_PUBLIC_HOTMART_CHECKOUT_*). Vacíos = modo demostración:
 * la plantilla activa el plan localmente y la pantalla lo dice. */
export const CHECKOUT = {
  anual: process.env.NEXT_PUBLIC_HOTMART_CHECKOUT_ANUAL ?? '',
  mensual: process.env.NEXT_PUBLIC_HOTMART_CHECKOUT_MENSUAL ?? '',
} as const;

/** Conexiones reales de la app. Todas en false = demostración local. Mientras `supabase` o `hotmart` sigan en false,
 * el gate (`npm run verificar` y `pendientesLegal`) falla: esta app vende y tiene acceso protegido. Pon `true` solo
 * cuando lo hayas conectado y probado (GUIA-DE-CONEXION.md §0). `resend`: no aplica, la plantilla no envía correos. */
export const conexiones: { supabase: boolean; hotmart: boolean; resend: boolean } = { supabase: false, hotmart: false, resend: false };

/** Un plan NO se puede pagar si falta su enlace de Hotmart. En producción eso bloquea el plan (no se concede sin cobro);
 * fuera de producción sigue el modo demostración. Revisa cada plan por separado: basta con que falte uno. */
export function pagoNoDisponible(plan: 'anual' | 'mensual', produccion: boolean, checkout: Record<string, string> = CHECKOUT): boolean {
  return produccion && !checkout[plan];
}

/** Colores que el negocio puede elegir para su cotización (datos del negocio,
 * no tokens de la app; todos aguantan texto blanco en negrita grande). */
export const COLORES_MARCA = [
  { nombre: 'Naranja', hex: '#E8590C' },
  { nombre: 'Azul', hex: '#1C64C8' },
  { nombre: 'Verde', hex: '#1F7A45' },
  { nombre: 'Rojo', hex: '#C23030' },
  { nombre: 'Morado', hex: '#6B3FBF' },
  { nombre: 'Pizarra', hex: '#3B4651' },
] as const;

export const TERMINOS_DEFAULT = 'Precios en la moneda indicada. Sujeta a confirmación de materiales y disponibilidad.';

/** Estilos del documento que recibe el cliente. Para añadir uno: agrégalo aquí y en components/app/DocumentoCotizacion.tsx. */
export const PLANTILLAS_DOC = [
  { id: 'clasica', nombre: 'Clásica', desc: 'Barra de color arriba y total en bloque.' },
  { id: 'taller', nombre: 'Taller', desc: 'Franja de color con tu nombre y filas alternas.' },
  { id: 'minimal', nombre: 'Minimal', desc: 'Líneas finas; gasta menos tinta al imprimir.' },
] as const;
export type PlantillaDoc = (typeof PLANTILLAS_DOC)[number]['id'];
export function plantillaValida(v: unknown): PlantillaDoc {
  return PLANTILLAS_DOC.some((p) => p.id === v) ? (v as PlantillaDoc) : 'clasica';
}

export interface Ajustes {
  /** Estilo del documento (clásica por defecto). */
  plantillaDoc?: PlantillaDoc;
  /** Marca del negocio en el documento: logo (data URL local), color, teléfono y términos. */
  logo?: string;
  colorMarca: string;
  telefonoNegocio: string;
  /** Correo de contacto que sale en la cotización. Vacío = no sale ninguno (no se usa el de inicio de sesión). */
  correoNegocio?: string;
  terminos: string;
  pais: string;
  moneda: string;
  locale: string;
  prefijoTelefono: string;
  impuestoNombre: string;
  /** % de impuesto simple; 0 es válido (sin impuesto). */
  impuestoTasa: number;
  vigenciaDias: number;
  idiomaVoz: string;
}

export function getPais(codigo: string): PaisConfig {
  return PAISES.find((p) => p.codigo === codigo) ?? PAISES.find((p) => p.codigo === DEFAULT_PAIS)!;
}

export type CamposPais = Pick<
  Ajustes,
  'pais' | 'moneda' | 'locale' | 'prefijoTelefono' | 'impuestoNombre' | 'impuestoTasa' | 'idiomaVoz'
>;

/** Solo los campos que dependen del país (para no pisar logo ni color al cambiar). */
export function camposDePais(codigo: string): CamposPais {
  const p = getPais(codigo);
  return {
    pais: p.codigo,
    moneda: MONEDA_PLANTILLA,
    locale: p.locale,
    prefijoTelefono: p.prefijoTelefono,
    impuestoNombre: p.impuestoNombre,
    impuestoTasa: p.impuestoSugerido,
    idiomaVoz: p.idiomaVoz,
  };
}

/** Correo de muestra de fábrica. Sale en cada cotización hasta que el alumno escriba el suyo en Negocio.
 * Decisión del dueño (2026-10-16): sin aviso visible en la app; solo lo recuerda la IA del alumno (docs/ADAPTACION-PARA-IA.md). */
export const CORREO_DE_MUESTRA = 'correo@correo.com';

/** Correo de contacto que sale en la cotización: vacío = ninguno. */
export function correoDeNegocio(ajustes: Pick<Ajustes, 'correoNegocio'>): string | undefined {
  const c = (ajustes.correoNegocio ?? '').trim();
  return c || undefined;
}

export function ajustesDePais(codigo: string): Ajustes {
  return {
    colorMarca: COLORES_MARCA[0].hex,
    telefonoNegocio: '',
    // Correo de muestra de fábrica (decisión del dueño, ver CORREO_DE_MUESTRA). El alumno lo cambia en Negocio antes de vender.
    correoNegocio: CORREO_DE_MUESTRA,
    terminos: TERMINOS_DEFAULT,
    vigenciaDias: VIGENCIA_DEFAULT_DIAS,
    ...camposDePais(codigo),
  };
}

export const AJUSTES_DEFAULT: Ajustes = ajustesDePais(DEFAULT_PAIS);

function decimalesDe(moneda: string): number {
  return PAISES.find((p) => p.moneda === moneda)?.decimales ?? 2;
}

export function redondear(valor: number, moneda: string): number {
  const f = 10 ** decimalesDe(moneda);
  return Math.round((valor + Number.EPSILON) * f) / f;
}

/** Símbolo fijo de las monedas que se muestran igual en toda la app y la landing (USD = «US$», no «$»,
 * que en algunos locales Intl escribe igual que el peso). */
const SIMBOLO_FIJO: Record<string, string> = { USD: 'US$' };

/** Formatea un monto con la moneda y el locale del negocio (nunca "$" fijo). */
export function formatearMoneda(valor: number, a: Pick<Ajustes, 'moneda' | 'locale'> = AJUSTES_DEFAULT): string {
  const d = decimalesDe(a.moneda);
  const cifras = { minimumFractionDigits: d, maximumFractionDigits: d };
  try {
    const simbolo = SIMBOLO_FIJO[a.moneda];
    if (simbolo) return `${simbolo}${new Intl.NumberFormat(a.locale, cifras).format(valor)}`;
    return new Intl.NumberFormat(a.locale, { style: 'currency', currency: a.moneda, ...cifras }).format(valor);
  } catch {
    return `${valor.toFixed(d)} ${a.moneda}`;
  }
}

/** Arma el enlace wa.me. El prefijo sale de la configuración; si el número ya
 * viene con "+" o con el prefijo puesto, no se duplica. Sin teléfono, abre
 * WhatsApp para elegir contacto. */
export function enlaceWhatsApp(telefono: string | undefined, mensaje: string, prefijo: string): string {
  const texto = `?text=${encodeURIComponent(mensaje)}`;
  // Se descartan extensiones ("ext 2", "x2") para no pegarlas al número.
  const crudo = (telefono ?? '').split(/\s*(?:ext\.?|x)\s*\d+\s*$/i)[0].trim();
  let digitos = crudo.replace(/\D/g, '');
  if (!digitos) return `https://wa.me/${texto}`;
  if (!crudo.startsWith('+')) {
    digitos = digitos.replace(/^0+/, '');
    const yaTienePrefijo = digitos.startsWith(prefijo) && digitos.length > 10;
    if (!yaTienePrefijo) digitos = `${prefijo}${digitos}`;
  }
  return `https://wa.me/${digitos}${texto}`;
}

/** Convierte lo que escribe la persona en un número: "45.000", "45,000", "$ 45 000", "1.234,56", "12,5".
 * Un separador seguido de exactamente 3 dígitos, o repetido, es de miles; si no, es decimal.
 * Devuelve null si no es un monto válido (≥ 0). */
export function parsearMonto(texto: string, moneda: string = AJUSTES_DEFAULT.moneda): number | null {
  const limpio = texto.replace(/[^\d.,]/g, '');
  if (!/\d/.test(limpio)) return null;
  const decimales = decimalesDe(moneda);
  const ultimaComa = limpio.lastIndexOf(',');
  const ultimoPunto = limpio.lastIndexOf('.');
  const ultimo = Math.max(ultimaComa, ultimoPunto);
  let entero = limpio;
  let frac = '';
  if (ultimo !== -1) {
    const sep = limpio[ultimo];
    const despues = limpio.slice(ultimo + 1);
    const repetido = limpio.split(sep).length > 2;
    const hayOtroSep = limpio.includes(sep === ',' ? '.' : ',');
    const esMiles = repetido || (despues.length === 3 && !hayOtroSep);
    if (!esMiles) {
      entero = limpio.slice(0, ultimo);
      frac = despues;
    }
  }
  const n = Number(`${entero.replace(/[.,]/g, '')}${frac ? `.${frac}` : ''}`);
  return Number.isFinite(n) && n >= 0 ? redondear(n, moneda) : null;
}

/** Color de texto con contraste suficiente sobre un fondo hex: tinta oscura o blanco, el que mida más. */
export function textoSobre(hex: string): '#1b1713' | '#ffffff' {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(h.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const conBlanco = 1.05 / (lum + 0.05);
  const conTinta = (lum + 0.05) / (0.0112 + 0.05);
  return conBlanco >= conTinta ? '#ffffff' : '#1b1713';
}

export function formatearNumeroCotizacion(n: number): string {
  return `COT-${String(n).padStart(4, '0')}`;
}
