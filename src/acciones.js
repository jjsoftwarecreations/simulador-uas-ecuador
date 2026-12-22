// Lo que puede hacer la persona. Cada acción cambia el estado y después se redibuja la pantalla;
// las que devuelven false ya actualizaron lo suyo y no hace falta.
import { TODAS, app, avance, guardar } from './estado.js';
import { copiar, compartir } from './nucleo/almacen.js';
import { PREGUNTA } from './nucleo/banco.js';
import { aRespaldo, combinar, deRespaldo, vacio } from './nucleo/progreso.js';
import { elegirRepaso, registrar } from './nucleo/repaso.js';
import { armarSimulacro } from './nucleo/simulacro.js';
import { barajar, porcentaje } from './nucleo/util.js';
import { masDificiles } from './pantallas/avance.js';
import { armarMazo } from './pantallas/estudiar.js';
import { estrella } from './pantallas/piezas.js';
import { CANTIDAD, candidatas } from './pantallas/practicar.js';
import { correctas, esExamen, falladasDeLaRonda, respondidas } from './pantallas/ronda.js';

let ocultar;

export function avisar(texto) {
  const aviso = document.getElementById('aviso');
  aviso.textContent = texto;
  aviso.hidden = false;
  clearTimeout(ocultar);
  ocultar = setTimeout(() => (aviso.hidden = true), 3800);
}

function empezar(modo, preguntas, pedido) {
  if (!preguntas.length) return avisar('No hay preguntas para esa selección.');
  app.ronda = {
    modo,
    pedido,
    items: preguntas.map((p) => ({
      id: p.id,
      orden: p.verdaderoFalso ? [0, 1] : barajar(p.opciones.map((_, i) => i)),
    })),
    respuestas: {},
    porRevisar: {},
    actual: 0,
    inicio: Date.now(),
    dura: modo === 'exam' ? preguntas.length * app.progreso.set.spq : 0,
    fin: 0,
    confirmando: false,
    saliendo: false,
    dominadasAntes: avance().todo.dominadas,
  };
  app.filtroRevision = 'todas';
  app.pantalla = 'pregunta';
}

function practicar(pedido) {
  const lista = candidatas(pedido);
  const elegidas =
    pedido.modo === 'smart'
      ? elegirRepaso(app.progreso, lista, pedido.n)
      : pedido.modo === 'exam'
        ? armarSimulacro(lista, pedido.n)
        : barajar(lista).slice(0, pedido.n);
  empezar(pedido.modo, elegidas, pedido);
}

const conTodo = (modo, n, origen = 'todas') => practicar({ modo, n: Number(n), materias: TODAS, origen });

/** Cierra la práctica. El simulacro se califica recién aquí; en los demás modos, al responder. */
export function cerrarRonda() {
  const r = app.ronda;
  r.fin = Date.now();
  r.confirmando = r.saliendo = false;
  const examen = esExamen();
  if (examen)
    for (const [id, i] of Object.entries(r.respuestas)) registrar(app.progreso, id, i === PREGUNTA[id].correcta);
  const n = examen ? r.items.length : respondidas();
  if (n) {
    const fecha = new Date();
    const cuando = fecha
      .toLocaleString('es-EC', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
      .replace(',', '');
    const c = correctas();
    app.progreso.hist = [
      { d: cuando, ts: fecha.getTime(), m: r.modo, n, c, p: porcentaje(c, n), a: respondidas() },
      ...app.progreso.hist,
    ].slice(0, 80);
  }
  guardar();
  app.pantalla = 'resultado';
}

function ir(pantalla) {
  app.pantalla = pantalla;
  app.ronda = null;
  app.confirmaBorrar = false;
}

function ajustar(campo, valor) {
  app.progreso.set[campo] = valor;
  guardar();
}

function mazo(soloPendientes) {
  Object.assign(app.tarjetas, { mazo: armarMazo(soloPendientes), i: 0, vuelta: false, soloPendientes });
}

function ponerFecha(fecha) {
  app.progreso.date = /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha : '';
  guardar();
}

export const ACCIONES = {
  ir,
  estudiar(seccion) {
    ir('estudiar');
    app.seccion = seccion;
  },

  // Empezar una práctica
  repaso: (n) => conTodo('smart', n),
  general: (n) => conTodo('smart', n, 'general'),
  simulacro: (n) => conTodo('exam', n),
  falladas: (n) => conTodo('wrong', n),
  materia: (i) => practicar({ modo: 'smart', n: 15, materias: [Number(i)], origen: 'todas' }),
  comenzar: () => practicar({ ...app.practica }),
  dificiles: () =>
    empezar('free', barajar(masDificiles().map((x) => x.pregunta)), {
      modo: 'free',
      n: 8,
      materias: TODAS,
      origen: 'todas',
    }),
  repetirFalladas: () => empezar('wrong', barajar(falladasDeLaRonda()), { ...app.ronda.pedido, modo: 'wrong' }),
  otraRonda: () => practicar(app.ronda.pedido),

  // Elegir cómo practicar
  modo: (modo) => Object.assign(app.practica, { modo, n: CANTIDAD[modo] }),
  cantidad: (n) => (app.practica.n = Number(n)),
  segundos: (s) => ajustar('spq', Number(s)),
  origen: (origen) => (app.practica.origen = origen),
  materias: (cuales) => (app.practica.materias = cuales === 'todas' ? TODAS : []),
  elegirMateria(valor) {
    const i = Number(valor);
    const { materias } = app.practica;
    app.practica.materias = materias.includes(i) ? materias.filter((m) => m !== i) : [...materias, i];
  },

  // Responder
  responder(valor) {
    const r = app.ronda;
    const { id } = r.items[r.actual];
    const i = Number(valor);
    if (!esExamen()) {
      if (r.respuestas[id] !== undefined) return;
      registrar(app.progreso, id, i === PREGUNTA[id].correcta);
      guardar();
    }
    r.respuestas[id] = i;
  },
  irA(valor) {
    const i = Number(valor);
    if (i >= 0 && i < app.ronda.items.length) Object.assign(app.ronda, { actual: i, confirmando: false });
  },
  revisar() {
    const { items, actual, porRevisar } = app.ronda;
    porRevisar[items[actual].id] = !porRevisar[items[actual].id];
  },
  terminar: () => (esExamen() ? (app.ronda.confirmando = true) : cerrarRonda()),
  entregar: (valor) => (valor === 'si' ? cerrarRonda() : (app.ronda.confirmando = false)),
  salir(valor) {
    if (valor === 'no') app.ronda.saliendo = false;
    else if (valor === 'si') ir('inicio');
    else if (esExamen()) app.ronda.saliendo = true;
    else if (respondidas()) cerrarRonda();
    else ir('inicio');
  },
  filtrar: (filtro) => (app.filtroRevision = filtro),
  marcar(id, boton) {
    const { fav } = app.progreso;
    if (fav[id]) delete fav[id];
    else fav[id] = 1;
    guardar();
    boton.outerHTML = String(estrella(id));
    document.querySelector(`[data-accion="marcar"][data-valor="${id}"]`).focus();
    avisar(fav[id] ? 'Guardada en Marcadas.' : 'Quitada de Marcadas.');
    return false;
  },

  // Tarjetas
  verTarjetas: (como) => (app.tarjetas.enTabla = como === 'tabla'),
  voltear: () => (app.tarjetas.vuelta = !app.tarjetas.vuelta),
  calificar(sabe) {
    const t = app.tarjetas;
    app.progreso.cards[t.mazo[t.i]] = Number(sabe);
    guardar();
    t.i++;
    t.vuelta = false;
  },
  mazo: (cual) => mazo(cual === 'pendientes'),

  // Trámite
  paso(id) {
    app.progreso.checks[id] = !app.progreso.checks[id];
    guardar();
  },
  quitarFecha: () => ponerFecha(''),
  async copiar(texto) {
    await copiar(texto);
    avisar(`Copiado: ${texto}`);
  },

  // Ajustes y respaldo
  tema: (tema) => ajustar('theme', tema),
  letra: (tamano) => ajustar('fs', Number(tamano)),
  meta: (meta) => ajustar('goal', Number(meta)),
  async copiarRespaldo() {
    await copiar(aRespaldo(app.progreso));
    avisar('Respaldo copiado. Pégalo en el otro equipo, en Avance → Respaldo.');
  },
  compartirRespaldo: () => compartir(aRespaldo(app.progreso)),
  restaurar() {
    const otro = deRespaldo(document.getElementById('respaldo').value);
    if (!otro) {
      avisar('Ese texto no es un respaldo válido. Debe empezar con DGAC3.');
      return false;
    }
    app.progreso = combinar(app.progreso, otro);
    guardar();
    avisar('Respaldo combinado con tu progreso.');
  },
  borrar(valor) {
    app.confirmaBorrar = valor === 'preguntar';
    if (valor !== 'si') return;
    app.progreso = { ...vacio(), set: app.progreso.set };
    guardar();
    avisar('Progreso borrado.');
  },
};

/** Campos que cambian: buscador del banco, fecha del examen y casilla de las tarjetas. */
export const CAMBIOS = {
  banco: (campo) => (app.banco[campo.name] = campo.value),
  fecha: (campo) => ponerFecha(campo.value),
  soloPendientes: (campo) => mazo(campo.checked),
};

/** Botón «atrás» de Android: devuelve false cuando ya no hay a dónde volver y la app debe cerrarse. */
export function atras() {
  if (app.pantalla === 'pregunta') {
    if (app.ronda.confirmando) app.ronda.confirmando = false;
    else if (app.ronda.saliendo) app.ronda.saliendo = false;
    else ACCIONES.salir('');
    return true;
  }
  if (app.pantalla === 'inicio') return false;
  ir('inicio');
  return true;
}

/** Botón que corresponde a una tecla, si lo hay. Así el teclado hace lo mismo que el dedo. */
export function deTecla(tecla) {
  const elige = (accion, valor) =>
    document.querySelector(
      `[data-accion="${accion}"]${valor === undefined ? '' : `[data-valor="${valor}"]`}:not(:disabled)`,
    );
  if (app.pantalla === 'pregunta') {
    const { items, actual } = app.ronda;
    const i = ['1a', '2b', '3c', '4d'].findIndex((par) => par.includes(tecla.toLowerCase()));
    if (tecla.length === 1 && i >= 0) return elige('responder', items[actual].orden[i]);
    if (tecla === 'ArrowLeft') return elige('irA', actual - 1);
    if (tecla === 'ArrowRight') return elige('irA', actual + 1);
    if (tecla === 'Enter') return elige('irA', actual + 1) ?? elige('terminar');
    if (tecla.toLowerCase() === 'm') return elige('revisar');
  }
  if (app.pantalla === 'estudiar' && app.seccion === 'cifras') {
    if (tecla === ' ' || tecla === 'Enter') return elige('voltear');
    if (tecla === 'ArrowLeft') return elige('calificar', 0);
    if (tecla === 'ArrowRight') return elige('calificar', 1);
  }
  return null;
}
