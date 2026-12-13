package br.com.forja.app;

import android.os.Bundle;
import android.net.Uri;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private boolean backInFlight;
    @Override public void onResume(){
        super.onResume();
        if(getBridge()==null)return;
        WebView view=getBridge().getWebView();
        if(view==null||view.getUrl()==null)return;
        Uri url=Uri.parse(view.getUrl());
        if("https".equals(url.getScheme())&&"localhost".equals(url.getHost()))
            view.evaluateJavascript("window.ForjaHealthRefresh && window.ForjaHealthRefresh()",null);
    }
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ForjaNativePlugin.class);
        registerPlugin(ForjaHealthPlugin.class);
        registerPlugin(ForjaHealthMetricsPlugin.class);
        super.onCreate(savedInstanceState);
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() == null || backInFlight) return;
                WebView view = getBridge().getWebView();
                if (view == null || view.getUrl() == null) return;
                Uri url = Uri.parse(view.getUrl());
                if (!"https".equals(url.getScheme()) || !"localhost".equals(url.getHost())) return;
                WindowInsetsCompat insets = ViewCompat.getRootWindowInsets(view);
                if (insets != null && insets.isVisible(WindowInsetsCompat.Type.ime())) {
                    WindowInsetsControllerCompat controller = ViewCompat.getWindowInsetsController(view);
                    if (controller != null) controller.hide(WindowInsetsCompat.Type.ime());
                    return;
                }
                backInFlight = true;
                view.evaluateJavascript("typeof window.ForjaNativeBack === 'function' ? window.ForjaNativeBack() : true",
                    result -> { backInFlight = false; if ("false".equals(result)) moveTaskToBack(true); });
            }
        });
    }
}
