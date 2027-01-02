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

/** HC4 candidate: paged READ_EXERCISE only, foreground 28-day window, no writes. */
@CapacitorPlugin(name = "ForjaHealthSessions", permissions = {
    @Permission(alias = "exercise", strings = {"android.permission.health.READ_EXERCISE"})
})
public class ForjaHealthSessionsPlugin extends Plugin {
    private static final String PERM = "android.permission.health.READ_EXERCISE";
    private final AtomicBoolean reading = new AtomicBoolean(false);
    private boolean requesting; // Main-thread only.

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
        if (getActivity() == null) { reply(call, "unavailable"); return; }
        getActivity().runOnUiThread(() -> {
            if (!available()) { reply(call, "unavailable"); return; }
            if (!permitted()) { reply(call, "denied"); return; }
            if (!foreground()) { reply(call, "error"); return; }
            if (requesting || !reading.compareAndSet(false, true)) { reply(call, "busy"); return; }
            try { new WindowRead(call).begin(); }
            catch (RuntimeException e) {
                reading.set(false);
                reply(call, "error");
            }
        });
    }

    private boolean foreground() {
        return getActivity() != null && !getActivity().isFinishing()
            && !getActivity().isDestroyed() && getActivity().hasWindowFocus();
    }

    private static String mapKind(int type) {
        if (type == ExerciseSessionType.EXERCISE_SESSION_TYPE_STRENGTH_TRAINING
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_WEIGHTLIFTING
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_CALISTHENICS) {
            return "strength";
        }
        if (type == ExerciseSessionType.EXERCISE_SESSION_TYPE_MARTIAL_ARTS
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_BOXING) {
            return "martial_arts";
        }
        if (type == ExerciseSessionType.EXERCISE_SESSION_TYPE_RUNNING
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_RUNNING_TREADMILL
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_WALKING
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_HIKING
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_BIKING
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_BIKING_STATIONARY
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_SWIMMING_OPEN_WATER
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_SWIMMING_POOL
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_ELLIPTICAL
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_ROWING_MACHINE
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_STAIR_CLIMBING
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_STAIR_CLIMBING_MACHINE
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_BOOT_CAMP
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_EXERCISE_CLASS
            || type == ExerciseSessionType.EXERCISE_SESSION_TYPE_HIGH_INTENSITY_INTERVAL_TRAINING) {
            return "cardio";
        }
        return "other";
    }

    @RequiresApi(34)
    private final class WindowRead {
        private final PluginCall call;
        private final Handler handler = new Handler(Looper.getMainLooper());
        private final AtomicBoolean done = new AtomicBoolean(false);
        private final Instant now = Instant.now();
        private final ZoneId zone = ZoneId.systemDefault();
        private final LocalDate today = now.atZone(zone).toLocalDate();
        private final Instant start = today.minusDays(27).atStartOfDay(zone).toInstant();
        private final Hc4ReadPolicy policy = new Hc4ReadPolicy(start.toEpochMilli(), now.toEpochMilli());
        private final JSArray events = new JSArray();
        private final Runnable timeout = () -> finish("partial", "timeout");
        private HealthConnectManager manager;

        WindowRead(PluginCall call) { this.call = call; }

        void begin() {
            handler.postDelayed(timeout, 15000); // One deadline for the whole read.
            try {
                manager = getContext().getSystemService(HealthConnectManager.class);
                if (manager == null) { finish("unavailable", "service_unavailable"); return; }
                page(Hc4ReadPolicy.END);
            } catch (RuntimeException ex) {
                finish("error", "read_error");
            }
        }

        private boolean active() {
            if (done.get()) return false;
            if (!permitted()) { finish("denied", "permission_revoked"); return false; }
            if (!foreground()) { finish("partial", "foreground_lost"); return false; }
            if (!zone.equals(ZoneId.systemDefault()) || !today.equals(LocalDate.now(zone))) {
                finish("partial", "civil_window_changed"); return false;
            }
            return true;
        }

        private void page(long token) {
            if (!active()) return;
            try {
                ReadRecordsRequestUsingFilters.Builder<ExerciseSessionRecord> builder =
                    new ReadRecordsRequestUsingFilters.Builder<>(ExerciseSessionRecord.class)
                        .setTimeRangeFilter(new TimeInstantRangeFilter.Builder()
                            .setStartTime(start).setEndTime(now).build())
                        .setPageSize(Hc4ReadPolicy.PAGE_SIZE);
                if (token != Hc4ReadPolicy.END) builder.setPageToken(token);
                manager.readRecords(builder.build(), getContext().getMainExecutor(),
                    new OutcomeReceiver<ReadRecordsResponse<ExerciseSessionRecord>, HealthConnectException>() {
                        @Override public void onResult(ReadRecordsResponse<ExerciseSessionRecord> response) {
                            if (!active()) return;
                            try {
                                long next = response.getNextPageToken();
                                if (!policy.page(response.getRecords().size(), next)) {
                                    finish("partial", policy.reason()); return;
                                }
                                for (ExerciseSessionRecord rec : response.getRecords()) {
                                    if (!append(rec)) { finish("partial", policy.reason()); return; }
                                }
                                if (!active()) return;
                                if (next == Hc4ReadPolicy.END) {
                                    if (policy.complete()) finish("ok", "enumerated");
                                    else finish("partial", policy.reason());
                                } else {
                                    // Yield to the main queue between pages, including timeout/activity changes.
                                    handler.post(() -> page(next));
                                }
                            } catch (RuntimeException ex) { finish("partial", "invalid_record"); }
                        }
                        @Override public void onError(HealthConnectException error) {
                            if (active()) finish("partial", "read_error");
                        }
                    });
            } catch (RuntimeException ex) {
                if (active()) finish("partial", "read_error");
            }
        }

        private boolean append(ExerciseSessionRecord rec) {
            Metadata meta = rec.getMetadata();
            String origin = meta.getDataOrigin() != null ? meta.getDataOrigin().getPackageName() : "";
            String recordId = meta.getId();
            long s = rec.getStartTime().toEpochMilli();
            long e = rec.getEndTime().toEpochMilli();
            long modified = meta.getLastModifiedTime().toEpochMilli();
            Integer sOff = offset(rec.getStartZoneOffset());
            Integer eOff = offset(rec.getEndZoneOffset());
            Hc4ReadPolicy.Row disposition = policy.row(origin, recordId, s, e, modified, sOff, eOff);
            if (disposition == Hc4ReadPolicy.Row.INVALID) return false;
            if (disposition == Hc4ReadPolicy.Row.ONGOING) return true;
            JSObject ev = new JSObject();
            ev.put("op", "upsert");
            ev.put("origin", origin);
            ev.put("recordId", recordId);
            ev.put("kind", mapKind(rec.getExerciseType()));
            ev.put("sourceType", String.valueOf(rec.getExerciseType()));
            ev.put("start", s);
            ev.put("end", e);
            ev.put("modifiedAt", modified);
            ev.put("startOffset", sOff != null ? sOff : org.json.JSONObject.NULL);
            ev.put("endOffset", eOff != null ? eOff : org.json.JSONObject.NULL);
            events.put(ev);
            return true;
        }

        private void finish(String status, String reason) {
            if (!done.compareAndSet(false, true)) return;
            handler.removeCallbacks(timeout);
            reading.set(false);
            // A timeout/late callback must not expose records after revocation or backgrounding.
            if (!permitted()) { status = "denied"; reason = "permission_revoked"; }
            else if (!foreground()) { status = "partial"; reason = "foreground_lost"; }
            JSObject out = new JSObject();
            out.put("status", status);
            if (foreground() && ("ok".equals(status) || "partial".equals(status))) {
                JSObject counts = new JSObject();
                counts.put("reason", reason);
                counts.put("pages", policy.pages());
                counts.put("scanned", policy.scanned());
                counts.put("accepted", policy.accepted());
                counts.put("ongoing", policy.ongoing());
                counts.put("unknownOffsets", policy.unknownOffsets());
                out.put("diagnostics", counts);
            }
            if ("ok".equals(status)) {
                out.put("events", events);
                out.put("readAt", now.toEpochMilli());
                out.put("windowStart", start.toEpochMilli());
                out.put("windowEnd", now.toEpochMilli());
                // Enumeration is not evidence of complete Health Connect history.
                out.put("coverage", "unknown");
            }
            call.resolve(out);
        }
    }

    private static Integer offset(ZoneOffset offset) {
        // The web contract uses integral minutes; preserve unknown rather than round.
        return offset != null && offset.getTotalSeconds() % 60 == 0
            ? offset.getTotalSeconds() / 60 : null;
    }
}
