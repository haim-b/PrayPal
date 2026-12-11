package com.haim.praypal.next;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(CameraPermissionPlugin.class);
        registerPlugin(CompassPlugin.class);
        super.onCreate(savedInstanceState);

        // Without Capacitor's App plugin, the system back closes the app. First let the page close an open drawer or
        // dialog (window.handleBackButton); otherwise go back through the pages (a prayer back to the menu), and leave
        // the app only from the first page.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView webView = getBridge() != null ? getBridge().getWebView() : null;
                if (webView == null) {
                    leaveApp();
                    return;
                }

                webView.evaluateJavascript("!!(window.handleBackButton && window.handleBackButton())", handled -> {
                    if ("true".equals(handled)) {
                        return;
                    }
                    if (webView.canGoBack()) {
                        webView.goBack();
                    } else {
                        leaveApp();
                    }
                });
            }

            private void leaveApp() {
                setEnabled(false);
                getOnBackPressedDispatcher().onBackPressed();
                setEnabled(true);
            }
        });
    }
}
