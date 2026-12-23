package ch.organisierd.app;

import android.content.ClipData;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import android.print.PageRange;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintDocumentInfo;
import android.print.PrintManager;
import android.provider.OpenableColumns;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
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

    /**
     * Öffnet eine neue E-Mail in der Mail-App, ausgefüllt mit Empfänger, Betreff, Text und PDF.
     * Gesendet wird nichts: Das macht die Person selbst in der Mail-App.
     * Nur Apps, die «mailto:» verstehen, kommen in Frage (keine Messenger).
     */
    @PluginMethod
    @SuppressWarnings("deprecation")
    public void mail(PluginCall call) {
        String to = call.getString("to", "");
        String subject = call.getString("subject", "");
        String body = call.getString("body", "");
        JSArray paths = call.getArray("paths", new JSArray());
        try {
            ArrayList<Uri> uris = new ArrayList<>();
            for (int k = 0; k < paths.length(); k++) uris.add(fileUri(paths.getString(k)));
            Intent plain = new Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:" + Uri.encode(to, "@")
                + "?subject=" + Uri.encode(subject) + "&body=" + Uri.encode(body.replace("\n", "\r\n"))));
            PackageManager pm = getContext().getPackageManager();
            Intent frage = new Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:"));
            ResolveInfo std = pm.resolveActivity(frage, PackageManager.MATCH_DEFAULT_ONLY);
            String standard = std == null || std.activityInfo == null ? "" : std.activityInfo.packageName;
            Set<String> apps = new LinkedHashSet<>();
            for (ResolveInfo r : pm.queryIntentActivities(frage, PackageManager.MATCH_DEFAULT_ONLY)) {
                if (r.activityInfo != null) apps.add(r.activityInfo.packageName);
            }
            List<Intent> list = new ArrayList<>();
            if (!uris.isEmpty()) {
                for (String app : apps) {
                    Intent i = new Intent(uris.size() > 1 ? Intent.ACTION_SEND_MULTIPLE : Intent.ACTION_SEND);
                    i.setType("application/pdf");
                    i.setPackage(app);
                    if (i.resolveActivity(pm) == null) continue;
                    i.putExtra(Intent.EXTRA_EMAIL, new String[] {to});
                    i.putExtra(Intent.EXTRA_SUBJECT, subject);
                    i.putExtra(Intent.EXTRA_TEXT, body);
                    if (uris.size() > 1) i.putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris);
                    else i.putExtra(Intent.EXTRA_STREAM, uris.get(0));
                    ClipData clip = ClipData.newRawUri("", uris.get(0));
                    for (int k = 1; k < uris.size(); k++) clip.addItem(new ClipData.Item(uris.get(k)));
                    i.setClipData(clip);
                    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    // Hat die Person eine Standard-Mail-App gewählt, wird nicht nochmals gefragt.
                    if (app.equals(standard)) { list.clear(); list.add(i); break; }
                    list.add(i);
                }
            }
            JSObject out = new JSObject();
            out.put("attached", !list.isEmpty());
            if (list.size() == 1) {
                getActivity().startActivity(list.get(0));
            } else if (list.size() > 1) {
                Intent erste = list.remove(0);
                Intent chooser;
                if (list.size() <= 2) {
                    chooser = Intent.createChooser(erste, "Mit welcher Mail-App?");
                    chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, list.toArray(new Intent[0]));
                } else {
                    // Android zeigt höchstens zwei zusätzliche Einträge: Bei mehr Apps sucht das System selbst.
                    erste.setPackage(null);
                    erste.setSelector(frage);
                    chooser = Intent.createChooser(erste, "Mit welcher Mail-App?");
                }
                chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                getActivity().startActivity(chooser);
            } else {
                getActivity().startActivity(plain);
            }
            call.resolve(out);
        } catch (android.content.ActivityNotFoundException e) {
            call.reject("NOMAIL");
        } catch (Exception e) {
            call.reject(e.getMessage() == null ? "Fehler" : e.getMessage());
        }
    }

    /** Öffnet das Postfach in der Mail-App. Gelesen oder übergeben wird nichts. */
    @PluginMethod
    public void inbox(PluginCall call) {
        try {
            Intent i = Intent.makeMainSelectorActivity(Intent.ACTION_MAIN, Intent.CATEGORY_APP_EMAIL);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("NOMAIL");
        }
    }

    /** PDF mit dem Druckdialog von Android drucken. */
    @PluginMethod
    public void print(PluginCall call) {
        String path = call.getString("path");
        String name = call.getString("name", "Brief.pdf");
        if (path == null) { call.reject("Kein Pfad"); return; }
        final File file = new File(Uri.parse(path).getPath());
        getActivity().runOnUiThread(() -> {
            try {
                PrintManager pm = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
                if (pm == null) { call.reject("Drucken nicht möglich"); return; }
                PrintAttributes a4 = new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build();
                pm.print(name, new PdfAdapter(file, name), a4);
                call.resolve();
            } catch (Exception e) {
                call.reject("Drucken nicht möglich");
            }
        });
    }

    private static class PdfAdapter extends PrintDocumentAdapter {
        private final File file;
        private final String name;

        PdfAdapter(File file, String name) {
            this.file = file;
            this.name = name;
        }

        @Override
        public void onLayout(PrintAttributes alt, PrintAttributes neu, CancellationSignal stop, LayoutResultCallback cb, Bundle extras) {
            if (stop.isCanceled()) { cb.onLayoutCancelled(); return; }
            cb.onLayoutFinished(new PrintDocumentInfo.Builder(name).setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT).build(), !neu.equals(alt));
        }

        @Override
        public void onWrite(PageRange[] pages, ParcelFileDescriptor ziel, CancellationSignal stop, WriteResultCallback cb) {
            try (InputStream in = new FileInputStream(file); OutputStream out = new FileOutputStream(ziel.getFileDescriptor())) {
                byte[] buf = new byte[16384];
                int r;
                while ((r = in.read(buf)) > 0) out.write(buf, 0, r);
                cb.onWriteFinished(new PageRange[] {PageRange.ALL_PAGES});
            } catch (Exception e) {
                cb.onWriteFailed(e.getMessage());
            }
        }
    }

    private Uri fileUri(String path) {
        return FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", new File(Uri.parse(path).getPath()));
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
