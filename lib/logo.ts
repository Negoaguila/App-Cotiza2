'use client';

// Logo del negocio: se carga desde el dispositivo, se reduce y se guarda como
// data URL en localStorage (sin servidor). Quien compre la plantilla puede
// moverlo a su almacenamiento (p. ej. Supabase Storage) sin cambiar la pantalla.

const MAX_LADO = 320;
const MAX_BYTES_ARCHIVO = 5 * 1024 * 1024;
const MAX_CARACTERES = 250_000;

export async function procesarLogo(archivo: File): Promise<string> {
  if (!archivo.type.startsWith('image/')) throw new Error('Elige una imagen (PNG, JPG o WebP).');
  if (archivo.size > MAX_BYTES_ARCHIVO) throw new Error('La imagen pesa más de 5 MB. Elige una más liviana.');
  const url = URL.createObjectURL(archivo);
  try {
    const img = await new Promise<HTMLImageElement>((ok, fallo) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => fallo(new Error('No pudimos leer esa imagen. Prueba con otra.'));
      i.src = url;
    });
    const escala = Math.min(1, MAX_LADO / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * escala));
    canvas.height = Math.max(1, Math.round(img.height * escala));
    canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
    const png = archivo.type === 'image/png' || archivo.type === 'image/webp';
    let data = canvas.toDataURL(png ? 'image/png' : 'image/jpeg', 0.85);
    if (data.length > MAX_CARACTERES) data = canvas.toDataURL('image/jpeg', 0.7);
    if (data.length > MAX_CARACTERES) throw new Error('El logo es demasiado pesado. Prueba con uno más simple.');
    return data;
  } finally {
    URL.revokeObjectURL(url);
  }
}
