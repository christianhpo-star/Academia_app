package br.com.forja.app;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import java.io.InputStream;
import java.util.*;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Canais, exibição e o alarme único que percorre o plano entregue pelo app. */
final class ForjaScheduler {
    static final String REST_CHANNEL = "forja-rest-v2";
    static final String SUGGESTIONS_CHANNEL = "forja-suggestions";
    static final String ROUTE_EXTRA = "forja_route";
    static final String TOKEN_EXTRA = "forja_route_token";
    static final String ACTION_ALARM = "br.com.forja.app.PLAN_ALARM";

    private static final String STORE = "forja-plan";
    private static final int ALARM_ID = 78242;
    private static final int MAX_ITEMS = 300;

    private ForjaScheduler() {}

    static boolean validRoute(String route) {
        return route != null && route.matches("^(workout|routine|meal:[a-z]+|knee:[A-Za-z0-9_-]{1,80})$");
    }

    static String channelFor(String type) {
        switch (type) {
            case "rest": return REST_CHANNEL;
            case "meal": return "forja-meals";
            case "recovery": return "forja-recovery";
            case "routine": return "forja-routine";
            default: return SUGGESTIONS_CHANNEL;
        }
    }

    static void ensureChannels(Context context) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return;
        // Som e vibração não mudam depois de criado o canal: identificadores novos e os antigos removidos.
        manager.deleteNotificationChannel("forja-rest");
        manager.deleteNotificationChannel("forja-contextual");
        channel(context, manager, REST_CHANNEL, "Fim do descanso", NotificationManager.IMPORTANCE_HIGH,
            "forja_rest", new long[] {0, 400, 150, 400, 150, 400});
        channel(context, manager, "forja-meals", "Refeições", NotificationManager.IMPORTANCE_DEFAULT,
            "forja_meal", new long[] {0, 120});
        channel(context, manager, "forja-recovery", "Recuperação", NotificationManager.IMPORTANCE_DEFAULT,
            "forja_recovery", new long[] {0, 200, 200, 200});
        channel(context, manager, "forja-routine", "Rotina pessoal", NotificationManager.IMPORTANCE_DEFAULT,
            "forja_routine", new long[] {0, 120, 120, 120});
        manager.createNotificationChannel(new NotificationChannel(SUGGESTIONS_CHANNEL,
            "Sugestões do FORJA", NotificationManager.IMPORTANCE_DEFAULT));
    }

    private static void channel(Context context, NotificationManager manager, String id, String name,
                                int importance, String sound, long[] vibration) {
        NotificationChannel channel = new NotificationChannel(id, name, importance);
        // Por nome, não por número: o número do recurso muda entre versões e o canal guarda o endereço.
        channel.setSound(Uri.parse("android.resource://" + context.getPackageName() + "/raw/" + sound),
            new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build());
        channel.enableVibration(true);
        channel.setVibrationPattern(vibration);
        channel.setLockscreenVisibility(android.app.Notification.VISIBILITY_PUBLIC);
        manager.createNotificationChannel(channel);
    }

    static boolean blocked(Context context, String channelId) {
        if (Build.VERSION.SDK_INT < 26) return false;
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        NotificationChannel channel = manager == null ? null : manager.getNotificationChannel(channelId);
        return channel != null && channel.getImportance() == NotificationManager.IMPORTANCE_NONE;
    }

    static PendingIntent tapIntent(Context context, String route) {
        Intent open = new Intent(context, MainActivity.class)
            .setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int request = 0;
        if (validRoute(route)) {
            // Marca deste aviso: permite navegar uma vez só, mesmo que o Android recrie a tela com o mesmo pedido.
            String token = System.currentTimeMillis() + "-" + route;
            open.putExtra(ROUTE_EXTRA, route);
            open.putExtra(TOKEN_EXTRA, token);
            // Um código por aviso: extras sozinhos não distinguem dois PendingIntent.
            request = token.hashCode();
        }
        return PendingIntent.getActivity(context, request, open,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static Bitmap face(Context context, String hero) {
        if (hero == null || !hero.matches("^[a-z_]{1,30}$")) return null;
        try (InputStream in = context.getAssets().open("public/assets/brand/heroes/forja_hero_" + hero + ".webp")) {
            Bitmap body = BitmapFactory.decodeStream(in);
            if (body == null) return null;
            int[] crop = NotificationPolicy.faceCrop(body.getWidth(), body.getHeight());
            return Bitmap.createBitmap(body, crop[0], crop[1], crop[2], crop[2]);
        } catch (java.io.IOException missing) {
            return null;
        }
    }

    static NotificationCompat.Builder builder(Context context, String channelId, String title, String body,
                                              String hero, String route) {
        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, channelId)
            .setSmallIcon(R.drawable.ic_stat_forja)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setAutoCancel(true)
            .setContentIntent(tapIntent(context, route));
        Bitmap face = face(context, hero);
        if (face != null) builder.setLargeIcon(face);
        return builder;
    }

    static boolean post(Context context, int id, NotificationCompat.Builder builder) {
        NotificationManagerCompat manager = NotificationManagerCompat.from(context);
        if (!manager.areNotificationsEnabled()) return false;
        try {
            manager.notify(id, builder.build());
            return true;
        } catch (SecurityException revoked) {
            return false;
        }
    }

    static String clip(String text, int max) {
        return text.length() > max ? text.substring(0, max) : text;
    }

    /** Só os itens válidos: um item estranho não pode calar os demais. */
    private static List<JSONObject> valid(JSONArray items) {
        List<JSONObject> out = new ArrayList<>();
        for (int i = 0; items != null && i < items.length() && out.size() < MAX_ITEMS; i++) {
            JSONObject item = items.optJSONObject(i);
            if (item == null || !item.optString("id").matches("^[A-Za-z0-9_-]{1,90}$")) continue;
            if (item.optString("title").isEmpty() || item.optString("body").isEmpty()) continue;
            if (!item.optString("type").matches("^(meal|recovery|routine)$")) continue;
            out.add(item);
        }
        return out;
    }

    private static long when(JSONObject item, TimeZone zone) {
        if (item.has("at")) return item.optLong("at", -1);
        return NotificationPolicy.localToEpoch(item.optString("when", null), zone);
    }

    private static SharedPreferences store(Context context) {
        return context.getSharedPreferences(STORE, 0);
    }

    /** Substitui o plano. Devolve quantos itens foram aceitos. */
    static synchronized int replace(Context context, JSONArray items) {
        List<JSONObject> accepted = valid(items);
        SharedPreferences store = store(context);
        int before = 0;
        try { before = new JSONArray(store.getString("items", "[]")).length(); }
        catch (JSONException corrupt) { before = 0; }
        long now = System.currentTimeMillis();
        store.edit().putString("items", new JSONArray(accepted).toString())
            .putLong("lastFired", NotificationPolicy.baseline(before, store.getLong("lastFired", now), now))
            .commit();
        fire(context);
        return accepted.size();
    }

    /** Mostra o que venceu e arma o próximo. Serve para o alarme, o reinício e a troca de relógio. */
    static synchronized void fire(Context context) {
        long now = System.currentTimeMillis();
        SharedPreferences store = store(context);
        List<JSONObject> stored;
        try {
            stored = valid(new JSONArray(store.getString("items", "[]")));
        } catch (JSONException corrupt) {
            store.edit().remove("items").apply();
            return;
        }
        TimeZone zone = TimeZone.getDefault();
        Map<String, JSONObject> byId = new HashMap<>();
        List<NotificationPolicy.Item> plan = new ArrayList<>();
        for (JSONObject item : stored) {
            long at = when(item, zone);
            if (at < 0) continue;
            byId.put(item.optString("id"), item);
            plan.add(new NotificationPolicy.Item(item.optString("id"), at));
        }
        // Relógio atrasado depois de um disparo não pode calar os próximos.
        long lastFired = Math.min(store.getLong("lastFired", now), now);
        List<NotificationPolicy.Item> due = NotificationPolicy.due(plan, lastFired, now);
        store.edit().putLong("lastFired", now).commit();
        if (!due.isEmpty()) ensureChannels(context);
        boolean quiet = NotificationPolicy.quiet(now, zone);
        for (NotificationPolicy.Item entry : due) {
            JSONObject item = byId.get(entry.id);
            String type = item.optString("type");
            // Atraso que caiu no silêncio: refeição perde o sentido; recuperação chega sem som; rotina é da pessoa.
            if (quiet && "meal".equals(type)) continue;
            NotificationCompat.Builder notice = builder(context, channelFor(type),
                clip(item.optString("title"), 120), clip(item.optString("body"), 300),
                item.optString("hero", null), item.optString("route", null));
            if (quiet && "recovery".equals(type)) notice.setSilent(true);
            post(context, entry.id.hashCode() & 0x7fffffff, notice);
        }
        arm(context, NotificationPolicy.next(plan, now));
    }

    private static PendingIntent alarm(Context context, int flags) {
        return PendingIntent.getBroadcast(context, ALARM_ID,
            new Intent(context, ForjaPlanReceiver.class).setAction(ACTION_ALARM),
            flags | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void arm(Context context, NotificationPolicy.Item next) {
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarms == null) return;
        PendingIntent armed = alarm(context, PendingIntent.FLAG_NO_CREATE);
        if (armed != null) alarms.cancel(armed);
        // Alarme comum: só o descanso usa alarme exato.
        if (next != null)
            alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.at, alarm(context, PendingIntent.FLAG_UPDATE_CURRENT));
    }

    /** Saída ou troca de conta: nada do titular anterior permanece. */
    static synchronized void cancel(Context context) {
        store(context).edit().clear().commit();
        arm(context, null);
        NotificationManagerCompat.from(context).cancelAll();
    }
}
