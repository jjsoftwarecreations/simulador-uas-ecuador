package com.jjsoftwarecreations.simuladoruas;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

/** Muestra la misma página de la versión web, que viaja dentro de la app. */
public class MainActivity extends Activity {
    private static final String INICIO = "file:///android_asset/index.html";

    private WebView web;
    private SharedPreferences avance;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        avance = getSharedPreferences("avance", MODE_PRIVATE);
        web = new WebView(this);
        web.setBackgroundColor(0);
        WebSettings ajustes = web.getSettings();
        ajustes.setJavaScriptEnabled(true);
        ajustes.setAllowFileAccess(false);
        ajustes.setAllowContentAccess(false);
        ajustes.setTextZoom(100);
        web.addJavascriptInterface(new Puente(), "AndroidBridge");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView vista, String direccion) {
                abrir(new Intent(Intent.ACTION_VIEW, Uri.parse(direccion)));
                return true;
            }
        });
        setContentView(web);
        web.loadUrl(INICIO);
    }

    private void abrir(Intent intento) {
        try {
            startActivity(intento);
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, "No hay una app para abrir esto", Toast.LENGTH_SHORT).show();
        }
    }

    /** «Atrás» vuelve al inicio dentro de la página; si ya está ahí, cierra la app. */
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.atras()", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String quedo) {
                if (!"true".equals(quedo)) finish();
            }
        });
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    /** Lo que la página le puede pedir al teléfono. */
    public final class Puente {
        @JavascriptInterface
        public String load(String clave) {
            return avance.getString(clave, "");
        }

        @JavascriptInterface
        public void save(String clave, String valor) {
            avance.edit().putString(clave, valor).apply();
        }

        @JavascriptInterface
        public void copy(final String texto) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    ClipboardManager portapapeles = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                    portapapeles.setPrimaryClip(ClipData.newPlainText("Simulador UAS", texto));
                }
            });
        }

        @JavascriptInterface
        public void share(final String texto) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    Intent enviar = new Intent(Intent.ACTION_SEND).setType("text/plain");
                    enviar.putExtra(Intent.EXTRA_TEXT, texto);
                    abrir(Intent.createChooser(enviar, "Compartir respaldo"));
                }
            });
        }
    }
}
