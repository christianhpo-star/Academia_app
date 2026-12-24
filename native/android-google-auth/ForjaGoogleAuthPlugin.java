package br.com.forja.app;

import android.content.Intent;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.signin.GoogleSignIn;
import com.google.android.gms.auth.api.signin.GoogleSignInAccount;
import com.google.android.gms.auth.api.signin.GoogleSignInClient;
import com.google.android.gms.auth.api.signin.GoogleSignInOptions;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.common.api.CommonStatusCodes;
import com.google.android.gms.tasks.Task;

/** Native Google Sign-In bridge for Capacitor WebView, returning an OAuth ID token for Firebase Auth. */
@CapacitorPlugin(name = "ForjaGoogleAuth")
public class ForjaGoogleAuthPlugin extends Plugin {
    private static final int STATUS_SIGN_IN_CANCELLED = 12501;

    private GoogleSignInClient buildClient(String webClientId) {
        GoogleSignInOptions gso = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
            .requestIdToken(webClientId)
            .requestEmail()
            .build();
        return GoogleSignIn.getClient(getActivity(), gso);
    }

    @PluginMethod
    public void signIn(PluginCall call) {
        String clientId = call.getString("clientId", "");
        if (clientId == null || clientId.trim().isEmpty()) {
            JSObject err = new JSObject();
            err.put("ok", false);
            err.put("message", "Missing Google Web Client ID.");
            call.resolve(err);
            return;
        }
        GoogleSignInClient client = buildClient(clientId.trim());
        // Clear cached GoogleSignInAccount so the account picker is shown when switching accounts.
        client.signOut().addOnCompleteListener(getActivity(), ignored -> {
            Intent intent = client.getSignInIntent();
            startActivityForResult(call, intent, "handleSignInResult");
        });
    }

    @ActivityCallback
    private void handleSignInResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        JSObject out = new JSObject();
        if (result == null || result.getData() == null) {
            out.put("ok", false);
            out.put("cancelled", true);
            call.resolve(out);
            return;
        }
        try {
            Task<GoogleSignInAccount> task = GoogleSignIn.getSignedInAccountFromIntent(result.getData());
            GoogleSignInAccount account = task.getResult(ApiException.class);
            String idToken = account != null ? account.getIdToken() : null;
            if (idToken == null || idToken.trim().isEmpty()) {
                out.put("ok", false);
                out.put("message", "Google Sign-In returned an empty ID token.");
                call.resolve(out);
                return;
            }
            out.put("ok", true);
            out.put("idToken", idToken);
            out.put("email", account.getEmail() != null ? account.getEmail() : "");
            out.put("displayName", account.getDisplayName() != null ? account.getDisplayName() : "");
            call.resolve(out);
        } catch (ApiException e) {
            int code = e.getStatusCode();
            out.put("ok", false);
            out.put("code", code);
            out.put("cancelled", code == STATUS_SIGN_IN_CANCELLED || code == CommonStatusCodes.CANCELED);
            out.put("message", e.getMessage() != null ? e.getMessage() : "Google Sign-In failed.");
            call.resolve(out);
        }
    }

    @PluginMethod
    public void signOut(PluginCall call) {
        String clientId = call.getString("clientId", "");
        if (clientId == null || clientId.trim().isEmpty()) {
            JSObject ok = new JSObject();
            ok.put("ok", true);
            call.resolve(ok);
            return;
        }
        buildClient(clientId.trim()).signOut().addOnCompleteListener(getActivity(), ignored -> {
            JSObject ok = new JSObject();
            ok.put("ok", true);
            call.resolve(ok);
        });
    }
}
