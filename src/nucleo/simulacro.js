// Simulacro de examen: reparte las preguntas entre las diez materias.
import { barajar } from './util.js';

/** Nota mínima (RDAC 101.620). */
export const APRUEBA = 0.75;

/** Peso estimado de cada materia, en el orden de MATERIAS. La DGAC no publica el reparto real. */
export const PESOS = [0.2, 0.2, 0.1, 0.08, 0.12, 0.06, 0.08, 0.06, 0.05, 0.05];

const mayor = (lista, valor) => lista.reduce((m, x) => (m && valor(m) >= valor(x) ? m : x), null);

/** Cuántas preguntas toma de cada materia: según su peso, al menos una y nunca más de las que hay. */
export function repartir(n, hay) {
  const materias = Object.keys(hay).map(Number);
  const suma = materias.reduce((s, m) => s + PESOS[m], 0);
  const minimo = n >= materias.length ? 1 : 0;
  const cupos = materias.map((materia) => {
    const justo = (n * PESOS[materia]) / suma;
    return { materia, justo, toma: Math.min(hay[materia], Math.max(minimo, Math.floor(justo))) };
  });
  let falta = n - cupos.reduce((s, c) => s + c.toma, 0);
  while (falta !== 0) {
    const paso = Math.sign(falta);
    const libres = cupos.filter((c) => (paso > 0 ? c.toma < hay[c.materia] : c.toma > minimo));
    const elegido = mayor(libres, (c) => paso * (c.justo - c.toma));
    if (!elegido) break;
    elegido.toma += paso;
    falta -= paso;
  }
  return Object.fromEntries(cupos.map((c) => [c.materia, c.toma]));
}

export function armarSimulacro(candidatas, n, azar = Math.random) {
  const porMateria = {};
  for (const p of barajar(candidatas, azar)) (porMateria[p.materia] ??= []).push(p);
  const hay = Object.fromEntries(Object.entries(porMateria).map(([m, lista]) => [m, lista.length]));
  const cupo = repartir(Math.min(n, candidatas.length), hay);
  return barajar(
    Object.entries(porMateria).flatMap(([m, lista]) => lista.slice(0, cupo[m])),
    azar,
  );
}
