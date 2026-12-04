// Mensajes de seguimiento para WhatsApp: tres tonos, texto cordial y sin
// presión ni culpa. La plantilla solo ARMA el texto; la persona lo revisa y lo
// envía ella misma desde WhatsApp (no hay envío automático).

export type TonoSeguimiento = 'cordial' | 'directo' | 'recordatorio';

export const TONOS: Array<{ id: TonoSeguimiento; label: string }> = [
  { id: 'cordial', label: 'Cordial' },
  { id: 'directo', label: 'Directo' },
  { id: 'recordatorio', label: 'Recordatorio' },
];

export interface DatosSeguimiento {
  cliente: string;
  negocio: string;
  numero: string;
  total: string;
  vigenciaTexto: string;
}

export function mensajeSeguimiento(tono: TonoSeguimiento, d: DatosSeguimiento): string {
  switch (tono) {
    case 'cordial':
      return `Hola ${d.cliente}, ¿cómo estás? Te escribo de parte de ${d.negocio} para saber si pudiste revisar la cotización ${d.numero} por ${d.total}. Quedo atento a cualquier duda que tengas. ¡Gracias!`;
    case 'directo':
      return `Hola ${d.cliente}, te escribe ${d.negocio}. ¿Qué te pareció la cotización ${d.numero} por ${d.total}? Si estás de acuerdo, coordinamos la fecha del trabajo.`;
    case 'recordatorio':
      return `Hola ${d.cliente}, te recuerdo la cotización ${d.numero} de ${d.negocio} por ${d.total}, válida hasta el ${d.vigenciaTexto}. ¿La confirmamos?`;
  }
}
