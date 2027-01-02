package com.ahmadhafi.saitamacoach;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

/**
 * Health Connect Permission Rationale & Privacy Policy Activity for Coach Saitama.
 * Handled via:
 * - androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE (Android 9-13)
 * - android.intent.action.VIEW_PERMISSION_USAGE + CATEGORY_HEALTH_PERMISSIONS (Android 14+)
 */
public class PermissionsRationaleActivity extends Activity {

    public static final String PRIVACY_POLICY_URL = "https://www.coachsaitama.my.id/privacy-health.html";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        try {
            Window window = getWindow();
            if (window != null) {
                window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
                window.setStatusBarColor(Color.parseColor("#0A0F14"));
                window.setNavigationBarColor(Color.parseColor("#0A0F14"));
            }
        } catch (Throwable ignored) {
            // Non-fatal on OEM ROMs
        }

        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(Color.parseColor("#0A0F14"));
        scroll.setFillViewport(true);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(dp(20), dp(28), dp(20), dp(28));

        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(20), dp(22), dp(20), dp(22));
        card.setBackground(roundedBox(Color.parseColor("#161B22"), 18, Color.parseColor("#2A3441")));

        TextView badge = new TextView(this);
        badge.setText("COACH SAITAMA  •  HEALTH CONNECT PRIVACY");
        badge.setTextSize(11);
        badge.setTypeface(Typeface.DEFAULT_BOLD);
        badge.setTextColor(Color.parseColor("#22C55E"));
        card.addView(badge);

        TextView title = new TextView(this);
        title.setText("Penggunaan Data Kesehatan & Smartwatch");
        title.setTextSize(20);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setTextColor(Color.parseColor("#F1F5F9"));
        title.setPadding(0, dp(8), 0, dp(10));
        card.addView(title);

        TextView draftNotice = new TextView(this);
        draftNotice.setText("DRAFT KEBIJAKAN PRIVASI — Wajib ditinjau ulang sebelum publikasi rilis Google Play.");
        draftNotice.setTextSize(12);
        draftNotice.setTypeface(Typeface.DEFAULT_BOLD);
        draftNotice.setTextColor(Color.parseColor("#06B6D4"));
        draftNotice.setPadding(dp(12), dp(10), dp(12), dp(10));
        draftNotice.setBackground(roundedBox(Color.parseColor("#0E222B"), 10, Color.parseColor("#164E63")));
        LinearLayout.LayoutParams noticeLp = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        );
        noticeLp.bottomMargin = dp(14);
        card.addView(draftNotice, noticeLp);

        addSection(
            card,
            "1. Data yang Dibaca (Hanya Baca / Read-Only)",
            "Coach Saitama hanya meminta izin baca (read-only) untuk:\n"
                + "• Detak Jantung (Heart Rate), Resting HR & HRV — menampilkan zona latihan, pemulihan, dan skor kesiapan (Readiness).\n"
                + "• Durasi & Fase Tidur (Sleep) — menghitung skor pemulihan harian di Biometrics Matrix.\n"
                + "• Langkah, Jarak, Sesi Olahraga & Kalori Aktif/Total — melengkapi ringkasan progres harian dari jam Garmin, Huawei, Samsung, Amazfit, dan COROS.\n"
                + "• Berat Badan & Lemak Tubuh — memantau tren komposisi tubuh Anda."
        );

        addSection(
            card,
            "2. Tujuan & Isolasi Per Akun",
            "Data kesehatan hanya digunakan untuk fitur pelatihan pribadi di dalam aplikasi Coach Saitama, disimpan terpisah per akun pengguna, tidak pernah dijual, tidak dipakai untuk iklan, dan tidak dibagikan ke pihak ketiga."
        );

        addSection(
            card,
            "3. Bluetooth Low Energy (BLE)",
            "Izin Bluetooth hanya dipakai untuk membaca detak jantung real-time dari smartwatch / sensor HR (profil GATT 0x180D). Coach Saitama tidak menggunakan pemindaian BLE untuk melacak lokasi fisik Anda."
        );

        addSection(
            card,
            "4. Kontrol Penuh Pengguna",
            "Anda dapat mencabut izin Health Connect atau memutus koneksi smartwatch kapan saja melalui menu Connected Devices di aplikasi atau Pengaturan Health Connect di Android."
        );

        Button webBtn = new Button(this);
        webBtn.setText("Buka Kebijakan Privasi Web");
        webBtn.setAllCaps(false);
        webBtn.setTextSize(14);
        webBtn.setTypeface(Typeface.DEFAULT_BOLD);
        webBtn.setTextColor(Color.parseColor("#06120B"));
        webBtn.setBackground(roundedBox(Color.parseColor("#22C55E"), 24, 0));
        LinearLayout.LayoutParams webLp = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            dp(46)
        );
        webLp.topMargin = dp(14);
        webBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(PRIVACY_POLICY_URL)));
                } catch (Throwable ignored) {
                    Toast.makeText(
                        PermissionsRationaleActivity.this,
                        "Tidak dapat membuka browser untuk " + PRIVACY_POLICY_URL,
                        Toast.LENGTH_SHORT
                    ).show();
                }
            }
        });
        card.addView(webBtn, webLp);

        Button closeBtn = new Button(this);
        closeBtn.setText("Tutup");
        closeBtn.setAllCaps(false);
        closeBtn.setTextSize(14);
        closeBtn.setTypeface(Typeface.DEFAULT_BOLD);
        closeBtn.setTextColor(Color.parseColor("#E2E8F0"));
        closeBtn.setBackground(roundedBox(Color.parseColor("#1F2937"), 24, Color.parseColor("#334155")));
        LinearLayout.LayoutParams closeLp = new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            dp(44)
        );
        closeLp.topMargin = dp(10);
        closeBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                finish();
            }
        });
        card.addView(closeBtn, closeLp);

        root.addView(card, new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ));
        scroll.addView(root);
        setContentView(scroll);
    }

    private void addSection(LinearLayout parent, String heading, String body) {
        TextView h = new TextView(this);
        h.setText(heading);
        h.setTextSize(14);
        h.setTypeface(Typeface.DEFAULT_BOLD);
        h.setTextColor(Color.parseColor("#E2E8F0"));
        h.setPadding(0, dp(10), 0, dp(4));
        parent.addView(h);

        TextView b = new TextView(this);
        b.setText(body);
        b.setTextSize(13);
        b.setLineSpacing(dp(2), 1.1f);
        b.setTextColor(Color.parseColor("#94A3B8"));
        parent.addView(b);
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
}
