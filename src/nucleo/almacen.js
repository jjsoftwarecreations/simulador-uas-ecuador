// Dónde se guarda: en Android, por el puente de la actividad; en la web, en el navegador.
const puente = globalThis.AndroidBridge ?? null;
const CLAVE = 'simulador-uas';

export const esAndroid = Boolean(puente);

export function leer() {
  try {
    const texto = puente ? puente.load(CLAVE) : localStorage.getItem(CLAVE);
    return texto ? JSON.parse(texto) : null;
  } catch {
    return null;
  }
}

/** Devuelve false si el equipo no deja guardar; por ejemplo, en una ventana privada. */
export function escribir(dato) {
  try {
    const texto = JSON.stringify(dato);
    if (puente) puente.save(CLAVE, texto);
    else localStorage.setItem(CLAVE, texto);
    return true;
  } catch {
    return false;
  }
}

export async function copiar(texto) {
  if (puente) puente.copy(texto);
  else await navigator.clipboard.writeText(texto);
}

export const puedeCompartir = esAndroid || Boolean(navigator.share);

export async function compartir(texto) {
  if (puente) puente.share(texto);
  else await navigator.share({ title: 'Respaldo del Simulador UAS', text: texto });
}
