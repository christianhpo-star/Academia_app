package br.com.forja.app;

import android.content.pm.PackageManager;
import android.health.connect.HealthConnectException;
import android.health.connect.AggregateRecordsRequest;
import android.health.connect.AggregateRecordsResponse;
import android.health.connect.datatypes.units.Energy;
import android.health.connect.HealthConnectManager;
import android.health.connect.ReadRecordsRequestUsingFilters;
import android.health.connect.ReadRecordsResponse;
import android.health.connect.TimeInstantRangeFilter;
import android.health.connect.datatypes.ActiveCaloriesBurnedRecord;
import android.health.connect.datatypes.DataOrigin;
import android.health.connect.datatypes.DistanceRecord;
import android.health.connect.datatypes.TotalCaloriesBurnedRecord;
import android.health.connect.datatypes.HeartRateRecord;
import android.health.connect.datatypes.IntervalRecord;
import android.health.connect.datatypes.MealType;
import android.health.connect.datatypes.Metadata;
import android.health.connect.datatypes.NutritionRecord;
import android.health.connect.datatypes.Record;
import android.health.connect.datatypes.SpeedRecord;
import android.health.connect.datatypes.units.Mass;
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
import org.json.JSONObject;

/** Candidate only. No writes, routes, background or history permissions. */
@CapacitorPlugin(name="ForjaHealthEnrichment", permissions={
    @Permission(alias="steps",strings={"android.permission.health.READ_STEPS"}),
    @Permission(alias="exercise",strings={"android.permission.health.READ_EXERCISE"}),
    @Permission(alias="weight",strings={"android.permission.health.READ_WEIGHT"}),
    @Permission(alias="bodyFat",strings={"android.permission.health.READ_BODY_FAT"}),
    @Permission(alias="basal",strings={"android.permission.health.READ_BASAL_METABOLIC_RATE"}),
    @Permission(alias="sleep",strings={"android.permission.health.READ_SLEEP"}),
    @Permission(alias="nutrition",strings={"android.permission.health.READ_NUTRITION"}),
    @Permission(alias="heartRate",strings={"android.permission.health.READ_HEART_RATE"}),
    @Permission(alias="totalCalories",strings={"android.permission.health.READ_TOTAL_CALORIES_BURNED"}),
    @Permission(alias="activeCalories",strings={"android.permission.health.READ_ACTIVE_CALORIES_BURNED"}),
    @Permission(alias="distance",strings={"android.permission.health.READ_DISTANCE"}),
    @Permission(alias="speed",strings={"android.permission.health.READ_SPEED"})
})
public class ForjaHealthEnrichmentPlugin extends Plugin {
    private static final String SAMSUNG="com.sec.android.app.shealth";
    private static final String[] KINDS={"totalCalories","nutrition","heartRate","activeCalories","distance","speed"};
    private final AtomicBoolean reading=new AtomicBoolean();
    private boolean requesting;
    private static String permission(String kind) {
        switch(kind) {
            case "nutrition": return "android.permission.health.READ_NUTRITION";
            case "heartRate": return "android.permission.health.READ_HEART_RATE";
            case "totalCalories": return "android.permission.health.READ_TOTAL_CALORIES_BURNED";
            case "activeCalories": return "android.permission.health.READ_ACTIVE_CALORIES_BURNED";
            case "distance": return "android.permission.health.READ_DISTANCE";
            case "speed": return "android.permission.health.READ_SPEED";
            default: return null;
        }
    }
    private boolean available(){return Build.VERSION.SDK_INT>=34&&(Build.VERSION.SDK_INT>34||SdkExtensions.getExtensionVersion(34)>=7)&&getContext().getSystemService("healthconnect")!=null;}
    private boolean permitted(String kind){String p=permission(kind);return p!=null&&getContext().checkSelfPermission(p)==PackageManager.PERMISSION_GRANTED;}
    private boolean exercise(){return getContext().checkSelfPermission("android.permission.health.READ_EXERCISE")==PackageManager.PERMISSION_GRANTED;}
    private boolean foreground(){return getActivity()!=null&&!getActivity().isFinishing()&&!getActivity().isDestroyed()&&getActivity().hasWindowFocus();}
    private void reply(PluginCall c,String status){JSObject o=new JSObject();o.put("status",status);c.resolve(o);}

    // Only the local-day aggregate can be read without a linked workout.
    private boolean needsExercise(String kind, PluginCall call) {
        return !kind.equals("nutrition") && !((kind.equals("activeCalories") ||
            (kind.equals("totalCalories") && call.getBoolean("aggregateDay",false))) &&
            call.getString("sessionKey","").matches("daily:[0-9]{4}-[0-9]{2}-[0-9]{2}"));
    }
    private static final String[] OPTIONAL={"steps","exercise","weight","bodyFat","basal","sleep"};
    private boolean granted(String alias){
        return getPermissionState(alias)==com.getcapacitor.PermissionState.GRANTED;
    }
    // Accept only explicit selections from the existing read-only categories.
    @PluginMethod public void connectSelected(PluginCall c){
        if(getActivity()==null){reply(c,"unavailable");return;}
        getActivity().runOnUiThread(()->{
            if(!available()){reply(c,"unavailable");return;}
            if(!foreground()||reading.get()||requesting){reply(c,"busy");return;}
            java.util.List<String> missing=new java.util.ArrayList<>();
            for(String k:OPTIONAL)if(c.getBoolean(k,false)&&!granted(k))missing.add(k);
            for(String k:KINDS)if(c.getBoolean(k,false)&&!permitted(k))missing.add(k);
            if(missing.isEmpty()){status(c);return;}
            requesting=true;
            try{requestPermissionForAliases(missing.toArray(new String[0]),c,"permissionResult");}
            catch(RuntimeException ex){requesting=false;reply(c,"error");}
        });
    }
    @PluginMethod public void status(PluginCall c){
        JSObject o=new JSObject();boolean a=available();o.put("status",a?"available":"unavailable");o.put("exercise",a&&exercise());
        for(String k:OPTIONAL)o.put(k,a&&granted(k));
        for(String k:KINDS)o.put(k,a&&permitted(k));c.resolve(o);
    }
    @PluginMethod public void connect(PluginCall c){
        String k=c.getString("kind","");
        if(permission(k)==null){reply(c,"error");return;}
        if(getActivity()==null){reply(c,"unavailable");return;}
        getActivity().runOnUiThread(()->{
            if(!available()){reply(c,"unavailable");return;}
            if(!foreground()||reading.get()||requesting){reply(c,"busy");return;}
            if(permitted(k)){status(c);return;}
            requesting=true;
            try{requestPermissionForAlias(k,c,"permissionResult");}
            catch(RuntimeException ex){requesting=false;reply(c,"error");}
        });
    }
    @PermissionCallback private void permissionResult(PluginCall c){requesting=false;if(c!=null)status(c);}
    @PluginMethod public void read(PluginCall c){
        String k=c.getString("kind","");
        if(permission(k)==null){reply(c,"error");return;}
        if(getActivity()==null){reply(c,"unavailable");return;}
        getActivity().runOnUiThread(()->{
            if(!available()){reply(c,"unavailable");return;}
            if(!permitted(k)||(needsExercise(k,c)&&!exercise())){reply(c,"denied");return;}
            if(!foreground()||requesting||!reading.compareAndSet(false,true)){reply(c,"busy");return;}
            try{
                Instant now=Instant.now();ZoneId zone=ZoneId.systemDefault();
                Instant earliest=now.atZone(zone).toLocalDate().minusDays(27).atStartOfDay(zone).toInstant();
                Instant start=earliest,end=now;
                if(!k.equals("nutrition")){
                    if(needsExercise(k,c)&&!SAMSUNG.equals(c.getString("origin","")))throw new IllegalArgumentException();
                    Long s=c.getLong("start"),e=c.getLong("end"),m=c.getLong("sessionModifiedAt");
                    String id=c.getString("sessionKey","");
                    // Only the Samsung exercise-total reader uses the session archive window.
                    boolean history=k.equals("totalCalories")&&needsExercise(k,c)&&c.getBoolean("sessionHistory",false);
                    if(s==null||e==null||m==null||s<earliest.toEpochMilli()||e<=s||e>now.toEpochMilli()||(!history&&e-s>86400000L)||m<0||m>now.toEpochMilli()||id.isEmpty()||id.length()>500)throw new IllegalArgumentException();
                    if(!needsExercise(k,c)||k.equals("totalCalories")){
                        java.time.LocalDate today=now.atZone(zone).toLocalDate();
                        if(!id.equals((history?"history:":"daily:")+today)||s!=(history?earliest:today.atStartOfDay(zone).toInstant()).toEpochMilli())
                            throw new IllegalArgumentException();
                    }
                    start=Instant.ofEpochMilli(s);end=Instant.ofEpochMilli(e);
                }
                switch(k){
                    case "nutrition": new Window<NutritionRecord>(c,k,NutritionRecord.class,start,end,now,zone).begin();break;
                    case "heartRate": new Window<HeartRateRecord>(c,k,HeartRateRecord.class,start,end,now,zone).begin();break;
                    case "totalCalories": new Window<TotalCaloriesBurnedRecord>(c,k,TotalCaloriesBurnedRecord.class,start,end,now,zone).begin();break;
                    case "activeCalories": new Window<ActiveCaloriesBurnedRecord>(c,k,ActiveCaloriesBurnedRecord.class,start,end,now,zone).begin();break;
                    case "distance": new Window<DistanceRecord>(c,k,DistanceRecord.class,start,end,now,zone).begin();break;
                    case "speed": new Window<SpeedRecord>(c,k,SpeedRecord.class,start,end,now,zone).begin();break;
                    default: throw new IllegalArgumentException();
                }
            }catch(RuntimeException ex){reading.set(false);reply(c,"error");}
        });
    }
    @RequiresApi(34) private final class Window<T extends Record>{
        private final PluginCall call;private final String kind;private final Class<T> cls;
        private final Instant start,end,now;private final ZoneId zone;private final LocalDate day;
        private final Handler handler=new Handler(Looper.getMainLooper());private final AtomicBoolean done=new AtomicBoolean();
        private final Hc5PagePolicy policy=new Hc5PagePolicy();private final JSArray rows=new JSArray();
        private final Runnable timeout=()->finish("partial");private HealthConnectManager manager;
        Window(PluginCall c,String k,Class<T> t,Instant s,Instant e,Instant n,ZoneId z){call=c;kind=k;cls=t;start=s;end=e;now=n;zone=z;day=n.atZone(z).toLocalDate();}
        void begin(){
            handler.postDelayed(timeout,15000);
            try{manager=getContext().getSystemService(HealthConnectManager.class);if(manager==null){finish("unavailable");return;}
                if(!kind.equals("nutrition")&&!needsExercise(kind,call))dailyTotal();
                else page(Hc5PagePolicy.END);
            }
            catch(RuntimeException ex){finish("error");}
        }
        // The phone may supply daily energy independently of Samsung Health.
        // Ask Health Connect for a single total; never merge raw origins here.
        private Double dailyKcal;
        void dailyTotal(){
            if(!active())return;
            // Total energy already includes resting and exercise energy.
            var metric=kind.equals("totalCalories")?TotalCaloriesBurnedRecord.ENERGY_TOTAL:
                ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL;
            var range=new TimeInstantRangeFilter.Builder().setStartTime(start).setEndTime(end).build();
            var request=new AggregateRecordsRequest.Builder<Energy>(range).addAggregationType(metric).build();
            manager.aggregate(request,getContext().getMainExecutor(),
                new OutcomeReceiver<AggregateRecordsResponse<Energy>,HealthConnectException>(){
                    @Override public void onResult(AggregateRecordsResponse<Energy> response){
                        if(!active())return;
                        try{
                            Energy value=response.get(metric);
                            if(value!=null){
                                double kcal=value.getInCalories()/1000.0;
                                if(!Double.isFinite(kcal)||kcal<0){finish("partial");return;}
                                dailyKcal=kcal;
                            }
                            finish("ok");
                        }catch(RuntimeException error){finish("partial");}
                    }
                    @Override public void onError(HealthConnectException error){finish("error");}
                });
        }
        boolean active(){
            if(done.get())return false;
            if(!permitted(kind)||(needsExercise(kind,call)&&!exercise())){finish("denied");return false;}
            if(!foreground()||!zone.equals(ZoneId.systemDefault())||!day.equals(LocalDate.now(zone))){finish("partial");return false;}
            return true;
        }
        void page(long token){
            if(!active())return;
            try{
                ReadRecordsRequestUsingFilters.Builder<T> b=new ReadRecordsRequestUsingFilters.Builder<>(cls)
                    .setTimeRangeFilter(new TimeInstantRangeFilter.Builder().setStartTime(start).setEndTime(end).build())
                    .addDataOrigins(new DataOrigin.Builder().setPackageName(SAMSUNG).build()).setPageSize(Hc5PagePolicy.PAGE_SIZE);
                if(token!=Hc5PagePolicy.END)b.setPageToken(token);
                manager.readRecords(b.build(),getContext().getMainExecutor(),new OutcomeReceiver<ReadRecordsResponse<T>,HealthConnectException>(){
                    @Override public void onResult(ReadRecordsResponse<T> response){
                        if(!active())return;
                        try{
                            long next=response.getNextPageToken();
                            if(!policy.page(response.getRecords().size(),next)){finish("partial");return;}
                            for(T r:response.getRecords())if(!append(r)){finish("partial");return;}
                            if(!active())return;
                            if(next==Hc5PagePolicy.END)finish(policy.complete()?"ok":"partial");else handler.post(()->page(next));
                        }catch(RuntimeException ex){finish("partial");}
                    }
                    @Override public void onError(HealthConnectException ex){if(active())finish("partial");}
                });
            }catch(RuntimeException ex){if(active())finish("partial");}
        }
        private boolean append(T record){
            Metadata m=record.getMetadata();
            if(m.getDataOrigin()==null||!SAMSUNG.equals(m.getDataOrigin().getPackageName())||!policy.record(m.getId())||m.getLastModifiedTime().isAfter(now)||!(record instanceof IntervalRecord))return false;
            IntervalRecord r=(IntervalRecord)record;
            Instant s=r.getStartTime(),e=r.getEndTime();
            if(!e.isAfter(s)||!s.isBefore(end)||!e.isAfter(start))return false;
            if(record instanceof NutritionRecord){
                if(e.isAfter(now))return false;
                NutritionRecord n=(NutritionRecord)record;JSObject out=base(m);
                out.put("start",s.toEpochMilli());out.put("end",e.toEpochMilli());out.put("modifiedAt",m.getLastModifiedTime().toEpochMilli());
                out.put("startOffset",offset(r.getStartZoneOffset()));out.put("endOffset",offset(r.getEndZoneOffset()));
                String name=n.getMealName();out.put("name",name==null||name.trim().isEmpty()||name.length()>120?JSONObject.NULL:name);
                out.put("mealType",meal(n.getMealType()));JSObject v=new JSObject();
                v.put("energyKcal",n.getEnergy()==null?JSONObject.NULL:n.getEnergy().getInCalories()/1000.0);
                v.put("proteinG",grams(n.getProtein()));v.put("carbsG",grams(n.getTotalCarbohydrate()));v.put("fatG",grams(n.getTotalFat()));v.put("fiberG",grams(n.getDietaryFiber()));
                out.put("nutrients",v);rows.put(out);return true;
            }
            if(record instanceof HeartRateRecord){
                for(HeartRateRecord.HeartRateSample sample:((HeartRateRecord)record).getSamples()){
                    if(!policy.sample())return false;
                    if(!sample.getTime().isBefore(start)&&sample.getTime().isBefore(end)){JSObject out=base(m);out.put("time",sample.getTime().toEpochMilli());out.put("bpm",sample.getBeatsPerMinute());rows.put(out);}
                }return true;
            }
            if(record instanceof SpeedRecord){
                for(SpeedRecord.SpeedRecordSample sample:((SpeedRecord)record).getSamples()){
                    if(!policy.sample())return false;
                    if(!sample.getTime().isBefore(start)&&sample.getTime().isBefore(end)){JSObject out=base(m);out.put("time",sample.getTime().toEpochMilli());out.put("metersPerSecond",sample.getSpeed().getInMetersPerSecond());rows.put(out);}
                }return true;
            }
            // Never prorate an interval that extends outside the linked exercise.
            if(s.isBefore(start)||e.isAfter(end))return false;
            JSObject out=base(m);out.put("start",s.toEpochMilli());out.put("end",e.toEpochMilli());
            if(record instanceof TotalCaloriesBurnedRecord)out.put("kcal",((TotalCaloriesBurnedRecord)record).getEnergy().getInCalories()/1000.0);
            else if(record instanceof ActiveCaloriesBurnedRecord)out.put("kcal",((ActiveCaloriesBurnedRecord)record).getEnergy().getInCalories()/1000.0);
            else if(record instanceof DistanceRecord)out.put("meters",((DistanceRecord)record).getDistance().getInMeters());
            else return false;
            rows.put(out);return true;
        }
        void finish(String status){
            if(!done.compareAndSet(false,true))return;
            handler.removeCallbacks(timeout);reading.set(false);
            if(!permitted(kind)||(needsExercise(kind,call)&&!exercise()))status="denied";
            else if(!foreground()||!zone.equals(ZoneId.systemDefault())||!day.equals(LocalDate.now(zone)))status="partial";
            JSObject o=new JSObject();o.put("status",status);
            if("ok".equals(status)){
                o.put("kind",kind);o.put("coverage","unknown");
                if(kind.equals("nutrition")){o.put("items",rows);o.put("readAt",now.toEpochMilli());o.put("windowStart",start.toEpochMilli());o.put("windowEnd",end.toEpochMilli());}
                else if(!needsExercise(kind,call)){o.put("totalKcal",dailyKcal==null?JSONObject.NULL:dailyKcal);}
                else{o.put("rows",rows);o.put("sessionKey",call.getString("sessionKey"));o.put("sessionModifiedAt",call.getLong("sessionModifiedAt"));o.put("origin",SAMSUNG);o.put("start",start.toEpochMilli());o.put("end",end.toEpochMilli());}
            }
            call.resolve(o);
        }
    }
    private static JSObject base(Metadata m){JSObject o=new JSObject();o.put("origin",SAMSUNG);o.put("recordId",m.getId());return o;}
    private static Object grams(Mass m){return m==null?JSONObject.NULL:m.getInGrams();}
    private static Object offset(ZoneOffset z){return z!=null&&z.getTotalSeconds()%60==0?z.getTotalSeconds()/60:JSONObject.NULL;}
    private static String meal(int type){switch(type){case MealType.MEAL_TYPE_BREAKFAST:return "breakfast";case MealType.MEAL_TYPE_LUNCH:return "lunch";case MealType.MEAL_TYPE_DINNER:return "dinner";case MealType.MEAL_TYPE_SNACK:return "snack";default:return "other";}}
}
