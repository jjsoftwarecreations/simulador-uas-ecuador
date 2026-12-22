import { app, avance } from '../estado.js';
import { CIFRAS, MATERIAS, ORIGENES, PREGUNTAS, TABLAS, TRAMPAS } from '../nucleo/banco.js';
import { DOMINADA, caja } from '../nucleo/repaso.js';
import { barajar, crudo, cuantos, html, sinTildes } from '../nucleo/util.js';
import {
  boton,
  dominio,
  estadoDe,
  estrella,
  etiquetaOrigen,
  explicacion,
  inactivo,
  nombreMateria,
  opciones,
} from './piezas.js';

export const SECCIONES = [
  ['cifras', 'Cifras clave'],
  ['temario', 'Temario'],
  ['tablas', 'Tablas'],
  ['trampas', 'Trampas'],
  ['banco', 'Banco'],
];

const seSabe = (i) => Boolean(app.progreso.cards[i]);

export const armarMazo = (soloPendientes) =>
  barajar(CIFRAS.map((_, i) => i).filter((i) => !soloPendientes || !seSabe(i)));

function cifras() {
  const t = app.tarjetas;
  const sabidas = CIFRAS.filter((_, i) => seSabe(i)).length;
  const faltan = CIFRAS.length - sabidas;
  const encabezado = html`<div class="sec-h"><p class="note">Las cifras que más se preguntan, de la norma y de conocimiento general. Sabes <b>${sabidas} de ${CIFRAS.length}</b>.</p>
    ${opciones(
      'verTarjetas',
      [
        ['tarjetas', 'Tarjetas'],
        ['tabla', 'Tabla'],
      ],
      t.enTabla ? 'tabla' : 'tarjetas',
      'seg sm',
    )}</div>`;
  if (t.enTabla)
    return html`${encabezado}<div class="tbl card tight"><table class="cif"><tbody>${CIFRAS.map(
      (c, i) =>
        html`<tr><td>${c.dato}</td><td>${c.valor}${seSabe(i) ? html` <span class="pill ok">La sé</span>` : ''}</td></tr>`,
    )}</tbody></table></div>`;
  t.mazo ??= armarMazo(t.soloPendientes);
  if (t.i >= t.mazo.length)
    return html`${encabezado}<div class="card done-card"><h3>${t.mazo.length ? 'Terminaste la ronda' : 'No quedan tarjetas pendientes'}</h3><p>Sabes ${sabidas} de ${CIFRAS.length} cifras clave.</p>
      <div class="row center">${faltan ? boton('primary sm', 'mazo', 'pendientes', `Repasar las ${faltan} que no sé`) : ''}${boton('ghost', 'mazo', 'todas', 'Empezar de nuevo con todas')}</div></div>`;
  const { dato, valor } = CIFRAS[t.mazo[t.i]];
  return html`${encabezado}
    <div class="flash"><div class="flash-card${t.vuelta ? ' flip' : ''}" data-accion="voltear" data-valor="" role="button" tabindex="0" aria-label="${t.vuelta ? `Respuesta: ${valor}` : `Tarjeta: ${dato}. Toca para ver el dato`}">
      <span class="face front" aria-hidden="${t.vuelta}"><span class="eyebrow">Tarjeta ${t.i + 1} de ${t.mazo.length}</span><span class="fq">${dato}</span><span class="hint">Toca para ver el dato</span></span>
      <span class="face back" aria-hidden="${!t.vuelta}"><span class="eyebrow">${dato}</span><span class="fa">${valor}</span></span>
    </div></div>
    <div class="row center">${boton('ghost', 'calificar', 0, 'No la sabía', inactivo(!t.vuelta))}${boton('primary sm', 'calificar', 1, 'La sabía', inactivo(!t.vuelta))}</div>
    <div class="sec-h"><label class="toggle"><input type="checkbox" data-cambio="soloPendientes"${t.soloPendientes ? html` checked` : ''}> Solo las que no sé</label><span class="kbd">Espacio voltea · ← no la sabía · → la sabía</span></div>`;
}

function temario() {
  const { porMateria } = avance();
  return html`<p class="note">Resumen de las 10 materias oficiales (RDAC 101.615). Meteorología, principios de vuelo, navegación, radio, factores humanos y seguridad operacional no vienen en la RDAC, pero sí en el examen.</p>
    ${MATERIAS.map((m, i) => {
      const r = porMateria[i];
      return html`<details class="tm"><summary><h3>${m.nombre}</h3><span class="eyebrow">${m.resumen} · ${dominio(r)} % dominado</span></summary>
        <div class="tm-body"><ul>${m.puntos.map((punto) => html`<li>${crudo(punto)}</li>`)}</ul>
        <div class="row">${boton('primary sm', 'materia', i, 'Practicar esta materia')}<span class="note">${r.total} preguntas · ${r.dominadas} dominadas</span></div></div></details>`;
    })}`;
}

const alfabeto = (t) =>
  html`<div class="abc">${t.filas.map(([letra, palabra]) => html`<div><b>${letra}</b><span>${palabra}</span></div>`)}</div>`;

function tabla(t) {
  const matriz = t.tipo === 'matriz';
  return html`<div class="tbl"><table class="tb${matriz ? ' mx' : ''}"><thead><tr>${t.columnas.map((c) => html`<th>${c}</th>`)}</tr></thead><tbody>${t.filas.map(
    (fila) => html`<tr>${fila.map((celda, j) => html`<td class="${matriz && j ? celda : ''}">${celda}</td>`)}</tr>`,
  )}</tbody></table></div>`;
}

const tablas =
  () => html`<p class="note">Consulta rápida: códigos METAR, nubes, atmósfera estándar, espacio aéreo, conversiones, matriz de riesgos, sanciones y fraseología.</p>
  ${TABLAS.map(
    (
      t,
    ) => html`<details class="tm"><summary><h3>${t.titulo}</h3><span class="eyebrow">${t.tipo === 'alfabeto' ? '26 letras' : cuantos(t.filas.length, 'fila', 'filas')}</span></summary>
      <div class="tm-body">${t.tipo === 'alfabeto' ? alfabeto(t) : tabla(t)}${t.nota ? html`<p class="note">${t.nota}</p>` : ''}</div></details>`,
  )}`;

const trampas =
  () => html`<p class="note">Puntos donde la norma es ambigua, donde la intuición falla o donde una opción desactualizada puede confundirte.</p>
  ${TRAMPAS.map((t) => html`<article class="trap"><h3>${t.titulo}</h3><p>${t.texto}</p></article>`)}`;

const ESTADOS = [
  ['todas', 'Todas', () => true],
  ['nuevas', 'Nuevas', (p) => caja(app.progreso, p.id) === 0],
  ['falladas', 'Falladas', (p) => caja(app.progreso, p.id) === 1],
  ['progreso', 'En progreso', (p) => caja(app.progreso, p.id) === 2],
  ['dominadas', 'Dominadas', (p) => caja(app.progreso, p.id) >= DOMINADA],
  ['marcadas', 'Marcadas', (p) => app.progreso.fav[p.id]],
];

function buscar() {
  const { texto, materia, estado, origen } = app.banco;
  const busca = sinTildes(texto.trim());
  const enEstado = ESTADOS.find(([id]) => id === estado)[2];
  return PREGUNTAS.filter(
    (p) =>
      (materia === 'todas' || p.materia === Number(materia)) &&
      (origen === 'todas' || (origen === 'general') === Boolean(p.fueraDeNorma)) &&
      enEstado(p) &&
      (!busca || sinTildes(`${p.pregunta} ${p.opciones[p.correcta]} ${p.explicacion} ${p.fuente}`).includes(busca)),
  );
}

const MAX_VISIBLES = 60;

export function resultadosBanco() {
  const lista = buscar();
  if (!lista.length) return html`<p class="empty">Nada coincide con tu búsqueda.</p>`;
  return html`<p class="note" aria-live="polite">${cuantos(lista.length, 'pregunta', 'preguntas')}${lista.length > MAX_VISIBLES ? ` · se muestran ${MAX_VISIBLES}; afina la búsqueda o el filtro` : ''}</p>
    ${lista.slice(0, MAX_VISIBLES).map(
      (
        p,
      ) => html`<article class="ritem"><div class="qtag"><span class="eyebrow">${nombreMateria(p)}</span><span class="tags">${etiquetaOrigen(p)}${estadoDe(p.id)}${estrella(p.id)}</span></div>
        <p class="rq">${p.pregunta}</p><p class="ans">✓ ${p.opciones[p.correcta]}</p>
        <details class="why"><summary>Por qué</summary><div class="explain">${explicacion(p)}</div></details></article>`,
    )}`;
}

function banco() {
  const lista = (nombre, texto, items) =>
    html`<div class="field"><label for="banco-${nombre}">${texto}</label><select id="banco-${nombre}" data-cambio="banco" name="${nombre}">${items.map(
      ([valor, etiqueta]) =>
        html`<option value="${valor}"${String(valor) === app.banco[nombre] ? html` selected` : ''}>${etiqueta}</option>`,
    )}</select></div>`;
  return html`<p class="note">Todas las preguntas con su respuesta y explicación. Úsalo para leer por tema o buscar una palabra.</p>
    <div class="filters"><div class="field"><label for="banco-texto">Buscar</label><input type="search" id="banco-texto" data-cambio="banco" name="texto" value="${app.banco.texto}" placeholder="Ej.: niebla, NOTAM, 24 horas"></div>
      ${lista('materia', 'Materia', [['todas', 'Todas'], ...MATERIAS.map((m, i) => [i, m.nombre])])}
      ${lista('estado', 'Estado', ESTADOS)}
      ${lista('origen', 'Origen', ORIGENES)}</div>
    <div class="blist" id="banco-lista">${resultadosBanco()}</div>`;
}

const CUERPO = { cifras, temario, tablas, trampas, banco };

export const estudiar =
  () => html`<section class="sec"><h1>Estudiar</h1>${opciones('estudiar', SECCIONES, app.seccion)}</section>
  <section class="sec">${CUERPO[app.seccion]()}</section>`;
