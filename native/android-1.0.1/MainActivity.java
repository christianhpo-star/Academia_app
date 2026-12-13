package br.com.forja.app;

import android.os.Bundle;
import android.net.Uri;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ForjaNativePlugin.class);
        super.onCreate(savedInstanceState);
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() == null) return;
                WebView view = getBridge().getWebView();
                if (view == null || view.getUrl() == null) return;
                Uri url = Uri.parse(view.getUrl());
                if (!"https".equals(url.getScheme()) || !"localhost".equals(url.getHost())) return;
                view.evaluateJavascript("typeof window.ForjaNativeBack === 'function' ? window.ForjaNativeBack() : true",
                    result -> { if ("false".equals(result)) moveTaskToBack(true); });
            }
        });
    }
}
