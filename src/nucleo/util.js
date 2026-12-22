// Ayudas pequeñas: textos, fechas y la plantilla con la que se dibujan las pantallas.

const SEGUROS = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

class Marcado {
  constructor(texto) {
    this.texto = texto;
  }
  toString() {
    return this.texto;
  }
}

const pasar = (valor) => {
  if (valor instanceof Marcado) return valor.texto;
  if (Array.isArray(valor)) return valor.map(pasar).join('');
  return String(valor ?? '').replace(/[&<>"']/g, (c) => SEGUROS[c]);
};

/** Plantilla que escapa todo lo que recibe, salvo lo que ya salió de otra plantilla. */
export const html = (partes, ...valores) =>
  new Marcado(partes.reduce((junto, parte, i) => junto + pasar(valores[i - 1]) + parte));

/** Para el temario, que trae negritas escritas por nosotros. */
export const crudo = (texto) => new Marcado(texto);

export const cuantos = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
export const porcentaje = (parte, total) => (total ? Math.round((parte / total) * 100) : 0);
export const sinTildes = (texto) =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export function barajar(lista, azar = Math.random) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

const dosCifras = (n) => String(n).padStart(2, '0');

export function reloj(segundos) {
  const s = Math.max(0, Math.round(segundos));
  return `${dosCifras(Math.floor(s / 60))}:${dosCifras(s % 60)}`;
}

/** Día local como AAAA-MM-DD. */
export const dia = (fecha = new Date()) =>
  `${fecha.getFullYear()}-${dosCifras(fecha.getMonth() + 1)}-${dosCifras(fecha.getDate())}`;

export function haceDias(n, desde = new Date()) {
  const fecha = new Date(desde);
  fecha.setHours(12, 0, 0, 0);
  fecha.setDate(fecha.getDate() - n);
  return fecha;
}

const mediodia = (texto) => new Date(`${texto}T12:00:00`);

/** Días de calendario entre dos fechas AAAA-MM-DD. */
export const diasEntre = (desde, hasta) => Math.round((mediodia(hasta) - mediodia(desde)) / 864e5);

export const fechaLarga = (texto) =>
  mediodia(texto).toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' });
