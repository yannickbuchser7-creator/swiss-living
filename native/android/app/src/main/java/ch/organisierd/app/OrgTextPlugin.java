package ch.organisierd.app;

import android.graphics.Rect;
import android.net.Uri;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;

/**
 * Texterkennung mit Google ML Kit (lateinische Schrift, Modell in der App enthalten).
 * Läuft vollständig auf dem Handy; das Bild verlässt das Gerät nicht.
 */
@CapacitorPlugin(name = "OrgText")
public class OrgTextPlugin extends Plugin {

    private TextRecognizer recognizer;

    private TextRecognizer get() {
        if (recognizer == null) recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
        return recognizer;
    }

    @PluginMethod
    public void read(PluginCall call) {
        String path = call.getString("path");
        if (path == null || path.isEmpty()) {
            call.reject("Kein Bild angegeben");
            return;
        }
        InputImage image;
        try {
            image = InputImage.fromFilePath(getContext(), Uri.parse(path));
        } catch (Exception e) {
            call.reject("Bild nicht lesbar: " + e.getMessage());
            return;
        }
        get().process(image)
            .addOnSuccessListener(result -> {
                JSObject out = new JSObject();
                out.put("text", result.getText());
                JSArray lines = new JSArray();
                for (Text.TextBlock block : result.getTextBlocks()) {
                    for (Text.Line line : block.getLines()) {
                        JSObject l = new JSObject();
                        l.put("t", line.getText());
                        l.put("c", (double) line.getConfidence());
                        Rect r = line.getBoundingBox();
                        if (r != null) {
                            l.put("x", r.left);
                            l.put("y", r.top);
                            l.put("h", r.height());
                        }
                        lines.put(l);
                    }
                }
                out.put("lines", lines);
                out.put("w", image.getWidth());
                out.put("hh", image.getHeight());
                call.resolve(out);
            })
            .addOnFailureListener(e -> call.reject("Texterkennung fehlgeschlagen: " + e.getMessage()));
    }

    @Override
    protected void handleOnDestroy() {
        if (recognizer != null) recognizer.close();
        recognizer = null;
    }
}
