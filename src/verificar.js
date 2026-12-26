import { cargar } from "./letras.js";

const { versos, encontrados, faltantes, esEjemplo } = cargar();
if (esEjemplo) console.log("No encontré datos/letras.txt, reviso el archivo de muestra.\n");
console.log(`${encontrados.length} temas y ${versos.length} versos.`);

const sueltos = versos.filter((v) => v.tema === null).length;
if (sueltos) console.log(`\nHay ${sueltos} líneas antes del primer título reconocido.`);

const cantidad = Map.groupBy(versos, (v) => v.tema);
const cortos = encontrados.filter((t) => (cantidad.get(t)?.length ?? 0) < 4);
if (cortos.length) console.log(`\nTemas con menos de 4 versos (¿quedó mal cortado?):\n- ${cortos.join("\n- ")}`);
if (faltantes.length) {
  console.log(`\nTítulos que no aparecen (faltan o están escritos distinto que en discografia.txt):\n- ${faltantes.join("\n- ")}`);
}
