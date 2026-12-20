package br.com.forja.app;

import android.content.pm.PackageManager;
import android.health.connect.AggregateRecordsGroupedByPeriodResponse;
import android.health.connect.AggregateRecordsRequest;
import android.health.connect.HealthConnectException;
import android.health.connect.HealthConnectManager;
import android.health.connect.LocalTimeRangeFilter;
import android.health.connect.datatypes.DataOrigin;
import android.health.connect.datatypes.StepsRecord;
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
import java.time.LocalDateTime;
import java.time.Period;
import java.time.ZoneId;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.atomic.AtomicBoolean;

/** Read only consolidated steps, on explicit Android permission, while foregrounded.
 * Prefers Samsung Health (com.sec.android.app.shealth) to avoid double-counting
 * across multiple Health Connect sources; falls back to all origins only if
 * Samsung Health has no step records in the 28-day window. */
@CapacitorPlugin(name = "ForjaHealth", permissions = {
    @Permission(alias = "steps", strings = {"android.permission.health.READ_STEPS"})
})
public class ForjaHealthPlugin extends Plugin {
    private static final String READ_STEPS = "android.permission.health.READ_STEPS";
    private static final String SAMSUNG = "com.sec.android.app.shealth";
    private final AtomicBoolean reading = new AtomicBoolean(false);
    private boolean requesting;

    private boolean available() {
        return Build.VERSION.SDK_INT >= 34 && (Build.VERSION.SDK_INT > 34 || SdkExtensions.getExtensionVersion(34) >= 7)
            && getContext().getSystemService("healthconnect") != null;
    }
    private boolean permitted() { return getContext().checkSelfPermission(READ_STEPS) == PackageManager.PERMISSION_GRANTED; }
    private void reply(PluginCall call, String status) { JSObject result = new JSObject(); result.put("status",status);call.resolve(result); }
    @PluginMethod
    public void status(PluginCall call) { reply(call,!available()?"unavailable":permitted()?"granted":"denied"); }
    @PluginMethod
    public void connect(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (!available()) { reply(call,"unavailable");return; }
            if (permitted()) { reply(call,"granted");return; }
            if (requesting) { reply(call,"denied");return; }
            requesting = true;
            try { requestPermissionForAlias("steps",call,"stepsPermissionResult"); }
            catch (RuntimeException e) { requesting=false;reply(call,"denied"); }
        });
    }
    @PermissionCallback
    private void stepsPermissionResult(PluginCall call) { requesting=false;if(call!=null)reply(call,permitted()?"granted":"denied"); }
    @PluginMethod
    public void readSteps(PluginCall call) {
        if (!available()) { reply(call,"unavailable");return; }
        if (!permitted()) { reply(call,"denied");return; }
        if (!reading.compareAndSet(false,true)) { reply(call,"error");return; }
        readDaily(call, false);
    }
    @RequiresApi(34)
    private void readDaily(PluginCall call, boolean samsungOnly) {
        final AtomicBoolean finished=new AtomicBoolean(false);
        final Handler handler=new Handler(Looper.getMainLooper());
        final Runnable timeout=()->finish(call,finished,null,"error");
        handler.postDelayed(timeout,20000);
        try {
            final Instant now=Instant.now();final ZoneId zone=ZoneId.systemDefault();
            final LocalDateTime end=LocalDateTime.ofInstant(now,zone);
            final LocalDate day=end.toLocalDate(),first=day.minusDays(27);
            HealthConnectManager manager=getContext().getSystemService(HealthConnectManager.class);
            if(manager==null){handler.removeCallbacks(timeout);finish(call,finished,null,"unavailable");return;}
            AggregateRecordsRequest.Builder<Long> builder=new AggregateRecordsRequest.Builder<Long>(
                new LocalTimeRangeFilter.Builder().setStartTime(first.atStartOfDay()).setEndTime(end).build())
                .addAggregationType(StepsRecord.STEPS_COUNT_TOTAL);
            if(samsungOnly){
                builder.addDataOriginsFilter(new DataOrigin.Builder().setPackageName(SAMSUNG).build());
            }
            manager.aggregateGroupByPeriod(builder.build(),Period.ofDays(1),getContext().getMainExecutor(),
                new OutcomeReceiver<List<AggregateRecordsGroupedByPeriodResponse<Long>>,HealthConnectException>() {
                    @Override public void onResult(List<AggregateRecordsGroupedByPeriodResponse<Long>> groups) {
                        handler.removeCallbacks(timeout);
                        if(!permitted()){finish(call,finished,null,"denied");return;}
                        if(!ZoneId.systemDefault().equals(zone)||!LocalDate.now(zone).equals(day)){finish(call,finished,null,"error");return;}
                        try {
                            JSArray rows=new JSArray();Set<LocalDate> seen=new HashSet<>();
                            if(groups.size()>28)throw new IllegalArgumentException();
                            for(AggregateRecordsGroupedByPeriodResponse<Long> group:groups){
                                LocalDate date=group.getStartTime().toLocalDate();Long total=group.get(StepsRecord.STEPS_COUNT_TOTAL);
                                if(date.isBefore(first)||date.isAfter(day)||!seen.add(date)||!group.getStartTime().equals(date.atStartOfDay()))throw new IllegalArgumentException();
                                boolean closed=date.isBefore(day);
                                if(closed&&!group.getEndTime().equals(date.plusDays(1).atStartOfDay()))throw new IllegalArgumentException();
                                if(total==null)continue; // absence is not zero
                                if(total<0||total>100000)throw new IllegalArgumentException();
                                JSObject row=new JSObject();row.put("date",date.toString());row.put("steps",total);row.put("closedWindow",closed);rows.put(row);
                            }
                            if(samsungOnly&&rows.length()==0){
                                readDaily(call,false);
                                return;
                            }
                            JSObject result=new JSObject();result.put("status","ok");result.put("day",day.toString());result.put("epochMillis",now.toEpochMilli());result.put("rows",rows);
                            finish(call,finished,result,"ok");
                        }catch(RuntimeException e){finish(call,finished,null,"error");}
                    }
                    @Override public void onError(HealthConnectException error) {handler.removeCallbacks(timeout);finish(call,finished,null,permitted()?"error":"denied");}
                });
        }catch(SecurityException e){handler.removeCallbacks(timeout);finish(call,finished,null,"denied");}
        catch(RuntimeException e){handler.removeCallbacks(timeout);finish(call,finished,null,"error");}
    }
    private void finish(PluginCall call,AtomicBoolean finished,JSObject result,String status){
        if(!finished.compareAndSet(false,true))return;reading.set(false);if(result!=null)call.resolve(result);else reply(call,status);
    }
}
