// CONFIGURACIÓN LEGAL ÚNICA de la plantilla. Los documentos de /privacidad, /terminos,
// /reembolsos, /cookies y /aviso-ia se generan a partir de este archivo: quien compre la
// plantilla completa AQUÍ los datos de su negocio (y nada más) y los cinco documentos quedan
// consistentes entre sí. Mientras haya datos entre corchetes "[...]" o `configurado` sea
// false, cada documento muestra un aviso visible de "plantilla sin completar".
//
// Los textos siguen la normativa colombiana vigente al 2026-10 (Ley 1581 de 2012 y Decreto
// 1074 de 2015 sobre datos personales; Ley 1480 de 2011, Estatuto del Consumidor). Si operas
// en otro país, ajusta `pais`, las leyes citadas en los documentos y consulta a un abogado local.
// Esto es información general, no asesoría jurídica.

import { GARANTIA_DIAS, NOMBRE_APP, conexiones } from './plantilla';

export interface Encargado {
  nombre: string;
  /** Para qué se usa. */
  finalidad: string;
  /** Dónde pueden tratarse los datos (transferencia/transmisión internacional). */
  ubicacion: string;
  /** false = el documento no lo menciona (p. ej. IA opcional sin activar). */
  activo: boolean;
}

export const LEGAL = {
  /** Pon `true` cuando hayas completado TODOS los datos de abajo. */
  configurado: false,
  /** Versión y vigencia de los documentos: cámbialas cuando los modifiques. */
  version: '1.0',
  vigencia: '2026-10-10',

  producto: NOMBRE_APP,
  pais: 'Colombia',
  /** Ciudad cuyos jueces conocen los conflictos (o 'la ciudad de domicilio del consumidor'). */
  ciudadJurisdiccion: '[COMPLETAR: ciudad de jurisdicción]',

  operador: {
    /** 'persona-natural' (lo habitual: vendes a tu nombre) o 'empresa' (sociedad / SAS). */
    tipo: 'empresa' as 'persona-natural' | 'empresa',
    /** Persona natural: tu nombre completo, tal como en tu cédula. Empresa: la razón social.
     * EJEMPLO: «MILLION BUSINESS DIGITAL». DEBES cambiarlo por tu razón social o tu nombre antes de publicar.
     * El gate no lo bloquea. */
    razonSocial: 'MILLION BUSINESS DIGITAL',
    /** Con prefijo: «C.C. 1.234.567.890» o «NIT 900.123.456-7». */
    documento: '[COMPLETAR: C.C. o NIT con su número]',
    /** Dirección de notificaciones: la política de datos debe incluir domicilio, dirección, correo y teléfono del responsable. */
    domicilio: '[COMPLETAR: dirección y ciudad de notificaciones]',
    telefono: '[COMPLETAR: teléfono de contacto]',
    // Placeholders visibles: los documentos no muestran ningún correo hasta que pongas los tuyos.
    correoPrivacidad: '[COMPLETAR: correo de privacidad]',
    // Correo de soporte de EJEMPLO. DEBES cambiarlo por un correo tuyo que vayas a usar con la app.
    // El gate no lo bloquea. Las páginas legales lo muestran como texto normal, sin enlace.
    correoSoporte: 'correo@correo.com',
    sitio: '[COMPLETAR: sitio web]',
  },

  /** Días de la garantía voluntaria (debe coincidir con la que configures en Hotmart). */
  garantiaDias: GARANTIA_DIAS,
  /** Días de retracto de la Ley 1480 (art. 47): 5 días hábiles. */
  retractoDiasHabiles: 5,
  /** Días tras cancelar la cuenta en que se borran los datos (salvo obligación legal). */
  borradoTrasCancelacionDias: 30,
  edadMinima: 18,
  /** ¿Tu producto de Hotmart devuelve también las RENOVACIONES dentro de la garantía? Por defecto no: la garantía cubre el primer pago. */
  garantiaAplicaRenovaciones: false,
  /** Pon `true` solo cuando hayas probado en Hotmart cómo cancela la persona su renovación (GUIA-DE-CONEXION.md §3).
   * Mientras sea false, los documentos no prometen cancelar: muestran un placeholder en su lugar. */
  cancelacionConfirmada: false,
  /** Días hábiles en que te comprometes a responder y aprobar una solicitud de reembolso (promesa tuya: cúmplela). */
  respuestaReembolsoDiasHabiles: 2,

  /** Plazos legales de respuesta a titulares (Ley 1581, arts. 14 y 15), en días hábiles. */
  plazoConsultaDias: 10,
  plazoReclamoDias: 15,

  /** Activa SOLO si instalas analítica o cookies no esenciales: se mostrará el aviso de preferencias. */
  analiticaActiva: process.env.NEXT_PUBLIC_ANALITICA_ACTIVA === '1',

  // Todos vienen apagados: la plantilla no conecta ningún proveedor. Activa (activo: true) solo los que de verdad uses.
  encargados: [
    { nombre: 'Supabase', finalidad: 'Base de datos y autenticación (tu cuenta, precios, clientes y cotizaciones)', ubicacion: 'Según la región que elija el operador para su proyecto', activo: false },
    { nombre: 'Vercel', finalidad: 'Alojamiento y entrega de la aplicación', ubicacion: 'Red global de servidores (principalmente EE. UU. y Europa)', activo: false },
    { nombre: 'Resend', finalidad: 'Envío de correos transaccionales (acceso y avisos de cuenta)', ubicacion: 'Estados Unidos', activo: false },
    { nombre: 'Hotmart', finalidad: 'Procesamiento de pagos, facturación de la suscripción y devoluciones', ubicacion: 'Según la política de Hotmart', activo: false },
    { nombre: 'Proveedor de IA (opcional)', finalidad: 'Extracción de ítems del texto dictado, si el operador la activa', ubicacion: 'Según el proveedor elegido', activo: false },
  ] as Encargado[],

  autoridad: { nombre: 'Superintendencia de Industria y Comercio (SIC)', sitio: 'https://www.sic.gov.co' },
} as const;

/** Valor de plantilla: entre corchetes = por completar; el dominio y el correo de muestra no se muestran al público. */
function esValorDeMuestra(valor: string): boolean {
  return valor.trim().startsWith('[') || /cotizaya\.co|correo@correo\.com/i.test(valor);
}

/** Correo para mostrar al público: no aparece mientras siga siendo el de muestra. */
export function correoPublico(valor: string): string | undefined {
  return esValorDeMuestra(valor) ? undefined : valor.trim();
}

/** Bloquea el gate lo que sigue entre corchetes o usa el dominio de muestra. El correo de ejemplo
 * (correo@correo.com) y el titular de ejemplo NO bloquean (decisión del dueño): solo el correo se oculta al público. */
function bloqueaElGate(valor: string): boolean {
  return valor.trim().startsWith('[') || /cotizaya\.co/i.test(valor);
}

/** Campos que todavía tienen valor de plantilla. Vacío = listo para publicar. Mientras falte Supabase o Hotmart
 * en `conexiones` (lib/plantilla.ts), la app no está lista para vender: también aparecen aquí. */
export function pendientesLegal(l: typeof LEGAL = LEGAL, c: typeof conexiones = conexiones): string[] {
  const faltan: string[] = [];
  const revisar = (nombre: string, valor: string) => {
    if (bloqueaElGate(valor)) faltan.push(nombre);
  };
  revisar('ciudadJurisdiccion', l.ciudadJurisdiccion);
  for (const [k, v] of Object.entries(l.operador)) revisar(`operador.${k}`, v);
  if (!l.encargados.some((e) => e.activo)) faltan.push('encargados (activa los proveedores que uses)');
  if (!l.cancelacionConfirmada) faltan.push('cancelacionConfirmada (confirma cómo se cancela en Hotmart)');
  if (!l.configurado) faltan.push('configurado (cámbialo a true al terminar)');
  if (!c.supabase) faltan.push('conexiones.supabase (conecta Supabase y pon true)');
  if (!c.hotmart) faltan.push('conexiones.hotmart (conecta Hotmart y pon true)');
  return faltan;
}

export function fechaLarga(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
}
