import { app, avance as calcular } from '../estado.js';
import { MATERIAS, PREGUNTAS } from '../nucleo/banco.js';
import { esAndroid, puedeCompartir } from '../nucleo/almacen.js';
import { METAS, MODOS, TAMANOS, TEMAS } from '../nucleo/progreso.js';
import { racha } from '../nucleo/repaso.js';
import { APRUEBA } from '../nucleo/simulacro.js';
import { cuantos, dia, haceDias, html, porcentaje } from '../nucleo/util.js';
import { barraMateria, boton, opciones } from './piezas.js';

const NOTA_MINIMA = APRUEBA * 100;
const INICIALES = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
const r1 = (n) => Math.round(n * 10) / 10;

function graficoDias() {
  const { days, set } = app.progreso;
  const dias = Array.from({ length: 14 }, (_, i) => haceDias(13 - i)).map((fecha) => {
    const [total, bien] = days[dia(fecha)] ?? [0, 0];
    return { fecha, total, bien };
  });
  const [ANCHO, ALTO, MARGEN] = [336, 150, 6];
  const tope = Math.max(set.goal, 10, ...dias.map((d) => d.total));
  const y = (v) => ALTO - 22 - (v / tope) * (ALTO - 40);
  const paso = (ANCHO - MARGEN * 2) / dias.length;
  const barra = (clase, x, v) =>
    html`<rect class="${clase}" x="${r1(x)}" y="${r1(y(v))}" width="${r1(paso - 6)}" height="${r1(y(0) - y(v))}" rx="3"/>`;
  return html`<div class="bars"><svg viewBox="0 0 ${ANCHO} ${ALTO}" role="img" aria-label="Preguntas respondidas en los últimos 14 días: ${dias.reduce((s, d) => s + d.total, 0)} en total">${dias.map(
    (d, i) => {
      const x = MARGEN + i * paso + 3;
      const centro = r1(x + (paso - 6) / 2);
      return html`${barra('bk', x, tope)}${d.total ? html`${barra('bw', x, d.total)}${barra('bc', x, d.bien)}<text class="vl" x="${centro}" y="${r1(y(d.total) - 3)}" text-anchor="middle">${d.total}</text>` : ''}
      <text class="lb" x="${centro}" y="${ALTO - 8}" text-anchor="middle">${i === 13 ? 'Hoy' : INICIALES[d.fecha.getDay()]}</text>`;
    },
  )}<line class="goal" x1="${MARGEN}" x2="${ANCHO - MARGEN}" y1="${r1(y(set.goal))}" y2="${r1(y(set.goal))}"/></svg></div>
  <p class="legend"><span><i class="lg d"></i>Correctas</span><span><i class="lg m"></i>Incorrectas</span><span>Línea: tu meta diaria (${set.goal})</span></p>`;
}

function graficoSimulacros(simulacros) {
  const notas = simulacros
    .slice(0, 10)
    .reverse()
    .map((h) => h.p);
  if (notas.length < 2)
    return html`<p class="empty">${notas.length ? `Llevas un simulacro (${notas[0]} %). Rinde otro para ver tu evolución.` : 'Rinde un simulacro de 20 preguntas o más para ver aquí tu evolución.'}</p>`;
  const [ANCHO, ALTO, X0, X1] = [320, 124, 30, 308];
  const y = (nota) => r1(ALTO - 14 - (nota / 100) * (ALTO - 30));
  const x = (i) => r1(X0 + ((X1 - X0) * i) / (notas.length - 1));
  const linea = notas.map((n, i) => `${i ? 'L' : 'M'}${x(i)} ${y(n)}`).join(' ');
  const ultima = notas.length - 1;
  return html`<div class="spark"><svg viewBox="0 0 ${ANCHO} ${ALTO}" role="img" aria-label="Notas de tus últimos ${notas.length} simulacros: ${notas.map((n) => `${n} %`).join(', ')}">
    ${[
      [0, 'g'],
      [75, 'g75'],
      [85, 'g85'],
      [100, 'g'],
    ].map(
      ([v, clase]) =>
        html`<line class="${clase}" x1="${X0}" x2="${X1}" y1="${y(v)}" y2="${y(v)}"/><text class="gl" x="${X0 - 6}" y="${y(v) + 3}" text-anchor="end">${v}</text>`,
    )}
    <path class="spk-area" d="${linea} L${x(ultima)} ${y(0)} L${X0} ${y(0)} Z"/><path class="spk-line" d="${linea}"/>
    ${notas.map((n, i) => html`<circle class="${n >= NOTA_MINIMA ? 'spk-ok' : 'spk-bad'}" cx="${x(i)}" cy="${y(n)}" r="${i === ultima ? 4.5 : 3}"/>`)}
    <text class="spk-v" x="${x(ultima) - 7}" y="${Math.max(11, y(notas[ultima]) - 8)}" text-anchor="end">${notas[ultima]} %</text></svg></div>`;
}

const historial = () =>
  app.progreso.hist.length
    ? html`<div class="tbl"><table class="hist"><thead><tr><th>Fecha</th><th>Modo</th><th>Aciertos</th><th>Nota</th><th></th></tr></thead><tbody>${app.progreso.hist
        .slice(0, 10)
        .map(
          (h) =>
            html`<tr><td class="mono">${h.d}</td><td>${MODOS[h.m]}</td><td class="mono">${h.c}/${h.n}</td><td class="mono">${h.p} %</td><td>${h.m === 'exam' ? (h.p >= NOTA_MINIMA ? html`<span class="pill ok">Aprobado</span>` : html`<span class="pill bad">No aprobado</span>`) : ''}</td></tr>`,
        )}</tbody></table></div>`
    : '';

/** Las ocho preguntas con más fallos acumulados. */
export function masDificiles() {
  const fallos = (p) => {
    const e = app.progreso.q[p.id];
    return e ? e.s - e.k : 0;
  };
  return PREGUNTAS.map((p) => ({ pregunta: p, fallos: fallos(p) }))
    .filter((x) => x.fallos > 0)
    .sort((x, y) => y.fallos - x.fallos)
    .slice(0, 8);
}

const ajustes = () => {
  const { set } = app.progreso;
  const campo = (texto, control) => html`<div class="field"><span class="lbl">${texto}</span>${control}</div>`;
  return html`<div class="card settings"><h3>Ajustes</h3>
    ${campo('Tema', opciones('tema', TEMAS, set.theme, 'seg sm'))}
    ${campo('Tamaño de letra', opciones('letra', TAMANOS, set.fs, 'seg sm'))}
    ${campo(
      'Meta diaria de preguntas',
      opciones(
        'meta',
        METAS.map((m) => [m, m]),
        set.goal,
        'seg sm',
      ),
    )}</div>`;
};

const instalada = () =>
  esAndroid
    ? html`<div class="card off"><p><b>Estás usando la app de Android.</b> Funciona sin internet y tu progreso se guarda en el teléfono.</p><p class="note">Antes de desinstalarla, comparte el respaldo de abajo para no perder el avance.</p></div>`
    : html`<div class="card off"><p><b>Llévalo en el teléfono.</b> En el menú del navegador elige «Agregar a la pantalla de inicio»: se abre como una app y funciona sin internet.</p><p class="note">${app.seGuarda ? 'Tu progreso se guarda en este navegador; no sale de tu equipo.' : 'Este navegador no permite guardar tu progreso: se perderá al cerrar.'}</p></div>`;

const respaldo = () => html`<div class="card off"><h3>Respaldo de progreso</h3>
  <p class="note">Cada equipo guarda su propio progreso. Para pasarlo de uno a otro, copia o comparte el respaldo y pégalo en el otro: se combinan sin perder lo que ya tenías.</p>
  <div class="row">${boton('ghost', 'copiarRespaldo', '', 'Copiar respaldo')}${puedeCompartir ? boton('ghost', 'compartirRespaldo', '', 'Compartir respaldo') : ''}</div>
  <div class="field"><label for="respaldo">Pegar un respaldo</label><textarea id="respaldo" placeholder="DGAC3.…" spellcheck="false" autocomplete="off"></textarea></div>
  <div class="row">${boton('ghost', 'restaurar', '', 'Restaurar y combinar')}${boton('linkbtn danger', 'borrar', 'preguntar', 'Borrar mi progreso')}</div>
  ${
    app.confirmaBorrar
      ? html`<div class="confirm"><p><strong>¿Borrar todo tu progreso en este equipo?</strong> Se pierden respuestas, simulacros, marcadas, tarjetas y fecha. Copia antes un respaldo si lo quieres conservar.</p><div class="row">${boton('ghost', 'borrar', 'si', 'Borrar todo')}${boton('primary sm', 'borrar', 'no', 'Cancelar')}</div></div>`
      : ''
  }</div>`;

export function avance() {
  const { todo, porMateria, simulacros } = calcular();
  const dias = racha(app.progreso);
  const aprobados = simulacros.filter((h) => h.p >= NOTA_MINIMA).length;
  const dificiles = masDificiles();
  const dato = (valor, unidad, texto) =>
    html`<div class="kpi"><b>${valor}<small>${unidad}</small></b><span>${texto}</span></div>`;
  return html`<section class="sec"><h1>Tu avance</h1><p class="note">Cómo vas, qué te cuesta y cómo evolucionan tus simulacros.</p></section>
  <section class="kpis">
    ${dato(todo.vistas, ` / ${todo.total}`, 'preguntas vistas')}
    ${dato(todo.dominadas, ` / ${todo.total}`, 'preguntas dominadas')}
    ${dato(porcentaje(todo.aciertos, todo.respuestas), ' %', `de aciertos en ${cuantos(todo.respuestas, 'respuesta', 'respuestas')}`)}
    ${dato(dias, '', `${dias === 1 ? 'día seguido' : 'días seguidos'} estudiando`)}
    ${dato(aprobados, ` / ${simulacros.length}`, `simulacros aprobados${simulacros.length ? ` · mejor ${Math.max(...simulacros.map((h) => h.p))} %` : ''}`)}
  </section>
  <section class="sec"><h2>Últimos 14 días</h2>${graficoDias()}</section>
  <section class="sec"><h2>Por materia</h2><p class="note">Barra: dominio (verde) y vistas (naranja). A la derecha, tu porcentaje de aciertos en esa materia.</p><div class="subj">${porMateria.map(
    (r, i) => {
      const nota = porcentaje(r.aciertos, r.respuestas);
      return html`<div class="row2"><div class="nm">${MATERIAS[i].nombre} <span class="ct">${r.dominadas}/${r.total}</span></div><span class="acc ${r.respuestas ? (nota < NOTA_MINIMA ? 'lo' : 'hi') : ''}">${r.respuestas ? `${nota} %` : '—'}</span>${barraMateria(r)}</div>`;
    },
  )}</div></section>
  <section class="sec"><div class="sec-h"><h2>Simulacros</h2><span class="note">Líneas: 75 % para aprobar y 85 % como meta</span></div>${graficoSimulacros(simulacros)}${historial()}</section>
  <section class="sec"><div class="sec-h"><h2>Las que más te cuestan</h2>${dificiles.length ? boton('mini', 'dificiles', '', 'Practicar estas') : ''}</div>
    ${dificiles.length ? html`<div class="hard">${dificiles.map((x) => html`<div class="hq"><span>${x.pregunta.pregunta}</span><small>${cuantos(x.fallos, 'fallo', 'fallos')}</small></div>`)}</div>` : html`<p class="empty">Aún no hay preguntas falladas.</p>`}</section>
  <section class="sec"><h2>Ajustes y respaldo</h2>${ajustes()}${instalada()}${respaldo()}</section>`;
}
