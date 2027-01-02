package br.com.forja.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Alarme do plano e momentos em que o Android esquece ou desloca alarmes. */
public final class ForjaPlanReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        String action = intent == null ? null : intent.getAction();
        if (action == null) return;
        switch (action) {
            case ForjaScheduler.ACTION_ALARM:
            case Intent.ACTION_BOOT_COMPLETED:
            case Intent.ACTION_MY_PACKAGE_REPLACED:
            case Intent.ACTION_TIME_CHANGED:
            case Intent.ACTION_TIMEZONE_CHANGED:
                ForjaScheduler.fire(context.getApplicationContext());
                break;
            default:
                break;
        }
    }
}
