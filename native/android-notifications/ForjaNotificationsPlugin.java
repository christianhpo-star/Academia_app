package br.com.forja.app;

import android.Manifest;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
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

/** Opt-in local contextual notifications. Local rest alarms only, no external push. */
@CapacitorPlugin(
    name = "ForjaNotifications",
    permissions = {
        @Permission(strings = { Manifest.permission.POST_NOTIFICATIONS }, alias = "notifications")
    }
)
public class ForjaNotificationsPlugin extends Plugin {
    // Nome do arquivo de preferências do descanso; o canal agora é ForjaScheduler.REST_CHANNEL.
    private static final String REST_STORE = "forja-rest";
    private static final int REST_ID = 78241;
    private static final android.os.Handler MAIN = new android.os.Handler(android.os.Looper.getMainLooper());
    private static Runnable callback;
    private String pendingRoute = "";

    // All operations, including broadcast delivery, are serialized on the main thread.
    private static PendingIntent alarmIntent(Context context, long deadline) {
        Intent intent = new Intent(context, RestReceiver.class).putExtra("deadline", deadline);
        return PendingIntent.getBroadcast(context, REST_ID, intent,
            PendingIntent.FLAG_CANCEL_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void clearRest(Context context) {
        if (callback != null) MAIN.removeCallbacks(callback);
        callback = null;
        context.getSharedPreferences(REST_STORE, 0).edit().remove("deadline").apply();
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pending = PendingIntent.getBroadcast(context, REST_ID,
            new Intent(context, RestReceiver.class), PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
        if (pending != null) {
            if (alarms != null) alarms.cancel(pending);
            pending.cancel();
        }
        NotificationManagerCompat.from(context).cancel(REST_ID);
    }

    public static final class RestReceiver extends android.content.BroadcastReceiver {
        @Override public void onReceive(Context context, Intent intent) {
            deliver(context, intent.getLongExtra("deadline", 0L));
        }
    }

    private static void deliver(Context context, long deadline) {
        if (deadline <= 0 || context.getSharedPreferences(REST_STORE, 0).getLong("deadline", 0L) != deadline) return;
        android.content.SharedPreferences saved = context.getSharedPreferences(REST_STORE, 0);
        String title = saved.getString("title", "Descanso concluído");
        String body = saved.getString("body", "Toque para voltar ao treino.");
        String hero = saved.getString("hero", null);
        clearRest(context);
        // Avoid notifying a stale interval after prolonged sleep, while still delivering Doze-delayed fallbacks.
        if (android.os.SystemClock.elapsedRealtime() - deadline > 300000L) return;
        ForjaScheduler.ensureChannels(context);
        ForjaScheduler.post(context, REST_ID,
            ForjaScheduler.builder(context, ForjaScheduler.REST_CHANNEL, title, body, hero, "workout")
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setTimeoutAfter(60000L));
    }

    private static void result(PluginCall call, String value) {
        JSObject out = new JSObject();
        out.put("status", value);
        call.resolve(out);
    }

    @PluginMethod public void canScheduleExactAlarms(PluginCall call) {
        if (Build.VERSION.SDK_INT < 31) { result(call, "granted"); return; }
        AlarmManager alarms = (AlarmManager) getContext().getSystemService(Context.ALARM_SERVICE);
        result(call, alarms != null && alarms.canScheduleExactAlarms() ? "granted" : "denied");
    }

    @PluginMethod public void openExactAlarmSettings(PluginCall call) {
        if (Build.VERSION.SDK_INT < 31) { result(call, "unsupported"); return; }
        try {
            Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                Uri.parse("package:" + getContext().getPackageName()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            result(call, "opened");
        } catch (RuntimeException err) {
            result(call, "unavailable");
        }
    }

    @PluginMethod public void cancelRest(PluginCall call) {
        Context app = getContext().getApplicationContext();
        MAIN.post(() -> { clearRest(app); result(call, "cancelled"); });
    }

    @PluginMethod public void scheduleRest(PluginCall call) {
        Context app = getContext().getApplicationContext();
        final Long endAt = call.getLong("endAt");
        MAIN.post(() -> {
            clearRest(app);
            long delay = endAt == null ? 0L : endAt - System.currentTimeMillis();
            if (delay <= 0 || delay > 180000L) { result(call, "expired"); return; }
            if (!isGranted()) { result(call, "denied"); return; }
            ForjaScheduler.ensureChannels(app);
            if (ForjaScheduler.blocked(app, ForjaScheduler.REST_CHANNEL)) { result(call, "blocked"); return; }
            long deadline = android.os.SystemClock.elapsedRealtime() + delay;
            app.getSharedPreferences(REST_STORE, 0).edit().putLong("deadline", deadline)
                .putString("title", ForjaScheduler.clip(call.getString("title", "Descanso concluído"), 120))
                .putString("body", ForjaScheduler.clip(call.getString("body", "Toque para voltar ao treino."), 300))
                .putString("hero", call.getString("hero", ""))
                .commit();
            // Fast path while the phone is awake. AlarmManager also covers a suspended WebView or process.
            callback = () -> deliver(app, deadline);
            MAIN.postDelayed(callback, delay);
            AlarmManager alarms = (AlarmManager) app.getSystemService(Context.ALARM_SERVICE);
            try {
                if (alarms == null) { result(call, "limited"); return; }
                PendingIntent pending = alarmIntent(app, deadline);
                if (Build.VERSION.SDK_INT >= 31 && !alarms.canScheduleExactAlarms()) {
                    alarms.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, deadline, pending);
                    result(call, "limited");
                    return;
                } else if (Build.VERSION.SDK_INT >= 23) {
                    alarms.setExactAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, deadline, pending);
                } else {
                    alarms.setExact(AlarmManager.ELAPSED_REALTIME_WAKEUP, deadline, pending);
                }
                result(call, "scheduled");
            } catch (SecurityException denied) { result(call, "limited"); }
        });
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
        ForjaScheduler.ensureChannels(getContext());
        ForjaScheduler.post(getContext(), id.hashCode() & 0x7fffffff,
            ForjaScheduler.builder(getContext(), ForjaScheduler.SUGGESTIONS_CHANNEL, title, body, null, null));
        result(call, "shown");
    }

    @Override public void load() {
        ForjaScheduler.ensureChannels(getContext());
        captureRoute(getActivity().getIntent());
    }

    @Override protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        if (captureRoute(intent)) notifyListeners("forjaRoute", new JSObject(), true);
    }

    /** Lê o destino do toque uma única vez; reabrir pelos recentes não repete a navegação. */
    private boolean captureRoute(Intent intent) {
        if (intent == null) return false;
        String route = intent.getStringExtra(ForjaScheduler.ROUTE_EXTRA);
        String token = intent.getStringExtra(ForjaScheduler.TOKEN_EXTRA);
        intent.removeExtra(ForjaScheduler.ROUTE_EXTRA);
        intent.removeExtra(ForjaScheduler.TOKEN_EXTRA);
        if ((intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return false;
        if (!ForjaScheduler.validRoute(route)) return false;
        // removeExtra só altera esta cópia: depois de o Android matar o processo, o pedido volta igual.
        if (token != null) {
            android.content.SharedPreferences used = getContext().getSharedPreferences("forja-route", 0);
            String history = NotificationPolicy.consume(used.getString("seen", ""), token);
            if (history == null) return false;
            used.edit().putString("seen", history).apply();
        }
        pendingRoute = route;
        return true;
    }

    @PluginMethod public void consumeRoute(PluginCall call) {
        JSObject out = new JSObject();
        out.put("route", pendingRoute);
        pendingRoute = "";
        call.resolve(out);
    }

    @PluginMethod public void schedulePlan(PluginCall call) {
        Context app = getContext().getApplicationContext();
        if (!isGranted()) {
            // Um plano guardado ficaria velho e voltaria se a permissão fosse concedida depois.
            ForjaScheduler.cancel(app);
            result(call, "denied");
            return;
        }
        ForjaScheduler.ensureChannels(app);
        int count = ForjaScheduler.replace(app, call.getArray("items"));
        JSObject out = new JSObject();
        out.put("status", count > 0 ? "scheduled" : "empty");
        out.put("count", count);
        call.resolve(out);
    }

    @PluginMethod public void cancelPlan(PluginCall call) {
        ForjaScheduler.cancel(getContext().getApplicationContext());
        result(call, "cancelled");
    }

    @PluginMethod public void testNotification(PluginCall call) {
        if (!isGranted()) { result(call, "denied"); return; }
        String type = call.getString("type", "");
        String title = call.getString("title", "");
        String body = call.getString("body", "");
        if (!type.matches("^(rest|meal|recovery|routine)$") || title.isEmpty() || body.isEmpty()) {
            call.reject("invalid_notification_payload");
            return;
        }
        Context app = getContext().getApplicationContext();
        ForjaScheduler.ensureChannels(app);
        String channel = ForjaScheduler.channelFor(type);
        if (ForjaScheduler.blocked(app, channel)) { result(call, "blocked"); return; }
        boolean shown = ForjaScheduler.post(app, ("test-" + type).hashCode() & 0x7fffffff,
            ForjaScheduler.builder(app, channel, ForjaScheduler.clip(title, 120), ForjaScheduler.clip(body, 300),
                call.getString("hero", null), call.getString("route", null)));
        result(call, shown ? "shown" : "denied");
    }
}
