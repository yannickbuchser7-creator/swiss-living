package ch.organisierd.app;

import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import java.util.HashMap;
import java.util.Map;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(OrgTextPlugin.class);
        registerPlugin(OrgSharePlugin.class);
        registerPlugin(OrgContactsPlugin.class);
        registerPlugin(OrgLockPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        if (getBridge() != null) getBridge().setWebViewClient(new OrgWebViewClient(getBridge()));
    }

    /**
     * Wie in der Web-App:
     * - Dropbox-Anmeldung läuft in der App. Dropbox leitet danach auf https://organisierd.ch/?code=…
     *   zurück; diese Adresse wird auf die App selbst umgebogen, damit die Verbindung hier ankommt.
     * - Eigene Seiten bekommen dieselben Kopfzeilen wie im Web (COOP/COEP). Damit darf die
     *   Spracheingabe mehrere Prozessorkerne nutzen, wie im Browser.
     */
    static class OrgWebViewClient extends BridgeWebViewClient {
        private final Bridge bridge;

        OrgWebViewClient(Bridge bridge) {
            super(bridge);
            this.bridge = bridge;
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri u = request.getUrl();
            String host = u.getHost() == null ? "" : u.getHost().toLowerCase();
            String scheme = u.getScheme() == null ? "" : u.getScheme();
            if ("https".equals(scheme) && (host.equals("organisierd.ch") || host.equals("www.organisierd.ch"))
                && u.getQueryParameter("state") != null
                && (u.getQueryParameter("code") != null || u.getQueryParameter("error") != null)) {
                view.loadUrl(bridge.getLocalUrl() + "/?" + u.getEncodedQuery());
                return true;
            }
            if ("https".equals(scheme) && (host.equals("dropbox.com") || host.endsWith(".dropbox.com"))) {
                return false; // Anmeldung bei Dropbox in der App anzeigen
            }
            if (!request.isForMainFrame() && ("https".equals(scheme) || "http".equals(scheme))) {
                return false; // Rahmen innerhalb einer Seite (z. B. Prüfung «Ich bin kein Roboter») nicht im Browser öffnen
            }
            return super.shouldOverrideUrlLoading(view, request);
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            WebResourceResponse res = super.shouldInterceptRequest(view, request);
            if (res == null) return null;
            try {
                Uri u = request.getUrl();
                Uri app = Uri.parse(bridge.getLocalUrl());
                if (app.getHost() != null && app.getHost().equals(u.getHost())) {
                    Map<String, String> h = new HashMap<>();
                    if (res.getResponseHeaders() != null) h.putAll(res.getResponseHeaders());
                    h.put("Cross-Origin-Opener-Policy", "same-origin");
                    h.put("Cross-Origin-Embedder-Policy", "require-corp");
                    res.setResponseHeaders(h);
                }
            } catch (Exception ignored) {}
            return res;
        }
    }
}
