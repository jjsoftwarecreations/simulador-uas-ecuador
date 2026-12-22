// Lo que está pasando ahora en la app. Las pantallas lo leen; solo las acciones lo cambian.
import { MATERIAS, PREGUNTAS } from './nucleo/banco.js';
import { escribir, leer } from './nucleo/almacen.js';
import { sanear } from './nucleo/progreso.js';
import { estadistica } from './nucleo/repaso.js';

export const TODAS = MATERIAS.map((_, i) => i);

export const app = {
  progreso: sanear(leer()),
  seGuarda: true,
  pantalla: 'inicio',
  seccion: 'cifras',
  practica: { modo: 'smart', n: 20, materias: TODAS, origen: 'todas' },
  /** Práctica en curso o recién terminada; ver `empezar` en acciones.js. */
  ronda: null,
  filtroRevision: 'todas',
  tarjetas: { mazo: null, i: 0, vuelta: false, soloPendientes: false, enTabla: false },
  banco: { texto: '', materia: 'todas', estado: 'todas', origen: 'todas' },
};

export const guardar = () => {
  app.seGuarda = escribir(app.progreso);
};
guardar();

export const avance = () => estadistica(app.progreso, PREGUNTAS, MATERIAS.length);
