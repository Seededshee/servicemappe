package io.github.seededshee.servicemappe;

import android.os.Bundle;
import android.view.View;
import android.webkit.WebView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;

/**
 * David’s APP (eingesetzt von scripts/android-anpassen.sh):
 * 1. Text immer in 100 %: Die Systemschrift des Handys (z. B. «Gross») vergrössert sonst die ganze App und sprengt Knöpfe und Kacheln.
 * 2. Ränder melden: Wie viel von der App wirklich unter der Statusleiste, der Kamera-Aussparung und den Handytasten liegt,
 *    wird gemessen und als CSS-Variablen --sm-sat/--sm-sar/--sm-sab/--sm-sal (in CSS-Pixeln) an die Seite gegeben.
 *    Die App nimmt davon und von env(safe-area-inset-*) jeweils den grösseren Wert.
 */
public class MainActivity extends BridgeActivity {

    private final Runnable smLauf = new Runnable() {
        @Override
        public void run() {
            smRaender();
        }
    };

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(SmDownloadPlugin.class);
        super.onCreate(savedInstanceState);
        WebView wv = smWebView();
        if (wv == null) {
            return;
        }
        try {
            wv.getSettings().setTextZoom(100);
        } catch (Exception e) {
            // ohne Einstellung bleibt die Systemschrift
        }
        wv.addOnLayoutChangeListener(new View.OnLayoutChangeListener() {
            @Override
            public void onLayoutChange(View v, int a, int b, int c, int d, int e, int f, int g, int h) {
                v.removeCallbacks(smLauf);
                v.post(smLauf);
            }
        });
        long[] spaeter = {300L, 1200L, 3000L, 6000L, 12000L};
        for (long ms : spaeter) {
            wv.postDelayed(smLauf, ms);
        }
    }

    @Override
    public void onResume() {
        super.onResume();
        WebView wv = smWebView();
        if (wv != null) {
            wv.postDelayed(smLauf, 250L);
            wv.postDelayed(smLauf, 1500L);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        WebView wv = smWebView();
        if (hasFocus && wv != null) {
            wv.post(smLauf);
        }
    }

    private WebView smWebView() {
        try {
            return getBridge() != null ? getBridge().getWebView() : null;
        } catch (Exception e) {
            return null;
        }
    }

    private void smRaender() {
        try {
            WebView wv = smWebView();
            if (wv == null || wv.getWidth() <= 0 || wv.getHeight() <= 0) {
                return;
            }
            WindowInsetsCompat ins = ViewCompat.getRootWindowInsets(wv);
            if (ins == null) {
                return;
            }
            Insets s = ins.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            View root = wv.getRootView();
            int[] p = new int[2];
            wv.getLocationInWindow(p);
            int oben = Math.max(0, s.top - p[1]);
            int links = Math.max(0, s.left - p[0]);
            int unten = Math.max(0, p[1] + wv.getHeight() - (root.getHeight() - s.bottom));
            int rechts = Math.max(0, p[0] + wv.getWidth() - (root.getWidth() - s.right));
            float dichte = getResources().getDisplayMetrics().density;
            if (dichte <= 0f) {
                dichte = 1f;
            }
            String js = "(function(){var i={t:" + smPx(oben, dichte) + ",r:" + smPx(rechts, dichte)
                + ",b:" + smPx(unten, dichte) + ",l:" + smPx(links, dichte) + ",z:" + wv.getSettings().getTextZoom() + ",n:1};"
                + "window.__smIns=i;var e=document.documentElement;if(e&&e.style){"
                + "e.style.setProperty('--sm-sat',i.t+'px');e.style.setProperty('--sm-sar',i.r+'px');"
                + "e.style.setProperty('--sm-sab',i.b+'px');e.style.setProperty('--sm-sal',i.l+'px')}"
                + "try{window.dispatchEvent(new Event('sm-ins'))}catch(x){}})()";
            wv.evaluateJavascript(js, null);
        } catch (Exception e) {
            // Messung ist nur eine Ergänzung zu env(safe-area-inset-*)
        }
    }

    private static String smPx(int px, float dichte) {
        return String.valueOf(Math.round(px / dichte * 10f) / 10f);
    }
}
