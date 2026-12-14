package br.com.forja.app;

import android.content.pm.PackageManager;
import android.health.connect.HealthConnectException;
import android.health.connect.HealthConnectManager;
import android.health.connect.ReadRecordsRequestUsingFilters;
import android.health.connect.ReadRecordsResponse;
import android.health.connect.TimeInstantRangeFilter;
import android.health.connect.datatypes.ExerciseSessionRecord;
import android.health.connect.datatypes.ExerciseSessionType;
import android.health.connect.datatypes.Metadata;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.OutcomeReceiver;
import android.os.ext.SdkExtensions;
import androidx.annotation.RequiresApi;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.concurrent.atomic.AtomicBoolean;

/** HC3 candidate: READ_EXERCISE only, bounded 28-day window, no write or background read. */
@CapacitorPlugin(name = "ForjaHealthSessions", permissions = {
    @Permission(alias = "exercise", strings = {"android.permission.health.READ_EXERCISE"})
})
public class ForjaHealthSessionsPlugin extends Plugin {
    private static final String PERM = "android.permission.health.READ_EXERCISE";
    private final AtomicBoolean reading = new AtomicBoolean(false);
    private boolean requesting;

    private boolean available() {
        return Build.VERSION.SDK_INT >= 34
            && (Build.VERSION.SDK_INT > 34 || SdkExtensions.getExtensionVersion(34) >= 7)
            && getContext().getSystemService("healthconnect") != null;
    }

    private boolean permitted() {
        return getContext().checkSelfPermission(PERM) == PackageManager.PERMISSION_GRANTED;
    }

    private void reply(PluginCall call, String status) {
        JSObject out = new JSObject();
        out.put("status", status);
        call.resolve(out);
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject out = new JSObject();
        out.put("status", available() ? "available" : "unavailable");
        out.put("exercise", available() && permitted());
        call.resolve(out);
    }

    @PluginMethod
    public void connect(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (!available()) { reply(call, "unavailable"); return; }
            if (requesting || reading.get()) { reply(call, "busy"); return; }
            if (permitted()) { status(call); return; }
            requesting = true;
            try {
                requestPermissionForAlias("exercise", call, "permissionResult");
            } catch (RuntimeException e) {
                requesting = false;
                reply(call, "error");
            }
        });
    }

    @PermissionCallback
    private void permissionResult(PluginCall call) {
        requesting = false;
        if (call != null) status(call);
    }

    @PluginMethod
    public void readSessions(PluginCall call) {
        if (!available()) { reply(call, "unavailable"); return; }
        if (!permitted()) { reply(call, "denied"); return; }
        if (!reading.compareAndSet(false, true)) { reply(call, "busy"); return; }
        readWindow(call);
    }

    private static String mapKind(int type) {
        if (type == ExerciseSessionType.EXERCISE_SESSION_TYPE_STRENGTH_TRAINING
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_WEIGHTLIFTING) {
            return "strength";
        }
        if (type == ExerciseSessionType.EXERCISE_SESSION_TYPE_MARTIAL_ARTS) {
            return "martial_arts";
        }
        if (type == ExerciseSessionType.EXERCISE_SESSION_TYPE_RUNNING
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_RUNNING_TREADMILL
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_WALKING
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_BIKING
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_BIKING_STATIONARY
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_SWIMMING_OPEN_WATER
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_SWIMMING_POOL
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_ELLIPTICAL
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_ROWING_MACHINE
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_STAIR_CLIMBING
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_STAIR_CLIMBING_MACHINE
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_HIGH_INTENSITY_INTERVAL_TRAINING) {
            return "cardio";
        }
        return "other";
    }

    @RequiresApi(34)
    private void readWindow(PluginCall call) {
        AtomicBoolean done = new AtomicBoolean(false);
        Handler handler = new Handler(Looper.getMainLooper());
        Runnable timeout = () -> finish(call, done, null, 0, 0, "error");
        handler.postDelayed(timeout, 15000);
        try {
            Instant now = Instant.now();
            ZoneId zone = ZoneId.systemDefault();
            LocalDate today = now.atZone(zone).toLocalDate();
            Instant start = today.minusDays(27).atStartOfDay(zone).toInstant();
            HealthConnectManager manager = getContext().getSystemService(HealthConnectManager.class);
            if (manager == null) {
                handler.removeCallbacks(timeout);
                finish(call, done, null, 0, 0, "unavailable");
                return;
            }
            ReadRecordsRequestUsingFilters<ExerciseSessionRecord> request =
                new ReadRecordsRequestUsingFilters.Builder<>(ExerciseSessionRecord.class)
                    .setTimeRangeFilter(new TimeInstantRangeFilter.Builder().setStartTime(start).setEndTime(now).build())
                    .setPageSize(1000)
                    .build();
            manager.readRecords(request, getContext().getMainExecutor(), new OutcomeReceiver<ReadRecordsResponse<ExerciseSessionRecord>, HealthConnectException>() {
                @Override
                public void onResult(ReadRecordsResponse<ExerciseSessionRecord> response) {
                    handler.removeCallbacks(timeout);
                    if (done.get()) return;
                    if (!permitted()) { finish(call, done, null, 0, 0, "denied"); return; }
                    if (!zone.equals(ZoneId.systemDefault()) || !today.equals(LocalDate.now(zone))) {
                        finish(call, done, null, 0, 0, "error");
                        return;
                    }
                    try {
                        if (response.getNextPageToken() != -1 || response.getRecords().size() > 1000) {
                            throw new IllegalArgumentException("page-limit");
                        }
                        JSArray events = new JSArray();
                        for (ExerciseSessionRecord rec : response.getRecords()) {
                            Instant s = rec.getStartTime();
                            Instant e = rec.getEndTime();
                            if (s.isBefore(start) || e.isAfter(now) || !e.isAfter(s)) continue;
                            Metadata meta = rec.getMetadata();
                            String origin = meta.getDataOrigin() != null ? meta.getDataOrigin().getPackageName() : "";
                            String recordId = meta.getId();
                            if (origin.isEmpty() || recordId == null || recordId.isEmpty()) continue;
                            ZoneOffset sOff = rec.getStartZoneOffset();
                            ZoneOffset eOff = rec.getEndZoneOffset();
                            JSObject ev = new JSObject();
                            ev.put("op", "upsert");
                            ev.put("origin", origin);
                            ev.put("recordId", recordId);
                            ev.put("kind", mapKind(rec.getExerciseType()));
                            ev.put("sourceType", String.valueOf(rec.getExerciseType()));
                            ev.put("start", s.toEpochMilli());
                            ev.put("end", e.toEpochMilli());
                            ev.put("modifiedAt", meta.getLastModifiedTime().toEpochMilli());
                            ev.put("startOffset", sOff != null ? sOff.getTotalSeconds() / 60 : JSONObjectNull());
                            ev.put("endOffset", eOff != null ? eOff.getTotalSeconds() / 60 : JSONObjectNull());
                            events.put(ev);
                        }
                        finish(call, done, events, start.toEpochMilli(), now.toEpochMilli(), "ok");
                    } catch (RuntimeException ex) {
                        finish(call, done, null, 0, 0, "error");
                    }
                }

                @Override
                public void onError(HealthConnectException error) {
                    handler.removeCallbacks(timeout);
                    finish(call, done, null, 0, 0, "error");
                }
            });
        } catch (RuntimeException e) {
            handler.removeCallbacks(timeout);
            finish(call, done, null, 0, 0, "error");
        }
    }

    private static Object JSONObjectNull() {
        return org.json.JSONObject.NULL;
    }

    private void finish(PluginCall call, AtomicBoolean done, JSArray events, long windowStart, long windowEnd, String status) {
        if (!done.compareAndSet(false, true)) return;
        reading.set(false);
        JSObject out = new JSObject();
        out.put("status", status);
        if ("ok".equals(status)) {
            out.put("events", events);
            out.put("readAt", windowEnd);
            out.put("windowStart", windowStart);
            out.put("windowEnd", windowEnd);
        }
        call.resolve(out);
    }
}
