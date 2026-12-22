import assert from 'node:assert/strict';
import test from 'node:test';
import { nucleo } from './apoyo.js';

const { aRespaldo, combinar, deRespaldo, dia, diasEntre, haceDias, html, crudo, reloj, registrar, sanear, vacio } =
  await nucleo();

const avance = (cambios) => sanear({ ...vacio(), ...cambios });

test('un respaldo se copia y se recupera igual, con tildes y todo', () => {
  const p = avance({
    date: '2027-02-03',
    fav: { q1: 1 },
    cards: { 0: 1 },
    checks: { p1: true },
    set: { theme: 'dark', fs: 1.1, goal: 50, spq: 90 },
  });
  registrar(p, 'q0', true, new Date(2026, 9, 1, 9));
  p.hist = [{ d: '01/10 09:00 ñ', ts: 1, m: 'exam', n: 40, c: 32, p: 80, a: 40 }];
  assert.deepEqual(deRespaldo(`  ${aRespaldo(p)}\n`), p);
});

test('acepta respaldos de la versión anterior', () => {
  const viejo = 'DGAC2.' + btoa(JSON.stringify({ q: { 0: { b: 2, s: 1, k: 1, t: 5 } }, date: '2027-01-15' }));
  const p = deRespaldo(viejo);
  assert.deepEqual(p.q, { q0: { b: 2, s: 1, k: 1, t: 5 } });
  assert.equal(p.date, '2027-01-15');
});

test('rechaza lo que no es un respaldo', () => {
  for (const texto of ['', 'hola', 'DGAC3.', 'DGAC3.###', 'DGAC9.e30=', `DGAC3.${btoa('null')}`, `DGAC3.${btoa('{')}`])
    assert.equal(deRespaldo(texto), null, texto);
});

test('de un respaldo alterado solo queda lo que se reconoce', () => {
  const p = sanear({
    q: { q0: { b: 99, s: -4, k: 'x', t: 1 }, inventada: { b: 3 }, q1: null },
    hist: [{ p: 300, m: 'otro', d: '<img src=x onerror=alert(1)>' }, 'nada', { p: '90' }],
    date: '03/02/2027',
    fav: { q2: true, zz: true },
    days: { '2026-10-01': [5, 4], ayer: [1, 1], '2026-10-02': 'x' },
    checks: { p1: 1, '<b>': 1 },
    set: { theme: 'rosado', fs: 40, goal: 31, spq: 1 },
  });
  assert.deepEqual(p.q, { q0: { b: 5, s: 0, k: 0, t: 1 } });
  assert.equal(p.hist.length, 1);
  assert.deepEqual([p.hist[0].p, p.hist[0].m], [100, 'free']);
  assert.equal(p.date, '');
  assert.deepEqual(p.fav, { q2: 1 });
  assert.deepEqual(p.days, { '2026-10-01': [5, 4] });
  assert.deepEqual(p.checks, { p1: true });
  assert.deepEqual(p.set, vacio().set);
  for (const nada of [null, 7, 'x', []]) assert.deepEqual(sanear(nada), vacio());
});

test('al combinar dos equipos queda lo más reciente y nada se pierde', () => {
  const telefono = avance({
    q: { q0: { b: 1, s: 3, k: 1, t: 200 }, q1: { b: 2, s: 1, k: 1, t: 50 } },
    cards: { 0: 0, 1: 1 },
    fav: { q5: 1 },
    hist: [{ d: 'a', ts: 10, m: 'exam', n: 40, c: 30, p: 75, a: 40 }],
    days: { '2026-10-01': [10, 5] },
  });
  const tableta = avance({
    q: { q0: { b: 4, s: 2, k: 2, t: 100 }, q2: { b: 3, s: 2, k: 2, t: 90 } },
    cards: { 0: 1 },
    checks: { p2: true },
    date: '2027-02-03',
    hist: [
      { d: 'a', ts: 10, m: 'exam', n: 40, c: 30, p: 75, a: 40 },
      { d: 'b', ts: 20, m: 'free', n: 10, c: 9, p: 90, a: 10 },
    ],
    days: { '2026-10-01': [20, 15] },
  });
  const p = combinar(telefono, tableta);
  assert.deepEqual([p.q.q0.b, p.q.q1.b, p.q.q2.b], [1, 2, 3]);
  assert.deepEqual(
    p.hist.map((h) => h.ts),
    [20, 10],
    'el simulacro repetido queda una vez',
  );
  assert.deepEqual([p.cards, p.fav, p.checks, p.date], [{ 0: 1, 1: 1 }, { q5: 1 }, { p2: true }, '2027-02-03']);
  assert.deepEqual(p.days, { '2026-10-01': [20, 15] });
  assert.deepEqual(combinar(p, p), p, 'combinar consigo mismo no cambia nada');
});

test('las plantillas escapan los datos, no el marcado propio', () => {
  assert.equal(
    String(html`<p title="${'"'}">${'<b>'}${html`<i>${1}</i>`}${[html`a`, 'b&']}${null}${undefined}${false}</p>`),
    '<p title="&quot;">&lt;b&gt;<i>1</i>ab&amp;false</p>',
  );
  assert.equal(String(html`${crudo('<b>x</b>')}`), '<b>x</b>');
});

test('fechas y reloj', () => {
  assert.equal(dia(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  assert.equal(dia(haceDias(1, new Date(2026, 2, 1, 0, 5))), '2026-02-28');
  assert.equal(diasEntre('2026-12-22', '2027-01-02'), 11);
  assert.deepEqual([reloj(2400), reloj(59.6), reloj(-3)], ['40:00', '01:00', '00:00']);
});
