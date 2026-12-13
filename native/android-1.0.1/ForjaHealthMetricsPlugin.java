package br.com.forja.app;

import android.content.pm.PackageManager;
import android.health.connect.HealthConnectException;
import android.health.connect.HealthConnectManager;
import android.health.connect.ReadRecordsRequestUsingFilters;
import android.health.connect.ReadRecordsResponse;
import android.health.connect.TimeInstantRangeFilter;
import android.health.connect.datatypes.Record;
import android.health.connect.datatypes.InstantRecord;
import android.health.connect.datatypes.WeightRecord;
import android.health.connect.datatypes.BodyFatRecord;
import android.health.connect.datatypes.BasalMetabolicRateRecord;
import android.health.connect.datatypes.SleepSessionRecord;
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
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

/** HC2: only the four approved record types, no write, network or extended history. */
@CapacitorPlugin(name="ForjaHealthMetrics", permissions={
    @Permission(alias="weight",strings={"android.permission.health.READ_WEIGHT"}),
    @Permission(alias="bodyFat",strings={"android.permission.health.READ_BODY_FAT"}),
    @Permission(alias="basal",strings={"android.permission.health.READ_BASAL_METABOLIC_RATE"}),
    @Permission(alias="sleep",strings={"android.permission.health.READ_SLEEP"})
})
public class ForjaHealthMetricsPlugin extends Plugin {
    private static final String[] KINDS={"weight","bodyFat","basal","sleep"};
    private final AtomicBoolean reading=new AtomicBoolean(false);
    private boolean requesting;
    private boolean available(){
        return Build.VERSION.SDK_INT>=34&&(Build.VERSION.SDK_INT>34||SdkExtensions.getExtensionVersion(34)>=7)
            &&getContext().getSystemService("healthconnect")!=null;
    }
    private static String permission(String kind){
        if("weight".equals(kind))return "android.permission.health.READ_WEIGHT";
        if("bodyFat".equals(kind))return "android.permission.health.READ_BODY_FAT";
        if("basal".equals(kind))return "android.permission.health.READ_BASAL_METABOLIC_RATE";
        if("sleep".equals(kind))return "android.permission.health.READ_SLEEP";
        return null;
    }
    private boolean permitted(String kind){
        String p=permission(kind);return p!=null&&getContext().checkSelfPermission(p)==PackageManager.PERMISSION_GRANTED;
    }
    private void reply(PluginCall call,String status){JSObject out=new JSObject();out.put("status",status);call.resolve(out);}
    @PluginMethod public void status(PluginCall call){
        JSObject out=new JSObject();out.put("status",available()?"available":"unavailable");
        for(String kind:KINDS)out.put(kind,available()&&permitted(kind));
        call.resolve(out);
    }
    @PluginMethod public void connect(PluginCall call){
        getActivity().runOnUiThread(()->{
            if(!available()){reply(call,"unavailable");return;}
            if(requesting||reading.get()){reply(call,"busy");return;}
            List<String> missing=new ArrayList<>();for(String kind:KINDS)if(!permitted(kind))missing.add(kind);
            if(missing.isEmpty()){status(call);return;}
            requesting=true;
            try{requestPermissionForAliases(missing.toArray(new String[0]),call,"permissionResult");}
            catch(RuntimeException e){requesting=false;reply(call,"error");}
        });
    }
    @PermissionCallback private void permissionResult(PluginCall call){requesting=false;if(call!=null)status(call);}
    @PluginMethod public void readMetric(PluginCall call){
        String kind=call.getString("kind");
        if(permission(kind)==null){reply(call,"error");return;}
        if(!available()){reply(call,"unavailable");return;}
        if(!permitted(kind)){reply(call,"denied");return;}
        if(!reading.compareAndSet(false,true)){reply(call,"busy");return;}
        if("weight".equals(kind))read(call,kind,WeightRecord.class);
        else if("bodyFat".equals(kind))read(call,kind,BodyFatRecord.class);
        else if("basal".equals(kind))read(call,kind,BasalMetabolicRateRecord.class);
        else read(call,kind,SleepSessionRecord.class);
    }
    @RequiresApi(34)
    private <T extends Record> void read(PluginCall call,String kind,Class<T> type){
        AtomicBoolean done=new AtomicBoolean(false);
        Handler handler=new Handler(Looper.getMainLooper());
        Runnable timeout=()->finish(call,done,null,"error");
        handler.postDelayed(timeout,15000);
        try{
            Instant now=Instant.now();ZoneId zone=ZoneId.systemDefault();
            LocalDate today=now.atZone(zone).toLocalDate(),first=today.minusDays(27);
            // Allow a session beginning the previous evening to end on the first day.
            Instant start=("sleep".equals(kind)?first.minusDays(1):first).atStartOfDay(zone).toInstant();
            HealthConnectManager manager=getContext().getSystemService(HealthConnectManager.class);
            if(manager==null){handler.removeCallbacks(timeout);finish(call,done,null,"unavailable");return;}
            ReadRecordsRequestUsingFilters<T> request=new ReadRecordsRequestUsingFilters.Builder<T>(type)
                .setTimeRangeFilter(new TimeInstantRangeFilter.Builder().setStartTime(start).setEndTime(now).build())
                .setPageSize(1000).build();
            manager.readRecords(request,getContext().getMainExecutor(),new OutcomeReceiver<ReadRecordsResponse<T>,HealthConnectException>(){
                @Override public void onResult(ReadRecordsResponse<T> response){
                    handler.removeCallbacks(timeout);
                    if(done.get())return;
                    if(!permitted(kind)){finish(call,done,null,"denied");return;}
                    if(!zone.equals(ZoneId.systemDefault())||!today.equals(LocalDate.now(zone))){finish(call,done,null,"error");return;}
                    try{
                        // Never pretend a truncated page is a complete reading.
                        if(response.getNextPageToken()!=-1||response.getRecords().size()>1000)throw new IllegalArgumentException("page-limit");
                        JSArray rows=new JSArray();
                        for(T record:response.getRecords()){
                            Instant measured=record instanceof SleepSessionRecord?((SleepSessionRecord)record).getEndTime():((InstantRecord)record).getTime();
                            LocalDate day=measured.atZone(zone).toLocalDate();
                            if(day.isBefore(first)||day.isAfter(today)||measured.isAfter(now))continue;
                            JSObject row=new JSObject();row.put("date",day.toString());row.put("measuredAt",measured.toEpochMilli());
                            row.put("recordId",record.getMetadata().getId());row.put("origin",record.getMetadata().getDataOrigin().getPackageName());
                            if(record instanceof SleepSessionRecord){
                                SleepSessionRecord s=(SleepSessionRecord)record;row.put("start",s.getStartTime().toEpochMilli());
                                row.put("stages",stages(s));
                            }else if(record instanceof WeightRecord){
                                row.put("value",((WeightRecord)record).getWeight().getInGrams()/1000.0);
                            }else if(record instanceof BodyFatRecord){
                                row.put("value",((BodyFatRecord)record).getPercentage().getValue());
                            }else if(record instanceof BasalMetabolicRateRecord){
                                // Platform Power is watts (J/s); one dietary kcal is 4184 J.
                                row.put("value",((BasalMetabolicRateRecord)record).getBasalMetabolicRate().getInWatts()*86400.0/4184.0);
                            }else throw new IllegalArgumentException("record-type");
                            rows.put(row);
                        }
                        if(!permitted(kind)){finish(call,done,null,"denied");return;}
                        JSObject out=new JSObject();out.put("status","ok");out.put("kind",kind);out.put("day",today.toString());
                        out.put("epochMillis",now.toEpochMilli());out.put("rows",rows);finish(call,done,out,"ok");
                    }catch(RuntimeException e){finish(call,done,null,"error");}
                }
                @Override public void onError(HealthConnectException e){handler.removeCallbacks(timeout);finish(call,done,null,permitted(kind)?"error":"denied");}
            });
        }catch(SecurityException e){handler.removeCallbacks(timeout);finish(call,done,null,"denied");}
        catch(RuntimeException e){handler.removeCallbacks(timeout);finish(call,done,null,"error");}
    }
    @RequiresApi(34)
    private static JSObject stages(SleepSessionRecord session){
        long start=session.getStartTime().toEpochMilli(),end=session.getEndTime().toEpochMilli();
        if(end<=start||end-start>48L*3600000L)throw new IllegalArgumentException("sleep-duration");
        long[] sums=new long[6];long previous=start;
        List<SleepSessionRecord.Stage> stages=new ArrayList<>(session.getStages());
        stages.sort(Comparator.comparing(SleepSessionRecord.Stage::getStartTime));
        for(SleepSessionRecord.Stage stage:stages){
            long a=stage.getStartTime().toEpochMilli(),b=stage.getEndTime().toEpochMilli();
            if(a<previous||a<start||b>end||b<a)throw new IllegalArgumentException("sleep-overlap");
            previous=b;
            int type=stage.getType(),index=5;
            // Android StageType constants: awake/out of bed/awake in bed,
            // light, deep, REM, generic sleeping and unknown.
            switch(type){
                case 1:case 3:case 7:index=0;break;
                case 4:index=1;break;case 5:index=2;break;case 6:index=3;break;case 2:index=4;break;
                case 0:break;default:throw new IllegalArgumentException("sleep-stage");
            }
            sums[index]+=b-a;
        }
        JSObject out=new JSObject();String[] names={"awake","light","deep","rem","sleeping","unknown"};
        for(int i=0;i<names.length;i++)out.put(names[i],sums[i]);return out;
    }
    private void finish(PluginCall call,AtomicBoolean done,JSObject out,String status){
        if(!done.compareAndSet(false,true))return;reading.set(false);if(out!=null)call.resolve(out);else reply(call,status);
    }
}
