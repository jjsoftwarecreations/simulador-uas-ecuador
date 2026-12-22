// Una práctica: la pregunta en pantalla y, al terminar, el resultado.
import { app, avance } from '../estado.js';
import { MATERIAS, PREGUNTA } from '../nucleo/banco.js';
import { esAndroid } from '../nucleo/almacen.js';
import { MODOS } from '../nucleo/progreso.js';
import { APRUEBA } from '../nucleo/simulacro.js';
import { cuantos, html, porcentaje, reloj } from '../nucleo/util.js';
import {
  boton,
  dominio,
  esDominada,
  estrella,
  etiquetaOrigen,
  explicacion,
  inactivo,
  nombreMateria,
  opciones,
} from './piezas.js';

const LETRAS = 'ABCD';

export const esExamen = () => app.ronda.modo === 'exam';
export const restante = () => app.ronda.dura - (Date.now() - app.ronda.inicio) / 1000;

const respondida = (id) => app.ronda.respuestas[id] !== undefined;
const acertada = (id) => app.ronda.respuestas[id] === PREGUNTA[id].correcta;
export const correctas = () => app.ronda.items.filter((x) => acertada(x.id)).length;
export const respondidas = () => Object.keys(app.ronda.respuestas).length;
export const falladasDeLaRonda = () =>
  app.ronda.items.filter((x) => respondida(x.id) && !acertada(x.id)).map((x) => PREGUNTA[x.id]);

const letra = (p, orden, i) => (p.verdaderoFalso ? 'VF'[i] : LETRAS[orden.indexOf(i)]);

function opcionesDe(p, orden, corregida) {
  const elegida = app.ronda.respuestas[p.id];
  return orden.map((i) => {
    let clase = '';
    if (corregida && i === p.correcta) clase = ' right';
    else if (i === elegida) clase = corregida ? ' wrong' : ' sel';
    return html`<button class="opt${clase}" data-accion="responder" data-valor="${i}"${inactivo(corregida)}><span class="k">${letra(p, orden, i)}</span><span>${p.opciones[i]}</span></button>`;
  });
}

function veredicto(p, orden) {
  const bien = acertada(p.id);
  const texto = bien
    ? `Correcto${esDominada(p.id) ? ' · pregunta dominada' : ''}`
    : `Incorrecto · la respuesta es ${p.verdaderoFalso ? p.opciones[p.correcta] : letra(p, orden, p.correcta)}`;
  return html`<div class="explain" aria-live="polite"><div class="verdict ${bien ? 'ok' : 'bad'}">${texto}</div>${explicacion(p)}</div>`;
}

const dialogo = (etiqueta, texto, botones) =>
  html`<div class="confirm" role="alertdialog" aria-label="${etiqueta}"><p>${texto}</p><div class="row">${botones}</div></div>`;

function confirmarEntrega(faltan) {
  const revisar = Object.values(app.ronda.porRevisar).filter(Boolean).length;
  return dialogo(
    'Confirmar entrega',
    html`<strong>${faltan ? `Tienes ${cuantos(faltan, 'pregunta', 'preguntas')} sin responder.` : 'Respondiste todas las preguntas.'}</strong> ${revisar ? `Hay ${cuantos(revisar, 'pregunta marcada', 'preguntas marcadas')} para revisar. ` : ''}Las preguntas sin responder cuentan como incorrectas.`,
    [boton('primary sm', 'entregar', 'si', 'Entregar ahora'), boton('ghost', 'entregar', 'no', 'Seguir respondiendo')],
  );
}

const confirmarSalida = () =>
  dialogo(
    'Salir del simulacro',
    html`<strong>¿Salir sin entregar?</strong> Este simulacro no se guardará ni contará para tu preparación.`,
    [boton('ghost', 'salir', 'si', 'Salir sin entregar'), boton('primary sm', 'salir', 'no', 'Seguir con el examen')],
  );

const muestra = (clase, texto) => html`<span><i class="${clase}"></i>${texto}</span>`;

export function pregunta() {
  const r = app.ronda;
  const { id, orden } = r.items[r.actual];
  const p = PREGUNTA[id];
  const total = r.items.length;
  const examen = esExamen();
  const corregida = !examen && respondida(id);
  const ultima = r.actual === total - 1;
  return html`<div class="bar"><div class="bar-in">
    <div class="bar-row"><div class="qcount">Pregunta ${r.actual + 1} de ${total}<small>${MODOS[r.modo]}</small></div>
      <div class="bar-r">${examen ? html`<div class="clock" id="reloj"><small>TIEMPO</small><span>${reloj(restante())}</span></div>` : html`<div class="clock"><small>ACIERTOS</small><span>${correctas()}/${respondidas()}</span></div>`}
      ${boton('bar-x', 'salir', '', 'Salir')}</div></div>
    <div class="track"><i style="width:${(respondidas() / total) * 100}%"></i></div></div></div>
  <main class="wrap quiz">
    ${r.saliendo ? confirmarSalida() : ''}
    <article class="qcard"><div class="qtag"><span class="eyebrow">${nombreMateria(p)}</span><span class="tags">${etiquetaOrigen(p)}${r.porRevisar[id] ? html`<span class="pill flag">Por revisar</span>` : ''}${estrella(id)}</span></div>
      <p class="qtext">${p.pregunta}</p><div class="opts">${opcionesDe(p, orden, corregida)}</div>${corregida ? veredicto(p, orden) : ''}</article>
    <div class="ctrl"><div class="grp">${boton('ghost', 'irA', r.actual - 1, '← Anterior', inactivo(r.actual === 0))}
        ${examen ? html`<button class="ghost flagbtn" data-accion="revisar" data-valor="" aria-pressed="${Boolean(r.porRevisar[id])}">${r.porRevisar[id] ? 'Por revisar' : 'Revisar luego'}</button>` : ''}</div>
      <div class="grp">${ultima ? '' : boton(corregida ? 'primary sm' : 'ghost', 'irA', r.actual + 1, 'Siguiente →')}
        ${boton(ultima && (corregida || examen) ? 'primary sm' : 'ghost', 'terminar', '', examen ? 'Entregar examen' : ultima ? 'Ver resultado' : 'Terminar')}</div></div>
    ${r.confirmando ? confirmarEntrega(total - respondidas()) : ''}
    <div class="grid">${r.items.map((x, i) => {
      const estado = !respondida(x.id) ? '' : examen ? 'ans' : acertada(x.id) ? 'okq' : 'badq';
      return html`<button class="${estado}${i === r.actual ? ' cur' : ''}${r.porRevisar[x.id] ? ' flg' : ''}" data-accion="irA" data-valor="${i}" aria-label="Ir a la pregunta ${i + 1}">${i + 1}</button>`;
    })}</div>
    <div class="glegend">${examen ? [muestra('ans', 'Respondida'), muestra('', 'Sin responder'), muestra('flg', 'Por revisar')] : [muestra('okq', 'Correcta'), muestra('badq', 'Incorrecta'), muestra('', 'Pendiente')]}</div>
    ${esAndroid ? '' : html`<p class="kbd">Teclado: 1–4 o A–D responde · ← → navega · Enter sigue${examen ? ' · M marca para revisar' : ''}</p>`}
  </main>`;
}

const FILTROS = {
  todas: () => true,
  incorrectas: (id) => respondida(id) && !acertada(id),
  'sin-responder': (id) => !respondida(id),
};

function mensaje(nota, { todo }, ganadas) {
  const r = app.ronda;
  if (!esExamen()) {
    const total = `Tu dominio total es ${dominio(todo)} %.`;
    return ganadas > 0
      ? `Sumaste ${cuantos(ganadas, 'pregunta dominada', 'preguntas dominadas')}. ${total}`
      : `Las preguntas se dominan con dos aciertos seguidos: las de hoy vuelven mañana. ${total}`;
  }
  const corto = r.items.length < 20 ? ' Los simulacros de menos de 20 preguntas no cuentan para tu preparación.' : '';
  if (nota >= 90) return `Con este margen estás en condiciones de rendir el examen real.${corto}`;
  if (nota >= APRUEBA * 100)
    return `Aprobaste, pero con poco margen. Apunta a 85 % o más antes del examen real.${corto}`;
  const faltan = Math.ceil(r.items.length * APRUEBA) - correctas();
  return `Te ${faltan === 1 ? 'faltó' : 'faltaron'} ${cuantos(faltan, 'correcta', 'correctas')}. Repasa las materias en rojo y practica tus falladas.${corto}`;
}

function porMateria() {
  const suma = {};
  for (const { id } of app.ronda.items) {
    if (!esExamen() && !respondida(id)) continue;
    const s = (suma[PREGUNTA[id].materia] ??= { n: 0, bien: 0 });
    s.n++;
    if (acertada(id)) s.bien++;
  }
  return Object.entries(suma);
}

function revision({ id, orden }, i) {
  const p = PREGUNTA[id];
  const elegida = app.ronda.respuestas[id];
  const [texto, clase] = !respondida(id)
    ? ['Sin responder', 'flag']
    : acertada(id)
      ? ['Correcta', 'ok']
      : ['Incorrecta', 'bad'];
  return html`<article class="ritem"><div class="qtag"><span class="eyebrow">${i + 1} · ${nombreMateria(p)}</span><span class="tags"><span class="pill ${clase}">${texto}</span>${estrella(id)}</span></div>
    <p class="rq">${p.pregunta}</p><ul>${orden.map((o) => {
      const mal = o === elegida && o !== p.correcta;
      return html`<li class="${o === p.correcta ? 'right' : mal ? 'wrong' : ''}">${p.verdaderoFalso ? '' : `${letra(p, orden, o)}) `}${p.opciones[o]}${mal ? ' · tu respuesta' : ''}</li>`;
    })}</ul><div class="explain">${explicacion(p)}</div></article>`;
}

export function resultado() {
  const r = app.ronda;
  const examen = esExamen();
  const e = avance();
  const bien = correctas();
  const base = examen ? r.items.length : respondidas();
  const nota = porcentaje(bien, base);
  const aprobado = bien >= base * APRUEBA;
  const ganadas = e.todo.dominadas - r.dominadasAntes;
  const usado = reloj((r.fin - r.inicio) / 1000);
  const malas = falladasDeLaRonda().length;
  const visibles = r.items.map((x, i) => [x, i]).filter(([x]) => FILTROS[app.filtroRevision](x.id));
  return html`<section class="score"><div class="big">${nota}<span>%</span></div><div>
      ${examen ? html`<span class="stamp ${aprobado ? 'ok' : 'bad'}">${aprobado ? 'APROBADO' : 'NO APROBADO'}</span>` : html`<span class="stamp neu">${MODOS[r.modo]}</span>`}
      <div class="facts">${
        examen
          ? html`<span>Correctas <b>${bien}/${base}</b></span><span>Mínimo <b>${Math.ceil(base * APRUEBA)}</b></span><span>Tiempo <b>${usado}</b> de ${reloj(r.dura)}</span>`
          : html`<span>Aciertos <b>${bien}/${base}</b></span><span>Dominadas <b>${ganadas >= 0 ? '+' : ''}${ganadas}</b></span><span>Tiempo <b>${usado}</b></span>`
      }</div>
      <p>${mensaje(nota, e, ganadas)}</p></div></section>
  <div class="start-row">${malas ? boton('primary', 'repetirFalladas', '', `Repasar las ${malas} falladas`) : ''}${boton('ghost', 'otraRonda', '', 'Otra ronda igual')}${boton('ghost', 'ir', 'inicio', 'Volver al inicio')}</div>
  <section class="sec"><h2>Por materia</h2><p class="note">La línea marca el 75 % que exige la DGAC.</p><div class="mats">${porMateria().map(
    ([m, { n, bien: b }]) => {
      const x = porcentaje(b, n);
      return html`<div class="mat"><span>${MATERIAS[m].nombre} <span class="mono note">${b}/${n}</span></span><span class="pct">${x} %</span><div class="meter"><i class="${x < APRUEBA * 100 ? 'low' : ''}" style="width:${x}%"></i></div></div>`;
    },
  )}</div></section>
  <section class="sec"><h2>Revisión</h2>${opciones(
    'filtrar',
    [
      ['todas', `Todas (${r.items.length})`],
      ['incorrectas', `Incorrectas (${malas})`],
      ['sin-responder', `Sin responder (${r.items.length - respondidas()})`],
    ],
    app.filtroRevision,
  )}
    <div class="rev">${visibles.length ? visibles.map(([x, i]) => revision(x, i)) : html`<p class="empty">No hay preguntas en este filtro.</p>`}</div></section>`;
}
