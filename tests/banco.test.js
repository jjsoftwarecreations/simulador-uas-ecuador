// Reglas de calidad del banco: que ninguna pregunta esté mal armada ni delate su respuesta.
import assert from 'node:assert/strict';
import test from 'node:test';
import { nucleo } from './apoyo.js';

const { CIFRAS, MATERIAS, PESOS, PREGUNTAS, TABLAS, TRAMPAS, sinTildes } = await nucleo();
const cada = (regla) => {
  for (const p of PREGUNTAS) assert.ok(regla(p), `${p.id}: ${p.pregunta}`);
};

test('hay 432 preguntas repartidas en las diez materias', () => {
  assert.equal(PREGUNTAS.length, 432);
  assert.equal(MATERIAS.length, 10);
  assert.equal(PESOS.length, MATERIAS.length);
  assert.ok(Math.abs(PESOS.reduce((a, b) => a + b) - 1) < 1e-9, 'los pesos suman 1');
  for (let i = 0; i < 10; i++) assert.ok(PREGUNTAS.filter((p) => p.materia === i).length >= 28, MATERIAS[i].nombre);
});

test('cada pregunta tiene de dos a cuatro opciones distintas, una correcta, explicación y fuente', () => {
  cada((p) => p.opciones.length >= 2 && p.opciones.length <= 4);
  cada((p) => new Set(p.opciones.map(sinTildes)).size === p.opciones.length);
  cada((p) => Number.isInteger(p.correcta) && p.correcta >= 0 && p.correcta < p.opciones.length);
  cada((p) => p.explicacion.length > 20 && p.fuente.length > 2);
  cada((p) => !p.verdaderoFalso || p.opciones.join() === 'Verdadero,Falso');
});

test('no hay identificadores ni enunciados repetidos', () => {
  assert.equal(new Set(PREGUNTAS.map((p) => p.id)).size, PREGUNTAS.length);
  assert.equal(new Set(PREGUNTAS.map((p) => sinTildes(p.pregunta))).size, PREGUNTAS.length);
});

test('la correcta no se delata por ser la más larga', () => {
  cada((p) => {
    const otras = p.opciones.filter((_, i) => i !== p.correcta).map((o) => o.length);
    return p.opciones[p.correcta].length <= Math.max(18, Math.max(...otras) * 1.2 + 1);
  });
});

test('ninguna opción depende del orden, porque se barajan', () => {
  cada((p) => !p.opciones.some((o) => /(todas|ninguna) (de )?las (anteriores|opciones)/i.test(o)));
});

test('el material de estudio está completo', () => {
  assert.equal(CIFRAS.length, 43);
  assert.equal(TRAMPAS.length, 13);
  for (const t of TABLAS) for (const fila of t.filas) assert.equal(fila.length, t.columnas.length, t.titulo);
  for (const m of MATERIAS) {
    const sobran = m.puntos
      .join('')
      .replace(/<\/?b>/g, '')
      .match(/<[^>]+>/g);
    assert.equal(sobran, null, `${m.nombre}: solo se admiten negritas`);
  }
});
