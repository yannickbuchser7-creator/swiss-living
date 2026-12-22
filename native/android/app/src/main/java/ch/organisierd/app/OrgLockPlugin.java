package ch.organisierd.app;

import androidx.annotation.NonNull;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * App-Sperre: Fingerabdruck, Gesicht oder die Gerätesperre des Handys.
 * Die Prüfung macht Android selbst, die App erhält nur «ja» oder «nein».
 */
@CapacitorPlugin(name = "OrgLock")
public class OrgLockPlugin extends Plugin {

    private static final int ALLOWED =
        BiometricManager.Authenticators.BIOMETRIC_WEAK | BiometricManager.Authenticators.DEVICE_CREDENTIAL;

    private static JSObject answer(boolean ok) {
        JSObject out = new JSObject();
        out.put("ok", ok);
        return out;
    }

    @PluginMethod
    public void available(PluginCall call) {
        call.resolve(answer(BiometricManager.from(getContext()).canAuthenticate(ALLOWED) == BiometricManager.BIOMETRIC_SUCCESS));
    }

    @PluginMethod
    public void check(PluginCall call) {
        String title = call.getString("title", "Organisierd entsperren");
        getActivity().runOnUiThread(() -> {
            try {
                BiometricPrompt prompt = new BiometricPrompt(
                    getActivity(),
                    ContextCompat.getMainExecutor(getContext()),
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                            call.resolve(answer(true));
                        }

                        @Override
                        public void onAuthenticationError(int code, @NonNull CharSequence message) {
                            call.resolve(answer(false));
                        }
                    }
                );
                prompt.authenticate(
                    new BiometricPrompt.PromptInfo.Builder().setTitle(title).setAllowedAuthenticators(ALLOWED).build()
                );
            } catch (Exception e) {
                call.reject("Prüfung nicht möglich: " + e.getMessage());
            }
        });
    }
}
