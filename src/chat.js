import { crearBuscador } from "./buscador.js";

/**
 * Arma el chat. `elegir` (opcional) es el selector con Claude; si falla, responde el buscador.
 * Los selectores devuelven posiciones y el texto sale siempre del archivo, así que
 * ninguna respuesta puede contener algo que no esté escrito ahí.
 */
export function crearChat(versos, elegir = null, avisar = console.error) {
  const buscar = crearBuscador(versos);
  return async function responder(mensaje, historial = []) {
    let indices;
    if (elegir) {
      try {
        indices = await elegir(mensaje, historial);
      } catch (error) {
        avisar(`Falló la elección con Claude, uso el buscador: ${error.message}`);
      }
    }
    if (!indices) {
      const usados = new Set(historial.filter((h) => h.rol === "chat").flatMap((h) => h.texto.split("\n")));
      indices = buscar(mensaje, usados);
    }
    return indices.map((i) => versos[i].texto);
  };
}
