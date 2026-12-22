# Simulador UAS Ecuador

[![Pruebas](https://github.com/jjsoftwarecreations/simulador-uas-ecuador/actions/workflows/pruebas.yml/badge.svg)](https://github.com/jjsoftwarecreations/simulador-uas-ecuador/actions/workflows/pruebas.yml)

App para estudiar el examen teórico de piloto a distancia (drones) en Ecuador. Funciona en el navegador y en Android, sin cuentas y sin internet.

**Study app for Ecuador's drone pilot theory exam: 432 explained questions, spaced repetition and timed mock exams.** [More in English](#in-english)

### [▶ Probarlo ahora · Live demo](https://jjsoftwarecreations.github.io/simulador-uas-ecuador/) · [Descargar para Android (APK)](https://github.com/jjsoftwarecreations/simulador-uas-ecuador/releases/latest)

![Demostración: una persona responde un repaso con explicaciones y rinde un simulacro con tiempo](docs/demo.gif)

## Qué hace

- **432 preguntas explicadas** en las diez materias que pide la RDAC 101.615. Cada una dice por qué y de dónde sale.
- **Repaso espaciado.** Lo que se falla vuelve primero; lo que se acierta espera uno, tres, siete o quince días. Cada sesión mezcla repasos con preguntas nuevas.
- **Simulacros con tiempo**, repartidos entre las materias, con nota, revisión y el detalle por materia.
- **Material de estudio:** temario, tarjetas con las cifras clave, tablas (METAR, nubes, espacio aéreo, matriz de riesgos) y las trampas más comunes.
- **Avance:** racha, meta diaria, dominio por materia y las preguntas que más cuestan.
- **Respaldo en texto** para pasar el avance de un equipo a otro. Al combinarlos no se pierde nada.

![Cuatro pantallas: preparación, tarjetas, matriz de riesgos y evolución de los simulacros](docs/pantallas.png)

En el teléfono se puede instalar desde el menú del navegador, con «Agregar a la pantalla de inicio».

> Proyecto independiente: no pertenece a la DGAC ni la representa. Las preguntas son propias, escritas a partir de la norma publicada hasta diciembre de 2026; no son las del examen oficial.

## Cómo está hecho

JavaScript sin framework, empaquetado con esbuild en **una sola página de 520 KB** con las letras y los datos adentro. Esa misma página es la versión web y la que muestra la app de Android.

```
src/datos/        preguntas por materia, temario, cifras y tablas, en JSON
src/nucleo/       repaso espaciado, reparto del simulacro, progreso y respaldo; sin interfaz
src/pantallas/    una función por pantalla: recibe el estado y devuelve HTML ya escapado
src/acciones.js   lo que puede hacer la persona; cada acción cambia el estado
src/arranque.js   dibuja, y escucha toques, teclas y campos
web/              instalación en el teléfono y modo sin internet
android/          una actividad con WebView, sin permisos
```

El APK pesa 316 KB y se arma sin Gradle: [`armar.sh`](android/armar.sh) usa directamente las herramientas del SDK.

## Usarlo en tu equipo

Necesitas Node 22 o superior.

```bash
npm ci
npm run build        # deja la app en dist/; abre dist/index.html
npm test             # 33 pruebas
npm run lint
bash android/armar.sh   # opcional: arma el APK (JDK y SDK de Android)
```

## Pruebas

- **Del banco:** cada pregunta tiene una sola correcta, explicación y fuente; no hay repetidas y la respuesta no se delata por ser la más larga.
- **Del núcleo:** cuándo vuelve cada pregunta, cómo se reparte un simulacro y que un respaldo dañado nunca rompa el avance.
- **De las pantallas:** recorren la app ya armada como una persona: con toques, con el teclado y con el botón «atrás» de Android.
- **En Android:** cada versión publicada se instala en emuladores con Android 12 y 15, responde una pregunta, se cierra y comprueba que el avance sigue ahí. En Android 8, sin actualizar, comprueba que avise qué falta.

Corren en GitHub Actions. Si pasan, la demo se publica sola.

## In English

Ecuador requires drone pilots to pass a theory exam covering ten subjects, from air law to meteorology. This app helps them prepare: 432 original questions with explanations and sources, a Leitner-style spaced repetition queue, stratified timed mock exams, flashcards and progress charts. It is a single 520 KB page built with vanilla JavaScript and esbuild, installable as a PWA, and wrapped in a 316 KB Android app with no permissions. Independent project, not affiliated with the civil aviation authority.

---

© 2026 JJ Software Creations. Código publicado como muestra de trabajo. Todos los derechos reservados. Las letras Barlow e IBM Plex tienen [su propia licencia](src/fuentes/OFL.txt).
