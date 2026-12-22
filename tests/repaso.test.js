import assert from 'node:assert/strict';
import test from 'node:test';
import { azarFijo, nucleo } from './apoyo.js';

const { MATERIAS, PREGUNTAS, caja, elegirRepaso, estadistica, racha, registrar, repartir, armarSimulacro, vacio } =
  await nucleo();
const el = (dia, hora = 9) => new Date(2026, 9, dia, hora);
const [a, b, c] = PREGUNTAS.map((p) => p.id);

test('dos aciertos seguidos dominan una pregunta; un fallo la devuelve al principio', () => {
  const p = vacio();
  registrar(p, a, true, el(1));
  assert.equal(caja(p, a), 2);
  registrar(p, a, true, el(2));
  assert.equal(caja(p, a), 3);
  registrar(p, a, false, el(3));
  assert.equal(caja(p, a), 1);
  registrar(p, a, true, el(3));
  assert.equal(caja(p, a), 2, 'después de fallar también hacen falta dos');
  assert.deepEqual(p.q[a], { b: 2, s: 4, k: 3, t: el(3).getTime() });
  assert.deepEqual(p.days['2026-10-03'], [2, 1]);
});

test('lo que se acertó anoche vuelve esta mañana', () => {
  const p = vacio();
  registrar(p, a, true, el(1, 22));
  const manana = elegirRepaso(p, PREGUNTAS, 10, { ahora: el(2, 7), azar: azarFijo() });
  assert.ok(manana.some((x) => x.id === a));
  const mismaNoche = elegirRepaso(p, PREGUNTAS, 10, { ahora: el(1, 23), azar: azarFijo() });
  assert.ok(!mismaNoche.some((x) => x.id === a), 'el mismo día todavía no');
});

test('tres días de estudio ya muestran preguntas dominadas', () => {
  const p = vacio();
  const azar = azarFijo(7);
  const dominadas = [1, 2, 3].map((dia) => {
    for (let ronda = 0; ronda < 3; ronda++)
      for (const x of elegirRepaso(p, PREGUNTAS, 20, { ahora: el(dia, 8 + ronda), azar }))
        registrar(p, x.id, true, el(dia, 8 + ronda));
    return estadistica(p, PREGUNTAS, MATERIAS.length).todo.dominadas;
  });
  assert.equal(dominadas[0], 0);
  assert.equal(dominadas[1], 24, 'el 40 % de 60 preguntas es repaso');
  assert.ok(dominadas[2] > dominadas[1]);
});

test('una sesión reserva el 40 % para repasar: primero lo fallado y luego lo más atrasado', () => {
  const p = vacio();
  const ids = PREGUNTAS.slice(0, 30).map((x) => x.id);
  ids.forEach((id, i) => registrar(p, id, i >= 3, el(i < 10 ? 1 : 5)));
  const elegidas = elegirRepaso(p, PREGUNTAS, 20, { ahora: el(6), azar: azarFijo() }).map((x) => x.id);
  assert.equal(elegidas.length, 20);
  assert.equal(new Set(elegidas).size, 20);
  const repaso = elegidas.filter((id) => ids.includes(id));
  assert.equal(repaso.length, 8);
  for (const id of ids.slice(0, 3)) assert.ok(repaso.includes(id), 'las falladas van siempre');
  assert.ok(
    repaso.every((id) => ids.indexOf(id) < 10),
    'antes las del día 1 que las del 5',
  );
});

test('si faltan nuevas se completa con repaso, y al final con lo que aún no vence', () => {
  const p = vacio();
  const pocas = PREGUNTAS.slice(0, 12);
  pocas.slice(0, 8).forEach((x) => registrar(p, x.id, true, el(1)));
  registrar(p, pocas[8].id, true, el(2));
  const elegidas = elegirRepaso(p, pocas, 12, { ahora: el(2, 20), azar: azarFijo() });
  assert.equal(elegidas.length, 12);
  assert.equal(
    elegirRepaso(p, pocas, 11, { ahora: el(2, 20), azar: azarFijo() }).some((x) => x.id === pocas[8].id),
    false,
  );
  assert.equal(elegirRepaso(p, pocas, 50).length, 12, 'nunca más de las que hay');
});

test('la racha cuenta días seguidos y perdona que hoy no haya empezado', () => {
  const p = vacio();
  for (const dia of [10, 12, 13, 14]) registrar(p, b, true, el(dia));
  assert.equal(racha(p, el(14, 20)), 3);
  assert.equal(racha(p, el(15)), 3, 'hoy todavía se puede salvar');
  assert.equal(racha(p, el(16)), 0);
  assert.equal(racha(vacio()), 0);
});

test('la estadística dice cuándo la persona está lista', () => {
  const p = vacio();
  let e = estadistica(p, PREGUNTAS, 10);
  assert.deepEqual([e.todo.total, e.todo.vistas, e.listos], [432, 0, 0]);
  for (const x of PREGUNTAS) for (const dia of [1, 2]) registrar(p, x.id, true, el(dia));
  p.hist = [90, 85, 95].map((nota) => ({ m: 'exam', n: 40, p: nota }));
  e = estadistica(p, PREGUNTAS, 10);
  assert.equal(e.listos, 3);
  p.hist.unshift({ m: 'exam', n: 40, p: 80 });
  assert.equal(estadistica(p, PREGUNTAS, 10).cumple.simulacros, false, 'cuentan los tres últimos');
  p.hist[0] = { m: 'exam', n: 10, p: 80 };
  assert.equal(estadistica(p, PREGUNTAS, 10).cumple.simulacros, true, 'los de menos de 20 no cuentan');
});

test('el simulacro reparte por peso, incluye las diez materias y no repite', () => {
  for (const n of [20, 30, 40, 50]) {
    const examen = armarSimulacro(PREGUNTAS, n, azarFijo(n));
    assert.equal(examen.length, n);
    assert.equal(new Set(examen.map((x) => x.id)).size, n);
    assert.equal(new Set(examen.map((x) => x.materia)).size, 10);
  }
  const cupo = repartir(40, Object.fromEntries(MATERIAS.map((_, i) => [i, 100])));
  assert.deepEqual(Object.values(cupo), [8, 8, 4, 3, 5, 3, 3, 2, 2, 2]);
});

test('el simulacro se adapta si se eligen pocas materias o hay pocas preguntas', () => {
  assert.deepEqual(repartir(10, { 0: 3, 1: 100 }), { 0: 3, 1: 7 });
  assert.equal(
    armarSimulacro(
      PREGUNTAS.filter((x) => x.id === c),
      40,
    ).length,
    1,
  );
  assert.equal(armarSimulacro([], 40).length, 0);
});
