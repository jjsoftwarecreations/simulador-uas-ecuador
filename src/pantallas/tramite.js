import { app } from '../estado.js';
import { dia, diasEntre, fechaLarga, html } from '../nucleo/util.js';
import { AVISO, boton } from './piezas.js';

const VERIFICADO = '17 de diciembre de 2026';
const REQUISITOS = 'https://www.aviacioncivil.gob.ec/requisitos-para-obtener-la-autorizacion-de-piloto-a-distancia/';

const PASOS = [
  [
    'p1',
    'Ten listo el certificado del curso',
    'En PDF. La escuela reporta tu aprobación a la DGAC en un máximo de 2 días hábiles después del curso.',
  ],
  [
    'p2',
    'Crea tu cuenta en SIPA',
    html`Sistema Informático del Personal Aeronáutico: <a href="https://www.sipa.aviacioncivil.gob.ec/" target="_blank" rel="noopener">sipa.aviacioncivil.gob.ec</a>`,
  ],
  [
    'p3',
    'Solicita la Autorización de Piloto a Distancia',
    'Dentro de SIPA: ingresa tus datos y sube el certificado del curso y tu cédula.',
  ],
  [
    'p4',
    'Agenda el examen por teléfono',
    '(02) 294 7400, extensión 4906, 5050 o 5053. Llama cuando tu solicitud ya aparezca en SIPA.',
  ],
  [
    'p5',
    'Rinde el examen y recibe la autorización',
    'Con 75 % o más, la DGAC te envía la autorización en PDF al correo registrado en SIPA. Vigencia: 24 meses.',
  ],
];

const LLEVAR = [
  ['l1', 'Cédula de identidad original'],
  ['l2', 'Certificado del curso, impreso y en el teléfono'],
  ['l3', 'Usuario y clave de SIPA, y el correo que registraste'],
  ['l4', 'Comprobante de pago, si al agendar te indican una tasa'],
  ['l5', 'Esfero. Nada de apuntes: copiar significa un año sin poder rendir'],
];

const PREGUNTAR = [
  '¿El examen es presencial en Quito, o puede rendirse en Guayaquil o en línea?',
  '¿Tiene costo la autorización o el examen? ¿Cómo y dónde se paga?',
  '¿Cuántas preguntas tiene y cuánto dura?',
  '¿Debo llevar algún documento además de la cédula y el certificado?',
];

const CONTACTO = [
  ['Dirección', 'Buenos Aires Oe1-53 y Av. 10 de Agosto, Quito (código postal 170402)'],
  ['Teléfono', '(02) 294 7400', 'ext. 4906 / 5050 / 5053'],
  ['Licencias', 'licencias.ecuador@aviacioncivil.gob.ec'],
  ['Drones (UAS)', 'uas@aviacioncivil.gob.ec'],
  ['Autorizaciones especiales', 'recepciondocumentos@aviacioncivil.gob.ec'],
];

const paso = ([id, titulo, detalle]) =>
  html`<li><button class="chk" data-accion="paso" data-valor="${id}" aria-pressed="${Boolean(app.progreso.checks[id])}"><span class="bx" aria-hidden="true">✓</span><span class="tx"><b>${titulo}</b>${detalle ? html`<span>${detalle}</span>` : ''}</span></button></li>`;

function cuanto() {
  const { date } = app.progreso;
  if (!date)
    return html`<p class="note">Registra la fecha cuando la agendes: el inicio te mostrará la cuenta regresiva y una meta diaria.</p>`;
  const faltan = diasEntre(dia(), date);
  if (faltan < 0) return html`<p class="cdbig">La fecha ya pasó</p>`;
  if (faltan === 0) return html`<p class="cdbig"><b>Hoy</b> es tu examen. Éxitos.</p>`;
  return html`<p class="cdbig">${faltan === 1 ? html`<b>Mañana</b> es tu examen` : html`Faltan <b>${faltan} días</b>`}</p><p class="note">${fechaLarga(date)}</p>`;
}

export const tramite =
  () => html`<section class="sec"><h1>Trámite del examen</h1><p class="note">Qué hacer después del curso para rendir la prueba teórica ante la DGAC. Marca cada paso cuando lo cumplas.</p></section>
  <section class="card"><h2>Fecha del examen</h2><div class="date-row"><div class="field"><label for="fecha">Fecha agendada</label><input type="date" id="fecha" data-cambio="fecha" value="${app.progreso.date}"></div>${app.progreso.date ? boton('linkbtn', 'quitarFecha', '', 'Quitar fecha') : ''}</div>${cuanto()}</section>
  <section class="sec"><div class="sec-h"><h2>Pasos oficiales</h2><span class="note mono">${PASOS.filter(([id]) => app.progreso.checks[id]).length} de ${PASOS.length}</span></div><ul class="checks steps">${PASOS.map(paso)}</ul></section>
  <section class="sec"><h2>Dónde y a quién llamar</h2><div class="kv">${CONTACTO.map(
    ([nombre, valor, extra]) =>
      html`<div class="k">${nombre}</div><div class="v"><span>${valor}${extra ? ` · ${extra}` : ''}</span>${boton('mini', 'copiar', valor, 'Copiar')}</div>`,
  )}<div class="k">Requisitos oficiales</div><div class="v"><a href="${REQUISITOS}" target="_blank" rel="noopener">Página de la DGAC</a></div></div></section>
  <section class="sec"><h2>Qué llevar el día del examen</h2><ul class="checks">${LLEVAR.map(paso)}</ul></section>
  <section class="sec"><h2>Pregunta esto al agendar</h2><p class="note">La DGAC no publica estos datos en línea. Confírmalos en la misma llamada.</p><ul class="plain">${PREGUNTAR.map((x) => html`<li>${x}</li>`)}</ul></section>
  <section class="sec"><h2>Si no apruebas</h2><p>Puedes repetir a los <b>2 días hábiles</b>; si fallas otra vez, a los <b>15 días</b> (RDAC 101.630).</p></section>
  <section class="sec"><h2>Después de aprobar</h2><ul class="plain">
    <li><b>Uso recreativo</b> (categoría abierta, hasta 4 kg): registra el dron si pesa más de 250 g. Es en línea y gratuito en aviacioncivil.gob.ec, sección Aeronaves no tripuladas. Lleva visible el número o código QR: no hacerlo es infracción leve según la Ley Orgánica de Aviación Civil.</li>
    <li><b>Uso profesional o comercial</b> (categoría específica): autorización de piloto, registro, permiso de operación, Certificado de Operación UAS (UOC) y seguro de responsabilidad civil.</li>
    <li><b>Vuelos fuera de las reglas</b> (varios drones, desde un vehículo en movimiento, cerca de aeródromos): autorización especial de vuelo.</li>
    <li><b>Renovación</b> a los 24 meses con un nuevo examen teórico.</li></ul></section>
  <p class="note">Pasos y teléfonos verificados en la página de la DGAC el ${VERIFICADO}. Confírmalos al agendar.</p>
  ${AVISO}`;
