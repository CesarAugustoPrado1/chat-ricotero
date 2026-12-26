import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { cargar } from "./letras.js";
import { crearChat } from "./chat.js";
import { crearSelector } from "./claude.js";

const PAGINA = readFileSync(new URL("../public/index.html", import.meta.url));
const MAX_CUERPO = 50_000;
const MAX_MENSAJE = 1_000;
const MAX_HISTORIAL = 20;

async function leerCuerpo(req) {
  const partes = [];
  let largo = 0;
  for await (const parte of req) {
    largo += parte.length;
    if (largo > MAX_CUERPO) throw new Error("Mensaje demasiado largo");
    partes.push(parte);
  }
  return JSON.parse(Buffer.concat(partes).toString("utf8"));
}

function limpiarHistorial(historial) {
  if (!Array.isArray(historial)) return [];
  return historial
    .filter((h) => (h?.rol === "persona" || h?.rol === "chat") && typeof h.texto === "string")
    .slice(-MAX_HISTORIAL)
    .map((h) => ({ rol: h.rol, texto: h.texto.slice(0, MAX_MENSAJE) }));
}

export function crearServidor(responder, estado) {
  return createServer(async (req, res) => {
    const json = (codigo, datos) => {
      res.writeHead(codigo, { "content-type": "application/json; charset=utf-8" });
      res.end(JSON.stringify(datos));
    };
    if (req.method === "GET" && req.url === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      return res.end(PAGINA);
    }
    if (req.method === "GET" && req.url === "/api/estado") return json(200, estado);
    if (req.method !== "POST" || req.url !== "/api/chat") return json(404, { error: "No existe" });
    // Exigir JSON evita que otra página web le mande mensajes a este servidor local.
    if (!req.headers["content-type"]?.startsWith("application/json")) {
      return json(415, { error: "Se espera JSON" });
    }

    let mensaje, historial;
    try {
      const cuerpo = await leerCuerpo(req);
      mensaje = typeof cuerpo?.mensaje === "string" ? cuerpo.mensaje.trim() : "";
      historial = limpiarHistorial(cuerpo?.historial);
    } catch {
      return json(400, { error: "No pude leer el mensaje" });
    }
    if (!mensaje || mensaje.length > MAX_MENSAJE) {
      return json(400, { error: `El mensaje tiene que tener entre 1 y ${MAX_MENSAJE} caracteres` });
    }
    try {
      json(200, { versos: await responder(mensaje, historial) });
    } catch (error) {
      console.error(error);
      json(500, { error: "Algo falló, probá de nuevo" });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { versos, encontrados, esEjemplo } = cargar();
  const conClaude = Boolean(process.env.ANTHROPIC_API_KEY);
  const elegir = conClaude ? crearSelector(versos, { modelo: process.env.MODELO || undefined }) : null;
  const puerto = Number(process.env.PUERTO) || 3000;
  crearServidor(crearChat(versos, elegir), { esEjemplo, conClaude }).listen(puerto, "127.0.0.1", () => {
    console.log(`Chat ricotero en http://localhost:${puerto}`);
    console.log(`${versos.length} versos de ${encontrados.length} temas`);
    if (esEjemplo) console.log("Usando versos de muestra: falta datos/letras.txt");
    console.log(conClaude ? "Claude elige los versos" : "Sin ANTHROPIC_API_KEY: elige por palabras");
  });
}
