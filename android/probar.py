"""Instala el APK en el teléfono o emulador conectado y lo usa como una persona: responde una pregunta,
cierra la app y comprueba que el avance sigue ahí.

Uso: python3 android/probar.py simulador-uas.apk [carpeta para las capturas]
"""

import re
import subprocess
import sys
import time
import xml.etree.ElementTree as xml
from pathlib import Path

PAQUETE = 'com.jjsoftwarecreations.simuladoruas'
NAVEGADOR_MINIMO = 84  # el mismo de herramientas/armar.mjs

apk = sys.argv[1]
capturas = Path(sys.argv[2] if len(sys.argv) > 2 else 'capturas')


def adb(*orden):
    return subprocess.run(['adb', *orden], check=True, capture_output=True).stdout


def en_pantalla():
    """Lo que se lee ahora mismo: (tipo de control, texto, centro)."""
    adb('shell', 'uiautomator dump /sdcard/pantalla.xml || true')
    try:
        arbol = xml.fromstring(adb('exec-out', 'cat', '/sdcard/pantalla.xml'))
    except (xml.ParseError, subprocess.CalledProcessError):
        return []
    visto = []
    for nodo in arbol.iter('node'):
        texto = nodo.get('text') or nodo.get('content-desc')
        if texto:
            x1, y1, x2, y2 = map(int, re.findall(r'-?\d+', nodo.get('bounds')))
            visto.append((nodo.get('class'), texto, ((x1 + x2) // 2, (y1 + y2) // 2)))
    return visto


def espera(patron, tipo='', segundos=90):
    """Centro del primer texto que calce con `patron`."""
    limite = time.monotonic() + segundos
    while True:
        visto = en_pantalla()
        for clase, texto, centro in visto:
            if clase.endswith(tipo) and re.search(patron, texto):
                return centro
        if time.monotonic() > limite:
            foto('fallo')
            sys.exit(f'No apareció «{patron}». En pantalla: {[texto for _, texto, _ in visto][:30]}')
        time.sleep(1)


def toca(patron):
    x, y = espera(patron, 'Button')
    adb('shell', f'input tap {x} {y}')


def tecla(nombre):
    adb('shell', f'input keyevent KEYCODE_{nombre}')


def foto(nombre):
    (capturas / f'{nombre}.png').write_bytes(adb('exec-out', 'screencap', '-p'))


def abre():
    adb('shell', f'am start -W -n {PAQUETE}/.MainActivity')


capturas.mkdir(parents=True, exist_ok=True)
adb('shell', 'settings put global hide_error_dialogs 1')  # los avisos de otras apps taparían la pantalla
adb('install', '-r', apk)
abre()

android = adb('shell', 'getprop ro.build.version.release').decode().strip()
encontrado = re.search(rb'Current WebView package.*?, (\d+)', adb('shell', 'dumpsys webviewupdate'))
navegador = int(encontrado[1]) if encontrado else NAVEGADOR_MINIMO
if navegador < NAVEGADOR_MINIMO:
    espera('Actualiza Chrome')
    time.sleep(5)
    foto('navegador-antiguo')
    print(f'Android {android} con WebView {navegador}: la app avisa que hay que actualizarlo.')
    sys.exit()

espera('Tu preparación')
foto('1-inicio')
toca('Repaso rápido de 10')
espera('Pregunta 1 de 10')
foto('2-pregunta')
toca('^[AV]( |$)')
espera('^(Correcto|Incorrecto)')
foto('3-respuesta')
tecla('BACK')
toca('Volver al inicio')
espera('Te faltan 29')

tecla('HOME')
time.sleep(2)
adb('shell', f'am force-stop {PAQUETE}')
abre()
espera('Te faltan 29')
foto('4-al-volver')
print(f'Android {android} con WebView {navegador}: abre, corrige una pregunta y conserva el avance al cerrarse.')
