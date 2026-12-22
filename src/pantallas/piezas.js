// Piezas que se repiten en varias pantallas.
import { app } from '../estado.js';
import { MATERIAS } from '../nucleo/banco.js';
import { DOMINADA, caja } from '../nucleo/repaso.js';
import { html, porcentaje } from '../nucleo/util.js';

/** Un botón que ejecuta una acción de acciones.js. */
export const boton = (clase, accion, valor, texto, extra = '') =>
  html`<button class="${clase}" data-accion="${accion}" data-valor="${valor}"${extra}>${texto}</button>`;

export const inactivo = (si) => (si ? html` disabled` : '');

/** Fila de opciones de las que se elige una. */
export const opciones = (accion, lista, elegida, clase = 'seg') =>
  html`<div class="${clase}">${lista.map(
    ([valor, texto]) =>
      html`<button data-accion="${accion}" data-valor="${valor}" aria-pressed="${valor === elegida}">${texto}</button>`,
  )}</div>`;

const LOGO = html`<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="8" cy="8" r="5"/><circle cx="24" cy="8" r="5"/><circle cx="8" cy="24" r="5"/><circle cx="24" cy="24" r="5"/><path d="M11.5 11.5l9 9M20.5 11.5l-9 9"/></g><rect x="13" y="13" width="6" height="6" rx="1.5" fill="currentColor"/></svg>`;

const PESTANAS = [
  ['inicio', 'Inicio'],
  ['practicar', 'Practicar'],
  ['estudiar', 'Estudiar'],
  ['avance', 'Avance'],
  ['tramite', 'Trámite'],
];

export const cabecera = () => html`<header class="top"><div class="top-in">
  <div class="brand">${LOGO}<span><b>Simulador UAS</b><small>Piloto a distancia · Ecuador</small></span></div>
  <nav class="tabs" aria-label="Secciones">${PESTANAS.map(
    ([id, texto]) =>
      html`<button data-accion="ir" data-valor="${id}"${app.pantalla === id ? html` aria-current="page"` : ''}>${texto}</button>`,
  )}</nav>
</div></header>`;

const ESTRELLA = html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`;

export function estrella(id) {
  const marcada = Boolean(app.progreso.fav[id]);
  return html`<button class="star" data-accion="marcar" data-valor="${id}" aria-pressed="${marcada}" aria-label="${marcada ? 'Quitar de marcadas' : 'Marcar para repasar'}">${ESTRELLA}${marcada ? 'Marcada' : 'Marcar'}</button>`;
}

const ESTADOS = [
  ['Nueva', 'none'],
  ['Fallada', 'bad'],
  ['En progreso', 'mid'],
];

export function estadoDe(id) {
  const [texto, clase] = ESTADOS[caja(app.progreso, id)] ?? ['Dominada', 'ok'];
  return html`<span class="pill ${clase}">${texto}</span>`;
}

export const etiquetaOrigen = (pregunta) =>
  pregunta.fueraDeNorma ? html`<span class="pill gen">Fuera de la RDAC</span>` : '';

export const explicacion = (p) => html`<div class="box why"><span class="lbl">Por qué</span>${p.explicacion}</div>
  ${p.importa ? html`<div class="box imp"><span class="lbl">Por qué importa saberlo</span>${p.importa}</div>` : ''}
  <div class="src">Fuente: ${p.fuente}</div>`;

export const nombreMateria = (p) => MATERIAS[p.materia].nombre;

/** Barra con lo dominado y lo ya visto de una materia. */
export const barraMateria = (r) =>
  html`<div class="sbar" role="img" aria-label="${r.dominadas} dominadas, ${r.vistas - r.dominadas} vistas y ${r.total - r.vistas} nuevas de ${r.total}"><i class="d" style="width:${(r.dominadas / r.total) * 100}%"></i><i class="m" style="width:${((r.vistas - r.dominadas) / r.total) * 100}%"></i></div>`;

export const dominio = (r) => porcentaje(r.dominadas, r.total);
export const esDominada = (id) => caja(app.progreso, id) >= DOMINADA;

export const AVISO = html`<p class="note">Proyecto independiente de JJ Software Creations: no pertenece a la DGAC ni la representa. Las preguntas son propias, escritas a partir de la norma publicada; no son las del examen oficial.</p>`;
