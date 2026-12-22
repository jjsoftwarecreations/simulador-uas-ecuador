// Lo que se guarda del avance, y el respaldo de texto que lo lleva de un equipo a otro.
//
//   q      respuestas por pregunta: { b: caja, s: veces respondida, k: aciertos, t: última vez }
//   hist   prácticas terminadas: { d: fecha para mostrar, ts, m: modo, n, c: correctas, p: nota, a: respondidas }
//   days   por día: [respondidas, correctas]
//   cards  tarjetas que ya se sabe;  checks  pasos del trámite;  fav  preguntas marcadas;  date  día del examen
//   set    ajustes: tema, tamaño de letra, meta diaria y segundos por pregunta
//
// Los nombres cortos vienen de versiones anteriores: así un respaldo viejo sigue sirviendo.
import { CIFRAS, PREGUNTA } from './banco.js';

export const MODOS = {
  smart: 'Repaso inteligente',
  exam: 'Simulacro de examen',
  free: 'Práctica libre',
  wrong: 'Mis falladas',
  fav: 'Marcadas',
};
export const TEMAS = [
  ['auto', 'Automático'],
  ['light', 'Claro'],
  ['dark', 'Oscuro'],
];
export const TAMANOS = [
  [0.92, 'A−'],
  [1, 'A'],
  [1.1, 'A+'],
  [1.2, 'A++'],
];
export const METAS = [10, 20, 30, 50, 80];
export const SEGUNDOS = [45, 60, 90];

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const MAX_HISTORIAL = 80;
const MAX_DIAS = 180;

export const vacio = () => ({
  v: 3,
  q: {},
  hist: [],
  cards: {},
  checks: {},
  date: '',
  fav: {},
  days: {},
  set: { theme: 'auto', fs: 1, goal: 30, spq: 60 },
});

const natural = (x) => Math.max(0, Number(x) || 0);
const entradas = (x) => Object.entries(x && typeof x === 'object' ? x : {});
const siEsta = (lista, valor, otro) => (lista.some((x) => (x[0] ?? x) === valor) ? valor : otro);

/** Se queda solo con lo que reconoce. Un respaldo pegado a mano puede traer cualquier cosa. */
export function sanear(dato) {
  const p = vacio();
  if (!dato || typeof dato !== 'object') return p;
  for (const [id, e] of entradas(dato.q)) {
    if (PREGUNTA[id] && e && typeof e === 'object')
      p.q[id] = { b: Math.min(5, natural(e.b)), s: natural(e.s), k: natural(e.k), t: natural(e.t) };
  }
  p.hist = (Array.isArray(dato.hist) ? dato.hist : [])
    .filter((h) => typeof h?.p === 'number')
    .slice(0, MAX_HISTORIAL)
    .map((h) => ({
      d: String(h.d ?? '').slice(0, 20),
      ts: natural(h.ts),
      m: MODOS[h.m] ? h.m : 'free',
      n: natural(h.n),
      c: natural(h.c),
      p: Math.min(100, Math.round(natural(h.p))),
      a: natural(h.a) || natural(h.n),
    }));
  for (const [i, sabe] of entradas(dato.cards)) if (CIFRAS[i]) p.cards[i] = sabe ? 1 : 0;
  for (const [paso, hecho] of entradas(dato.checks))
    if (/^[a-z0-9-]{1,30}$/.test(paso)) p.checks[paso] = Boolean(hecho);
  if (FECHA.test(dato.date)) p.date = dato.date;
  for (const [id, marcada] of entradas(dato.fav)) if (PREGUNTA[id] && marcada) p.fav[id] = 1;
  p.days = Object.fromEntries(
    entradas(dato.days)
      .filter(([d, v]) => FECHA.test(d) && Array.isArray(v))
      .sort()
      .slice(-MAX_DIAS)
      .map(([d, v]) => [d, [natural(v[0]), natural(v[1])]]),
  );
  const s = dato.set ?? {};
  p.set = {
    theme: siEsta(TEMAS, s.theme, p.set.theme),
    fs: siEsta(TAMANOS, s.fs, p.set.fs),
    goal: siEsta(METAS, s.goal, p.set.goal),
    spq: siEsta(SEGUNDOS, s.spq, p.set.spq),
  };
  return p;
}

/** Junta dos avances: de cada pregunta queda la respuesta más reciente. */
export function combinar(uno, otro) {
  const p = sanear(uno);
  const x = sanear(otro);
  for (const [id, e] of Object.entries(x.q)) if (!p.q[id] || e.t > p.q[id].t) p.q[id] = e;
  const clave = (h) => [h.ts, h.d, h.p, h.n].join('|');
  p.hist = [...new Map([...x.hist, ...p.hist].map((h) => [clave(h), h])).values()]
    .sort((a, b) => b.ts - a.ts)
    .slice(0, MAX_HISTORIAL);
  for (const [i, sabe] of Object.entries(x.cards)) p.cards[i] = sabe || (p.cards[i] ?? 0);
  for (const [paso, hecho] of Object.entries(x.checks)) p.checks[paso] ||= hecho;
  Object.assign(p.fav, x.fav);
  for (const [d, v] of Object.entries(x.days)) if (!p.days[d] || v[0] > p.days[d][0]) p.days[d] = v;
  p.date ||= x.date;
  return p;
}

const PREFIJO = 'DGAC3.';

export function aRespaldo(progreso) {
  const bytes = new TextEncoder().encode(JSON.stringify(progreso));
  return PREFIJO + btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''));
}

/** Devuelve el avance que trae el texto, o null si no es un respaldo. */
export function deRespaldo(texto) {
  const [, version, cuerpo] = /^DGAC([23])\.(.+)$/s.exec(texto.trim()) ?? [];
  if (!cuerpo) return null;
  try {
    const dato = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(cuerpo), (c) => c.charCodeAt(0))));
    if (!dato || typeof dato !== 'object') return null;
    // La versión 2 numeraba las preguntas sin la «q» de adelante.
    if (version === '2') dato.q = Object.fromEntries(entradas(dato.q).map(([n, e]) => [`q${n}`, e]));
    return sanear(dato);
  } catch {
    return null;
  }
}
