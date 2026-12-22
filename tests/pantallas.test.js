// Recorre la app ya armada (dist/index.html) como lo haría una persona.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { JSDOM, VirtualConsole } from 'jsdom';
import { nucleo } from './apoyo.js';

const pagina = readFileSync('dist/index.html', 'utf8');
const { PREGUNTAS, PREGUNTA, aRespaldo, dia, haceDias, registrar, vacio } = await nucleo();
const porTexto = new Map(PREGUNTAS.map((p) => [p.pregunta, p]));

/** Abre la app. `puente` hace de teléfono Android; `guardado`, de avance anterior. */
function abrir(t, { puente, guardado } = {}) {
  const errores = [];
  const consola = new VirtualConsole().on('jsdomError', (e) => errores.push(e.message));
  const { window } = new JSDOM(pagina, {
    url: 'https://ejemplo.test/',
    runScripts: 'dangerously',
    virtualConsole: consola,
    beforeParse(w) {
      w.scrollTo = () => {};
      w.Element.prototype.scrollIntoView = () => {};
      w.TextEncoder = TextEncoder;
      w.TextDecoder = TextDecoder;
      if (puente) w.AndroidBridge = puente;
      if (guardado) w.localStorage.setItem('simulador-uas', JSON.stringify(guardado));
    },
  });
  t.after(() => {
    window.close();
    assert.deepEqual(errores, []);
  });
  const d = window.document;
  const listo = () => new Promise((r) => setTimeout(r, 0));
  return {
    window,
    d,
    texto: () => d.getElementById('app').textContent,
    guardado: () => JSON.parse(window.localStorage.getItem('simulador-uas')),
    async toca(texto) {
      const boton = [...d.querySelectorAll('[data-accion]')].find((b) => b.textContent.trim().startsWith(texto));
      assert.ok(boton, `no está el botón «${texto}»`);
      assert.ok(!boton.disabled, `«${texto}» está apagado`);
      boton.click();
      await listo();
    },
    async tecla(key) {
      (d.activeElement ?? d.body).dispatchEvent(
        new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
      );
      await listo();
    },
    async escribe(selector, valor) {
      const campo = d.querySelector(selector);
      campo.value = valor;
      campo.dispatchEvent(new window.Event('input', { bubbles: true }));
      await listo();
    },
    actual: () => porTexto.get(d.querySelector('.qtext').textContent),
    async responde(bien) {
      const { correcta } = this.actual();
      [...d.querySelectorAll('.opt')].find((b) => (Number(b.dataset.valor) === correcta) === bien).click();
      await listo();
    },
  };
}

test('un repaso enseña la explicación al responder y guarda el avance', async (t) => {
  const app = abrir(t);
  assert.match(app.texto(), /Sin empezar/);
  await app.toca('Empezar repaso inteligente');
  const primera = app.actual();
  await app.responde(false);
  assert.match(app.texto(), /Incorrecto/);
  assert.ok(app.texto().includes(primera.explicacion));
  assert.ok(
    [...app.d.querySelectorAll('.opt')].every((b) => b.disabled),
    'no se puede cambiar la respuesta',
  );
  await app.toca('Siguiente');
  await app.responde(true);
  assert.match(app.texto(), /Correcto/);
  await app.toca('Terminar');
  assert.match(app.texto(), /50%/);
  assert.match(app.texto(), /vuelven mañana/);
  const { q, days, hist } = app.guardado();
  assert.equal(q[primera.id].b, 1);
  assert.deepEqual(days[dia()], [2, 1]);
  assert.equal(hist.length, 1);
  await app.toca('Repasar las 1 falladas');
  assert.equal(app.actual().id, primera.id);
});

test('un simulacro completo se califica al entregar', async (t) => {
  const app = abrir(t);
  await app.toca('Practicar');
  await app.toca('Simulacro de examen');
  await app.toca('20');
  assert.match(app.texto(), /Tiempo: 20:00 · necesitas 15 correctas/);
  await app.toca('Comenzar · 20 preguntas');
  for (let i = 0; i < 18; i++) {
    await app.responde(i < 16);
    assert.doesNotMatch(app.texto(), /Correcto|Incorrecto/, 'sin pistas durante el examen');
    await app.toca('Siguiente');
  }
  assert.equal(Object.keys(app.guardado().q).length, 0, 'nada se registra antes de entregar');
  await app.toca('Revisar luego');
  await app.toca('Entregar examen');
  assert.match(app.texto(), /Tienes 2 preguntas sin responder\. Hay 1 pregunta marcada/);
  await app.toca('Entregar ahora');
  assert.match(app.texto(), /80%/);
  assert.equal(app.d.querySelector('.stamp').textContent, 'APROBADO');
  assert.match(app.texto(), /Correctas 16\/20Mínimo 15/);
  await app.toca('Sin responder (2)');
  assert.equal(app.d.querySelectorAll('.ritem').length, 2);
  assert.equal(Object.keys(app.guardado().q).length, 18);
});

test('salir de un simulacro pide confirmar y no guarda nada', async (t) => {
  const app = abrir(t);
  await app.toca('simulacro de 40');
  await app.responde(true);
  await app.toca('Salir');
  assert.match(app.texto(), /¿Salir sin entregar\?/);
  await app.toca('Seguir con el examen');
  await app.toca('Salir');
  await app.toca('Salir sin entregar');
  assert.match(app.texto(), /Tu preparación/);
  assert.equal(app.guardado().hist.length, 0);
});

test('cuando se acaba el tiempo el examen se entrega solo', async (t) => {
  const app = abrir(t);
  await app.toca('simulacro de 40');
  const real = app.window.Date.now;
  app.window.Date.now = () => real() + 41 * 60 * 1000;
  await new Promise((r) => setTimeout(r, 700));
  assert.match(app.texto(), /NO APROBADO/);
});

test('todo se puede hacer con el teclado', async (t) => {
  const app = abrir(t);
  await app.toca('simulacro de 40');
  await app.tecla('b');
  assert.equal(app.d.querySelector('.opt.sel .k').textContent, app.actual().verdaderoFalso ? 'F' : 'B');
  await app.tecla('m');
  assert.match(app.texto(), /Por revisar/);
  await app.tecla('ArrowRight');
  assert.match(app.texto(), /Pregunta 2 de 40/);
  await app.tecla('ArrowLeft');
  await app.tecla('Enter');
  assert.match(app.texto(), /Pregunta 2 de 40/);
});

test('las tarjetas se voltean, se califican y recuerdan lo que ya se sabe', async (t) => {
  const app = abrir(t);
  await app.toca('cifras clave');
  assert.ok(app.d.querySelector('[data-accion="calificar"]').disabled, 'primero hay que voltearla');
  await app.tecla(' ');
  assert.ok(app.d.querySelector('.flash-card.flip'));
  await app.tecla('ArrowRight');
  assert.match(app.texto(), /Sabes 1 de 43/);
  assert.match(app.texto(), /Tarjeta 2 de 43/);
  const casilla = app.d.querySelector('[data-cambio="soloPendientes"]');
  casilla.checked = true;
  casilla.dispatchEvent(new app.window.Event('input', { bubbles: true }));
  assert.match(app.texto(), /Tarjeta 1 de 42/);
});

test('el banco se busca sin tildes y se filtra', async (t) => {
  const app = abrir(t);
  await app.toca('Estudiar');
  await app.toca('Banco');
  await app.escribe('#banco-texto', 'autorizacion de piloto');
  const total = app.d.querySelectorAll('#banco-lista .ritem').length;
  assert.ok(total > 3 && total < 60);
  await app.escribe('#banco-origen', 'general');
  assert.ok(app.d.querySelectorAll('#banco-lista .ritem').length < total);
  await app.escribe('#banco-texto', '<script>');
  assert.match(app.texto(), /Nada coincide/);
  await app.escribe('#banco-texto', 'QNH');
  app.d.querySelector('#banco-lista [data-accion="marcar"]').click();
  assert.equal(Object.keys(app.guardado().fav).length, 1);
  assert.equal(app.d.querySelector('#banco-texto').value, 'QNH', 'marcar no reinicia la búsqueda');
});

test('la fecha del examen pone una meta diaria', async (t) => {
  const app = abrir(t);
  await app.toca('Trámite');
  await app.escribe('#fecha', dia(haceDias(-10)));
  assert.match(app.texto(), /Faltan 10 días/);
  await app.toca('Inicio');
  assert.match(app.texto(), /unas 87 preguntas de repaso inteligente al día/);
});

test('un respaldo pegado se suma al avance y borrar pide confirmar', async (t) => {
  const otro = vacio();
  registrar(otro, 'q0', true);
  registrar(otro, 'q1', false);
  const app = abrir(t);
  await app.toca('Avance');
  await app.toca('Restaurar y combinar');
  assert.match(app.d.getElementById('aviso').textContent, /no es un respaldo válido/);
  app.d.getElementById('respaldo').value = aRespaldo(otro);
  await app.toca('Restaurar y combinar');
  assert.deepEqual(Object.keys(app.guardado().q), ['q0', 'q1']);
  assert.match(app.texto(), /2 \/ 432preguntas vistas/);
  await app.toca('Oscuro');
  assert.equal(app.d.documentElement.dataset.theme, 'dark');
  await app.toca('Borrar mi progreso');
  assert.equal(Object.keys(app.guardado().q).length, 2, 'todavía no borra');
  await app.toca('Borrar todo');
  assert.deepEqual(app.guardado().q, {});
  assert.equal(app.guardado().set.theme, 'dark', 'los ajustes se conservan');
});

test('en Android guarda por el puente y el botón atrás funciona', async (t) => {
  const telefono = {};
  const app = abrir(t, {
    puente: {
      load: (k) => telefono[k] ?? '',
      save: (k, v) => (telefono[k] = v),
      copy: (x) => (telefono.copiado = x),
      share: (x) => (telefono.compartido = x),
    },
  });
  const { window } = app;
  assert.equal(window.atras(), false, 'en el inicio, atrás cierra la app');
  await app.toca('Avance');
  assert.match(app.texto(), /Estás usando la app de Android/);
  await app.toca('Copiar respaldo');
  await app.toca('Compartir respaldo');
  assert.match(telefono.copiado, /^DGAC3\./);
  assert.equal(telefono.compartido, telefono.copiado);
  assert.equal(window.atras(), true);
  await app.toca('simulacro de 40');
  assert.equal(window.atras(), true);
  assert.match(app.texto(), /¿Salir sin entregar\?/);
  assert.equal(window.atras(), true);
  assert.match(app.texto(), /Pregunta 1 de 40/);
  assert.ok(telefono['simulador-uas']);
  assert.equal(window.localStorage.length, 0);
});

test('abre con un avance dañado y con uno completo', async (t) => {
  assert.match(abrir(t, { guardado: { q: 7, hist: 'x', days: null } }).texto(), /Sin empezar/);
  const p = vacio();
  for (const { id } of PREGUNTAS) for (const n of [2, 1]) registrar(p, id, true, haceDias(n));
  p.hist = [1, 2, 3].map((ts) => ({ d: '', ts, m: 'exam', n: 40, c: 38, p: 95, a: 40 }));
  const app = abrir(t, { guardado: p });
  assert.match(app.texto(), /Listo para agendar/);
  assert.ok(PREGUNTA.q0);
  for (const pestana of ['Practicar', 'Estudiar', 'Avance', 'Trámite']) await app.toca(pestana);
});
