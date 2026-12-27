package com.ahmadhafi.saitamacoach;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.text.InputType;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

/**
 * Saitama Coach — Distraction-Free Android Focus Wrapper.
 * Loads your live cPanel Saitama Coach URL with:
 * - Keep Screen On during workouts (never dims while 2-3m away)
 * - Native Camera permission bridge for MediaPipe AI Posture analysis
 * - File picker support for GPX run import
 * - Clean first-launch URL setup & offline retry screen
 */
public class MainActivity extends Activity {

    private static final String PREFS_NAME = "saitama_coach_prefs";
    private static final String KEY_SERVER_URL = "server_url";
    private static final String DEFAULT_SERVER_URL = "https://www.coachsaitama.my.id";
    private static final int REQ_CAMERA = 1001;
    private static final int REQ_FILE_CHOOSER = 1002;

    private FrameLayout rootLayout;
    private WebView webView;
    private ProgressBar loadingBar;
    private LinearLayout setupContainer;
    private LinearLayout errorContainer;
    private TextView errorDetailView;
    private EditText urlInput;

    private PermissionRequest pendingWebPermission;
    private ValueCallback<Uri[]> filePathCallback;
    private long lastBackPressMs = 0L;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Keep screen awake so phone never locks mid-set while training
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        rootLayout = new FrameLayout(this);
        rootLayout.setBackgroundColor(Color.parseColor("#F4F6F9"));
        setContentView(rootLayout);

        setupWebView();
        setupLoadingBar();
        setupFirstLaunchView();
        setupErrorView();

        String savedUrl = getSavedServerUrl();
        if (savedUrl == null || savedUrl.trim().isEmpty()) {
            showSetupView("");
        } else {
            loadCoachUrl(savedUrl);
        }
    }

    private int dp(int value) {
        return Math.round(
            TypedValue.applyDimension(
                TypedValue.COMPLEX_UNIT_DIP,
                value,
                getResources().getDisplayMetrics()
            )
        );
    }

    private GradientDrawable roundedBox(int fillColor, int radiusDp, int strokeColor) {
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(fillColor);
        bg.setCornerRadius(dp(radiusDp));
        if (strokeColor != 0) {
            bg.setStroke(dp(1), strokeColor);
        }
        return bg;
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void setupWebView() {
        webView = new WebView(this);
        webView.setLayoutParams(new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ));
        webView.setBackgroundColor(Color.parseColor("#F4F6F9"));

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);

        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true);

        webView.addJavascriptInterface(new AndroidBridge(), "SaitamaAndroid");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                loadingBar.setVisibility(View.GONE);
            }

            @Override
            public void onReceivedError(
                WebView view,
                WebResourceRequest request,
                WebResourceError error
            ) {
                if (request != null && request.isForMainFrame()) {
                    loadingBar.setVisibility(View.GONE);
                    String desc = error != null && error.getDescription() != null
                        ? error.getDescription().toString()
                        : "Unable to reach server";
                    showErrorView(desc);
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> {
                    String[] resources = request.getResources();
                    boolean wantsCamera = false;
                    for (String res : resources) {
                        if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(res)) {
                            wantsCamera = true;
                            break;
                        }
                    }

                    if (wantsCamera) {
                        if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) {
                            request.grant(resources);
                        } else {
                            pendingWebPermission = request;
                            requestPermissions(new String[]{Manifest.permission.CAMERA}, REQ_CAMERA);
                        }
                    } else {
                        request.grant(resources);
                    }
                });
            }

            @Override
            public boolean onShowFileChooser(
                WebView webView,
                ValueCallback<Uri[]> callback,
                FileChooserParams fileChooserParams
            ) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                try {
                    Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType("*/*");
                    startActivityForResult(
                        Intent.createChooser(intent, "Select GPX or Backup File"),
                        REQ_FILE_CHOOSER
                    );
                    return true;
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
            }
        });

        webView.setDownloadListener((url, userAgent, contentDisposition, mimetype, contentLength) -> {
            try {
                Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                startActivity(i);
            } catch (Exception ignored) {
                Toast.makeText(this, "Export ready", Toast.LENGTH_SHORT).show();
            }
        });

        rootLayout.addView(webView);
    }

    private void setupLoadingBar() {
        loadingBar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        loadingBar.setIndeterminate(true);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            dp(4)
        );
        lp.gravity = Gravity.TOP;
        loadingBar.setLayoutParams(lp);
        loadingBar.setVisibility(View.GONE);
        rootLayout.addView(loadingBar);
    }

    private void setupFirstLaunchView() {
        setupContainer = new LinearLayout(this);
        setupContainer.setOrientation(LinearLayout.VERTICAL);
        setupContainer.setGravity(Gravity.CENTER);
        setupContainer.setPadding(dp(24), dp(24), dp(24), dp(24));
        setupContainer.setBackgroundColor(Color.parseColor("#F4F6F9"));
        setupContainer.setVisibility(View.GONE);

        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(22), dp(24), dp(22), dp(24));
        card.setBackground(roundedBox(Color.WHITE, 16, Color.parseColor("#E2E7F0")));

        TextView kicker = new TextView(this);
        kicker.setText("SAITAMA COACH • FOCUS APP");
        kicker.setTextSize(11);
        kicker.setTypeface(Typeface.DEFAULT_BOLD);
        kicker.setTextColor(Color.parseColor("#1D63FF"));
        card.addView(kicker);

        TextView title = new TextView(this);
        title.setText("Connect Your Live cPanel App");
        title.setTextSize(21);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setTextColor(Color.parseColor("#111827"));
        title.setPadding(0, dp(6), 0, dp(8));
        card.addView(title);

        TextView desc = new TextView(this);
        desc.setText("Enter your Saitama Coach website URL once. After saving, this app opens straight into your training screen with screen-awake focus mode and AI camera access.");
        desc.setTextSize(14);
        desc.setTextColor(Color.parseColor("#5B6574"));
        desc.setPadding(0, 0, 0, dp(16));
        card.addView(desc);

        urlInput = new EditText(this);
        urlInput.setHint("https://coach.yourdomain.com");
        urlInput.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        urlInput.setSingleLine(true);
        urlInput.setTextColor(Color.parseColor("#111827"));
        urlInput.setHintTextColor(Color.parseColor("#9AA4B2"));
        urlInput.setPadding(dp(14), dp(12), dp(14), dp(12));
        urlInput.setBackground(roundedBox(Color.parseColor("#F8FAFC"), 10, Color.parseColor("#C5CEDB")));
        card.addView(urlInput);

        Button launchBtn = new Button(this);
        launchBtn.setText("Save & Start Training");
        launchBtn.setAllCaps(false);
        launchBtn.setTextColor(Color.WHITE);
        launchBtn.setTextSize(15);
        launchBtn.setTypeface(Typeface.DEFAULT_BOLD);
        launchBtn.setBackground(roundedBox(Color.parseColor("#1D63FF"), 25, 0));
        LinearLayout.LayoutParams btnLp = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            dp(50)
        );
        btnLp.topMargin = dp(16);
        launchBtn.setLayoutParams(btnLp);
        launchBtn.setOnClickListener(v -> {
            String normalized = normalizeUrl(urlInput.getText().toString());
            if (normalized == null) {
                Toast.makeText(this, "Please enter a valid website URL", Toast.LENGTH_SHORT).show();
                return;
            }
            saveServerUrl(normalized);
            loadCoachUrl(normalized);
        });
        card.addView(launchBtn);

        setupContainer.addView(card, new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ));
        rootLayout.addView(setupContainer);
    }

    private void setupErrorView() {
        errorContainer = new LinearLayout(this);
        errorContainer.setOrientation(LinearLayout.VERTICAL);
        errorContainer.setGravity(Gravity.CENTER);
        errorContainer.setPadding(dp(24), dp(24), dp(24), dp(24));
        errorContainer.setBackgroundColor(Color.parseColor("#F4F6F9"));
        errorContainer.setVisibility(View.GONE);

        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(22), dp(24), dp(22), dp(24));
        card.setBackground(roundedBox(Color.WHITE, 16, Color.parseColor("#E2E7F0")));

        TextView title = new TextView(this);
        title.setText("Cannot Reach Saitama Coach");
        title.setTextSize(19);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setTextColor(Color.parseColor("#111827"));
        card.addView(title);

        errorDetailView = new TextView(this);
        errorDetailView.setTextSize(13.5f);
        errorDetailView.setTextColor(Color.parseColor("#5B6574"));
        errorDetailView.setPadding(0, dp(8), 0, dp(18));
        card.addView(errorDetailView);

        Button retryBtn = new Button(this);
        retryBtn.setText("Retry Connection");
        retryBtn.setAllCaps(false);
        retryBtn.setTextColor(Color.WHITE);
        retryBtn.setTypeface(Typeface.DEFAULT_BOLD);
        retryBtn.setBackground(roundedBox(Color.parseColor("#1D63FF"), 25, 0));
        retryBtn.setLayoutParams(new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            dp(48)
        ));
        retryBtn.setOnClickListener(v -> {
            String url = getSavedServerUrl();
            if (url != null) loadCoachUrl(url);
        });
        card.addView(retryBtn);

        Button changeBtn = new Button(this);
        changeBtn.setText("Change Server URL");
        changeBtn.setAllCaps(false);
        changeBtn.setTextColor(Color.parseColor("#111827"));
        changeBtn.setBackground(roundedBox(Color.parseColor("#EEF2F7"), 25, Color.parseColor("#D5DCE6")));
        LinearLayout.LayoutParams chLp = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            dp(46)
        );
        chLp.topMargin = dp(10);
        changeBtn.setLayoutParams(chLp);
        changeBtn.setOnClickListener(v -> showSetupView(getSavedServerUrl()));
        card.addView(changeBtn);

        errorContainer.addView(card, new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ));
        rootLayout.addView(errorContainer);
    }

    private String normalizeUrl(String raw) {
        if (raw == null) return null;
        String trimmed = raw.trim();
        if (trimmed.isEmpty()) return null;
        if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
            trimmed = "https://" + trimmed;
        }
        Uri uri = Uri.parse(trimmed);
        if (uri.getHost() == null || uri.getHost().isEmpty()) {
            return null;
        }
        return trimmed;
    }

    private String getSavedServerUrl() {
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, MODE_PRIVATE);
        return prefs.getString(KEY_SERVER_URL, DEFAULT_SERVER_URL);
    }

    private void saveServerUrl(String url) {
        getSharedPreferences(PREFS_NAME, MODE_PRIVATE)
            .edit()
            .putString(KEY_SERVER_URL, url)
            .apply();
    }

    private void showSetupView(String prefill) {
        errorContainer.setVisibility(View.GONE);
        webView.setVisibility(View.GONE);
        loadingBar.setVisibility(View.GONE);
        setupContainer.setVisibility(View.VISIBLE);
        if (prefill != null && !prefill.isEmpty()) {
            urlInput.setText(prefill);
            urlInput.setSelection(prefill.length());
        }
    }

    private void showErrorView(String detail) {
        String current = getSavedServerUrl();
        errorDetailView.setText(
            "Server: " + (current != null ? current : "(not set)") + "\n" + detail
        );
        setupContainer.setVisibility(View.GONE);
        webView.setVisibility(View.GONE);
        errorContainer.setVisibility(View.VISIBLE);
    }

    private boolean isOnline() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
            if (cm == null) return true;
            Network active = cm.getActiveNetwork();
            if (active == null) return false;
            NetworkCapabilities caps = cm.getNetworkCapabilities(active);
            return caps != null && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
        } catch (Exception ignored) {
            return true;
        }
    }

    private void loadCoachUrl(String url) {
        setupContainer.setVisibility(View.GONE);
        errorContainer.setVisibility(View.GONE);
        webView.setVisibility(View.VISIBLE);
        loadingBar.setVisibility(View.VISIBLE);
        if (isOnline()) {
            // Always pull the newest cPanel update while preserving login & IndexedDB
            webView.clearCache(true);
            webView.getSettings().setCacheMode(WebSettings.LOAD_NO_CACHE);
        } else {
            webView.getSettings().setCacheMode(WebSettings.LOAD_CACHE_ELSE_NETWORK);
        }
        webView.loadUrl(url);
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_CAMERA && pendingWebPermission != null) {
            if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                pendingWebPermission.grant(pendingWebPermission.getResources());
            } else {
                pendingWebPermission.deny();
                Toast.makeText(
                    this,
                    "Camera permission is required for AI Posture analysis",
                    Toast.LENGTH_LONG
                ).show();
            }
            pendingWebPermission = null;
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_FILE_CHOOSER && filePathCallback != null) {
            Uri[] results = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                results = new Uri[]{data.getData()};
            }
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        }
    }

    @Override
    public void onBackPressed() {
        if (webView.getVisibility() == View.VISIBLE && webView.canGoBack()) {
            webView.goBack();
            return;
        }
        long now = System.currentTimeMillis();
        if (now - lastBackPressMs < 1800) {
            super.onBackPressed();
        } else {
            lastBackPressMs = now;
            Toast.makeText(this, "Press back again to exit Saitama Coach", Toast.LENGTH_SHORT).show();
        }
    }

    public class AndroidBridge {
        @JavascriptInterface
        public void changeServerUrl() {
            runOnUiThread(() -> {
                new AlertDialog.Builder(MainActivity.this)
                    .setTitle("Change Server URL")
                    .setMessage("Switch to a different Saitama Coach cPanel URL?")
                    .setPositiveButton("Change", (d, w) -> showSetupView(getSavedServerUrl()))
                    .setNegativeButton("Cancel", null)
                    .show();
            });
        }

        @JavascriptInterface
        public void reloadLatest() {
            runOnUiThread(() -> {
                String url = getSavedServerUrl();
                if (url != null) {
                    loadCoachUrl(url);
                }
            });
        }
    }
}
