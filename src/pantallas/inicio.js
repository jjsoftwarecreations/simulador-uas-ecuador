import { app, avance } from '../estado.js';
import { MATERIAS } from '../nucleo/banco.js';
import { racha } from '../nucleo/repaso.js';
import { cuantos, dia, diasEntre, fechaLarga, html, porcentaje } from '../nucleo/util.js';
import { AVISO, barraMateria, boton, dominio } from './piezas.js';

const diasParaExamen = () => (app.progreso.date ? diasEntre(dia(), app.progreso.date) : null);

/** Qué conviene hacer ahora, según lo que falta para estar listo. */
function siguientePaso({ porMateria, todo, masFloja, cumple, listos }) {
  const faltan = diasParaExamen();
  const simulacro = ['Simulacro de 40 preguntas', 'simulacro', 40];
  if (!todo.vistas)
    return [
      'Empieza con un repaso inteligente: 20 preguntas de todas las materias, con la explicación al responder.',
      'Empezar repaso inteligente',
      'repaso',
      20,
    ];
  if (todo.falladas >= 8)
    return [
      `Tienes ${todo.falladas} preguntas falladas pendientes. Corrígelas primero: salen de la lista cuando las aciertas.`,
      'Practicar mis falladas',
      'falladas',
      40,
    ];
  if (faltan !== null && faltan >= 0 && faltan <= 3 && listos < 3)
    return [
      `${faltan === 0 ? 'Tu examen es hoy.' : `Tu examen es en ${cuantos(faltan, 'día', 'días')}.`} Haz un simulacro con tiempo y luego corrige lo que falles.`,
      ...simulacro,
    ];
  if (!cumple.banco || !cumple.materias) {
    const r = porMateria[masFloja];
    if (r.vistas && dominio(r) < 50 && todo.vistas > todo.total / 2)
      return [
        `Tu materia más floja es ${MATERIAS[masFloja].nombre} (${dominio(r)} % dominado). Refuérzala con un repaso enfocado.`,
        'Repasar esa materia',
        'materia',
        masFloja,
      ];
    return [
      `Has visto el ${porcentaje(todo.vistas, todo.total)} % del banco y dominas el ${dominio(todo)} %. Cada repaso mezcla preguntas nuevas con las que ya toca volver a ver.`,
      'Repaso inteligente de 20',
      'repaso',
      20,
    ];
  }
  if (!cumple.simulacros)
    return [
      'Ya dominas el banco. Ahora rinde simulacros con tiempo: necesitas tres seguidos con 85 % o más.',
      ...simulacro,
    ];
  return [
    'Cumples los tres criterios. Agenda tu examen y mantén un repaso corto cada día hasta la fecha.',
    'Ver cómo agendar',
    'ir',
    'tramite',
  ];
}

function cuentaRegresiva(todo) {
  const faltan = diasParaExamen();
  const irATramite = (texto) => boton('linkbtn on-panel', 'ir', 'tramite', texto);
  if (faltan === null)
    return html`<p class="cd">¿Ya tienes fecha de examen? ${irATramite('Regístrala en Trámite')} y te calculo una meta diaria.</p>`;
  if (faltan < 0)
    return html`<p class="cd">La fecha registrada (${fechaLarga(app.progreso.date)}) ya pasó. ${irATramite('Actualízala')}.</p>`;
  if (faltan === 0)
    return html`<p class="cd"><b>Hoy es tu examen.</b> Repasa solo las cifras clave y las trampas; nada nuevo.</p>`;
  const pendientes = todo.total - todo.dominadas;
  const porDia = Math.min(250, Math.ceil((pendientes * 2) / faltan));
  return html`<p class="cd"><b>${faltan === 1 ? 'Mañana es tu examen' : `Faltan ${faltan} días`}</b> · ${fechaLarga(app.progreso.date)}<br>${
    pendientes
      ? `Meta: unas ${porDia} preguntas de repaso inteligente al día${faltan >= 3 ? ' y un simulacro cada 2 o 3 días' : ''}.`
      : 'Ya dominas todo el banco: mantén un simulacro diario.'
  }</p>`;
}

function hoy() {
  const { days, set } = app.progreso;
  const n = days[dia()]?.[0] ?? 0;
  const dias = racha(app.progreso);
  const lista = n >= set.goal;
  return html`<section class="card today">
    <div class="today-h"><span class="eyebrow">Hoy</span><span class="flame">Racha <b>${dias}</b> ${dias === 1 ? 'día' : 'días'}</span></div>
    <div class="today-h"><b>${n} <small>de ${set.goal} preguntas</small></b>${lista ? html`<span class="pill ok">Meta cumplida</span>` : html`<span class="note">Te faltan ${set.goal - n}</span>`}</div>
    <div class="pbar" role="img" aria-label="${n} de ${set.goal} preguntas hoy"><i class="${lista ? 'done' : ''}" style="width:${Math.min(100, (n / set.goal) * 100)}%"></i></div>
    <div class="row">${boton('ghost', 'repaso', 10, 'Repaso rápido de 10')}${boton('linkbtn', 'ir', 'avance', 'Ver mi avance')}</div>
  </section>`;
}

const ESTADO = [
  ['En preparación', 'neutral'],
  ['En preparación', 'neutral'],
  ['Casi listo', 'warn'],
  ['Listo para agendar', 'ok'],
];

export function inicio() {
  const e = avance();
  const { todo, porMateria, masFloja, cumple, ultimos } = e;
  const visto = porcentaje(todo.vistas, todo.total);
  const [estado, tono] = todo.vistas ? ESTADO[e.listos] : ['Sin empezar', 'neutral'];
  const [consejo, texto, accion, valor] = siguientePaso(e);
  const criterios = [
    [cumple.banco, 'Dominas el 80 % del banco', `Llevas ${dominio(todo)} % (${todo.dominadas} de ${todo.total})`],
    [
      cumple.materias,
      'Todas las materias con 70 % o más',
      `Más baja: ${MATERIAS[masFloja].nombre} (${dominio(porMateria[masFloja])} %)`,
    ],
    [
      cumple.simulacros,
      'Tus últimos 3 simulacros con 85 % o más',
      ultimos.length
        ? `Últimos: ${ultimos.map((h) => `${h.p} %`).join(' · ')}`
        : 'Aún no rindes simulacros de 20 preguntas o más',
    ],
  ];
  return html`${app.seGuarda ? '' : html`<div class="warnbox">No se puede guardar el progreso en este dispositivo. Puedes practicar, pero se perderá al cerrar.</div>`}
  <section class="ready" aria-label="Tu preparación">
    <div class="ring" style="--p:${dominio(todo)};--v:${visto}"><div><b>${dominio(todo)}<span>%</span></b><small>dominado</small><small class="seen">${visto} % visto</small></div></div>
    <div class="ready-txt">
      <div class="ready-h"><h1>Tu preparación</h1><span class="status ${tono}">${estado}</span></div>
      <ul class="crit">${criterios.map(
        ([ok, titulo, detalle]) =>
          html`<li><span class="ic${ok ? ' on' : ''}" aria-hidden="true">${ok ? '✓' : ''}</span><span>${titulo}<span class="sr">: ${ok ? 'cumplido' : 'pendiente'}</span><small>${detalle}</small></span></li>`,
      )}</ul>
      ${cuentaRegresiva(todo)}
    </div>
  </section>
  ${hoy()}
  <section class="card next"><span class="eyebrow">Tu siguiente paso</span><p>${consejo}</p>
    <div class="row">${boton('primary', accion, valor, texto)}${boton('ghost', 'ir', 'practicar', 'Elegir otra práctica')}</div>
    <p class="quick">Atajos: ${boton('linkbtn', 'simulacro', 40, 'simulacro de 40')} · ${boton('linkbtn', 'general', 20, 'conocimiento general')} · ${boton('linkbtn', 'estudiar', 'cifras', 'cifras clave')} · ${boton('linkbtn', 'estudiar', 'trampas', 'trampas')}</p>
  </section>
  <section class="sec">
    <div class="sec-h"><h2>Dominio por materia</h2><span class="legend"><span><i class="lg d"></i>Dominada</span><span><i class="lg m"></i>Vista</span><span><i class="lg t"></i>Nueva</span></span></div>
    <p class="note">Las 10 materias oficiales de la RDAC 101.615. Una pregunta queda dominada cuando la aciertas dos veces seguidas; si la fallas, vuelve al repaso.</p>
    <div class="mlist">${porMateria.map(
      (r, i) =>
        html`<div class="mrow"><div class="nm">${MATERIAS[i].nombre} <span class="ct">${r.dominadas}/${r.total}${r.falladas ? ` · ${cuantos(r.falladas, 'fallada', 'falladas')}` : ''}</span></div><button class="mini" data-accion="materia" data-valor="${i}" aria-label="Repasar ${MATERIAS[i].nombre}">Repasar</button>${barraMateria(r)}</div>`,
    )}</div>
  </section>
  ${AVISO}`;
}
