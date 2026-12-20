package ch.organisierd.app;

import android.content.ContentResolver;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;
import androidx.core.content.FileProvider;

/**
 * «Öffnen mit» und «Teilen mit Organisierd»: kopiert die Datei (PDF oder Bild) in den
 * App-Zwischenspeicher, damit die Web-Seite sie lesen kann. Nichts wird gesendet.
 */
@CapacitorPlugin(name = "OrgShare")
public class OrgSharePlugin extends Plugin {

    private JSArray pending = new JSArray();

    @Override
    public void load() {
        if (getActivity() != null) handle(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        if (handle(intent)) {
            notifyListeners("shared", new JSObject(), true);
        }
    }

    @PluginMethod
    public void take(PluginCall call) {
        JSObject out = new JSObject();
        out.put("files", pending);
        pending = new JSArray();
        call.resolve(out);
    }

    /** Datei mit passender App öffnen (z. B. .ics im Kalender), wie ein Download im Browser. */
    @PluginMethod
    public void open(PluginCall call) {
        String path = call.getString("path");
        String type = call.getString("type", "*/*");
        if (path == null) { call.reject("Kein Pfad"); return; }
        try {
            Uri src = Uri.parse(path);
            File f = new File(src.getPath());
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(uri, type);
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (android.content.ActivityNotFoundException e) {
            call.reject("Keine passende App");
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @SuppressWarnings("deprecation")
    private boolean handle(Intent intent) {
        if (intent == null) return false;
        String action = intent.getAction();
        List<Uri> uris = new ArrayList<>();
        try {
            if (Intent.ACTION_SEND.equals(action)) {
                Uri u = intent.getParcelableExtra(Intent.EXTRA_STREAM);
                if (u != null) uris.add(u);
            } else if (Intent.ACTION_SEND_MULTIPLE.equals(action)) {
                ArrayList<Uri> list = intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
                if (list != null) uris.addAll(list);
            } else if (Intent.ACTION_VIEW.equals(action) && intent.getData() != null) {
                String sc = intent.getData().getScheme();
                if ("content".equals(sc) || "file".equals(sc)) uris.add(intent.getData());
            }
        } catch (Exception ignored) {}
        if (uris.isEmpty()) return false;
        // Nicht nochmals verarbeiten, wenn Android die Ansicht neu aufbaut
        intent.setAction(Intent.ACTION_MAIN);
        intent.removeExtra(Intent.EXTRA_STREAM);
        intent.setData(null);
        ContentResolver cr = getContext().getContentResolver();
        File dir = new File(getContext().getCacheDir(), "geteilt");
        dir.mkdirs();
        int n = 0;
        for (Uri u : uris) {
            if (n >= 20) break;
            try {
                String name = displayName(cr, u);
                String type = cr.getType(u);
                if (type == null) type = intent.getType();
                File f = new File(dir, System.currentTimeMillis() + "-" + n + "-" + safe(name));
                try (InputStream in = cr.openInputStream(u); OutputStream out = new FileOutputStream(f)) {
                    if (in == null) continue;
                    byte[] buf = new byte[65536];
                    int r;
                    while ((r = in.read(buf)) > 0) out.write(buf, 0, r);
                }
                JSObject o = new JSObject();
                o.put("path", Uri.fromFile(f).toString());
                o.put("name", name);
                o.put("type", type == null ? "" : type);
                pending.put(o);
                n++;
            } catch (Exception ignored) {}
        }
        return n > 0;
    }

    private static String displayName(ContentResolver cr, Uri u) {
        String name = null;
        try (Cursor c = cr.query(u, new String[] {OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst()) name = c.getString(0);
        } catch (Exception ignored) {}
        if (name == null || name.isEmpty()) name = u.getLastPathSegment();
        if (name == null || name.isEmpty()) name = "Dokument";
        return name;
    }

    private static String safe(String s) {
        String t = s.replaceAll("[\\\\/:*?\"<>|]", "_");
        return t.length() > 80 ? t.substring(t.length() - 80) : t;
    }
}
