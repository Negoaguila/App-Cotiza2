// Intérprete LOCAL del Parte de Voz: convierte un texto (escrito o dictado) en
// ítems de cotización usando SOLO la lista de precios guardada del negocio.
//
// Reglas de producto:
//  - Nunca inventa precios ni ítems: cada ítem reconocido apunta a un precio de
//    la lista. Lo que no se pudo reconocer (o es ambiguo, o no tiene precio) se
//    devuelve aparte en `noReconocidos` para que la persona lo resuelva.
//  - Es una función pura: sin red, sin IA, sin localStorage. Quien compre la
//    plantilla puede reemplazarla por una extracción con IA sin
//    tocar las pantallas: el contrato es `interpretarParte(texto, precios)`.

export interface PrecioRef {
  id: string;
  nombre: string;
  precio: number;
}

export interface ItemReconocido {
  precioId: string;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  /** Aviso opcional: palabras dichas que no pudimos asociar (para revisar). */
  aviso?: string;
}

export interface NoReconocido {
  /** Texto tal como se dijo, para mostrarlo a la persona. */
  texto: string;
  motivo: 'sin-coincidencia' | 'ambiguo' | 'sin-precio';
  cantidad: number;
  /** ids de la lista de precios que podrían ser (solo si motivo = 'ambiguo'). */
  candidatos: string[];
}

export interface ResultadoParte {
  items: ItemReconocido[];
  noReconocidos: NoReconocido[];
  /** Nombre dicho tras "para ..." (don/doña/...), solo como sugerencia. */
  clienteSugerido?: string;
}

// ---------------------------------------------------------------- normalizar

/** Minúsculas y sin tildes, carácter por carácter: conserva la longitud, así
 * los índices del texto normalizado sirven sobre el original. */
export function normalizar(texto: string): string {
  let salida = '';
  for (const ch of texto) {
    const base = ch.normalize('NFD')[0] ?? ch;
    salida += base.toLowerCase();
  }
  return salida;
}

const UNIDADES: Record<string, number> = {
  un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9,
  diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17,
  dieciocho: 18, diecinueve: 19, veinte: 20, veintiun: 21, veintiuno: 21, veintiuna: 21, veintidos: 22,
  veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28,
  veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80,
  noventa: 90, cien: 100, ciento: 100, docena: 12,
  doscientos: 200, doscientas: 200, trescientos: 300, trescientas: 300, cuatrocientos: 400, cuatrocientas: 400,
  quinientos: 500, quinientas: 500, seiscientos: 600, seiscientas: 600, setecientos: 700, setecientas: 700,
  ochocientos: 800, ochocientas: 800, novecientos: 900, novecientas: 900,
};
const DECENAS = new Set(['treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa']);
const UNIDADES_SUELTAS = new Set(['un', 'uno', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve']);

const RELLENO = new Set([
  'de', 'del', 'la', 'el', 'los', 'las', 'unos', 'unas', 'para', 'por', 'en', 'con', 'al', 'a', 'que', 'se',
  'le', 'lo', 'mi', 'su', 'y', 'e', 'o', 'u', 'otro', 'otra', 'otros', 'otras', 'tambien', 'ademas', 'mas',
  'hice', 'hicimos', 'hizo', 'hacer', 'realice', 'realizo', 'listo', 'ok', 'bueno', 'hola', 'gracias',
  'entonces', 'pues', 'ya', 'fue', 'fueron', 'es', 'son', 'era', 'eran', 'hay', 'si', 'no', 'nuevo', 'nueva',
  'nuevos', 'nuevas', 'incluye', 'incluyendo', 'total', 'favor', 'cotizacion', 'cotizar', 'cobrar',
]);

const ACCIONES: Array<[string, string]> = [
  ['cambi', 'cambio'], ['reempl', 'cambio'], ['instal', 'instalacion'], ['coloc', 'instalacion'],
  ['destap', 'destape'], ['desatasc', 'destape'], ['revis', 'revision'], ['repar', 'reparacion'],
  ['arregl', 'reparacion'], ['limpi', 'limpieza'], ['mantenim', 'mantenimiento'],
];
const ACCIONES_CANON = new Set(ACCIONES.map(([, c]) => c));

const SINONIMOS: Record<string, string> = {
  toma: 'tomacorriente', enchufe: 'tomacorriente',
  disyuntor: 'breaker', termomagnetico: 'breaker', pastilla: 'breaker',
  grifo: 'llave', canilla: 'llave', griferia: 'llave',
  inodoro: 'sanitario', taza: 'sanitario',
  tubo: 'tuberia', panel: 'tablero',
  foco: 'bombillo', bombilla: 'bombillo',
};

function singular(t: string): string {
  if (t.length <= 3) return t;
  if (t.endsWith('ces')) return `${t.slice(0, -3)}z`;
  if (t.length > 4 && t.endsWith('es') && /[lrndz]$/.test(t.slice(0, -2))) return t.slice(0, -2);
  if (t.endsWith('s') && !t.endsWith('ss')) return t.slice(0, -1);
  return t;
}

interface Token {
  /** Forma canónica (número como dígitos, acción, singular, sinónimo). */
  canon: string;
  esNumero: boolean;
  /** Texto normalizado original, útil para detectar "mano de obra". */
  crudo: string;
}

function valorNumerico(token: string): number | null {
  if (/^\d+$/.test(token)) return Number(token);
  return token in UNIDADES ? UNIDADES[token] : null;
}

function palabras(textoNormalizado: string): string[] {
  const tokens = textoNormalizado.match(/[a-z0-9]+/g) ?? [];
  const salida: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    // "treinta y cinco" → 35 (la "y" ya viene protegida o suelta).
    if (DECENAS.has(t) && tokens[i + 1] === 'y' && UNIDADES_SUELTAS.has(tokens[i + 2] ?? '')) {
      salida.push(String(UNIDADES[t] + UNIDADES[tokens[i + 2]]));
      i += 2;
      continue;
    }
    // "una docena" → 12, "dos docenas" → 24
    if (t === 'docena' || t === 'docenas') {
      const prev = salida[salida.length - 1];
      const v = prev === undefined ? null : valorNumerico(prev);
      if (v !== null) salida[salida.length - 1] = String(v * 12);
      else salida.push('12');
      continue;
    }
    // "media docena" → 6
    if (t === 'media' && tokens[i + 1] === 'docena') {
      salida.push('6');
      i += 1;
      continue;
    }
    // Centenas: "ciento veinte" → 120, "doscientos cincuenta" → 250, "trescientos cinco" → 305
    const centena = valorNumerico(t);
    if (centena !== null && centena >= 100 && tokens[i + 1] !== undefined) {
      let total = centena;
      let consumidos = 0;
      const dec = valorNumerico(tokens[i + 1]);
      if (dec !== null && dec < 100 && dec >= 1) {
        total += dec;
        consumidos = 1;
        // "... cincuenta y cinco"
        if (DECENAS.has(tokens[i + 1]) && tokens[i + 2] === 'y' && UNIDADES_SUELTAS.has(tokens[i + 3] ?? '')) {
          total += UNIDADES[tokens[i + 3]];
          consumidos = 3;
        }
      }
      if (consumidos > 0) {
        salida.push(String(total));
        i += consumidos;
        continue;
      }
    }
    const x = /^x(\d+)$/.exec(t) ?? /^(\d+)x$/.exec(t);
    salida.push(x ? x[1] : t);
  }
  return salida;
}

function tokenizar(textoNormalizado: string): Token[] {
  const resultado: Token[] = [];
  for (const crudo of palabras(textoNormalizado)) {
    if (/^\d+$/.test(crudo)) {
      resultado.push({ canon: String(Number(crudo)), esNumero: true, crudo });
      continue;
    }
    if (crudo in UNIDADES) {
      resultado.push({ canon: String(UNIDADES[crudo]), esNumero: true, crudo });
      continue;
    }
    const accion = ACCIONES.find(([prefijo]) => crudo.startsWith(prefijo));
    if (accion) {
      resultado.push({ canon: accion[1], esNumero: false, crudo });
      continue;
    }
    if (RELLENO.has(crudo)) {
      resultado.push({ canon: '', esNumero: false, crudo });
      continue;
    }
    const base = singular(crudo);
    resultado.push({ canon: SINONIMOS[base] ?? base, esNumero: false, crudo });
  }
  return resultado;
}

// -------------------------------------------------------------------- fuzzy

function distancia(a: string, b: string): number {
  if (a === b) return 0;
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let anterior = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, anterior + (a[i - 1] === b[j - 1] ? 0 : 1));
      anterior = temp;
    }
  }
  return prev[b.length];
}

/** Dos palabras "iguales" a efectos de coincidencia: idénticas, o parecidas
 * (errores del dictado) si son lo bastante largas. Los números son exactos. */
function similares(a: string, b: string): boolean {
  if (a === b) return true;
  if (/^\d+$/.test(a) || /^\d+$/.test(b)) return false;
  const largo = Math.min(a.length, b.length);
  const tolerancia = largo >= 9 ? 2 : largo >= 5 ? 1 : 0;
  return tolerancia > 0 && distancia(a, b) <= tolerancia;
}

// ------------------------------------------------------------------ precios

interface PrecioIndexado {
  ref: PrecioRef;
  tokens: Token[];
  pesoTotal: number;
}

const PESO_ACCION = 0.6;

function peso(t: Token): number {
  return ACCIONES_CANON.has(t.canon) ? PESO_ACCION : 1;
}

function indexar(precios: PrecioRef[]): PrecioIndexado[] {
  return precios
    .map((ref) => {
      const tokens = tokenizar(normalizar(ref.nombre)).filter((t) => t.canon !== '');
      return { ref, tokens, pesoTotal: tokens.reduce((s, t) => s + peso(t), 0) };
    })
    .filter((p) => p.tokens.length > 0);
}

interface Coincidencia {
  precio: PrecioIndexado;
  score: number;
  usados: Set<number>;
}

function puntuar(precio: PrecioIndexado, segmento: Token[]): Coincidencia | null {
  const usados = new Set<number>();
  let pesoCoincidente = 0;
  let sustantivos = 0;
  for (const tp of precio.tokens) {
    const idx = segmento.findIndex((ts, i) => !usados.has(i) && ts.canon !== '' && similares(tp.canon, ts.canon));
    if (idx === -1) continue;
    usados.add(idx);
    pesoCoincidente += peso(tp);
    if (!ACCIONES_CANON.has(tp.canon)) sustantivos++;
  }
  const score = pesoCoincidente / precio.pesoTotal;
  if (sustantivos === 0 || score < 0.5) return null;
  return { precio, score, usados };
}

// ----------------------------------------------------------------- segmentos

/** Marca (con un carácter invisible) las "y" que NO separan ítems: las de
 * nombres de la lista ("Visita y diagnóstico") y las de números ("treinta y cinco"). */
function protegerY(original: string, precios: PrecioIndexado[]): string {
  const norm = normalizar(original);
  const protegidos = new Set<number>();
  for (const { ref } of precios) {
    const nombre = normalizar(ref.nombre);
    if (!nombre.includes(' y ')) continue;
    let desde = 0;
    for (;;) {
      const pos = norm.indexOf(nombre, desde);
      if (pos === -1) break;
      let y = nombre.indexOf(' y ');
      while (y !== -1) {
        protegidos.add(pos + y + 1);
        y = nombre.indexOf(' y ', y + 1);
      }
      desde = pos + nombre.length;
    }
  }
  const numeros = /\b(treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa)\s+(y)\s+(un|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve)\b/g;
  for (let m = numeros.exec(norm); m; m = numeros.exec(norm)) {
    protegidos.add(m.index + m[0].indexOf(' y ') + 1);
  }
  if (protegidos.size === 0) return original;
  return [...original].map((ch, i) => (protegidos.has(i) ? '⁣' : ch)).join('');
}

const SEPARADOR = /[,;\n]+|\.(?=\s|$)|\s+(?:y|e|adem[aá]s|tambi[eé]n|luego|despu[eé]s)\s+/i;

function dividir(texto: string, precios: PrecioIndexado[]): string[] {
  return protegerY(texto, precios)
    .split(SEPARADOR)
    .map((s) => s.replace(/⁣/g, 'y').trim())
    .filter((s) => s.length > 0);
}

// ------------------------------------------------------------- cantidad / MO

// Palabras que siguen a un número y lo convierten en monto. «pesos» y «cop» se siguen reconociendo por si alguien los dicta.
const SIGUE_DINERO = new Set(['mil', 'millon', 'millones', 'dolar', 'dolares', 'usd', 'pesos', 'cop', 'lucas', 'k']);
const UNIDAD_TIEMPO = new Set(['hora', 'dia', 'jornada', 'visita', 'metro', 'punto']);

function esCantidadValida(tokens: Token[], i: number): boolean {
  const t = tokens[i];
  if (!t.esNumero) return false;
  const n = Number(t.canon);
  if (!Number.isInteger(n) || n < 1 || n > 999) return false;
  const siguiente = tokens[i + 1];
  return !(siguiente && SIGUE_DINERO.has(siguiente.crudo));
}

/** Quita "mano de obra" del segmento. Devuelve su cantidad (si se dijo) o null
 * si el segmento no la menciona. */
function extraerManoDeObra(tokens: Token[]): { cantidad: number; resto: Token[] } | null {
  const i = tokens.findIndex(
    (t, k) => t.crudo === 'mano' && (tokens[k + 1]?.crudo === 'obra' || (tokens[k + 1]?.crudo === 'de' && tokens[k + 2]?.crudo === 'obra')),
  );
  if (i === -1) return null;
  const largo = tokens[i + 1].crudo === 'obra' ? 2 : 3;
  const quitar = new Set<number>(Array.from({ length: largo }, (_, k) => i + k));
  let cantidad = 1;
  if (i >= 1 && esCantidadValida(tokens, i - 1)) {
    cantidad = Number(tokens[i - 1].canon);
    quitar.add(i - 1);
  } else {
    // "dos horas de mano de obra": número + unidad + (de) + mano de obra.
    const u = i >= 1 && tokens[i - 1].crudo === 'de' ? i - 2 : i - 1;
    if (u >= 1 && UNIDAD_TIEMPO.has(singular(tokens[u].crudo)) && esCantidadValida(tokens, u - 1)) {
      cantidad = Number(tokens[u - 1].canon);
      for (let k = u - 1; k < i; k++) quitar.add(k);
    }
  }
  return { cantidad, resto: tokens.filter((_, k) => !quitar.has(k)) };
}

// ----------------------------------------------------------------- principal

const MARGEN_DESEMPATE = 0.15;

// "…y un breaker para doña Rosa": el cliente se dice casi siempre al final. Solo se toma como
// cliente cuando lleva trato (don, doña, señor…), para no confundir "para la cocina" con una persona.
const CLIENTE_AL_FINAL = /[\s,;]+para\s+((?:don|doña|dona|señor|senor|señora|senora|sr\.?|sra\.?|ing\.?|arq\.?|dr\.?|dra\.?)\s+[\p{L}]+(?:\s+[\p{L}]+)?)\s*[.,;]?\s*$/iu;

export function interpretarParte(textoOriginal: string, precios: PrecioRef[]): ResultadoParte {
  let texto = textoOriginal;
  let clienteAlFinal: string | undefined;
  const alFinal = CLIENTE_AL_FINAL.exec(texto);
  if (alFinal) {
    clienteAlFinal = alFinal[1].trim();
    texto = texto.slice(0, alFinal.index);
  }
  const indexados = indexar(precios);
  const manoDeObra = indexados.find(
    (p) => p.tokens.some((t) => t.canon === 'mano') && p.tokens.some((t) => t.canon === 'obra'),
  );
  const acumulado = new Map<string, ItemReconocido>();
  const noReconocidos: NoReconocido[] = [];
  let clienteSugerido: string | undefined = clienteAlFinal;

  const sumar = (p: PrecioRef, cantidad: number, aviso?: string) => {
    const previo = acumulado.get(p.id);
    if (previo) {
      previo.cantidad += cantidad;
      if (aviso && !previo.aviso) previo.aviso = aviso;
      return;
    }
    acumulado.set(p.id, { precioId: p.id, nombre: p.nombre, cantidad, precioUnitario: p.precio, aviso });
  };
  const reportar = (n: NoReconocido) => {
    if (!noReconocidos.some((x) => normalizar(x.texto) === normalizar(n.texto) && x.motivo === n.motivo)) noReconocidos.push(n);
  };

  for (const segmento of dividir(texto, indexados)) {
    let tokens = tokenizar(normalizar(segmento));

    // La mano de obra se anota DESPUÉS del ítem del mismo segmento, para que
    // la cotización conserve el orden en que se dijo.
    const mo = extraerManoDeObra(tokens);
    if (mo) tokens = mo.resto;
    const anotarManoDeObra = () => {
      if (!mo) return;
      if (manoDeObra) sumar(manoDeObra.ref, mo.cantidad);
      else reportar({ texto: 'Mano de obra', motivo: 'sin-precio', cantidad: mo.cantidad, candidatos: [] });
    };

    const significativos = tokens.filter((t) => t.canon !== '' && !t.esNumero);
    if (significativos.length === 0) {
      anotarManoDeObra();
      continue;
    }

    const candidatas = indexados
      .map((p) => puntuar(p, tokens))
      .filter((c): c is Coincidencia => c !== null)
      .sort((a, b) => b.score - a.score);

    if (candidatas.length === 0) {
      const para = /^\s*para\s+(.+)$/i.exec(segmento);
      if (para && !clienteSugerido) clienteSugerido = para[1].trim();
      else if (!mo) reportar({ texto: segmento, motivo: 'sin-coincidencia', cantidad: 1, candidatos: [] });
      anotarManoDeObra();
      continue;
    }

    const mejor = candidatas[0];
    const empatadas = candidatas.filter((c) => mejor.score - c.score < MARGEN_DESEMPATE);

    // Cantidad: primer número que NO sea parte del nombre del precio ni dinero.
    const cantidadIdx = tokens.findIndex((_, i) => !mejor.usados.has(i) && esCantidadValida(tokens, i));
    const cantidad = cantidadIdx === -1 ? 1 : Number(tokens[cantidadIdx].canon);

    if (empatadas.length > 1) {
      reportar({ texto: segmento, motivo: 'ambiguo', cantidad, candidatos: empatadas.map((c) => c.precio.ref.id) });
      anotarManoDeObra();
      continue;
    }

    const sobrantes = tokens
      .filter((t, i) => !mejor.usados.has(i) && i !== cantidadIdx && t.canon !== '' && !t.esNumero && t.canon.length > 2)
      .map((t) => t.crudo);
    sumar(mejor.precio.ref, cantidad, sobrantes.length ? `Sobró de lo dicho: ${sobrantes.join(' ')}. Revisa que sea este precio.` : undefined);
    anotarManoDeObra();
  }

  return { items: [...acumulado.values()], noReconocidos, clienteSugerido };
}
