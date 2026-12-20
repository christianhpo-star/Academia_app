package br.com.forja.app;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/** Opt-in local contextual notifications. No background alarms or external push. */
@CapacitorPlugin(
    name = "ForjaNotifications",
    permissions = {
        @Permission(strings = { Manifest.permission.POST_NOTIFICATIONS }, alias = "notifications")
    }
)
public class ForjaNotificationsPlugin extends Plugin {
    private static final String CHANNEL_ID = "forja-contextual";

    private void ensureChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = (NotificationManager) getContext().getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null && nm.getNotificationChannel(CHANNEL_ID) == null) {
                NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID,
                    "Lembretes do FORJA",
                    NotificationManager.IMPORTANCE_DEFAULT
                );
                ch.setDescription("Sugestoes opcionais de recuperacao e revisao de dados");
                nm.createNotificationChannel(ch);
            }
        }
    }

    private boolean isGranted() {
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) {
            return false;
        }
        return NotificationManagerCompat.from(getContext()).areNotificationsEnabled();
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject out = new JSObject();
        out.put("status", isGranted() ? "granted" : "denied");
        call.resolve(out);
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        if (isGranted() || Build.VERSION.SDK_INT < 33) {
            status(call);
            return;
        }
        requestPermissionForAlias("notifications", call, "permCallback");
    }

    @PermissionCallback
    private void permCallback(PluginCall call) {
        status(call);
    }

    @PluginMethod
    public void showContextual(PluginCall call) {
        if (!isGranted()) {
            JSObject out = new JSObject();
            out.put("status", "denied");
            call.resolve(out);
            return;
        }
        String id = call.getString("id", "");
        String title = call.getString("title", "");
        String body = call.getString("body", "");
        if (!id.matches("^[a-z0-9-]{1,40}$") || title.isEmpty() || body.isEmpty()) {
            call.reject("invalid_notification_payload");
            return;
        }
        if (title.length() > 120) title = title.substring(0, 120);
        if (body.length() > 300) body = body.substring(0, 300);
        ensureChannel();
        Intent intent = new Intent(getContext(), MainActivity.class);
        intent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(
            getContext(),
            0,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        NotificationCompat.Builder builder = new NotificationCompat.Builder(getContext(), CHANNEL_ID)
            .setSmallIcon(getContext().getApplicationInfo().icon)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setAutoCancel(true)
            .setContentIntent(pi);
        NotificationManagerCompat.from(getContext()).notify(id.hashCode() & 0x7fffffff, builder.build());
        JSObject out = new JSObject();
        out.put("status", "shown");
        call.resolve(out);
    }
}
