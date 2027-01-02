package com.ahmadhafi.saitamacoach;

import android.Manifest;
import android.annotation.SuppressLint;
import android.annotation.TargetApi;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.media.AudioAttributes;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.text.InputType;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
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

import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Saitama Coach — Native Android Focus Wrapper (v1.4.0).
 * Crash-hardened across Android 8–15 (API 26–35):
 * - Isolates API 30+ WindowInsets/WindowInsetsController calls in Api30Helper (prevents VerifyError/NPE)
 * - Calls system-bar styling strictly AFTER setContentView() via rootLayout.post()
 * - Native Android TextToSpeech (Indonesian + English) bridge so AI Voice Guide works reliably in APK
 * - Keep Screen On during workouts
 * - Native Camera permission bridge for MediaPipe AI Posture analysis
 * - Native Storage Access Framework file export for JSON backups & CSV reports
 * - Modal-aware Back button & safe WebView pause/resume/destroy lifecycle
 */
public class MainActivity extends Activity {

    private static final String PREFS_NAME = "saitama_coach_prefs";
    private static final String KEY_SERVER_URL = "server_url";
    private static final String DEFAULT_SERVER_URL = "https://www.coachsaitama.my.id";
    private static final int REQ_CAMERA = 1001;
    private static final int REQ_FILE_CHOOSER = 1002;
    private static final int REQ_SAVE_FILE = 1003;
    private static final int REQ_BLE_PERMISSIONS = 1004;
    private static final int REQ_HEALTH_PERMISSIONS = 1005;
    private static final int REQ_ENABLE_BLUETOOTH = 1006;

    private FrameLayout rootLayout;
    private WebView webView;
    private ProgressBar loadingBar;
    private LinearLayout setupContainer;
    private LinearLayout errorContainer;
    private TextView errorDetailView;
    private EditText urlInput;

    private PermissionRequest pendingWebPermission;
    private ValueCallback<Uri[]> filePathCallback;
    private String pendingSaveContent;
    private long lastBackPressMs = 0L;
    private volatile String currentWebUrl = "";
    private final ExecutorService hcExecutor = Executors.newSingleThreadExecutor();
    private BleHeartRateManager bleManager;

    // Native Android Text-to-Speech engine (WebView speechSynthesis is unsupported/broken on Android)
    private TextToSpeech tts;
    private volatile boolean ttsReady = false;
    private String ttsActiveLang = "";
    private String pendingSpeechText = null;
    private String pendingSpeechLang = "id";
    private float pendingSpeechRate = 1.04f;

    @TargetApi(30)
    private static final class Api30Helper {
        static void applySystemBarAppearance(Window window, boolean isDark) {
            try {
                android.view.WindowInsetsController controller = window.getInsetsController();
                if (controller != null) {
                    int mask = android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                    controller.setSystemBarsAppearance(isDark ? 0 : mask, mask);
                }
            } catch (Throwable ignored) {
                // Safe fallback on OEM ROMs
            }
        }

        static void applyInsetsPadding(View view, WindowInsets insets) {
            try {
                android.graphics.Insets bars = insets.getInsets(
                    WindowInsets.Type.systemBars()
                        | WindowInsets.Type.ime()
                        | WindowInsets.Type.displayCutout()
                );
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            } catch (Throwable ignored) {
                // Safe fallback
            }
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        try {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        } catch (Throwable ignored) {
            // Non-fatal
        }

        rootLayout = new FrameLayout(this);
        rootLayout.setBackgroundColor(Color.parseColor("#F4F6FA"));
        setContentView(rootLayout);

        // Apply system bar theme strictly AFTER setContentView so DecorView is attached
        rootLayout.post(() -> applySystemBarTheme(false));

        // Safe WindowInsets protection for status bar, nav bar, camera cutout, and keyboard
        try {
            rootLayout.setOnApplyWindowInsetsListener((view, insets) -> {
                if (insets == null) return null;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    Api30Helper.applyInsetsPadding(view, insets);
                } else {
                    @SuppressWarnings("deprecation")
                    int top = insets.getSystemWindowInsetTop();
                    @SuppressWarnings("deprecation")
                    int bottom = insets.getSystemWindowInsetBottom();
                    @SuppressWarnings("deprecation")
                    int left = insets.getSystemWindowInsetLeft();
                    @SuppressWarnings("deprecation")
                    int right = insets.getSystemWindowInsetRight();
                    view.setPadding(left, top, right, bottom);
                }
                return insets;
            });
            rootLayout.requestApplyInsets();
        } catch (Throwable ignored) {
            // Safe fallback without crashing
        }

        initNativeTts();
        bleManager = new BleHeartRateManager(this, this::dispatchBleEvent);
        setupWebView();
        setupLoadingBar();
        setupFirstLaunchView();
        setupErrorView();

        String savedUrl = getSavedServerUrl();
        if (savedUrl == null || savedUrl.trim().isEmpty()) {
            showSetupView("");
        } else {
            loadCoachUrl(savedUrl, false);
        }
    }

    private void initNativeTts() {
        try {
            tts = new TextToSpeech(getApplicationContext(), status -> {
                try {
                    if (status == TextToSpeech.SUCCESS && tts != null) {
                        ttsReady = true;
                        try {
                            tts.setAudioAttributes(
                                new AudioAttributes.Builder()
                                    .setUsage(AudioAttributes.USAGE_MEDIA)
                                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                                    .build()
                            );
                        } catch (Throwable ignored) {
                            // Older devices fallback
                        }
                        applyTtsLocale("id");
                        if (pendingSpeechText != null) {
                            String text = pendingSpeechText;
                            String lang = pendingSpeechLang;
                            float rate = pendingSpeechRate;
                            pendingSpeechText = null;
                            speakNative(text, lang, rate, true);
                        }
                    } else {
                        ttsReady = false;
                    }
                } catch (Throwable ignored) {
                    ttsReady = false;
                }
            });
        } catch (Throwable ignored) {
            ttsReady = false;
        }
    }

    private void applyTtsLocale(String langCode) {
        if (!ttsReady || tts == null) return;
        try {
            String normalized = "en".equalsIgnoreCase(langCode) ? "en" : "id";
            if (normalized.equals(ttsActiveLang)) return;

            Locale target = "id".equals(normalized) ? new Locale("id", "ID") : Locale.US;
            int res = tts.setLanguage(target);
            if ((res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) && "id".equals(normalized)) {
                res = tts.setLanguage(new Locale("ms", "MY"));
                if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
                    tts.setLanguage(Locale.US);
                }
            }
            ttsActiveLang = normalized;
        } catch (Throwable ignored) {
            // Safe fallback
        }
    }

    private void speakNative(String text, String lang, float rate, boolean interrupt) {
        if (text == null || text.trim().isEmpty()) return;
        if (!ttsReady || tts == null) {
            pendingSpeechText = text;
            pendingSpeechLang = lang != null ? lang : "id";
            pendingSpeechRate = rate;
            return;
        }
        try {
            applyTtsLocale(lang != null ? lang : "id");
            float clampedRate = Math.max(0.75f, Math.min(1.35f, rate));
            tts.setSpeechRate(clampedRate);
            tts.setPitch(1.0f);
            int mode = interrupt ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD;
            Bundle params = new Bundle();
            params.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, 1.0f);
            tts.speak(text.trim(), mode, params, "saitama_" + System.currentTimeMillis());
        } catch (Throwable ignored) {
            // Ignore TTS error gracefully
        }
    }

    @SuppressWarnings("deprecation")
    private void applySystemBarTheme(boolean isDark) {
        try {
            Window window = getWindow();
            if (window == null) return;
            int bgColor = isDark ? Color.parseColor("#0B0E14") : Color.parseColor("#F4F6FA");
            if (rootLayout != null) {
                rootLayout.setBackgroundColor(bgColor);
            }
            if (webView != null) {
                webView.setBackgroundColor(bgColor);
            }
            window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
            window.setStatusBarColor(bgColor);
            window.setNavigationBarColor(isDark ? Color.parseColor("#141923") : Color.WHITE);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                Api30Helper.applySystemBarAppearance(window, isDark);
            } else {
                View decor = window.getDecorView();
                if (decor != null) {
                    int flags = decor.getSystemUiVisibility();
                    if (isDark) {
                        flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                    } else {
                        flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                    }
                    decor.setSystemUiVisibility(flags);
                }
            }
        } catch (Throwable ignored) {
            // Never crash on OEM window styling quirks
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
        try {
            webView = new WebView(this);
        } catch (Throwable t) {
            TextView fallback = new TextView(this);
            fallback.setText("Android System WebView sedang diperbarui. Buka kembali aplikasi beberapa detik lagi.\n\nDetail: " + t.getMessage());
            fallback.setPadding(dp(24), dp(48), dp(24), dp(24));
            fallback.setTextColor(Color.parseColor("#111827"));
            rootLayout.addView(fallback);
            return;
        }

        webView.setLayoutParams(new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ));
        webView.setBackgroundColor(Color.parseColor("#F4F6FA"));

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

        try {
            CookieManager cm = CookieManager.getInstance();
            cm.setAcceptCookie(true);
            cm.setAcceptThirdPartyCookies(webView, true);
        } catch (Throwable ignored) {
            // Non-fatal on devices without cookie service
        }

        webView.addJavascriptInterface(new AndroidBridge(), "SaitamaAndroid");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
                currentWebUrl = url != null ? url : "";
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                currentWebUrl = url != null ? url : "";
                if (loadingBar != null) loadingBar.setVisibility(View.GONE);
            }

            @Override
            public void onReceivedError(
                WebView view,
                WebResourceRequest request,
                WebResourceError error
            ) {
                if (request != null && request.isForMainFrame()) {
                    if (loadingBar != null) loadingBar.setVisibility(View.GONE);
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
                    try {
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
                    } catch (Throwable ignored) {
                        // Ignore permission error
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
                        Intent.createChooser(intent, "Pilih File Backup / GPX"),
                        REQ_FILE_CHOOSER
                    );
                    return true;
                } catch (Throwable e) {
                    filePathCallback = null;
                    return false;
                }
            }
        });

        webView.setDownloadListener((url, userAgent, contentDisposition, mimetype, contentLength) -> {
            if (url != null && url.startsWith("blob:")) {
                Toast.makeText(this, "Gunakan tombol Ekspor di Pengaturan", Toast.LENGTH_SHORT).show();
                return;
            }
            try {
                Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                startActivity(i);
            } catch (Throwable ignored) {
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
        setupContainer.setBackgroundColor(Color.parseColor("#F4F6FA"));
        setupContainer.setVisibility(View.GONE);

        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(22), dp(24), dp(22), dp(24));
        card.setBackground(roundedBox(Color.WHITE, 18, Color.parseColor("#E2E7F0")));

        TextView kicker = new TextView(this);
        kicker.setText("SAITAMA COACH");
        kicker.setTextSize(12);
        kicker.setTypeface(Typeface.DEFAULT_BOLD);
        kicker.setTextColor(Color.parseColor("#1E62FF"));
        card.addView(kicker);

        TextView title = new TextView(this);
        title.setText("Hubungkan Server Aplikasi");
        title.setTextSize(20);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setTextColor(Color.parseColor("#111827"));
        title.setPadding(0, dp(6), 0, dp(8));
        card.addView(title);

        TextView desc = new TextView(this);
        desc.setText("Masukkan alamat website Saitama Coach kamu sekali saja.");
        desc.setTextSize(14);
        desc.setTextColor(Color.parseColor("#5B6574"));
        desc.setPadding(0, 0, 0, dp(16));
        card.addView(desc);

        urlInput = new EditText(this);
        urlInput.setHint("https://www.coachsaitama.my.id");
        urlInput.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        urlInput.setSingleLine(true);
        urlInput.setTextColor(Color.parseColor("#111827"));
        urlInput.setHintTextColor(Color.parseColor("#9AA4B2"));
        urlInput.setPadding(dp(14), dp(12), dp(14), dp(12));
        urlInput.setBackground(roundedBox(Color.parseColor("#F8FAFC"), 12, Color.parseColor("#C5CEDB")));
        card.addView(urlInput);

        Button launchBtn = new Button(this);
        launchBtn.setText("Simpan & Mulai Latihan");
        launchBtn.setAllCaps(false);
        launchBtn.setTextColor(Color.WHITE);
        launchBtn.setTextSize(15);
        launchBtn.setTypeface(Typeface.DEFAULT_BOLD);
        launchBtn.setBackground(roundedBox(Color.parseColor("#1E62FF"), 25, 0));
        LinearLayout.LayoutParams btnLp = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            dp(50)
        );
        btnLp.topMargin = dp(16);
        launchBtn.setLayoutParams(btnLp);
        launchBtn.setOnClickListener(v -> {
            String normalized = normalizeUrl(urlInput.getText().toString());
            if (normalized == null) {
                Toast.makeText(this, "Masukkan URL website yang valid", Toast.LENGTH_SHORT).show();
                return;
            }
            saveServerUrl(normalized);
            loadCoachUrl(normalized, false);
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
        errorContainer.setBackgroundColor(Color.parseColor("#F4F6FA"));
        errorContainer.setVisibility(View.GONE);

        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(22), dp(24), dp(22), dp(24));
        card.setBackground(roundedBox(Color.WHITE, 18, Color.parseColor("#E2E7F0")));

        TextView title = new TextView(this);
        title.setText("Tidak Dapat Terhubung ke Server");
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
        retryBtn.setText("Coba Lagi");
        retryBtn.setAllCaps(false);
        retryBtn.setTextColor(Color.WHITE);
        retryBtn.setTypeface(Typeface.DEFAULT_BOLD);
        retryBtn.setBackground(roundedBox(Color.parseColor("#1E62FF"), 25, 0));
        retryBtn.setLayoutParams(new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            dp(48)
        ));
        retryBtn.setOnClickListener(v -> {
            String url = getSavedServerUrl();
            if (url != null) loadCoachUrl(url, false);
        });
        card.addView(retryBtn);

        Button changeBtn = new Button(this);
        changeBtn.setText("Ubah URL Server");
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
        if (errorContainer != null) errorContainer.setVisibility(View.GONE);
        if (webView != null) webView.setVisibility(View.GONE);
        if (loadingBar != null) loadingBar.setVisibility(View.GONE);
        if (setupContainer != null) setupContainer.setVisibility(View.VISIBLE);
        if (urlInput != null && prefill != null && !prefill.isEmpty()) {
            urlInput.setText(prefill);
            urlInput.setSelection(prefill.length());
        }
    }

    private void showErrorView(String detail) {
        String current = getSavedServerUrl();
        if (errorDetailView != null) {
            errorDetailView.setText(
                "Server: " + (current != null ? current : "(belum diatur)") + "\n" + detail
            );
        }
        if (setupContainer != null) setupContainer.setVisibility(View.GONE);
        if (webView != null) webView.setVisibility(View.GONE);
        if (errorContainer != null) errorContainer.setVisibility(View.VISIBLE);
    }

    private boolean isOnline() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
            if (cm == null) return true;
            Network active = cm.getActiveNetwork();
            if (active == null) return false;
            NetworkCapabilities caps = cm.getNetworkCapabilities(active);
            return caps != null && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
        } catch (Throwable ignored) {
            return true;
        }
    }

    private void loadCoachUrl(String url, boolean forceClearCache) {
        if (webView == null) return;
        if (setupContainer != null) setupContainer.setVisibility(View.GONE);
        if (errorContainer != null) errorContainer.setVisibility(View.GONE);
        webView.setVisibility(View.VISIBLE);
        if (loadingBar != null) loadingBar.setVisibility(View.VISIBLE);
        if (forceClearCache && isOnline()) {
            webView.clearCache(true);
            webView.getSettings().setCacheMode(WebSettings.LOAD_NO_CACHE);
        } else if (isOnline()) {
            webView.getSettings().setCacheMode(WebSettings.LOAD_DEFAULT);
        } else {
            webView.getSettings().setCacheMode(WebSettings.LOAD_CACHE_ELSE_NETWORK);
        }
        webView.loadUrl(url);
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (webView != null) {
            try {
                webView.onPause();
            } catch (Throwable ignored) {
                // Ignore
            }
        }
        if (tts != null) {
            try {
                tts.stop();
            } catch (Throwable ignored) {
                // Ignore
            }
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            try {
                webView.onResume();
            } catch (Throwable ignored) {
                // Ignore
            }
        }
    }

    @Override
    protected void onDestroy() {
        if (tts != null) {
            try {
                tts.stop();
                tts.shutdown();
            } catch (Throwable ignored) {
                // Ignore
            }
            tts = null;
            ttsReady = false;
        }
        if (webView != null) {
            try {
                if (rootLayout != null) rootLayout.removeView(webView);
                webView.destroy();
            } catch (Throwable ignored) {
                // Ignore
            }
            webView = null;
        }
        if (bleManager != null) {
            try {
                bleManager.destroy();
            } catch (Throwable ignored) {
                // Ignore
            }
            bleManager = null;
        }
        try {
            hcExecutor.shutdownNow();
        } catch (Throwable ignored) {
            // Ignore
        }
        super.onDestroy();
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_CAMERA && pendingWebPermission != null) {
            try {
                if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                    pendingWebPermission.grant(pendingWebPermission.getResources());
                } else {
                    pendingWebPermission.deny();
                    Toast.makeText(
                        this,
                        "Izin kamera diperlukan untuk analisis AI Postur",
                        Toast.LENGTH_LONG
                    ).show();
                }
            } catch (Throwable ignored) {
                // Ignore
            }
            pendingWebPermission = null;
            return;
        }
        if (requestCode == REQ_BLE_PERMISSIONS || requestCode == REQ_HEALTH_PERMISSIONS) {
            boolean allGranted = grantResults != null && grantResults.length > 0;
            if (grantResults != null) {
                for (int r : grantResults) {
                    if (r != PackageManager.PERMISSION_GRANTED) {
                        allGranted = false;
                        break;
                    }
                }
            }
            String scope = requestCode == REQ_BLE_PERMISSIONS ? "ble" : "health_connect";
            dispatchWearablePermissionEvent(scope, allGranted);
        }
    }

    private boolean isTrustedBridgeCaller() {
        return WearableNativePreparation.isTrustedOrigin(currentWebUrl, getSavedServerUrl());
    }

    private void dispatchWearablePermissionEvent(String scope, boolean granted) {
        if (webView == null || !isTrustedBridgeCaller()) return;
        runOnUiThread(() -> {
            if (webView == null) return;
            try {
                String capsJson = WearableNativePreparation.buildCapabilitiesJson(MainActivity.this, true);
                String safeScope = "ble".equals(scope) ? "ble" : "health_connect";
                String js = "(function(){try{window.dispatchEvent(new CustomEvent('saitama:wearable-permissions',{detail:{"
                    + "scope:'" + safeScope + "',"
                    + "granted:" + (granted ? "true" : "false") + ","
                    + "capabilities:" + capsJson
                    + "}}));}catch(e){}})();";
                webView.evaluateJavascript(js, null);
            } catch (Throwable ignored) {
                // Safe no-op if WebView detached
            }
        });
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_ENABLE_BLUETOOTH) {
            boolean enabled = (resultCode == RESULT_OK) || WearableNativePreparation.isBluetoothEnabled(this);
            dispatchBleEvent("{\"type\":\"bluetooth_enable_result\",\"enabled\":" + (enabled ? "true" : "false") + "}");
            return;
        }
        if (requestCode == REQ_FILE_CHOOSER && filePathCallback != null) {
            Uri[] results = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                results = new Uri[]{data.getData()};
            }
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
            return;
        }
        if (requestCode == REQ_SAVE_FILE) {
            String content = pendingSaveContent;
            pendingSaveContent = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null && content != null) {
                try (OutputStream out = getContentResolver().openOutputStream(data.getData())) {
                    if (out != null) {
                        out.write(content.getBytes(StandardCharsets.UTF_8));
                        out.flush();
                        Toast.makeText(this, "File tersimpan", Toast.LENGTH_SHORT).show();
                    }
                } catch (Throwable e) {
                    Toast.makeText(this, "Gagal menyimpan file", Toast.LENGTH_SHORT).show();
                }
            }
        }
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        if (webView != null && webView.getVisibility() == View.VISIBLE) {
            webView.evaluateJavascript(
                "(function(){ return typeof window.__saitamaHandleBack === 'function' && window.__saitamaHandleBack() ? '1' : '0'; })()",
                value -> {
                    if ("\"1\"".equals(value) || "1".equals(value)) {
                        return;
                    }
                    if (webView != null && webView.canGoBack()) {
                        webView.goBack();
                        return;
                    }
                    long now = System.currentTimeMillis();
                    if (now - lastBackPressMs < 1800) {
                        MainActivity.super.onBackPressed();
                    } else {
                        lastBackPressMs = now;
                        Toast.makeText(this, "Tekan kembali lagi untuk keluar", Toast.LENGTH_SHORT).show();
                    }
                }
            );
            return;
        }
        super.onBackPressed();
    }

    public class AndroidBridge {
        @JavascriptInterface
        public boolean isTtsReady() {
            return ttsReady;
        }

        @JavascriptInterface
        public void speak(String text, String lang, float rate, boolean interrupt) {
            runOnUiThread(() -> speakNative(text, lang, rate, interrupt));
        }

        @JavascriptInterface
        public void stopSpeech() {
            runOnUiThread(() -> {
                pendingSpeechText = null;
                if (tts != null) {
                    try {
                        tts.stop();
                    } catch (Throwable ignored) {
                        // Ignore
                    }
                }
            });
        }

        @JavascriptInterface
        public void setStatusBarTheme(boolean isDark) {
            runOnUiThread(() -> applySystemBarTheme(isDark));
        }

        @JavascriptInterface
        public void saveFile(String filename, String content, String mimeType) {
            runOnUiThread(() -> {
                pendingSaveContent = content;
                try {
                    Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType(mimeType != null && !mimeType.isEmpty() ? mimeType : "application/octet-stream");
                    intent.putExtra(Intent.EXTRA_TITLE, filename != null ? filename : "saitama-export.json");
                    startActivityForResult(intent, REQ_SAVE_FILE);
                } catch (Throwable e) {
                    pendingSaveContent = null;
                    Toast.makeText(MainActivity.this, "Tidak dapat membuka penyimpanan", Toast.LENGTH_SHORT).show();
                }
            });
        }

        @JavascriptInterface
        public void changeServerUrl() {
            runOnUiThread(() -> {
                try {
                    new AlertDialog.Builder(MainActivity.this)
                        .setTitle("Ubah URL Server")
                        .setMessage("Ganti alamat website Saitama Coach?")
                        .setPositiveButton("Ubah", (d, w) -> showSetupView(getSavedServerUrl()))
                        .setNegativeButton("Batal", null)
                        .show();
                } catch (Throwable ignored) {
                    // Ignore
                }
            });
        }

        @JavascriptInterface
        public void reloadLatest() {
            runOnUiThread(() -> {
                String url = getSavedServerUrl();
                if (url != null) {
                    loadCoachUrl(url, true);
                }
            });
        }

        /**
         * Phase 02 Native Wearable Preparation — strictly gated by trusted origin.
         */
        @JavascriptInterface
        public String getWearableCapabilities() {
            if (!isTrustedBridgeCaller()) {
                return "{\"trustedOrigin\":false,\"error\":\"untrusted_origin\"}";
            }
            return WearableNativePreparation.buildCapabilitiesJson(MainActivity.this, true);
        }

        @JavascriptInterface
        public void requestBlePermissions() {
            if (!isTrustedBridgeCaller()) return;
            runOnUiThread(() -> {
                try {
                    String[] required = WearableNativePreparation.getRequiredBlePermissions();
                    String[] missing = WearableNativePreparation.getMissingPermissions(MainActivity.this, required);
                    if (missing.length == 0) {
                        dispatchWearablePermissionEvent("ble", true);
                    } else {
                        requestPermissions(missing, REQ_BLE_PERMISSIONS);
                    }
                } catch (Throwable ignored) {
                    dispatchWearablePermissionEvent("ble", false);
                }
            });
        }

        @JavascriptInterface
        public void requestHealthConnectPermissions() {
            if (!isTrustedBridgeCaller()) return;
            runOnUiThread(() -> {
                try {
                    if (Build.VERSION.SDK_INT >= 34) {
                        String[] missing = WearableNativePreparation.getMissingPermissions(
                            MainActivity.this,
                            WearableNativePreparation.HEALTH_CONNECT_READ_PERMISSIONS
                        );
                        if (missing.length == 0) {
                            dispatchWearablePermissionEvent("health_connect", true);
                        } else {
                            requestPermissions(missing, REQ_HEALTH_PERMISSIONS);
                        }
                    } else {
                        openHealthConnectSettings();
                    }
                } catch (Throwable ignored) {
                    openHealthConnectSettings();
                }
            });
        }

        @JavascriptInterface
        public void requestHealthConnectPermissionsForMetrics(String metricsCsv) {
            if (!isTrustedBridgeCaller()) return;
            runOnUiThread(() -> {
                try {
                    if (Build.VERSION.SDK_INT >= 34) {
                        String[] scoped = WearableNativePreparation.resolvePermissionsForMetrics(metricsCsv);
                        if (scoped.length == 0) {
                            dispatchWearablePermissionEvent("health_connect", false);
                            return;
                        }
                        String[] missing = WearableNativePreparation.getMissingPermissions(MainActivity.this, scoped);
                        if (missing.length == 0) {
                            dispatchWearablePermissionEvent("health_connect", true);
                        } else {
                            requestPermissions(missing, REQ_HEALTH_PERMISSIONS);
                        }
                    } else {
                        openHealthConnectSettings();
                    }
                } catch (Throwable ignored) {
                    openHealthConnectSettings();
                }
            });
        }

        /**
         * Phase 04 Async Real Health Connect Data Bridge.
         * Executes paginated reads, native aggregation, or origin discovery off the UI thread
         * and dispatches CustomEvent('saitama:hc-response', { detail: { requestId, payload } }).
         */
        @JavascriptInterface
        public void hcInvokeAsync(String requestId, String action, String payloadJson) {
            if (!isTrustedBridgeCaller()) {
                dispatchHcAsyncResponse(requestId, "{\"ok\":false,\"errorCode\":\"UNTRUSTED_ORIGIN\"}");
                return;
            }
            final String safeId = requestId != null ? requestId : "";
            final String safeAction = action != null ? action : "";
            final String safePayload = payloadJson != null ? payloadJson : "{}";

            hcExecutor.execute(() -> {
                String resultJson;
                try {
                    if ("list_origins".equals(safeAction)) {
                        resultJson = HealthConnectDataReader.listDetectedDataOriginsJson(MainActivity.this, hcExecutor);
                    } else if ("read_records".equals(safeAction)) {
                        resultJson = HealthConnectDataReader.readRecordsJson(MainActivity.this, hcExecutor, safePayload);
                    } else if ("aggregate".equals(safeAction)) {
                        resultJson = HealthConnectDataReader.aggregateMetricsJson(MainActivity.this, hcExecutor, safePayload);
                    } else {
                        resultJson = "{\"ok\":false,\"errorCode\":\"UNSUPPORTED_ACTION\"}";
                    }
                } catch (Throwable t) {
                    resultJson = "{\"ok\":false,\"errorCode\":\"HEALTH_CONNECT_READ_FAILED\"}";
                }
                dispatchHcAsyncResponse(safeId, resultJson);
            });
        }

        @JavascriptInterface
        public void openHealthConnectSettings() {
            if (!isTrustedBridgeCaller()) return;
            runOnUiThread(() -> {
                try {
                    Intent intent = WearableNativePreparation.createManageHealthPermissionsIntent(MainActivity.this);
                    startActivity(intent);
                } catch (Throwable ignored) {
                    Toast.makeText(
                        MainActivity.this,
                        "Health Connect tidak tersedia di perangkat ini",
                        Toast.LENGTH_SHORT
                    ).show();
                }
            });
        }

        @JavascriptInterface
        public void openHealthPrivacyPolicy() {
            if (!isTrustedBridgeCaller()) return;
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(MainActivity.this, PermissionsRationaleActivity.class));
                } catch (Throwable ignored) {
                    // Safe fallback
                }
            });
        }

        /**
         * Phase 05 Real-Time Native Android BLE GATT Bridge (0x180D / 0x2A37).
         * Strictly gated by trusted origin — replaces navigator.bluetooth on Android WebView.
         */
        @JavascriptInterface
        public void bleRequestEnable() {
            if (!isTrustedBridgeCaller()) return;
            runOnUiThread(() -> {
                try {
                    if (WearableNativePreparation.isBluetoothEnabled(MainActivity.this)) {
                        dispatchBleEvent("{\"type\":\"bluetooth_enable_result\",\"enabled\":true}");
                        return;
                    }
                    Intent enableIntent = new Intent(android.bluetooth.BluetoothAdapter.ACTION_REQUEST_ENABLE);
                    startActivityForResult(enableIntent, REQ_ENABLE_BLUETOOTH);
                } catch (Throwable ignored) {
                    dispatchBleEvent("{\"type\":\"bluetooth_enable_result\",\"enabled\":false}");
                }
            });
        }

        @JavascriptInterface
        public void bleStartScan(boolean unfilteredFallback, int timeoutMs) {
            if (!isTrustedBridgeCaller()) {
                dispatchBleEvent("{\"type\":\"error\",\"errorCode\":\"UNTRUSTED_ORIGIN\",\"message\":\"Untrusted origin\"}");
                return;
            }
            runOnUiThread(() -> {
                if (bleManager != null) {
                    bleManager.startScan(unfilteredFallback, timeoutMs);
                }
            });
        }

        @JavascriptInterface
        public void bleStopScan() {
            if (!isTrustedBridgeCaller()) return;
            runOnUiThread(() -> {
                if (bleManager != null) {
                    bleManager.stopScan();
                }
            });
        }

        @JavascriptInterface
        public void bleConnect(String deviceAddress) {
            if (!isTrustedBridgeCaller()) {
                dispatchBleEvent("{\"type\":\"error\",\"errorCode\":\"UNTRUSTED_ORIGIN\",\"message\":\"Untrusted origin\"}");
                return;
            }
            runOnUiThread(() -> {
                if (bleManager != null) {
                    bleManager.connect(deviceAddress);
                }
            });
        }

        @JavascriptInterface
        public void bleStopNotifications() {
            if (!isTrustedBridgeCaller()) return;
            runOnUiThread(() -> {
                if (bleManager != null) {
                    bleManager.stopNotifications();
                }
            });
        }

        @JavascriptInterface
        public void bleDisconnect() {
            if (!isTrustedBridgeCaller()) return;
            runOnUiThread(() -> {
                if (bleManager != null) {
                    bleManager.disconnect();
                }
            });
        }
    }

    private void dispatchBleEvent(String eventJson) {
        if (webView == null || !isTrustedBridgeCaller()) return;
        runOnUiThread(() -> {
            if (webView == null) return;
            try {
                String safeJson = (eventJson != null && !eventJson.trim().isEmpty())
                    ? eventJson
                    : "{\"type\":\"error\",\"errorCode\":\"EMPTY_EVENT\"}";
                String js = "(function(){try{window.dispatchEvent(new CustomEvent('saitama:ble-event',{detail:"
                    + safeJson
                    + "}));}catch(e){}})();";
                webView.evaluateJavascript(js, null);
            } catch (Throwable ignored) {
                // Safe no-op if WebView detached
            }
        });
    }

    private void dispatchHcAsyncResponse(String requestId, String resultJson) {
        if (webView == null || !isTrustedBridgeCaller()) return;
        runOnUiThread(() -> {
            if (webView == null) return;
            try {
                String quotedId = org.json.JSONObject.quote(requestId != null ? requestId : "");
                String safeJson = (resultJson != null && !resultJson.trim().isEmpty())
                    ? resultJson
                    : "{\"ok\":false,\"errorCode\":\"EMPTY_RESPONSE\"}";
                String js = "(function(){try{window.dispatchEvent(new CustomEvent('saitama:hc-response',{detail:{"
                    + "requestId:" + quotedId + ","
                    + "payload:" + safeJson
                    + "}}));}catch(e){}})();";
                webView.evaluateJavascript(js, null);
            } catch (Throwable ignored) {
                // Safe no-op if WebView detached
            }
        });
    }
}
