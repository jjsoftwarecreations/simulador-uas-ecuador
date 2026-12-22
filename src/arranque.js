// Dibuja la pantalla que toca y escucha toques, teclas y campos.
import { ACCIONES, CAMBIOS, atras, avisar, cerrarRonda, deTecla } from './acciones.js';
import { app } from './estado.js';
import { esAndroid } from './nucleo/almacen.js';
import { html, reloj } from './nucleo/util.js';
import { avance } from './pantallas/avance.js';
import { estudiar, resultadosBanco } from './pantallas/estudiar.js';
import { inicio } from './pantallas/inicio.js';
import { cabecera } from './pantallas/piezas.js';
import { practicar } from './pantallas/practicar.js';
import { esExamen, pregunta, restante, resultado } from './pantallas/ronda.js';
import { tramite } from './pantallas/tramite.js';

const raiz = document.getElementById('app');
const PANTALLAS = { inicio, practicar, estudiar, avance, tramite, resultado };

/** Cómo volver a encontrar un control después de redibujar, para no perder el foco del teclado. */
function rastro(control) {
  if (!control || !raiz.contains(control)) return null;
  if (control.id) return `#${control.id}`;
  const { accion, valor } = control.dataset;
  return accion ? `[data-accion="${accion}"][data-valor="${CSS.escape(valor)}"]` : null;
}

const lugar = () => `${app.pantalla} ${app.seccion} ${app.ronda?.actual} ${app.ronda?.inicio}`;
let antes;

function dibujar() {
  const { theme, fs } = app.progreso.set;
  if (theme === 'auto') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
  document.body.style.zoom = fs === 1 ? '' : fs;

  const foco = rastro(document.activeElement);
  raiz.innerHTML = String(
    app.pantalla === 'pregunta'
      ? pregunta()
      : html`${cabecera()}<main class="wrap">${PANTALLAS[app.pantalla]()}</main>`,
  );
  if (foco) raiz.querySelector(foco)?.focus({ preventScroll: true });
  if (antes !== lugar()) scrollTo(0, 0);
  antes = lugar();
  raiz.querySelector('.confirm')?.scrollIntoView({ block: 'center' });
}

async function hacer(boton) {
  const { accion, valor } = boton.dataset;
  try {
    if ((await ACCIONES[accion](valor, boton)) !== false) dibujar();
  } catch (error) {
    // Cancelar el menú de compartir también llega aquí.
    if (error.name !== 'AbortError') avisar('Este equipo no lo permitió.');
  }
}

document.addEventListener('click', (e) => {
  const boton = e.target.closest('[data-accion]');
  if (boton && !boton.disabled) hacer(boton);
});

document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input, textarea, select')) return;
  if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('button, a, summary')) return;
  const boton = deTecla(e.key);
  if (!boton) return;
  e.preventDefault();
  hacer(boton);
});

document.addEventListener('input', ({ target }) => {
  const { cambio } = target.dataset;
  if (!cambio) return;
  CAMBIOS[cambio](target);
  if (cambio === 'banco') document.getElementById('banco-lista').innerHTML = String(resultadosBanco());
  else dibujar();
});

setInterval(() => {
  if (app.pantalla !== 'pregunta' || !esExamen()) return;
  const segundos = restante();
  const marcador = document.getElementById('reloj');
  marcador.querySelector('span').textContent = reloj(segundos);
  marcador.classList.toggle('low', segundos < 120);
  if (segundos <= 0) {
    cerrarRonda();
    dibujar();
  }
}, 500);

window.atras = () => {
  const quedo = atras();
  if (quedo) dibujar();
  return quedo;
};

dibujar();

if (!esAndroid && location.protocol.startsWith('http')) navigator.serviceWorker?.register('sw.js');
