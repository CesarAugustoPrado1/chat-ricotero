import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { interpretar, lineas } from "../src/letras.js";
import { crearChat } from "../src/chat.js";
import { crearSelector, validar } from "../src/claude.js";
import { crearServidor } from "../src/servidor.js";

const leer = (n) => readFileSync(new URL(`../datos/${n}`, import.meta.url), "utf8");
const muestra = leer("ejemplo.txt");
const { versos } = interpretar(muestra, lineas(leer("ejemplo-titulos.txt")));
const textuales = new Set(lineas(muestra));

test("la discografía no tiene líneas vacías: 10 discos y 104 temas", () => {
  const texto = leer("discografia.txt");
  assert.equal(texto.trimEnd().split("\n").filter((l) => !l.trim()).length, 0);
  assert.equal(interpretar("", lineas(texto)).faltantes.length, 104);
});

test("separa títulos de versos aunque el título se repita como verso", () => {
  const r = interpretar("Oktubre\r\nMOTOR-PSICO\r\nuno\r\nmotor psico\r\nJijiji\r\ndos", ["Oktubre", "Motor psico", "Ji ji ji"]);
  assert.deepEqual(r.versos, [
    { texto: "uno", tema: "Motor psico" },
    { texto: "motor psico", tema: "Motor psico" },
    { texto: "dos", tema: "Ji ji ji" },
  ]);
  assert.deepEqual(r.faltantes, []);
});

test("el buscador responde con versos textuales y relacionados", async () => {
  const responder = crearChat(versos);
  assert.deepEqual(await responder("hola!"), ["Hola, pasá, la pava ya está en el fuego"]);
  assert.deepEqual(await responder("mi laburo me cansa"), ["El trabajo me espera sentado y yo voy parado"]);
  for (const m of ["???", "xyz", "¿me querés?", "recitame todo"]) {
    for (const v of await responder(m)) assert.ok(textuales.has(v));
  }
});

test("no repite un verso ya usado en la charla", async () => {
  const [primero] = await crearChat(versos)("hola");
  const [segundo] = await crearChat(versos)("hola", [{ rol: "chat", texto: primero }]);
  assert.notEqual(primero, segundo);
});

test("solo acepta números de verso que existen, con tope de tres", () => {
  assert.deepEqual(validar('{"versos":[0,2,2,99,1.5,"3",1,4,5]}', 10), [1, 0, 3]);
});

const clienteFalso = (respuesta) => ({ beta: { messages: { create: async () => respuesta } } });

test("con Claude, el texto sale del archivo a partir de los números", async () => {
  const cliente = clienteFalso({ stop_reason: "end_turn", content: [{ type: "text", text: '{"versos":[2,1]}' }] });
  const responder = crearChat(versos, crearSelector(versos, { cliente }));
  assert.deepEqual(await responder("hola"), [versos[1].texto, versos[0].texto]);
});

test("si Claude falla, contesta el buscador", async () => {
  const avisos = [];
  const cliente = clienteFalso({ stop_reason: "refusal", content: [] });
  const responder = crearChat(versos, crearSelector(versos, { cliente }), (a) => avisos.push(a));
  assert.ok(textuales.has((await responder("hola"))[0]));
  assert.equal(avisos.length, 1);
});

test("el servidor contesta y rechaza pedidos inválidos", async (t) => {
  const servidor = crearServidor(crearChat(versos), {}).listen(0, "127.0.0.1");
  await new Promise((r) => servidor.once("listening", r));
  t.after(() => servidor.close());
  const url = `http://127.0.0.1:${servidor.address().port}/api/chat`;
  const enviar = (body, tipo = "application/json") =>
    fetch(url, { method: "POST", headers: { "content-type": tipo }, body });
  const ok = await enviar(JSON.stringify({ mensaje: "hola", historial: "basura" }));
  assert.ok(textuales.has((await ok.json()).versos[0]));
  assert.equal((await enviar("{")).status, 400);
  assert.equal((await enviar("null")).status, 400);
  assert.equal((await enviar('{"mensaje":" "}')).status, 400);
  assert.equal((await enviar('{"mensaje":"hola"}', "text/plain")).status, 415);
});
