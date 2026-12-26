import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const datos = (nombre) => fileURLToPath(new URL(`../datos/${nombre}`, import.meta.url));

const ALBUMES = [
  "Gulp!", "Oktubre", "Un baión para el ojo idiota", "¡Bang! ¡Bang! Estás liquidado",
  "La mosca y la sopa", "Lobo suelto", "Cordero atado", "Luzbelito",
  "Último bondi a Finisterre", "Momo Sampler",
];

// Otras formas en que suelen aparecer escritos algunos títulos.
const VARIANTES = {
  "Templo de Momo": "El templo de Momo",
  "Murga de la virgencita": "La murga de la virgencita",
  "Murga de los renegados": "La murga de los renegados",
  "La dicha no es cosa alegre": "La dicha no es una cosa alegre",
  "Las increíbles andanzas del capitán Buscapina":
    "Las increíbles andanzas del capitán Buscapina en Cybersiberia",
  "Mariposa Pontiac": "Mariposa Pontiac - Rock del país",
  "Sorpresa en Shangai": "Sorpresa de Shangai",
  "Es hora de levantarse, querido": "¡Es hora de levantarse, querido! (¿dormiste bien?)",
};

/** Clave para comparar títulos: sin tildes, mayúsculas, espacios ni signos. */
export const clave = (texto) =>
  texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

export function lineas(texto) {
  return texto.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/).map((l) => l.trim()).filter(Boolean);
}

export function leerTexto(ruta) {
  const bytes = readFileSync(ruta);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes); // Bloc de notas viejo
  }
}

/**
 * Separa títulos de versos. Un título cuenta solo la primera vez que aparece:
 * si se repite más abajo, es un verso (muchos estribillos dicen el título).
 */
export function interpretar(texto, titulos) {
  const albumes = new Set(ALBUMES.map(clave));
  const porClave = new Map(titulos.filter((t) => !albumes.has(clave(t))).map((t) => [clave(t), t]));
  const esperados = [...porClave.values()];
  for (const [variante, titulo] of Object.entries(VARIANTES)) {
    if (porClave.has(clave(titulo))) porClave.set(clave(variante), porClave.get(clave(titulo)));
  }

  const todas = lineas(texto);
  const vistos = new Set();
  const versos = [];
  let tema = null;
  todas.forEach((linea, i) => {
    const titulo = porClave.get(clave(linea));
    if (titulo && !vistos.has(titulo)) {
      vistos.add(titulo);
      tema = titulo;
      return;
    }
    // Un nombre de disco solo se saltea si justo después empieza un tema.
    const siguiente = porClave.get(clave(todas[i + 1] ?? ""));
    if (albumes.has(clave(linea)) && siguiente && !vistos.has(siguiente)) return;
    versos.push({ texto: linea, tema });
  });
  return { versos, encontrados: [...vistos], faltantes: esperados.filter((t) => !vistos.has(t)) };
}

export function cargar() {
  const esEjemplo = !existsSync(datos("letras.txt"));
  const letras = datos(esEjemplo ? "ejemplo.txt" : "letras.txt");
  const titulos = datos(esEjemplo ? "ejemplo-titulos.txt" : "discografia.txt");
  const resultado = interpretar(leerTexto(letras), lineas(leerTexto(titulos)));
  if (!resultado.versos.length) throw new Error(`No hay versos en ${letras}`);
  return { ...resultado, esEjemplo };
}
