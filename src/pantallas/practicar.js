import { app, avance } from '../estado.js';
import { MATERIAS, ORIGENES, PREGUNTAS, deMaterias } from '../nucleo/banco.js';
import { MODOS, SEGUNDOS } from '../nucleo/progreso.js';
import { caja } from '../nucleo/repaso.js';
import { APRUEBA } from '../nucleo/simulacro.js';
import { cuantos, html, reloj } from '../nucleo/util.js';
import { boton, dominio, inactivo, opciones } from './piezas.js';

const DETALLE = {
  smart: 'Elige por ti: lo que fallaste, lo que ya toca volver a ver y preguntas nuevas. Explicación al responder.',
  exam: 'Con tiempo y sin ayudas; ves la nota al entregar. Reparte las preguntas entre las 10 materias, con más peso a la RDAC 101.',
  free: 'Preguntas al azar, sin tiempo, con la explicación al responder.',
  wrong: 'Solo las que respondiste mal la última vez. Salen de la lista cuando las aciertas.',
  fav: 'Las que guardaste con la estrella para repasarlas.',
};

export const CANTIDAD = { smart: 20, exam: 40, free: 20, wrong: 40, fav: 40 };

/** Preguntas entre las que puede escoger un modo. */
export function candidatas({ modo, materias, origen }) {
  const lista = deMaterias(materias, origen);
  if (modo === 'wrong') return lista.filter((p) => caja(app.progreso, p.id) === 1);
  if (modo === 'fav') return lista.filter((p) => app.progreso.fav[p.id]);
  return lista;
}

const TIEMPOS = { 45: '45 s', 60: '1 min', 90: '1 min 30 s' };

export function practicar() {
  const c = app.practica;
  const { todo, porMateria } = avance();
  const marcadas = Object.keys(app.progreso.fav).length;
  const n = Math.min(c.n, candidatas(c).length);
  const examen = c.modo === 'exam';
  const cantidades = (examen ? [20, 30, 40, 50] : [10, 20, 40, 60, PREGUNTAS.length]).map((x) => [
    x,
    x === PREGUNTAS.length ? `Todas (${x})` : x,
  ]);
  const insignia = {
    smart: html`<span class="pill mid">Recomendado</span>`,
    wrong: todo.falladas
      ? html`<span class="pill bad">${todo.falladas} pendientes</span>`
      : html`<span class="pill none">Sin pendientes</span>`,
    fav: marcadas
      ? html`<span class="pill mid">${marcadas} guardadas</span>`
      : html`<span class="pill none">Ninguna aún</span>`,
  };
  const vacio = { wrong: !todo.falladas, fav: !marcadas };
  return html`<section class="sec"><h1>Practicar</h1><p class="note">${PREGUNTAS.length} preguntas de las 10 materias que fija la RDAC 101.615, cada una con su explicación. Las opciones se barajan en cada intento.</p></section>
  <section class="sec"><span class="eyebrow">1 · Modo</span><div class="modes">${Object.entries(MODOS).map(
    ([modo, nombre]) =>
      html`<button class="mode" data-accion="modo" data-valor="${modo}" aria-pressed="${c.modo === modo}"${inactivo(vacio[modo])}><strong>${nombre} ${insignia[modo] ?? ''}</strong><span class="d">${DETALLE[modo]}</span></button>`,
  )}</div></section>
  <section class="sec"><span class="eyebrow">2 · Número de preguntas</span>${opciones('cantidad', cantidades, c.n)}
    ${
      examen
        ? html`<span class="eyebrow gap">Tiempo por pregunta</span>${opciones(
            'segundos',
            SEGUNDOS.map((s) => [s, TIEMPOS[s]]),
            app.progreso.set.spq,
          )}
        <p class="note">La DGAC no publica cuántas preguntas ni cuánto tiempo tiene el examen: confírmalo al agendar y ajusta el simulacro.</p>`
        : ''
    }</section>
  <section class="sec"><div class="sec-h"><span class="eyebrow">3 · Materias</span><span class="note">${boton('linkbtn', 'materias', 'todas', 'Todas')} · ${boton('linkbtn', 'materias', 'ninguna', 'Ninguna')}</span></div>
    <div class="chips">${MATERIAS.map((m, i) => {
      const elegida = c.materias.includes(i);
      return html`<button class="chip" data-accion="elegirMateria" data-valor="${i}" aria-pressed="${elegida}"><span class="box" aria-hidden="true">${elegida ? '✓' : ''}</span>${m.nombre} <span class="n">${porMateria[i].total} · ${dominio(porMateria[i])} %</span></button>`;
    })}</div></section>
  <section class="sec"><span class="eyebrow">4 · Origen</span>${opciones('origen', ORIGENES, c.origen)}
    <p class="note">«Conocimiento general» son los temas que entran aunque no estén en la RDAC 101: atmósfera, meteorología, aerodinámica, navegación, radio, factores humanos y seguridad operacional.</p></section>
  <div class="start-row">${boton('primary', 'comenzar', '', `Comenzar · ${cuantos(n, 'pregunta', 'preguntas')}`, inactivo(!n))}
    ${examen && n ? html`<span class="mono note">Tiempo: ${reloj(n * app.progreso.set.spq)} · necesitas ${Math.ceil(n * APRUEBA)} correctas</span>` : ''}
    ${n ? '' : html`<span class="note">${c.materias.length ? 'No hay preguntas con esa combinación.' : 'Elige al menos una materia.'}</span>`}</div>`;
}
