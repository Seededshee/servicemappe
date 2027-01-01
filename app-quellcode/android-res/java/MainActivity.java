package io.github.seededshee.servicemappe;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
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
 * 3b. Standardordner (2.9.11): ohne eigene Wahl speichert die App in «Interner Speicher › Download › DavidsAPP»
 *    (MediaStore, ohne Berechtigung). «oeffnen» zeigt den Ordner im Dateimanager.
 * 4. Übersetzer (2.9.8): Plugin «Uebersetzer» mit Google ML Kit. Übersetzt auf dem Gerät (dieselben Modelle wie die
 *    Offline-Übersetzung von Google Übersetzer). Ein Sprachpaket (ca. 30 MB) wird einmal geladen, danach ohne Internet.
 * 5. E-Mail ohne Server (2.22): Plugin «MailNetz», siehe unten.
 * 6. Kamera-Erlaubnis (2.22): «Ablage.appEinstellungen» öffnet die Einstellungen der App bei Android.
 * 7. Schnell entsperren (2.31): Plugin «Schloss», siehe unten.
 * 8. Teilen und Kurzbefehle (2.31): Plugin «Eingang», siehe unten.
 * 9. Drucken (2.46): «Ablage.drucken» öffnet den Druckdialog von Android mit einem PDF der App.
 * 10. Abgleich-Datei antippen (2.46): Plugin «Eingang» nimmt auch Textdateien an, die man in einer anderen App öffnet.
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
        registerPlugin(MailNetzPlugin.class);
        registerPlugin(SchlossPlugin.class);
        registerPlugin(EingangPlugin.class);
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
            wv.postInvalidate();   // 2.41.1: nach dem Hintergrund das Bild neu zeichnen (blieb manchmal grau, bis man tippte)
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


        static final String STD_ORDNER = "DavidsAPP";
        static final String STD_REL = Environment.DIRECTORY_DOWNLOADS + "/" + STD_ORDNER + "/";

        private File stdDir() {
            File d = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), STD_ORDNER);
            if (!d.exists()) d.mkdirs();
            return d;
        }

        @PluginMethod
        public void standardOrt(PluginCall call) {
            JSObject r = new JSObject();
            r.put("pfad", "Interner Speicher › Download › " + STD_ORDNER);
            r.put("name", STD_ORDNER);
            call.resolve(r);
        }

        @PluginMethod
        public void appEinstellungen(PluginCall call) {
            try {
                Intent i = new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getContext().getPackageName(), null));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
                call.resolve();
            } catch (Exception e) {
                call.reject("Einstellungen liessen sich nicht öffnen: " + e.getMessage());
            }
        }

        /* Ist die Kamera erlaubt? Die Frage selbst stellt Android, wenn die App die Kamera zum ersten Mal öffnet */
        @PluginMethod
        public void kamera(PluginCall call) {
            JSObject r = new JSObject();
            r.put("erlaubt", androidx.core.content.ContextCompat.checkSelfPermission(getContext(), android.Manifest.permission.CAMERA) == android.content.pm.PackageManager.PERMISSION_GRANTED);
            call.resolve(r);
        }

        /* Ein PDF auf Papier: Android zeigt seinen eigenen Druckdialog (Drucker, Anzahl, Seiten). Gedruckt wird nur, was die App selbst in ihren Zwischenspeicher gelegt hat. */
        @PluginMethod
        public void drucken(final PluginCall call) {
            final String name = call.getString("name", "Dokument");
            final File datei;
            final int seiten;
            final boolean quer;
            try {
                String u = call.getString("uri", ""), weg = Uri.parse(u).getPath();
                datei = new File(weg != null ? weg : u).getCanonicalFile();
                if (!datei.getPath().startsWith(getContext().getCacheDir().getCanonicalPath() + File.separator) || !datei.isFile()) { call.reject("Die Datei zum Drucken fehlt"); return; }
                android.os.ParcelFileDescriptor pf = android.os.ParcelFileDescriptor.open(datei, android.os.ParcelFileDescriptor.MODE_READ_ONLY);
                try {
                    android.graphics.pdf.PdfRenderer pdf = new android.graphics.pdf.PdfRenderer(pf);
                    try {
                        seiten = pdf.getPageCount();
                        android.graphics.pdf.PdfRenderer.Page s = pdf.openPage(0);
                        try { quer = s.getWidth() > s.getHeight(); } finally { s.close(); }
                    } finally { pdf.close(); }
                } finally { try { pf.close(); } catch (Exception e) { /* schon zu */ } }
            } catch (Exception e) {
                call.reject("Die Datei zum Drucken lässt sich nicht lesen: " + e.getMessage());
                return;
            }
            getActivity().runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        android.print.PrintManager pm = (android.print.PrintManager) getActivity().getSystemService(android.content.Context.PRINT_SERVICE);
                        if (pm == null) { call.reject("Dieses Gerät kann nicht drucken"); return; }
                        android.print.PrintAttributes.MediaSize a4 = android.print.PrintAttributes.MediaSize.ISO_A4;
                        pm.print(name, new DruckBlatt(datei, name, seiten), new android.print.PrintAttributes.Builder().setMediaSize(quer ? a4.asLandscape() : a4.asPortrait()).build());
                        JSObject r = new JSObject();
                        r.put("ok", true);
                        r.put("seiten", seiten);
                        call.resolve(r);
                    } catch (Exception e) {
                        call.reject("Drucken fehlgeschlagen: " + e.getMessage());
                    }
                }
            });
        }

        /* Gibt dem Druckdialog das fertige PDF, unverändert und mit allen Seiten */
        private static class DruckBlatt extends android.print.PrintDocumentAdapter {
            private final File datei;
            private final String name;
            private final int seiten;

            DruckBlatt(File datei, String name, int seiten) {
                this.datei = datei;
                this.name = name;
                this.seiten = seiten;
            }

            @Override
            public void onLayout(android.print.PrintAttributes alt, android.print.PrintAttributes neu, android.os.CancellationSignal ab, LayoutResultCallback zurueck, Bundle extras) {
                if (ab != null && ab.isCanceled()) { zurueck.onLayoutCancelled(); return; }
                zurueck.onLayoutFinished(new android.print.PrintDocumentInfo.Builder(name + ".pdf").setContentType(android.print.PrintDocumentInfo.CONTENT_TYPE_DOCUMENT).setPageCount(seiten).build(), !neu.equals(alt));
            }

            @Override
            public void onWrite(android.print.PageRange[] welche, android.os.ParcelFileDescriptor ziel, android.os.CancellationSignal ab, WriteResultCallback zurueck) {
                try (InputStream ein = new FileInputStream(datei); OutputStream aus = new FileOutputStream(ziel.getFileDescriptor())) {
                    byte[] b = new byte[65536];
                    int n;
                    while ((n = ein.read(b)) > 0) {
                        if (ab != null && ab.isCanceled()) { zurueck.onWriteCancelled(); return; }
                        aus.write(b, 0, n);
                    }
                    aus.flush();
                    zurueck.onWriteFinished(new android.print.PageRange[]{android.print.PageRange.ALL_PAGES});
                } catch (Exception e) {
                    zurueck.onWriteFailed(e.getMessage());
                }
            }
        }

        @PluginMethod
        public void standardSchreiben(PluginCall call) {
            String name = call.getString("name", "Datei");
            String mime = call.getString("mime", "application/octet-stream");
            byte[] data = Base64.decode(call.getString("data", ""), Base64.DEFAULT);
            try {
                String ziel = name;
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentResolver cr = getContext().getContentResolver();
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                    v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                    v.put(MediaStore.MediaColumns.RELATIVE_PATH, STD_REL);
                    v.put(MediaStore.MediaColumns.IS_PENDING, 1);
                    Uri u = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    if (u == null) { call.reject("Datei liess sich nicht anlegen"); return; }
                    OutputStream o = cr.openOutputStream(u, "w");
                    if (o == null) { call.reject("Datei liess sich nicht öffnen"); return; }
                    try { o.write(data); } finally { o.close(); }
                    ContentValues f = new ContentValues();
                    f.put(MediaStore.MediaColumns.IS_PENDING, 0);
                    cr.update(u, f, null, null);
                    Cursor c = cr.query(u, new String[]{MediaStore.MediaColumns.DISPLAY_NAME}, null, null, null);
                    if (c != null) { try { if (c.moveToFirst()) ziel = c.getString(0); } finally { c.close(); } }
                } else {
                    File d = stdDir();
                    File f = new File(d, name);
                    if (f.exists()) {
                        int p = name.lastIndexOf('.');
                        String stamp = new java.text.SimpleDateFormat("yyyyMMddHHmmss", java.util.Locale.ROOT).format(new java.util.Date());
                        ziel = p > 0 ? name.substring(0, p) + " " + stamp + name.substring(p) : name + " " + stamp;
                        f = new File(d, ziel);
                    }
                    FileOutputStream o = new FileOutputStream(f);
                    try { o.write(data); } finally { o.close(); }
                }
                JSObject r = new JSObject();
                r.put("ok", true);
                r.put("name", ziel);
                r.put("ordner", "Interner Speicher › Download › " + STD_ORDNER);
                call.resolve(r);
            } catch (Exception e) {
                call.reject("Speichern fehlgeschlagen: " + e.getMessage());
            }
        }

        /* Grosse Dateien stückweise schreiben und lesen (Backup mit vielen Fotos): So reicht der Speicher auch auf kleinen Handys.
           teilAuf → teilMehr … → teilZu prüft die Grösse; geht etwas schief, bleibt keine halbe Datei liegen. */
        private OutputStream teilAus; private InputStream teilEin; private Uri teilUri; private File teilDatei;
        private String teilZiel = "", teilOrdner = ""; private long teilN = 0; private boolean teilPending = false;

        private static String mitStempel(String name) {
            int p = name.lastIndexOf('.');
            String stamp = new java.text.SimpleDateFormat("yyyyMMddHHmmss", java.util.Locale.ROOT).format(new java.util.Date());
            return p > 0 ? name.substring(0, p) + " " + stamp + name.substring(p) : name + " " + stamp;
        }

        private void teilWeg() {
            try { if (teilAus != null) teilAus.close(); } catch (Exception e) { }
            teilAus = null;
            try {
                if (teilDatei != null) teilDatei.delete();
                else if (teilUri != null && teilPending) getContext().getContentResolver().delete(teilUri, null, null);
                else if (teilUri != null) DocumentsContract.deleteDocument(getContext().getContentResolver(), teilUri);
            } catch (Exception e) { }
            teilUri = null; teilDatei = null; teilPending = false;
        }

        @PluginMethod
        public void teilAuf(PluginCall call) {
            if (teilAus != null) teilWeg();
            String name = call.getString("name", "Datei");
            String mime = call.getString("mime", "application/octet-stream");
            boolean std = Boolean.TRUE.equals(call.getBoolean("std", true));
            teilUri = null; teilDatei = null; teilPending = false; teilN = 0; teilZiel = name;
            try {
                ContentResolver cr = getContext().getContentResolver();
                if (!std) {
                    Uri t = baum();
                    if (t == null) { call.reject("Kein Ablageordner"); return; }
                    if (findeId(t, name) != null) teilZiel = mitStempel(name);
                    teilUri = DocumentsContract.createDocument(cr, DocumentsContract.buildDocumentUriUsingTree(t, DocumentsContract.getTreeDocumentId(t)), mime, teilZiel);
                    if (teilUri == null) { call.reject("Datei liess sich nicht anlegen"); return; }
                    teilAus = cr.openOutputStream(teilUri, "w");
                    teilOrdner = ordnerName(t);
                } else if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                    v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                    v.put(MediaStore.MediaColumns.RELATIVE_PATH, STD_REL);
                    v.put(MediaStore.MediaColumns.IS_PENDING, 1);
                    teilUri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    if (teilUri == null) { call.reject("Datei liess sich nicht anlegen"); return; }
                    teilPending = true;
                    teilAus = cr.openOutputStream(teilUri, "w");
                    teilOrdner = "Interner Speicher › Download › " + STD_ORDNER;
                } else {
                    teilDatei = new File(stdDir(), name);
                    if (teilDatei.exists()) { teilZiel = mitStempel(name); teilDatei = new File(stdDir(), teilZiel); }
                    teilAus = new FileOutputStream(teilDatei);
                    teilOrdner = "Interner Speicher › Download › " + STD_ORDNER;
                }
                if (teilAus == null) { teilWeg(); call.reject("Datei liess sich nicht öffnen"); return; }
                call.resolve();
            } catch (Exception e) {
                teilWeg();
                call.reject("Speichern fehlgeschlagen: " + e.getMessage());
            }
        }

        @PluginMethod
        public void teilMehr(PluginCall call) {
            if (teilAus == null) { call.reject("Keine Datei offen"); return; }
            try {
                byte[] d = Base64.decode(call.getString("data", ""), Base64.DEFAULT);
                teilAus.write(d);
                teilN += d.length;
                JSObject r = new JSObject();
                r.put("n", teilN);
                call.resolve(r);
            } catch (Exception e) {
                teilWeg();
                call.reject("Speichern fehlgeschlagen: " + e.getMessage());
            }
        }

        @PluginMethod
        public void teilZu(PluginCall call) {
            if (teilAus == null) { call.reject("Keine Datei offen"); return; }
            try {
                teilAus.flush();
                teilAus.close();
                teilAus = null;
                ContentResolver cr = getContext().getContentResolver();
                long ist = -1, soll = teilN;
                if (teilDatei != null) ist = teilDatei.length();
                else {
                    android.os.ParcelFileDescriptor pf = cr.openFileDescriptor(teilUri, "r");
                    if (pf != null) { try { ist = pf.getStatSize(); } finally { pf.close(); } }
                }
                Double n = call.getDouble("n");
                if (n != null) soll = n.longValue();
                if (teilN != soll || (ist >= 0 && ist != soll)) { teilWeg(); call.reject("Die Datei ist unvollständig: " + ist + " von " + soll); return; }
                if (teilPending) {
                    ContentValues f = new ContentValues();
                    f.put(MediaStore.MediaColumns.IS_PENDING, 0);
                    cr.update(teilUri, f, null, null);
                    Cursor c = cr.query(teilUri, new String[]{MediaStore.MediaColumns.DISPLAY_NAME}, null, null, null);
                    if (c != null) { try { if (c.moveToFirst()) teilZiel = c.getString(0); } finally { c.close(); } }
                }
                JSObject r = new JSObject();
                r.put("ok", true);
                r.put("name", teilZiel);
                r.put("ordner", teilOrdner);
                r.put("groesse", ist);
                teilUri = null; teilDatei = null; teilPending = false;
                call.resolve(r);
            } catch (Exception e) {
                teilWeg();
                call.reject("Speichern fehlgeschlagen: " + e.getMessage());
            }
        }

        @PluginMethod
        public void teilAb(PluginCall call) {
            teilWeg();
            call.resolve();
        }

        @PluginMethod
        public void leseAuf(PluginCall call) {
            String name = call.getString("name", "");
            boolean std = Boolean.TRUE.equals(call.getBoolean("std", true));
            try {
                if (teilEin != null) { teilEin.close(); teilEin = null; }
                ContentResolver cr = getContext().getContentResolver();
                if (!std) {
                    Uri t = baum();
                    String id = t == null ? null : findeId(t, name);
                    if (id == null) { call.reject("Datei nicht gefunden"); return; }
                    teilEin = cr.openInputStream(DocumentsContract.buildDocumentUriUsingTree(t, id));
                } else if (Build.VERSION.SDK_INT >= 29) {
                    Cursor c = cr.query(MediaStore.Downloads.EXTERNAL_CONTENT_URI, new String[]{MediaStore.MediaColumns._ID},
                        MediaStore.MediaColumns.RELATIVE_PATH + "=? AND " + MediaStore.MediaColumns.DISPLAY_NAME + "=?", new String[]{STD_REL, name}, null);
                    long id = -1;
                    if (c != null) { try { if (c.moveToFirst()) id = c.getLong(0); } finally { c.close(); } }
                    if (id < 0) { call.reject("Datei nicht gefunden"); return; }
                    teilEin = cr.openInputStream(android.content.ContentUris.withAppendedId(MediaStore.Downloads.EXTERNAL_CONTENT_URI, id));
                } else {
                    teilEin = new FileInputStream(new File(stdDir(), name));
                }
                if (teilEin == null) { call.reject("Datei liess sich nicht öffnen"); return; }
                call.resolve();
            } catch (Exception e) {
                call.reject("Datei liess sich nicht lesen: " + e.getMessage());
            }
        }

        @PluginMethod
        public void leseMehr(PluginCall call) {
            if (teilEin == null) { call.reject("Keine Datei offen"); return; }
            try {
                byte[] buf = new byte[Math.max(65536, Math.min(call.getInt("n", 3145728), 6291456))];
                int n = 0, k;
                while (n < buf.length && (k = teilEin.read(buf, n, buf.length - n)) > 0) n += k;
                JSObject r = new JSObject();
                r.put("data", Base64.encodeToString(buf, 0, n, Base64.NO_WRAP));
                r.put("ende", n < buf.length);
                if (n < buf.length) { teilEin.close(); teilEin = null; }
                call.resolve(r);
            } catch (Exception e) {
                try { teilEin.close(); } catch (Exception x) { }
                teilEin = null;
                call.reject("Datei liess sich nicht lesen: " + e.getMessage());
            }
        }

        @PluginMethod
        public void standardListe(PluginCall call) {
            JSArray a = new JSArray();
            try {
                if (Build.VERSION.SDK_INT >= 29) {
                    Cursor c = getContext().getContentResolver().query(MediaStore.Downloads.EXTERNAL_CONTENT_URI,
                        new String[]{MediaStore.MediaColumns.DISPLAY_NAME, MediaStore.MediaColumns.SIZE, MediaStore.MediaColumns.DATE_MODIFIED},
                        MediaStore.MediaColumns.RELATIVE_PATH + "=?", new String[]{STD_REL}, null);
                    if (c != null) {
                        try {
                            while (c.moveToNext()) {
                                JSObject f = new JSObject();
                                f.put("name", c.getString(0));
                                f.put("size", c.getLong(1));
                                f.put("mtime", c.getLong(2) * 1000L);
                                f.put("type", "file");
                                a.put(f);
                            }
                        } finally { c.close(); }
                    }
                } else {
                    File[] l = stdDir().listFiles();
                    if (l != null) for (File x : l) {
                        if (!x.isFile()) continue;
                        JSObject f = new JSObject();
                        f.put("name", x.getName());
                        f.put("size", x.length());
                        f.put("mtime", x.lastModified());
                        f.put("type", "file");
                        a.put(f);
                    }
                }
                JSObject r = new JSObject();
                r.put("files", a);
                call.resolve(r);
            } catch (Exception e) {
                call.reject("Ordner liess sich nicht lesen: " + e.getMessage());
            }
        }

        /* Ältere Dateien des automatischen Backups wegräumen (ab 2.33). Andere Dateien löscht die App nie, darum die Prüfung des Namens. */
        @PluginMethod
        public void loeschen(PluginCall call) {
            String name = call.getString("name", "");
            if (!name.matches("Backup-Auto_[^/\\\\]{1,120}\\.json")) { call.reject("Diese Datei löscht die App nicht"); return; }
            boolean std = Boolean.TRUE.equals(call.getBoolean("std", true));
            try {
                boolean weg = false;
                ContentResolver cr = getContext().getContentResolver();
                if (!std) {
                    Uri t = baum();
                    String id = t == null ? null : findeId(t, name);
                    if (id != null) weg = DocumentsContract.deleteDocument(cr, DocumentsContract.buildDocumentUriUsingTree(t, id));
                } else if (Build.VERSION.SDK_INT >= 29) {
                    Cursor c = cr.query(MediaStore.Downloads.EXTERNAL_CONTENT_URI, new String[]{MediaStore.MediaColumns._ID},
                        MediaStore.MediaColumns.RELATIVE_PATH + "=? AND " + MediaStore.MediaColumns.DISPLAY_NAME + "=?", new String[]{STD_REL, name}, null);
                    long id = -1;
                    if (c != null) { try { if (c.moveToFirst()) id = c.getLong(0); } finally { c.close(); } }
                    if (id >= 0) weg = cr.delete(android.content.ContentUris.withAppendedId(MediaStore.Downloads.EXTERNAL_CONTENT_URI, id), null, null) > 0;
                } else {
                    File f = new File(stdDir(), name);
                    weg = f.isFile() && f.delete();
                }
                JSObject r = new JSObject();
                r.put("ok", weg);
                call.resolve(r);
            } catch (Exception e) {
                call.reject("Löschen ging nicht: " + e.getMessage());
            }
        }

        @PluginMethod
        public void standardLesen(PluginCall call) {
            String name = call.getString("name", "");
            try {
                InputStream in = null;
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentResolver cr = getContext().getContentResolver();
                    Cursor c = cr.query(MediaStore.Downloads.EXTERNAL_CONTENT_URI, new String[]{MediaStore.MediaColumns._ID},
                        MediaStore.MediaColumns.RELATIVE_PATH + "=? AND " + MediaStore.MediaColumns.DISPLAY_NAME + "=?", new String[]{STD_REL, name}, null);
                    long id = -1;
                    if (c != null) { try { if (c.moveToFirst()) id = c.getLong(0); } finally { c.close(); } }
                    if (id < 0) { call.reject("Datei nicht gefunden"); return; }
                    in = cr.openInputStream(android.content.ContentUris.withAppendedId(MediaStore.Downloads.EXTERNAL_CONTENT_URI, id));
                } else {
                    in = new FileInputStream(new File(stdDir(), name));
                }
                if (in == null) { call.reject("Datei liess sich nicht öffnen"); return; }
                ByteArrayOutputStream b = new ByteArrayOutputStream();
                try {
                    byte[] buf = new byte[65536];
                    int n;
                    while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
                } finally { in.close(); }
                JSObject r = new JSObject();
                r.put("data", Base64.encodeToString(b.toByteArray(), Base64.NO_WRAP));
                call.resolve(r);
            } catch (Exception e) {
                call.reject("Datei liess sich nicht lesen: " + e.getMessage());
            }
        }

        /* Ordner im Dateimanager zeigen: zuerst den gewählten bzw. Standardordner, sonst die Downloads */
        @PluginMethod
        public void oeffnen(PluginCall call) {
            Uri t = baum();
            Uri ziel;
            try {
                ziel = t != null ? DocumentsContract.buildDocumentUriUsingTree(t, DocumentsContract.getTreeDocumentId(t))
                    : DocumentsContract.buildDocumentUri("com.android.externalstorage.documents", "primary:" + Environment.DIRECTORY_DOWNLOADS + "/" + STD_ORDNER);
            } catch (Exception e) { ziel = null; }
            String[] typen = new String[]{DocumentsContract.Document.MIME_TYPE_DIR, "resource/folder"};
            if (ziel != null) {
                for (String typ : typen) {
                    try {
                        Intent i = new Intent(Intent.ACTION_VIEW);
                        i.setDataAndType(ziel, typ);
                        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                        getActivity().startActivity(i);
                        JSObject r = new JSObject(); r.put("ok", true); r.put("wie", "ordner"); call.resolve(r); return;
                    } catch (Exception e) { /* nächster Versuch */ }
                }
            }
            try {
                Intent i = new Intent(android.app.DownloadManager.ACTION_VIEW_DOWNLOADS);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getActivity().startActivity(i);
                JSObject r = new JSObject(); r.put("ok", true); r.put("wie", "downloads"); call.resolve(r);
            } catch (Exception e) {
                call.reject("Kein Dateimanager gefunden");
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

    /**
     * 5. E-Mail ohne Server (2.22): Plugin «MailNetz». Öffnet für die App eine Leitung zum Mailserver (TCP oder TLS),
     *    liest und schreibt Bytes und schaltet auf Wunsch auf TLS um (STARTTLS). IMAP, POP3 und SMTP spricht die App selbst.
     *    Zertifikat und Servername werden immer geprüft. Unverschlüsselt nur zu den Mail-Ports 25/110/143/587/2525
     *    (für STARTTLS), zum Gerät selbst und (2.28) zu einem Rechner im eigenen Netz, etwa 192.168.1.20 (eigene KI mit Ollama).
     *    Jede Methode läuft auf einem eigenen Faden, damit andere Plugins nicht warten.
     */
    @CapacitorPlugin(name = "MailNetz")
    public static class MailNetzPlugin extends Plugin {
        private final java.util.concurrent.ExecutorService arbeiter = java.util.concurrent.Executors.newCachedThreadPool();

        @Override
        public void load() {
            MailNetzKern.pruefer = javax.net.ssl.HttpsURLConnection.getDefaultHostnameVerifier();
        }

        private interface Arbeit { void tun() throws Exception; }

        private void los(final PluginCall call, final Arbeit a) {
            arbeiter.execute(new Runnable() {
                @Override
                public void run() {
                    try {
                        a.tun();
                    } catch (Throwable e) {
                        call.reject(MailNetzKern.meldung(e));
                    }
                }
            });
        }

        @PluginMethod
        public void version(PluginCall call) {
            JSObject r = new JSObject();
            r.put("version", MailNetzKern.VERSION);
            call.resolve(r);
        }

        @PluginMethod
        public void oeffnen(final PluginCall call) {
            final String host = call.getString("host", "");
            final int port = call.getInt("port", 0);
            final boolean tls = Boolean.TRUE.equals(call.getBoolean("tls", false));
            final int warte = call.getInt("warte", 20000);
            los(call, new Arbeit() {
                public void tun() throws Exception {
                    String[] o = MailNetzKern.oeffnen(host, port, tls, warte);
                    JSObject r = new JSObject();
                    r.put("id", Integer.parseInt(o[0]));
                    r.put("lokal", o[1]);
                    call.resolve(r);
                }
            });
        }

        @PluginMethod
        public void senden(final PluginCall call) {
            final int id = call.getInt("id", 0);
            final String daten = call.getString("daten", "");
            los(call, new Arbeit() {
                public void tun() throws Exception {
                    MailNetzKern.senden(id, Base64.decode(daten, Base64.DEFAULT));
                    call.resolve();
                }
            });
        }

        @PluginMethod
        public void lesen(final PluginCall call) {
            final int id = call.getInt("id", 0);
            final int max = call.getInt("max", 262144);
            final int warte = call.getInt("warte", 45000);
            los(call, new Arbeit() {
                public void tun() throws Exception {
                    MailNetzKern.Gelesen g = MailNetzKern.lesen(id, max, warte);
                    JSObject r = new JSObject();
                    r.put("daten", Base64.encodeToString(g.d, Base64.NO_WRAP));
                    r.put("zu", g.zu);
                    r.put("zeit", g.zeit);
                    call.resolve(r);
                }
            });
        }

        @PluginMethod
        public void tls(final PluginCall call) {
            final int id = call.getInt("id", 0);
            final String host = call.getString("host", "");
            los(call, new Arbeit() {
                public void tun() throws Exception {
                    MailNetzKern.tls(id, host);
                    call.resolve();
                }
            });
        }

        @PluginMethod
        public void schliessen(final PluginCall call) {
            MailNetzKern.schliessen(call.getInt("id", 0));
            call.resolve();
        }

        @Override
        protected void handleOnDestroy() {
            MailNetzKern.alleZu();
            arbeiter.shutdownNow();
        }
    }

    // MAILNETZ-KERN-ANFANG (ohne Android, wird auch mit dem JDK getestet)
    public static final class MailNetzKern {
        public static final int VERSION = 1;
        public static javax.net.ssl.SSLSocketFactory fabrik = (javax.net.ssl.SSLSocketFactory) javax.net.ssl.SSLSocketFactory.getDefault();
        public static javax.net.ssl.HostnameVerifier pruefer = null;
        private static final int MAX_LEITUNGEN = 24;
        private static final long LEERLAUF_MS = 10L * 60L * 1000L;
        private static final java.util.concurrent.ConcurrentHashMap<Integer, Leitung> LEITUNGEN = new java.util.concurrent.ConcurrentHashMap<>();
        private static final java.util.concurrent.atomic.AtomicInteger NAECHSTE = new java.util.concurrent.atomic.AtomicInteger(1);

        static final class Leitung {
            volatile java.net.Socket s;
            volatile java.io.InputStream ein;
            volatile java.io.OutputStream aus;
            String host;
            int port;
            volatile long zuletzt = System.currentTimeMillis();
            final Object lesen = new Object();
            final Object schreiben = new Object();
        }

        public static final class Gelesen {
            public byte[] d = new byte[0];
            public boolean zu;
            public boolean zeit;
        }

        public static String meldung(Throwable e) {
            String m = e.getMessage();
            String t = e.getClass().getSimpleName() + (m != null && m.length() > 0 ? ": " + m : "");
            Throwable c = e.getCause();
            if (c != null && c != e && c.getMessage() != null && (m == null || !m.contains(c.getMessage()))) t += " (" + c.getMessage() + ")";
            t = t.replace('\n', ' ').replace('\r', ' ');
            return t.length() > 300 ? t.substring(0, 300) : t;
        }

        static boolean lokal(String h) {
            return "localhost".equalsIgnoreCase(h) || "127.0.0.1".equals(h) || "::1".equals(h);
        }

        /** Eigenes Netz (10.x, 172.16–31.x, 192.168.x) als Zahlenadresse: für eine eigene KI auf einem Rechner im Haus */
        static boolean hausnetz(String h) {
            if (h == null || !h.matches("^[0-9]{1,3}(\\.[0-9]{1,3}){3}$")) return false;
            String[] t = h.split("\\.");
            int[] z = new int[4];
            for (int i = 0; i < 4; i++) { z[i] = Integer.parseInt(t[i]); if (z[i] > 255) return false; }
            return z[0] == 10 || (z[0] == 172 && z[1] >= 16 && z[1] <= 31) || (z[0] == 192 && z[1] == 168);
        }

        static boolean portErlaubt(String host, int port, boolean tls) {
            if (tls || lokal(host)) return true;
            if (port >= 1024 && hausnetz(host)) return true;
            return port == 25 || port == 110 || port == 143 || port == 587 || port == 2525;
        }

        private static boolean istIp(String h) {
            return h.matches("^[0-9.]+$") || h.indexOf(':') >= 0;
        }

        private static Leitung hole(int id) throws java.io.IOException {
            Leitung l = LEITUNGEN.get(id);
            if (l == null) throw new java.io.IOException("Leitung " + id + " ist geschlossen");
            l.zuletzt = System.currentTimeMillis();
            return l;
        }

        private static void aufraeumen() {
            long jetzt = System.currentTimeMillis();
            for (java.util.Map.Entry<Integer, Leitung> e : LEITUNGEN.entrySet()) {
                if (jetzt - e.getValue().zuletzt > LEERLAUF_MS) schliessen(e.getKey());
            }
        }

        static javax.net.ssl.SSLSocket tlsAuf(java.net.Socket roh, String host, int port) throws java.io.IOException {
            javax.net.ssl.SSLSocket s = (javax.net.ssl.SSLSocket) fabrik.createSocket(roh, host, port, true);
            try {
                javax.net.ssl.SSLParameters p = s.getSSLParameters();
                try { p.setEndpointIdentificationAlgorithm("HTTPS"); } catch (Throwable x) { /* ältere Geräte: unten mit pruefer */ }
                if (!istIp(host)) {
                    try { p.setServerNames(java.util.Collections.<javax.net.ssl.SNIServerName>singletonList(new javax.net.ssl.SNIHostName(host))); } catch (Throwable x) { /* SNI kommt dann über createSocket */ }
                }
                s.setSSLParameters(p);
            } catch (Throwable x) { /* Grundeinstellung behalten */ }
            s.setSoTimeout(30000);
            s.startHandshake();
            if (pruefer != null && !pruefer.verify(host, s.getSession())) {
                try { s.close(); } catch (Exception x) { /* egal */ }
                throw new javax.net.ssl.SSLPeerUnverifiedException("Zertifikat passt nicht zu " + host);
            }
            return s;
        }

        /** Gibt {id, lokale Adresse} zurück. */
        public static String[] oeffnen(String host, int port, boolean tls, int warteMs) throws java.io.IOException {
            host = host == null ? "" : host.trim();
            if (!host.matches("^[A-Za-z0-9.\\-:]{1,253}$")) throw new java.io.IOException("Ungültiger Servername");
            if (port <= 0 || port > 65535) throw new java.io.IOException("Ungültiger Port");
            if (!portErlaubt(host, port, tls)) throw new java.io.IOException("Port " + port + " geht nur verschlüsselt (SSL/TLS)");
            aufraeumen();
            if (LEITUNGEN.size() >= MAX_LEITUNGEN) throw new java.io.IOException("Zu viele offene Leitungen");
            int warte = Math.max(1000, Math.min(60000, warteMs));
            java.net.Socket roh = new java.net.Socket();
            try {
                roh.setTcpNoDelay(true);
                roh.connect(new java.net.InetSocketAddress(host, port), warte);
                java.net.Socket s = tls ? tlsAuf(roh, host, port) : roh;
                Leitung l = new Leitung();
                l.s = s;
                l.ein = s.getInputStream();
                l.aus = s.getOutputStream();
                l.host = host;
                l.port = port;
                int id = NAECHSTE.getAndIncrement();
                LEITUNGEN.put(id, l);
                java.net.InetAddress la = roh.getLocalAddress();
                return new String[]{String.valueOf(id), la != null ? la.getHostAddress() : ""};
            } catch (java.io.IOException e) {
                try { roh.close(); } catch (Exception x) { /* egal */ }
                throw e;
            }
        }

        public static void senden(int id, byte[] d) throws java.io.IOException {
            Leitung l = hole(id);
            synchronized (l.schreiben) {
                l.aus.write(d);
                l.aus.flush();
            }
        }

        public static Gelesen lesen(int id, int max, int warteMs) throws java.io.IOException {
            Leitung l = hole(id);
            Gelesen r = new Gelesen();
            int n = Math.max(1, Math.min(1048576, max));
            byte[] puf = new byte[n];
            synchronized (l.lesen) {
                l.s.setSoTimeout(Math.max(100, Math.min(120000, warteMs)));
                try {
                    int k = l.ein.read(puf, 0, n);
                    if (k < 0) {
                        r.zu = true;
                    } else {
                        int ges = k;
                        while (ges < n && l.ein.available() > 0) {
                            int m = l.ein.read(puf, ges, Math.min(n - ges, l.ein.available()));
                            if (m <= 0) break;
                            ges += m;
                        }
                        r.d = java.util.Arrays.copyOf(puf, ges);
                    }
                } catch (java.net.SocketTimeoutException e) {
                    r.zeit = true;
                }
            }
            l.zuletzt = System.currentTimeMillis();
            return r;
        }

        public static void tls(int id, String host) throws java.io.IOException {
            Leitung l = hole(id);
            if (host == null || !host.equalsIgnoreCase(l.host)) throw new java.io.IOException("STARTTLS nur zum selben Server");
            synchronized (l.lesen) {
                synchronized (l.schreiben) {
                    if (l.s instanceof javax.net.ssl.SSLSocket) throw new java.io.IOException("Schon verschlüsselt");
                    if (l.ein.available() > 0) throw new java.io.IOException("Unerwartete Daten vor STARTTLS");
                    javax.net.ssl.SSLSocket s = tlsAuf(l.s, l.host, l.port);
                    l.s = s;
                    l.ein = s.getInputStream();
                    l.aus = s.getOutputStream();
                }
            }
        }

        public static void schliessen(int id) {
            Leitung l = LEITUNGEN.remove(id);
            if (l != null) {
                try { l.s.close(); } catch (Exception e) { /* egal */ }
            }
        }

        public static void alleZu() {
            for (Integer id : LEITUNGEN.keySet()) schliessen(id);
        }

        public static int offen() {
            return LEITUNGEN.size();
        }
    }
    // MAILNETZ-KERN-ENDE

    // SCHLOSS-ANFANG
    /**
     * 7. Schnell entsperren (2.31): Plugin «Schloss». Der Zugang zur App wird mit einem Schlüssel verschlüsselt, der im
     *    Schlüsselspeicher des Handys (Android Keystore) liegt und ihn nie verlässt. Android gibt ihn für jede Verwendung nur nach
     *    Fingerabdruck, Gesicht oder (ab Android 11) Bildschirmsperre frei. Das verschlüsselte Paket speichert die App selbst;
     *    ohne diesen Schlüssel ist es wertlos. Ab Android 9; auf älteren Handys gilt das Passwort.
     */
    @CapacitorPlugin(name = "Schloss")
    public static class SchlossPlugin extends Plugin {
        /** Firma 1 wie bisher; weitere Firmen auf demselben Handy haben je einen eigenen Schlüssel (2.42) */
        static String name(PluginCall call) {
            String f = call.getString("firma", "");
            return "davidsapp-schloss" + (f != null && f.matches("f[2-5]") ? "-" + f : "");
        }

        @PluginMethod
        public void stand(PluginCall call) {
            JSObject r = new JSObject();
            boolean geht = false;
            String art = "sperre";
            try {
                if (Build.VERSION.SDK_INT >= 28) {
                    geht = SchlossKern.geht(getContext());
                    art = SchlossKern.art(getContext());
                }
            } catch (Throwable e) {
                geht = false;
            }
            r.put("geht", geht);
            r.put("art", art);
            call.resolve(r);
        }

        /** Einschalten: neuer Schlüssel, einmal bestätigen, Zugang verschlüsselt zurückgeben */
        @PluginMethod
        public void merken(final PluginCall call) {
            final String daten = call.getString("daten", "");
            if (Build.VERSION.SDK_INT < 28 || daten == null || daten.isEmpty()) {
                call.reject("geht nicht");
                return;
            }
            getActivity().runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        SchlossKern.verschluesseln(getActivity(), call, daten);
                    } catch (Throwable e) {
                        call.reject("fehler: " + e);
                    }
                }
            });
        }

        /** Entsperren: bestätigen, Zugang entschlüsselt zurückgeben. «ungueltig»: Fingerabdrücke oder Bildschirmsperre wurden geändert. */
        @PluginMethod
        public void holen(final PluginCall call) {
            if (Build.VERSION.SDK_INT < 28) {
                call.reject("geht nicht");
                return;
            }
            getActivity().runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        SchlossKern.entschluesseln(getActivity(), call);
                    } catch (Throwable e) {
                        call.reject("ungueltig: " + e);
                    }
                }
            });
        }

        @PluginMethod
        public void vergessen(PluginCall call) {
            try {
                java.security.KeyStore ks = java.security.KeyStore.getInstance("AndroidKeyStore");
                ks.load(null);
                ks.deleteEntry(name(call));
            } catch (Exception e) {
                // kein Schlüssel da
            }
            call.resolve();
        }
    }

    @androidx.annotation.RequiresApi(28)
    static final class SchlossKern {

        private interface Weiter { void tun(javax.crypto.Cipher c) throws Exception; }

        @SuppressWarnings("deprecation")
        static boolean geht(android.content.Context x) {
            if (Build.VERSION.SDK_INT >= 30) {
                android.hardware.biometrics.BiometricManager m = x.getSystemService(android.hardware.biometrics.BiometricManager.class);
                return m != null && m.canAuthenticate(arten()) == android.hardware.biometrics.BiometricManager.BIOMETRIC_SUCCESS;
            }
            if (Build.VERSION.SDK_INT >= 29) {
                android.hardware.biometrics.BiometricManager m = x.getSystemService(android.hardware.biometrics.BiometricManager.class);
                return m != null && m.canAuthenticate() == android.hardware.biometrics.BiometricManager.BIOMETRIC_SUCCESS;
            }
            android.hardware.fingerprint.FingerprintManager f = x.getSystemService(android.hardware.fingerprint.FingerprintManager.class);
            return f != null && f.isHardwareDetected() && f.hasEnrolledFingerprints();
        }

        static String art(android.content.Context x) {
            if (Build.VERSION.SDK_INT >= 30) {
                android.hardware.biometrics.BiometricManager m = x.getSystemService(android.hardware.biometrics.BiometricManager.class);
                if (m == null || m.canAuthenticate(android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_STRONG)
                    != android.hardware.biometrics.BiometricManager.BIOMETRIC_SUCCESS) {
                    return "sperre";
                }
            }
            android.content.pm.PackageManager p = x.getPackageManager();
            boolean gesicht = p.hasSystemFeature("android.hardware.biometrics.face");
            return gesicht && !p.hasSystemFeature("android.hardware.fingerprint") ? "gesicht" : "finger";
        }

        @androidx.annotation.RequiresApi(30)
        private static int arten() {
            return android.hardware.biometrics.BiometricManager.Authenticators.BIOMETRIC_STRONG
                | android.hardware.biometrics.BiometricManager.Authenticators.DEVICE_CREDENTIAL;
        }

        static void verschluesseln(android.app.Activity a, final PluginCall call, String daten) throws Exception {
            javax.crypto.KeyGenerator g = javax.crypto.KeyGenerator.getInstance(
                android.security.keystore.KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
            android.security.keystore.KeyGenParameterSpec.Builder b = new android.security.keystore.KeyGenParameterSpec.Builder(SchlossPlugin.name(call),
                android.security.keystore.KeyProperties.PURPOSE_ENCRYPT | android.security.keystore.KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(android.security.keystore.KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(android.security.keystore.KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .setUserAuthenticationRequired(true);
            if (Build.VERSION.SDK_INT >= 30) {
                b.setUserAuthenticationParameters(0, android.security.keystore.KeyProperties.AUTH_BIOMETRIC_STRONG
                    | android.security.keystore.KeyProperties.AUTH_DEVICE_CREDENTIAL);
            }
            g.init(b.build());
            javax.crypto.SecretKey k = g.generateKey();
            javax.crypto.Cipher c = javax.crypto.Cipher.getInstance("AES/GCM/NoPadding");
            c.init(javax.crypto.Cipher.ENCRYPT_MODE, k);
            final byte[] klar = daten.getBytes(java.nio.charset.StandardCharsets.UTF_8);
            fragen(a, call, c, new Weiter() {
                @Override
                public void tun(javax.crypto.Cipher c) throws Exception {
                    byte[] ct = c.doFinal(klar);
                    JSObject r = new JSObject();
                    r.put("iv", Base64.encodeToString(c.getIV(), Base64.NO_WRAP));
                    r.put("ct", Base64.encodeToString(ct, Base64.NO_WRAP));
                    call.resolve(r);
                }
            });
        }

        static void entschluesseln(android.app.Activity a, final PluginCall call) throws Exception {
            java.security.KeyStore ks = java.security.KeyStore.getInstance("AndroidKeyStore");
            ks.load(null);
            java.security.Key k = ks.getKey(SchlossPlugin.name(call), null);
            if (k == null) {
                call.reject("ungueltig");
                return;
            }
            byte[] iv = Base64.decode(call.getString("iv", ""), Base64.NO_WRAP);
            final byte[] ct = Base64.decode(call.getString("ct", ""), Base64.NO_WRAP);
            javax.crypto.Cipher c = javax.crypto.Cipher.getInstance("AES/GCM/NoPadding");
            c.init(javax.crypto.Cipher.DECRYPT_MODE, k, new javax.crypto.spec.GCMParameterSpec(128, iv));
            fragen(a, call, c, new Weiter() {
                @Override
                public void tun(javax.crypto.Cipher c) throws Exception {
                    JSObject r = new JSObject();
                    r.put("daten", new String(c.doFinal(ct), java.nio.charset.StandardCharsets.UTF_8));
                    call.resolve(r);
                }
            });
        }

        private static void fragen(android.app.Activity a, final PluginCall call, javax.crypto.Cipher c, final Weiter w) {
            android.hardware.biometrics.BiometricPrompt.Builder b = new android.hardware.biometrics.BiometricPrompt.Builder(a)
                .setTitle(call.getString("titel", "David’s APP"))
                .setSubtitle(call.getString("text", "David’s APP"));
            if (Build.VERSION.SDK_INT >= 30) {
                b.setAllowedAuthenticators(arten());
            } else {
                b.setNegativeButton(call.getString("abbrechen", "Abbrechen"), a.getMainExecutor(), new android.content.DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(android.content.DialogInterface d, int i) {
                        call.reject("abbruch");
                    }
                });
            }
            if (Build.VERSION.SDK_INT >= 29) {
                b.setConfirmationRequired(false);
            }
            b.build().authenticate(new android.hardware.biometrics.BiometricPrompt.CryptoObject(c), new android.os.CancellationSignal(), a.getMainExecutor(),
                new android.hardware.biometrics.BiometricPrompt.AuthenticationCallback() {
                    @Override
                    public void onAuthenticationSucceeded(android.hardware.biometrics.BiometricPrompt.AuthenticationResult r) {
                        try {
                            w.tun(r.getCryptoObject().getCipher());
                        } catch (Throwable e) {
                            call.reject("ungueltig: " + e);
                        }
                    }

                    @Override
                    public void onAuthenticationError(int code, CharSequence text) {
                        call.reject("abbruch " + code + ": " + text);
                    }
                });
        }
    }

    /**
     * 8. Teilen und Kurzbefehle (2.31): Plugin «Eingang». Nimmt entgegen, was andere Apps an David’s APP senden («Teilen»:
     *    Text, Bilder, PDF, Kontakte), und die Kurzbefehle am App-Symbol (gedrückt halten). Die App holt es nach dem Entsperren ab.
     */
    @CapacitorPlugin(name = "Eingang")
    public static class EingangPlugin extends Plugin {
        private static final String KURZ = "io.github.seededshee.servicemappe.KURZ";
        private static final long HOECHSTENS = 30L * 1024 * 1024;
        private final java.util.ArrayList<Object[]> wartet = new java.util.ArrayList<>();

        @Override
        public void load() {
            nimm(getActivity().getIntent());
        }

        @Override
        protected void handleOnNewIntent(Intent i) {
            super.handleOnNewIntent(i);
            nimm(i);
        }

        @SuppressWarnings("deprecation")
        private void nimm(Intent i) {
            try {
                if (i == null || i.getAction() == null || (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) {
                    return;
                }
                String a = i.getAction();
                synchronized (wartet) {
                    if (KURZ.equals(a)) {
                        wartet.add(new Object[]{"kurz", i.getStringExtra("wert"), null, null});
                    } else if (Intent.ACTION_SEND.equals(a) || Intent.ACTION_SEND_MULTIPLE.equals(a)) {
                        java.util.ArrayList<Uri> u = new java.util.ArrayList<>();
                        if (Intent.ACTION_SEND.equals(a)) {
                            Uri x = i.getParcelableExtra(Intent.EXTRA_STREAM);
                            if (x != null) {
                                u.add(x);
                            }
                        } else {
                            java.util.ArrayList<Uri> l = i.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
                            if (l != null) {
                                u.addAll(l);
                            }
                        }
                        CharSequence t = i.getCharSequenceExtra(Intent.EXTRA_TEXT);
                        if (u.isEmpty() && t != null && t.length() > 0) {
                            wartet.add(new Object[]{"text", t.toString(), i.getStringExtra(Intent.EXTRA_SUBJECT), null});
                        }
                        for (int n = 0; n < u.size() && n < 20; n++) {
                            wartet.add(new Object[]{"datei", null, null, u.get(n)});
                        }
                    } else if (Intent.ACTION_VIEW.equals(a) && i.getData() != null && "content".equals(i.getData().getScheme())) {
                        wartet.add(new Object[]{"datei", null, null, i.getData()});     // 2.46: Abgleich-Datei angetippt
                    } else {
                        return;
                    }
                }
                getActivity().setIntent(new Intent(Intent.ACTION_MAIN));
                getBridge().triggerWindowJSEvent("davidsapp-eingang");
            } catch (Exception e) {
                // Nichts Brauchbares dabei
            }
        }

        /** Text aus der Zwischenablage, nur auf Tippen («Adresse einfügen»): {text} */
        @PluginMethod
        public void zwischenablage(PluginCall call) {
            JSObject r = new JSObject();
            String t = "";
            try {
                android.content.ClipboardManager m = (android.content.ClipboardManager) getContext().getSystemService(android.content.Context.CLIPBOARD_SERVICE);
                android.content.ClipData d = m == null ? null : m.getPrimaryClip();
                if (d != null && d.getItemCount() > 0) {
                    CharSequence x = d.getItemAt(0).coerceToText(getContext());
                    if (x != null) {
                        t = x.length() > 8000 ? x.subSequence(0, 8000).toString() : x.toString();
                    }
                }
            } catch (Exception e) {
                // Nichts da oder nicht lesbar: Dann fügt man von Hand ein
            }
            r.put("text", t);
            call.resolve(r);
        }

        /** Alles abholen: {liste:[{art:'text',text,betreff},{art:'datei',name,mime,daten},{art:'kurz',wert}]} */
        @PluginMethod
        public void holen(PluginCall call) {
            java.util.ArrayList<Object[]> l;
            synchronized (wartet) {
                l = new java.util.ArrayList<>(wartet);
                wartet.clear();
            }
            JSArray aus = new JSArray();
            for (Object[] x : l) {
                JSObject o = new JSObject();
                o.put("art", (String) x[0]);
                if ("kurz".equals(x[0])) {
                    o.put("wert", (String) x[1]);
                } else if ("text".equals(x[0])) {
                    o.put("text", (String) x[1]);
                    o.put("betreff", x[2] == null ? "" : (String) x[2]);
                } else {
                    try {
                        datei((Uri) x[3], o);
                    } catch (Throwable e) {
                        o.put("fehler", String.valueOf(e.getMessage()));
                    }
                }
                aus.put(o);
            }
            JSObject r = new JSObject();
            r.put("liste", aus);
            call.resolve(r);
        }

        private void datei(Uri u, JSObject o) throws Exception {
            ContentResolver cr = getContext().getContentResolver();
            String name = "";
            if ("file".equals(u.getScheme())) {
                throw new Exception("Datei nicht lesbar");     // nur Inhalte, die eine andere App ausdrücklich freigibt
            }
            Cursor c = cr.query(u, new String[]{android.provider.OpenableColumns.DISPLAY_NAME}, null, null, null);
            if (c != null) {
                try {
                    if (c.moveToFirst() && !c.isNull(0)) {
                        name = c.getString(0);
                    }
                } finally {
                    c.close();
                }
            }
            InputStream in = cr.openInputStream(u);
            if (in == null) {
                throw new Exception("Datei nicht lesbar");
            }
            ByteArrayOutputStream b = new ByteArrayOutputStream();
            try {
                byte[] p = new byte[65536];
                int n;
                while ((n = in.read(p)) > 0) {
                    b.write(p, 0, n);
                    if (b.size() > HOECHSTENS) {
                        throw new Exception("Datei zu gross");
                    }
                }
            } finally {
                in.close();
            }
            String m = cr.getType(u);
            o.put("name", name);
            o.put("mime", m == null ? "" : m);
            o.put("daten", Base64.encodeToString(b.toByteArray(), Base64.NO_WRAP));
        }

        /** Kurzbefehle am App-Symbol, in der Sprache der App: {liste:[{id,kurz,lang}]} */
        @PluginMethod
        public void kurzwege(PluginCall call) {
            try {
                if (Build.VERSION.SDK_INT >= 25) {
                    android.content.Context x = getContext();
                    android.content.pm.ShortcutManager m = x.getSystemService(android.content.pm.ShortcutManager.class);
                    java.util.ArrayList<android.content.pm.ShortcutInfo> l = new java.util.ArrayList<>();
                    JSArray w = call.getArray("liste");
                    for (int n = 0; m != null && w != null && n < w.length() && n < 4; n++) {
                        org.json.JSONObject o = w.getJSONObject(n);
                        String id = o.getString("id");
                        Intent i = new Intent(KURZ, null, x, MainActivity.class).putExtra("wert", id);
                        int bild = x.getResources().getIdentifier("kurz_" + id, "drawable", x.getPackageName());
                        android.content.pm.ShortcutInfo.Builder b = new android.content.pm.ShortcutInfo.Builder(x, id)
                            .setShortLabel(o.getString("kurz")).setLongLabel(o.optString("lang", o.getString("kurz"))).setIntent(i).setRank(n);
                        if (bild != 0) {
                            b.setIcon(android.graphics.drawable.Icon.createWithResource(x, bild));
                        }
                        l.add(b.build());
                    }
                    if (m != null) {
                        m.setDynamicShortcuts(l);
                    }
                }
            } catch (Exception e) {
                // Kurzbefehle sind nur eine Abkürzung
            }
            call.resolve();
        }
    }
    // SCHLOSS-ENDE
}
