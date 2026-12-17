package io.github.seededshee.servicemappe;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

/**
 * David’s APP: Dateien direkt in den Ordner «Download › Davids APP» des Handys speichern
 * (wie ein Download im Browser), statt den Teilen-Dialog zu öffnen.
 * Ab Android 10 über MediaStore (ohne Berechtigung), davor direkt in den öffentlichen Download-Ordner.
 */
@CapacitorPlugin(name = "SmDownload")
public class SmDownloadPlugin extends Plugin {

    private static final String ORDNER = "Davids APP";

    @PluginMethod
    public void save(PluginCall call) {
        String name = call.getString("name", "Datei");
        String mime = call.getString("mime", "application/octet-stream");
        String data = call.getString("data", "");
        try {
            byte[] bytes = Base64.decode(data, Base64.DEFAULT);
            String ort;
            if (Build.VERSION.SDK_INT >= 29) {
                ContentResolver cr = getContext().getContentResolver();
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/" + ORDNER);
                v.put(MediaStore.MediaColumns.IS_PENDING, 1);
                Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (uri == null) {
                    call.reject("MediaStore");
                    return;
                }
                OutputStream os = cr.openOutputStream(uri);
                if (os == null) {
                    call.reject("MediaStore");
                    return;
                }
                try {
                    os.write(bytes);
                } finally {
                    os.close();
                }
                ContentValues fertig = new ContentValues();
                fertig.put(MediaStore.MediaColumns.IS_PENDING, 0);
                cr.update(uri, fertig, null, null);
                ort = uri.toString();
            } else {
                File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), ORDNER);
                if (!dir.exists() && !dir.mkdirs()) {
                    call.reject("Ordner");
                    return;
                }
                File f = new File(dir, name);
                if (f.exists()) {
                    String basis = name, endung = "";
                    int p = name.lastIndexOf('.');
                    if (p > 0) {
                        basis = name.substring(0, p);
                        endung = name.substring(p);
                    }
                    for (int i = 2; f.exists(); i++) {
                        f = new File(dir, basis + " (" + i + ")" + endung);
                    }
                }
                FileOutputStream fos = new FileOutputStream(f);
                try {
                    fos.write(bytes);
                } finally {
                    fos.close();
                }
                ort = f.getAbsolutePath();
            }
            JSObject r = new JSObject();
            r.put("ort", ort);
            call.resolve(r);
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }
}
