#!/usr/bin/env bash
# Arma el APK con las herramientas del SDK, sin Gradle: es una sola actividad que muestra dist/index.html.
# Antes: npm run build. Para firmar con tu llave: LLAVE=ruta.jks CLAVE=... bash android/armar.sh
set -euo pipefail
cd "$(dirname "$0")"

SDK=${ANDROID_HOME:-/usr/lib/android-sdk}
PLATAFORMA=$(ls -d "$SDK"/platforms/android-*/ | sort -V | tail -1)android.jar
HERRAMIENTAS=$(ls -d "$SDK"/build-tools/*/ 2>/dev/null | sort -V | tail -1 || true)
PATH="$HERRAMIENTAS:$PATH"

rm -rf build && mkdir -p build/{gen,clases,dex,assets}
cp ../dist/index.html build/assets/

aapt package -f -m -J build/gen -M AndroidManifest.xml -S res -I "$PLATAFORMA"
javac -nowarn -source 8 -target 8 -bootclasspath "$PLATAFORMA" -d build/clases $(find src build/gen -name '*.java')
if command -v d8 >/dev/null; then
  d8 --release --min-api 23 --lib "$PLATAFORMA" --output build/dex $(find build/clases -name '*.class')
else
  dalvik-exchange --dex --min-sdk-version=23 --output=build/dex/classes.dex build/clases
fi
aapt package -f -M AndroidManifest.xml -S res -A build/assets -I "$PLATAFORMA" -F build/sin_firma.apk
(cd build/dex && aapt add ../sin_firma.apk classes.dex >/dev/null)
zipalign -f -p 4 build/sin_firma.apk build/alineado.apk

# Sin una llave propia se firma con una de un solo uso: sirve para probar, no para actualizar la app instalada.
if [ -z "${LLAVE:-}" ]; then
  LLAVE=build/prueba.jks CLAVE=solo-para-probar
  export CLAVE
  keytool -genkeypair -keystore "$LLAVE" -storepass:env CLAVE -alias app -keyalg RSA -keysize 2048 \
    -validity 10000 -dname "CN=Prueba" 2>/dev/null
fi
export CLAVE
apksigner sign --ks "$LLAVE" --ks-pass env:CLAVE --min-sdk-version 23 --out build/simulador-uas.apk build/alineado.apk
apksigner verify --min-sdk-version 23 build/simulador-uas.apk
echo "android/build/simulador-uas.apk: $(du -k build/simulador-uas.apk | cut -f1) KB"
