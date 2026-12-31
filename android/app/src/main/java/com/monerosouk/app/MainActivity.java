package com.monerosouk.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.annotation.TargetApi;
import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;
import androidx.webkit.ProxyConfig;
import androidx.webkit.ProxyController;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewFeature;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.concurrent.Executor;

public class MainActivity extends Activity {
    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + APP_HOST + "/assets/www/index.html";
    private static final String PREFS = "monerosouk_prefs";
    private static final String KEY_TOR_PROXY = "tor_proxy_uri";
    private static final int REQ_PICK_FILE = 1001;
    private static final int REQ_SAVE_FILE = 1002;
    private static final int REQ_POST_NOTIFS = 1003;
    private static final int BG_COLOR = 0xFF0D1117;
    private static final int FG_COLOR = 0xFFE6EDF3;

    private FrameLayout rootLayout;
    private WebView webView;
    private ValueCallback<Uri[]> fileUploadCallback;
    private String pendingSaveContent;
    private Object backInvokedCallback;
    private volatile boolean activityResumed = false;
    private volatile boolean guardActive = false;
    private volatile int desiredGuardTrades = 0;
    private volatile int desiredGuardOffers = 0;
    private volatile boolean pendingGuardStart = false;
    private boolean proxyOverrideApplied = false;
    private boolean notifPermRequested = false;
    private String pendingOpenTradeId = null;
    private final Executor mainExecutor = this::runOnUiThread;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        rootLayout = new FrameLayout(this);
        rootLayout.setBackgroundColor(BG_COLOR);
        rootLayout.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                return Api30Impl.applySystemInsets(v, insets);
            }
            return applyLegacyInsets(v, insets);
        });
        setContentView(rootLayout);

        if (Build.VERSION.SDK_INT >= 30) {
            try {
                Api30Impl.configureDarkSystemBars(getWindow());
            } catch (Throwable ignored) {
            }
        }

        try {
            webView = new WebView(this);
        } catch (Throwable t) {
            webView = null;
            showFatalFallback("System WebView is unavailable or updating. Please retry once Android WebView is ready.");
            return;
        }
        webView.setBackgroundColor(BG_COLOR);
        rootLayout.addView(
                webView,
                new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT
                )
        );

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setMediaPlaybackRequiresUserGesture(true);
        try {
            s.setSafeBrowsingEnabled(false);
        } catch (Throwable ignored) {
        }

        final WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .setDomain(APP_HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        try {
            ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient() {
                @Override
                public WebResourceResponse shouldInterceptRequest(WebResourceRequest request) {
                    if (request == null || request.getUrl() == null) return null;
                    return interceptAppAsset(assetLoader, request.getUrl());
                }
            });
        } catch (Throwable ignored) {
        }

        webView.addJavascriptInterface(new AndroidBridge(), "MoneroSoukAndroid");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request != null ? request.getUrl() : null;
                if (uri == null || !APP_HOST.equals(uri.getHost())) {
                    return super.shouldInterceptRequest(view, request);
                }
                return interceptAppAsset(assetLoader, uri);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (APP_HOST.equals(uri.getHost())) return false;
                String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.US);
                if ("https".equals(scheme) || "http".equals(scheme) || "nostrconnect".equals(scheme) || "nostrsigner".equals(scheme)) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    } catch (Exception ignored) {
                    }
                    return true;
                }
                return true;
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                if (view == webView && webView != null) {
                    if (rootLayout != null) {
                        rootLayout.removeView(webView);
                    }
                    try {
                        webView.destroy();
                    } catch (Throwable ignored) {
                    }
                    webView = null;
                    showFatalFallback("WebView renderer stopped unexpectedly. Reopen MoneroSouk to reload safely.");
                }
                return true;
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(
                    WebView view,
                    ValueCallback<Uri[]> filePathCallback,
                    FileChooserParams fileChooserParams
            ) {
                if (fileUploadCallback != null) {
                    fileUploadCallback.onReceiveValue(null);
                }
                fileUploadCallback = filePathCallback;
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                String[] accept = fileChooserParams != null ? fileChooserParams.getAcceptTypes() : null;
                intent.setType((accept != null && accept.length > 0 && !accept[0].isEmpty()) ? accept[0] : "*/*");
                try {
                    startActivityForResult(Intent.createChooser(intent, "Select file"), REQ_PICK_FILE);
                    return true;
                } catch (Exception e) {
                    fileUploadCallback = null;
                    return false;
                }
            }
        });

        if (Build.VERSION.SDK_INT >= 33) {
            try {
                backInvokedCallback = Api33Impl.registerBackCallback(this, this::handleBackNavigation);
            } catch (Throwable ignored) {
            }
        }

        try {
            TradeGuardService.ensureChannels(this);
        } catch (Throwable ignored) {
        }
        captureTradeIntent(getIntent());

        Runnable bootWebView = () -> {
            if (webView == null) return;
            if (savedInstanceState != null) {
                webView.restoreState(savedInstanceState);
            } else {
                webView.loadUrl(START_URL);
            }
        };
        applySavedProxy(bootWebView);
    }

    private static WebResourceResponse interceptAppAsset(WebViewAssetLoader assetLoader, Uri uri) {
        if (uri == null || !APP_HOST.equals(uri.getHost())) {
            return null;
        }
        WebResourceResponse resp = assetLoader.shouldInterceptRequest(uri);
        if (resp != null) {
            String path = uri.getPath() == null ? "" : uri.getPath().toLowerCase(Locale.US);
            if (path.endsWith(".mjs") || path.endsWith(".js")) {
                resp.setMimeType("text/javascript");
            } else if (path.endsWith(".wasm")) {
                resp.setMimeType("application/wasm");
            } else if (path.endsWith(".json") || path.endsWith(".webmanifest")) {
                resp.setMimeType("application/json");
            } else if (path.endsWith(".css")) {
                resp.setMimeType("text/css");
            } else if (path.endsWith(".svg")) {
                resp.setMimeType("image/svg+xml");
            }
        }
        return resp;
    }

    private void showFatalFallback(String message) {
        if (rootLayout == null) return;
        rootLayout.removeAllViews();
        TextView tv = new TextView(this);
        tv.setBackgroundColor(BG_COLOR);
        tv.setTextColor(FG_COLOR);
        tv.setTextSize(16f);
        tv.setPadding(48, 96, 48, 48);
        tv.setGravity(Gravity.START | Gravity.TOP);
        tv.setText(message);
        rootLayout.addView(
                tv,
                new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT
                )
        );
    }

    private void showProxyUnavailable() {
        if (webView == null) {
            showFatalFallback("Tor proxy unavailable: WebView PROXY_OVERRIDE is not supported on this device. Refusing clearnet fallback.");
            return;
        }
        webView.loadData(
                "<!DOCTYPE html><html><body style=\"background:#0d1117;color:#e6edf3;font-family:sans-serif;padding:24px\"><h3>Tor proxy unavailable</h3><p>WebView PROXY_OVERRIDE is not supported on this device. Refusing clearnet fallback.</p></body></html>",
                "text/html",
                "utf-8"
        );
    }

    private static boolean isProxyOverrideSupported() {
        try {
            return WebViewFeature.isFeatureSupported(WebViewFeature.PROXY_OVERRIDE);
        } catch (Throwable ignored) {
            return false;
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        captureTradeIntent(intent);
        flushPendingOpenTrade();
    }

    @Override
    protected void onResume() {
        super.onResume();
        activityResumed = true;
        if (webView != null) {
            webView.onResume();
        }
        if (pendingGuardStart && guardActive) {
            pendingGuardStart = false;
            dispatchTradeGuardStart(desiredGuardTrades, desiredGuardOffers);
        }
        flushPendingOpenTrade();
    }

    @Override
    protected void onPause() {
        activityResumed = false;
        if (webView != null && !guardActive) {
            webView.onPause();
        }
        super.onPause();
    }

    private void dispatchTradeGuardStart(int safeTrades, int safeOffers) {
        if (safeTrades <= 0 && safeOffers <= 0) return;
        Intent svc = new Intent(MainActivity.this, TradeGuardService.class);
        svc.setAction(TradeGuardService.ACTION_START_OR_UPDATE);
        svc.putExtra(TradeGuardService.EXTRA_TRADES, safeTrades);
        svc.putExtra(TradeGuardService.EXTRA_OFFERS, safeOffers);
        try {
            startForegroundService(svc);
        } catch (Throwable ignored) {
        }
    }

    private void captureTradeIntent(Intent intent) {
        if (intent == null) return;
        String tok = intent.getStringExtra(TradeGuardService.EXTRA_INTENT_TOKEN);
        String tid = intent.getStringExtra(TradeGuardService.EXTRA_TRADE_ID);
        intent.removeExtra(TradeGuardService.EXTRA_INTENT_TOKEN);
        intent.removeExtra(TradeGuardService.EXTRA_TRADE_ID);
        if (TradeGuardService.INTERNAL_INTENT_TOKEN.equals(tok) && tid != null && !tid.isEmpty()) {
            pendingOpenTradeId = tid.replaceAll("[^A-Za-z0-9_-]", "");
        }
    }

    private void flushPendingOpenTrade() {
        if (webView == null || pendingOpenTradeId == null || pendingOpenTradeId.isEmpty()) return;
        final String tid = pendingOpenTradeId;
        webView.postDelayed(() -> {
            if (webView == null) return;
            webView.evaluateJavascript(
                    "(typeof window.__msoukOpenTrade === 'function' && window.__msoukOpenTrade('" + tid + "')) ? '1' : '0'",
                    val -> {
                        if (val != null && val.contains("1") && tid.equals(pendingOpenTradeId)) {
                            pendingOpenTradeId = null;
                        }
                    }
            );
        }, 180);
    }

    @SuppressWarnings("deprecation")
    private static WindowInsets applyLegacyInsets(View v, WindowInsets insets) {
        v.setPadding(
                insets.getSystemWindowInsetLeft(),
                insets.getSystemWindowInsetTop(),
                insets.getSystemWindowInsetRight(),
                insets.getSystemWindowInsetBottom()
        );
        return insets.consumeSystemWindowInsets();
    }

    private void handleBackNavigation() {
        if (webView == null) {
            return;
        }
        webView.evaluateJavascript("(typeof window.__msoukBack === 'function' && window.__msoukBack()) ? '1' : '0'", value -> {
            if (webView == null) return;
            String clean = value == null ? "" : value.replace("\"", "").trim();
            if (!"1".equals(clean) && webView.canGoBack()) {
                webView.goBack();
            }
        });
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        handleBackNavigation();
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_PICK_FILE) {
            if (fileUploadCallback == null) return;
            Uri[] uris = null;
            if (resultCode == RESULT_OK && data != null) {
                if (data.getData() != null) {
                    uris = new Uri[]{data.getData()};
                } else if (data.getClipData() != null && data.getClipData().getItemCount() > 0) {
                    ClipData clip = data.getClipData();
                    int n = clip.getItemCount();
                    uris = new Uri[n];
                    for (int i = 0; i < n; i++) {
                        uris[i] = clip.getItemAt(i).getUri();
                    }
                }
            }
            fileUploadCallback.onReceiveValue(uris);
            fileUploadCallback = null;
        } else if (requestCode == REQ_SAVE_FILE) {
            String content = pendingSaveContent;
            pendingSaveContent = null;
            boolean saved = false;
            if (content != null && resultCode == RESULT_OK && data != null && data.getData() != null) {
                try (OutputStream out = getContentResolver().openOutputStream(data.getData())) {
                    if (out != null) {
                        out.write(content.getBytes(StandardCharsets.UTF_8));
                        out.flush();
                        saved = true;
                    }
                } catch (Exception ignored) {
                }
            }
            final String jsArg = saved ? "true" : "false";
            if (webView != null) {
                webView.post(() -> {
                    if (webView != null) {
                        webView.evaluateJavascript(
                                "typeof window.__msoukOnBackupSaveResult === 'function' && window.__msoukOnBackupSaveResult(" + jsArg + ")",
                                null
                        );
                    }
                });
            }
        }
    }

    private void applySavedProxy() {
        applySavedProxy(null);
    }

    private void applySavedProxy(Runnable onReady) {
        SharedPreferences prefs = getSharedPreferences(PREFS, MODE_PRIVATE);
        String proxyUri = prefs.getString(KEY_TOR_PROXY, "");
        boolean wantProxy = proxyUri != null && !proxyUri.isEmpty();
        if (!wantProxy) {
            if (proxyOverrideApplied && isProxyOverrideSupported()) {
                try {
                    ProxyController.getInstance().clearProxyOverride(mainExecutor, () -> {});
                    proxyOverrideApplied = false;
                } catch (Throwable ignored) {
                }
            }
            if (onReady != null) onReady.run();
            return;
        }
        if (!isProxyOverrideSupported()) {
            showProxyUnavailable();
            return;
        }
        try {
            ProxyConfig cfg = new ProxyConfig.Builder()
                    .addProxyRule(proxyUri)
                    .addBypassRule(APP_HOST)
                    .build();
            ProxyController.getInstance().setProxyOverride(cfg, mainExecutor, () -> {
                proxyOverrideApplied = true;
                if (onReady != null) onReady.run();
            });
        } catch (Throwable ignored) {
            showProxyUnavailable();
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            webView.saveState(outState);
        }
    }

    @Override
    protected void onDestroy() {
        if (Build.VERSION.SDK_INT >= 33 && backInvokedCallback != null) {
            try {
                Api33Impl.unregisterBackCallback(this, backInvokedCallback);
            } catch (Throwable ignored) {
            }
            backInvokedCallback = null;
        }
        if (fileUploadCallback != null) {
            fileUploadCallback.onReceiveValue(null);
            fileUploadCallback = null;
        }
        super.onDestroy();
    }

    @TargetApi(30)
    private static final class Api30Impl {
        static void configureDarkSystemBars(Window window) {
            if (window == null) return;
            WindowInsetsController ic = window.getInsetsController();
            if (ic != null) {
                ic.setSystemBarsAppearance(
                        0,
                        WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                                | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
                );
            }
        }

        static WindowInsets applySystemInsets(View v, WindowInsets insets) {
            Insets bars = insets.getInsets(
                    WindowInsets.Type.systemBars()
                            | WindowInsets.Type.displayCutout()
                            | WindowInsets.Type.ime()
            );
            v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return WindowInsets.CONSUMED;
        }
    }

    @TargetApi(33)
    private static final class Api33Impl {
        static Object registerBackCallback(Activity activity, Runnable action) {
            OnBackInvokedCallback cb = action::run;
            activity.getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                    cb
            );
            return cb;
        }

        static void unregisterBackCallback(Activity activity, Object callback) {
            if (callback instanceof OnBackInvokedCallback) {
                activity.getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(
                        (OnBackInvokedCallback) callback
                );
            }
        }
    }

    final class AndroidBridge {
        @JavascriptInterface
        public boolean setTorProxy(String proxyUri) {
            String clean = proxyUri == null ? "" : proxyUri.trim();
            if (!clean.isEmpty()) {
                if (!clean.startsWith("socks5://") && !clean.startsWith("http://")) {
                    return false;
                }
                Uri parsed = Uri.parse(clean);
                String host = parsed.getHost() == null ? "" : parsed.getHost().toLowerCase(Locale.US);
                int port = parsed.getPort();
                boolean isLoopback = "127.0.0.1".equals(host) || "localhost".equals(host) || "[::1]".equals(host) || "::1".equals(host);
                if (!isLoopback || port < 1 || port > 65535) {
                    return false;
                }
                if (!isProxyOverrideSupported()) {
                    getSharedPreferences(PREFS, MODE_PRIVATE).edit().remove(KEY_TOR_PROXY).apply();
                    return false;
                }
            }
            getSharedPreferences(PREFS, MODE_PRIVATE).edit().putString(KEY_TOR_PROXY, clean).apply();
            runOnUiThread(MainActivity.this::applySavedProxy);
            return true;
        }

        @JavascriptInterface
        public String getTorProxy() {
            if (!isProxyOverrideSupported()) {
                return "";
            }
            return getSharedPreferences(PREFS, MODE_PRIVATE).getString(KEY_TOR_PROXY, "");
        }

        @JavascriptInterface
        public void quitApp() {
            runOnUiThread(() -> {
                guardActive = false;
                pendingGuardStart = false;
                try {
                    stopService(new Intent(MainActivity.this, TradeGuardService.class));
                } catch (Throwable ignored) {}
                finishAndRemoveTask();
            });
        }

        @JavascriptInterface
        public void setTradeGuardActive(boolean active, int activeTrades, int activeOffers) {
            final int safeTrades = Math.max(0, activeTrades);
            final int safeOffers = Math.max(0, activeOffers);
            final boolean shouldRun = active && (safeTrades > 0 || safeOffers > 0);
            guardActive = shouldRun;
            desiredGuardTrades = safeTrades;
            desiredGuardOffers = safeOffers;
            runOnUiThread(() -> {
                if (!shouldRun) {
                    pendingGuardStart = false;
                    Intent svc = new Intent(MainActivity.this, TradeGuardService.class);
                    svc.setAction(TradeGuardService.ACTION_STOP);
                    try {
                        stopService(svc);
                    } catch (Throwable ignored) {}
                    return;
                }
                if (Build.VERSION.SDK_INT >= 33 && !notifPermRequested) {
                    if (checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                        notifPermRequested = true;
                        pendingGuardStart = true;
                        try {
                            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_POST_NOTIFS);
                        } catch (Throwable ignored) {}
                        return;
                    }
                }
                if (!activityResumed) {
                    pendingGuardStart = true;
                    return;
                }
                pendingGuardStart = false;
                dispatchTradeGuardStart(safeTrades, safeOffers);
            });
        }

        @JavascriptInterface
        public void notifyTradeEvent(String title, String body, String tradeId) {
            String cleanId = tradeId == null ? "" : tradeId.replaceAll("[^A-Za-z0-9_-]", "");
            runOnUiThread(() -> {
                try {
                    TradeGuardService.postTradeAlert(MainActivity.this, title, body, cleanId);
                } catch (Throwable ignored) {}
            });
        }

        @JavascriptInterface
        public boolean isAppInForeground() {
            return activityResumed;
        }

        @JavascriptInterface
        public boolean isBackgroundUnrestricted() {
            PowerManager pm = getSystemService(PowerManager.class);
            return pm != null && pm.isIgnoringBatteryOptimizations(getPackageName());
        }

        @JavascriptInterface
        public void requestBatteryUnrestricted() {
            runOnUiThread(() -> {
                PowerManager pm = getSystemService(PowerManager.class);
                if (pm != null && pm.isIgnoringBatteryOptimizations(getPackageName())) return;
                try {
                    @SuppressLint("BatteryLife")
                    Intent req = new Intent(
                            Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                            Uri.parse("package:" + getPackageName())
                    );
                    startActivity(req);
                } catch (Exception e) {
                    try {
                        startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
                    } catch (Exception ignored) {}
                }
            });
        }

        @JavascriptInterface
        public void saveBackupFile(String filename, String content) {
            if (content == null) return;
            pendingSaveContent = content;
            String safeName = (filename == null || filename.isEmpty()) ? "monerosouk-backup.json" : filename;
            Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType("application/json");
            intent.putExtra(Intent.EXTRA_TITLE, safeName);
            runOnUiThread(() -> startActivityForResult(intent, REQ_SAVE_FILE));
        }
    }
}
