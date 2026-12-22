// El banco de estudio: preguntas, temario, cifras, trampas y tablas.
import derecho from '../datos/preguntas/01-derecho-aeronautico.json';
import operaciones from '../datos/preguntas/02-operaciones-de-vuelo.json';
import uas from '../datos/preguntas/03-conocimiento-general-de-los-uas.json';
import vuelo from '../datos/preguntas/04-principios-de-vuelo.json';
import meteorologia from '../datos/preguntas/05-meteorologia-aeronautica-basica.json';
import navegacion from '../datos/preguntas/06-navegacion-aerea.json';
import transito from '../datos/preguntas/07-servicios-de-transito-aereo.json';
import radio from '../datos/preguntas/08-radiotelefonia-aeronautica.json';
import factores from '../datos/preguntas/09-factores-humanos.json';
import sms from '../datos/preguntas/10-conocimientos-generales-de-sms.json';

export { default as MATERIAS } from '../datos/materias.json';
export { default as CIFRAS } from '../datos/cifras.json';
export { default as TRAMPAS } from '../datos/trampas.json';
export { default as TABLAS } from '../datos/tablas.json';

/** Todas las preguntas; `materia` es la posición en MATERIAS. */
export const PREGUNTAS = [
  derecho,
  operaciones,
  uas,
  vuelo,
  meteorologia,
  navegacion,
  transito,
  radio,
  factores,
  sms,
].flatMap((lista, materia) => lista.map((pregunta) => ({ ...pregunta, materia })));

export const PREGUNTA = Object.fromEntries(PREGUNTAS.map((p) => [p.id, p]));

export const ORIGENES = [
  ['todas', 'Todas'],
  ['norma', 'Normativa'],
  ['general', 'Conocimiento general'],
];

export const deMaterias = (materias, origen = 'todas') =>
  PREGUNTAS.filter(
    (p) => materias.includes(p.materia) && (origen === 'todas' || (origen === 'general') === Boolean(p.fueraDeNorma)),
  );
