// Elección sin IA: puntúa cada verso por las palabras que comparte con el mensaje.
const VACIAS = new Set(
  ("a al algo ante asi aun con cual de del desde donde el ella en era es esa ese eso esta este esto fue ha hay la las le les lo los mas me mi mis muy ni o para pero por porque pues que se ser si sin sobre son su sus te tu tus un una uno unos unas y ya yo vos " +
    "como cuando quien che").split(" "),
);

const FAMILIAS = [
  ["hola", "buenas", "bienvenido", "pasa", "llegaste", "saludos"],
  ["chau", "adios", "irse", "voy", "vamos", "despedida", "partir"],
  ["amor", "quiero", "querer", "amar", "beso", "corazon", "novia", "enamorado"],
  ["triste", "llorar", "lagrimas", "pena", "dolor", "solo", "soledad", "herida"],
  ["feliz", "alegre", "contento", "reir", "risa", "dicha", "fiesta", "bailar"],
  ["plata", "guita", "dinero", "pagar", "cuenta", "oro", "precio"],
  ["trabajo", "laburo", "jefe", "patron", "oficina", "amo"],
  ["noche", "dormir", "sueño", "luna", "oscuridad", "cama"],
  ["dia", "mañana", "sol", "despertar", "hoy"],
  ["miedo", "peligro", "terror", "muerte", "morir", "infierno"],
  ["bronca", "odio", "pelea", "guerra", "pelear", "golpe"],
  ["comer", "hambre", "pan", "cena", "cocina", "comida"],
  ["tomar", "vino", "whisky", "cerveza", "copa", "trago", "birra"],
  ["verdad", "mentira", "mentir", "engaño", "creer"],
  ["libre", "libertad", "preso", "carcel", "jaula"],
  ["tiempo", "tarde", "reloj", "esperar", "ayer", "futuro"],
];

function raiz(palabra) {
  const p = palabra.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  if (VACIAS.has(p)) return "";
  const corta = p.replace(/(ando|iendo|aron|ieron|amos|emos|imos|ar|er|ir|as|es|os|a|e|o|s)$/, "");
  return corta.length >= 3 ? corta : p;
}

const raices = (texto) => (texto.match(/[\p{L}\p{N}]+/gu) ?? []).map(raiz).filter(Boolean);
const FAMILIAS_RAIZ = FAMILIAS.map((f) => new Set(f.map(raiz).filter(Boolean)));

export function crearBuscador(versos) {
  const indice = versos.map((v) => new Set(raices(v.texto)));
  const frecuencia = new Map();
  for (const palabras of indice) {
    for (const p of palabras) frecuencia.set(p, (frecuencia.get(p) ?? 0) + 1);
  }
  const peso = (p) => Math.log(1 + versos.length / (frecuencia.get(p) ?? versos.length));

  /** Devuelve los índices de los versos elegidos (siempre al menos uno). */
  return function buscar(mensaje, usados = new Set(), azar = Math.random) {
    const buscadas = new Map();
    for (const p of raices(mensaje)) {
      for (const familia of FAMILIAS_RAIZ) {
        if (familia.has(p)) for (const q of familia) if (!buscadas.has(q)) buscadas.set(q, 0.5);
      }
      buscadas.set(p, 1);
    }
    let disponibles = versos.map((_, i) => i).filter((i) => !usados.has(versos[i].texto));
    if (!disponibles.length) disponibles = versos.map((_, i) => i);

    const puntuados = disponibles
      .map((i) => {
        let puntos = 0;
        for (const p of indice[i]) puntos += (buscadas.get(p) ?? 0) * peso(p);
        return { i, puntos };
      })
      .filter((c) => c.puntos > 0)
      .sort((a, b) => b.puntos - a.puntos);

    if (!puntuados.length) return [disponibles[Math.floor(azar() * disponibles.length)]];
    const mejores = puntuados.filter((c) => c.puntos >= puntuados[0].puntos * 0.85);
    return [mejores[Math.floor(azar() * mejores.length)].i];
  };
}
