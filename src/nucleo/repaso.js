// Repaso espaciado con cajas de Leitner.
//
// Caja 0: nueva. 1: fallada. 2: acertada una vez. 3 o más: dominada (dos aciertos seguidos).
// Cada acierto sube una caja y alarga la espera; un fallo la devuelve a la 1.
import { barajar, dia, diasEntre, haceDias } from './util.js';

export const DOMINADA = 3;
/** Días que espera cada caja antes de volver a salir. */
export const ESPERA = { 1: 0, 2: 1, 3: 3, 4: 7, 5: 15 };
/** Parte de la sesión que se reserva para repasar mientras queden preguntas nuevas. */
export const CUPO_REPASO = 0.4;

export const caja = (progreso, id) => progreso.q[id]?.b ?? 0;

export function registrar(progreso, id, acerto, ahora = new Date()) {
  const e = (progreso.q[id] ??= { b: 0, s: 0, k: 0, t: 0 });
  e.s++;
  e.t = ahora.getTime();
  if (acerto) e.k++;
  e.b = acerto ? Math.min(5, Math.max(2, e.b + 1)) : 1;
  const hoy = (progreso.days[dia(ahora)] ??= [0, 0]);
  hoy[0]++;
  if (acerto) hoy[1]++;
}

/** Días que lleva vencida una pregunta; negativo si todavía no le toca. */
const atraso = (e, hoy) => diasEntre(dia(new Date(e.t)), hoy) - ESPERA[e.b];

/**
 * Arma una sesión: primero lo fallado y lo que ya toca repasar, hasta el 40 % de las preguntas, y el
 * resto nuevas. Si faltan de un lado se completa con el otro, y al final con lo que aún no vence.
 */
export function elegirRepaso(progreso, candidatas, n, { ahora = new Date(), azar = Math.random } = {}) {
  const hoy = dia(ahora);
  const nuevas = [];
  const repaso = [];
  const porVencer = [];
  for (const pregunta of barajar(candidatas, azar)) {
    const e = progreso.q[pregunta.id];
    if (!e?.b) nuevas.push(pregunta);
    else {
      const dias = atraso(e, hoy);
      (dias >= 0 ? repaso : porVencer).push({ pregunta, orden: e.b === 1 ? Infinity : dias });
    }
  }
  const masUrgente = (x, y) => (x.orden === y.orden ? 0 : y.orden - x.orden);
  const cupo = Math.max(Math.ceil(n * CUPO_REPASO), n - nuevas.length);
  const elegidas = [
    ...repaso
      .sort(masUrgente)
      .slice(0, cupo)
      .map((x) => x.pregunta),
    ...nuevas,
    ...porVencer.sort(masUrgente).map((x) => x.pregunta),
  ];
  return barajar(elegidas.slice(0, n), azar);
}

export function racha(progreso, ahora = new Date()) {
  const estudio = (n) => (progreso.days[dia(haceDias(n, ahora))]?.[0] ?? 0) > 0;
  let n = estudio(0) ? 0 : 1;
  const desde = n;
  while (estudio(n)) n++;
  return n - desde;
}

const enCero = () => ({ total: 0, vistas: 0, dominadas: 0, falladas: 0, respuestas: 0, aciertos: 0 });

export function estadistica(progreso, preguntas, materias) {
  const porMateria = Array.from({ length: materias }, enCero);
  const todo = enCero();
  for (const p of preguntas) {
    const e = progreso.q[p.id];
    const b = e?.b ?? 0;
    for (const suma of [porMateria[p.materia], todo]) {
      suma.total++;
      if (b > 0) suma.vistas++;
      if (b === 1) suma.falladas++;
      if (b >= DOMINADA) suma.dominadas++;
      suma.respuestas += e?.s ?? 0;
      suma.aciertos += e?.k ?? 0;
    }
  }
  const simulacros = progreso.hist.filter((h) => h.m === 'exam' && h.n >= 20);
  const ultimos = simulacros.slice(0, 3);
  const dominio = (r) => r.dominadas / r.total;
  const masFloja = porMateria.reduce((peor, r, i) => (dominio(r) < dominio(porMateria[peor]) ? i : peor), 0);
  const cumple = {
    banco: dominio(todo) >= 0.8,
    materias: porMateria.every((r) => dominio(r) >= 0.7),
    simulacros: ultimos.length === 3 && ultimos.every((h) => h.p >= 85),
  };
  return {
    porMateria,
    todo,
    simulacros,
    ultimos,
    masFloja,
    cumple,
    listos: Object.values(cumple).filter(Boolean).length,
  };
}
