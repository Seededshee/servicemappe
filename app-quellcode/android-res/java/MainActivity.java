package io.github.seededshee.servicemappe;

import android.content.ContentResolver;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.DocumentsContract;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.mlkit.common.model.DownloadConditions;
import com.google.mlkit.common.model.RemoteModelManager;
import com.google.mlkit.nl.translate.TranslateLanguage;
import com.google.mlkit.nl.translate.TranslateRemoteModel;
import com.google.mlkit.nl.translate.Translation;
import com.google.mlkit.nl.translate.Translator;
import com.google.mlkit.nl.translate.TranslatorOptions;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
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
 * 3. Ablageordner (2.9.6): Plugin «Ablage». Die Person wählt einmal einen Ordner mit dem Ordner-Dialog von Android
 *    (dort lässt sich auch ein neuer Ordner anlegen). Die Berechtigung bleibt gespeichert; alle Dateien der App landen dort.
 * 4. Übersetzer (2.9.8): Plugin «Uebersetzer» mit Google ML Kit. Übersetzt auf dem Gerät (dieselben Modelle wie die
 *    Offline-Übersetzung von Google Übersetzer). Ein Sprachpaket (ca. 30 MB) wird einmal geladen, danach ohne Internet.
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
        registerPlugin(AblagePlugin.class);
        registerPlugin(UebersetzerPlugin.class);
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

    @CapacitorPlugin(name = "Ablage")
    public static class AblagePlugin extends Plugin {
        private static final String PREF = "davidsapp_ablage";

        private SharedPreferences prefs() {
            return getContext().getSharedPreferences(PREF, 0);
        }

        private Uri baum() {
            String u = prefs().getString("uri", null);
            if (u == null) return null;
            Uri t = Uri.parse(u);
            for (android.content.UriPermission p : getContext().getContentResolver().getPersistedUriPermissions()) {
                if (p.getUri().equals(t) && p.isWritePermission()) return t;
            }
            return null;
        }

        private String ordnerName(Uri t) {
            try {
                Uri d = DocumentsContract.buildDocumentUriUsingTree(t, DocumentsContract.getTreeDocumentId(t));
                Cursor c = getContext().getContentResolver().query(d, new String[]{DocumentsContract.Document.COLUMN_DISPLAY_NAME}, null, null, null);
                if (c != null) {
                    try { if (c.moveToFirst()) return c.getString(0); } finally { c.close(); }
                }
            } catch (Exception e) { /* Name bleibt leer */ }
            return "";
        }

        private String pfad(Uri t) {
            try {
                String id = DocumentsContract.getTreeDocumentId(t);
                int i = id.indexOf(':');
                String vol = i > 0 ? id.substring(0, i) : id;
                String rest = i >= 0 ? id.substring(i + 1) : "";
                return ("primary".equals(vol) ? "Interner Speicher" : vol) + (rest.length() > 0 ? " › " + rest.replace("/", " › ") : "");
            } catch (Exception e) {
                return "";
            }
        }

        @PluginMethod
        public void status(PluginCall call) {
            JSObject r = new JSObject();
            Uri t = baum();
            r.put("ok", t != null);
            if (t != null) {
                r.put("name", ordnerName(t));
                r.put("pfad", pfad(t));
            } else if (prefs().getString("uri", null) != null) {
                r.put("verloren", true);
            }
            call.resolve(r);
        }

        @PluginMethod
        public void waehlen(PluginCall call) {
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION | Intent.FLAG_GRANT_PREFIX_URI_PERMISSION);
            try {
                Uri start = DocumentsContract.buildDocumentUri("com.android.externalstorage.documents", "primary:Documents");
                i.putExtra(DocumentsContract.EXTRA_INITIAL_URI, start);
            } catch (Exception e) { /* ohne Startordner */ }
            startActivityForResult(call, i, "gewaehlt");
        }

        @ActivityCallback
        private void gewaehlt(PluginCall call, ActivityResult res) {
            if (call == null) return;
            Intent d = res.getData();
            if (d == null || d.getData() == null) {
                call.reject("abgebrochen");
                return;
            }
            Uri t = d.getData();
            try {
                getContext().getContentResolver().takePersistableUriPermission(t,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            } catch (Exception e) {
                call.reject("Keine dauerhafte Berechtigung für diesen Ordner");
                return;
            }
            String alt = prefs().getString("uri", null);
            if (alt != null && !alt.equals(t.toString())) {
                try {
                    getContext().getContentResolver().releasePersistableUriPermission(Uri.parse(alt),
                        Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                } catch (Exception e) { /* alte Freigabe war schon weg */ }
            }
            prefs().edit().putString("uri", t.toString()).apply();
            JSObject r = new JSObject();
            r.put("ok", true);
            r.put("name", ordnerName(t));
            r.put("pfad", pfad(t));
            call.resolve(r);
        }

        @PluginMethod
        public void vergessen(PluginCall call) {
            String alt = prefs().getString("uri", null);
            if (alt != null) {
                try {
                    getContext().getContentResolver().releasePersistableUriPermission(Uri.parse(alt),
                        Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                } catch (Exception e) { /* egal */ }
            }
            prefs().edit().remove("uri").apply();
            call.resolve();
        }

        private String findeId(Uri t, String name) {
            Uri kinder = DocumentsContract.buildChildDocumentsUriUsingTree(t, DocumentsContract.getTreeDocumentId(t));
            Cursor c = getContext().getContentResolver().query(kinder,
                new String[]{DocumentsContract.Document.COLUMN_DOCUMENT_ID, DocumentsContract.Document.COLUMN_DISPLAY_NAME}, null, null, null);
            if (c == null) return null;
            try {
                while (c.moveToNext()) {
                    if (name.equals(c.getString(1))) return c.getString(0);
                }
            } finally {
                c.close();
            }
            return null;
        }

        @PluginMethod
        public void schreiben(PluginCall call) {
            Uri t = baum();
            if (t == null) { call.reject("Kein Ablageordner"); return; }
            String name = call.getString("name", "Datei");
            String mime = call.getString("mime", "application/octet-stream");
            String data = call.getString("data", "");
            try {
                ContentResolver cr = getContext().getContentResolver();
                Uri root = DocumentsContract.buildDocumentUriUsingTree(t, DocumentsContract.getTreeDocumentId(t));
                String ziel = name;
                if (findeId(t, ziel) != null) {
                    int p = name.lastIndexOf('.');
                    String stamp = new java.text.SimpleDateFormat("yyyyMMddHHmmss", java.util.Locale.ROOT).format(new java.util.Date());
                    ziel = p > 0 ? name.substring(0, p) + " " + stamp + name.substring(p) : name + " " + stamp;
                }
                Uri neu = DocumentsContract.createDocument(cr, root, mime, ziel);
                if (neu == null) { call.reject("Datei liess sich nicht anlegen"); return; }
                OutputStream o = cr.openOutputStream(neu, "w");
                if (o == null) { call.reject("Datei liess sich nicht öffnen"); return; }
                try { o.write(Base64.decode(data, Base64.DEFAULT)); } finally { o.close(); }
                JSObject r = new JSObject();
                r.put("ok", true);
                r.put("name", ziel);
                r.put("ordner", ordnerName(t));
                call.resolve(r);
            } catch (Exception e) {
                call.reject("Speichern im Ablageordner fehlgeschlagen: " + e.getMessage());
            }
        }

        @PluginMethod
        public void liste(PluginCall call) {
            Uri t = baum();
            if (t == null) { call.reject("Kein Ablageordner"); return; }
            JSArray a = new JSArray();
            try {
                Uri kinder = DocumentsContract.buildChildDocumentsUriUsingTree(t, DocumentsContract.getTreeDocumentId(t));
                Cursor c = getContext().getContentResolver().query(kinder, new String[]{
                    DocumentsContract.Document.COLUMN_DISPLAY_NAME, DocumentsContract.Document.COLUMN_SIZE,
                    DocumentsContract.Document.COLUMN_LAST_MODIFIED, DocumentsContract.Document.COLUMN_MIME_TYPE}, null, null, null);
                if (c != null) {
                    try {
                        while (c.moveToNext()) {
                            JSObject f = new JSObject();
                            f.put("name", c.getString(0));
                            f.put("size", c.isNull(1) ? 0 : c.getLong(1));
                            f.put("mtime", c.isNull(2) ? 0 : c.getLong(2));
                            f.put("type", DocumentsContract.Document.MIME_TYPE_DIR.equals(c.getString(3)) ? "directory" : "file");
                            a.put(f);
                        }
                    } finally {
                        c.close();
                    }
                }
                JSObject r = new JSObject();
                r.put("files", a);
                call.resolve(r);
            } catch (Exception e) {
                call.reject("Ordner liess sich nicht lesen: " + e.getMessage());
            }
        }

        @PluginMethod
        public void lesen(PluginCall call) {
            Uri t = baum();
            if (t == null) { call.reject("Kein Ablageordner"); return; }
            String name = call.getString("name", "");
            try {
                String id = findeId(t, name);
                if (id == null) { call.reject("Datei nicht gefunden"); return; }
                InputStream in = getContext().getContentResolver().openInputStream(DocumentsContract.buildDocumentUriUsingTree(t, id));
                if (in == null) { call.reject("Datei liess sich nicht öffnen"); return; }
                ByteArrayOutputStream b = new ByteArrayOutputStream();
                try {
                    byte[] buf = new byte[65536];
                    int n;
                    while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
                } finally {
                    in.close();
                }
                JSObject r = new JSObject();
                r.put("data", Base64.encodeToString(b.toByteArray(), Base64.NO_WRAP));
                call.resolve(r);
            } catch (Exception e) {
                call.reject("Datei liess sich nicht lesen: " + e.getMessage());
            }
        }
    }

    @CapacitorPlugin(name = "Uebersetzer")
    public static class UebersetzerPlugin extends Plugin {
        @PluginMethod
        public void sprachen(PluginCall call) {
            JSArray a = new JSArray();
            for (String l : TranslateLanguage.getAllLanguages()) a.put(l);
            JSObject r = new JSObject();
            r.put("sprachen", a);
            call.resolve(r);
        }

        @PluginMethod
        public void geladen(PluginCall call) {
            RemoteModelManager.getInstance().getDownloadedModels(TranslateRemoteModel.class)
                .addOnSuccessListener(models -> {
                    JSArray a = new JSArray();
                    for (TranslateRemoteModel m : models) a.put(m.getLanguage());
                    JSObject r = new JSObject();
                    r.put("sprachen", a);
                    call.resolve(r);
                })
                .addOnFailureListener(e -> call.reject("Sprachpakete nicht lesbar: " + e.getMessage()));
        }

        @PluginMethod
        public void uebersetzen(PluginCall call) {
            String von = TranslateLanguage.fromLanguageTag(call.getString("von", "de"));
            String nach = TranslateLanguage.fromLanguageTag(call.getString("nach", "en"));
            if (von == null || nach == null) { call.reject("Sprache wird nicht unterstützt"); return; }
            JSArray texte = call.getArray("texte", new JSArray());
            java.util.List<String> liste = new java.util.ArrayList<>();
            try { for (int i = 0; i < texte.length(); i++) liste.add(texte.getString(i)); } catch (Exception e) { call.reject("Texte ungültig"); return; }
            boolean nurWlan = Boolean.TRUE.equals(call.getBoolean("nurWlan", false));
            Translator t = Translation.getClient(new TranslatorOptions.Builder().setSourceLanguage(von).setTargetLanguage(nach).build());
            DownloadConditions.Builder b = new DownloadConditions.Builder();
            if (nurWlan) b.requireWifi();
            t.downloadModelIfNeeded(b.build())
                .addOnSuccessListener(v -> weiter(call, t, liste, 0, new JSArray()))
                .addOnFailureListener(e -> { t.close(); call.reject("Sprachpaket liess sich nicht laden (Internet nötig): " + e.getMessage()); });
        }

        private void weiter(PluginCall call, Translator t, java.util.List<String> liste, int i, JSArray aus) {
            if (i >= liste.size()) {
                t.close();
                JSObject r = new JSObject();
                r.put("texte", aus);
                call.resolve(r);
                return;
            }
            String x = liste.get(i);
            if (x == null || x.trim().isEmpty()) { aus.put(x == null ? "" : x); weiter(call, t, liste, i + 1, aus); return; }
            t.translate(x)
                .addOnSuccessListener(y -> { aus.put(y); weiter(call, t, liste, i + 1, aus); })
                .addOnFailureListener(e -> { t.close(); call.reject("Übersetzung fehlgeschlagen: " + e.getMessage()); });
        }
    }
}
