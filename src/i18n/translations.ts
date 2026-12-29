export type AppLanguage = 'id' | 'en';

const LANG_STORAGE_KEY = 'saitama_lang_v1';
let currentLang: AppLanguage = readStoredLang();

function readStoredLang(): AppLanguage {
  try {
    const v = localStorage.getItem(LANG_STORAGE_KEY);
    if (v === 'en' || v === 'id') return v;
  } catch {
    // Node/test environment
  }
  return 'id'; // Default Bahasa Indonesia per user preference
}

export function getLang(): AppLanguage {
  return currentLang;
}

export function setLang(lang: AppLanguage): void {
  currentLang = lang;
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore
  }
}

const UI_STRINGS: Record<string, { id: string; en: string }> = {
  // Navigation
  nav_training: { id: 'Latihan', en: 'Training' },
  nav_discover: { id: 'Jelajah', en: 'Discover' },
  nav_nutrition: { id: 'Nutrisi', en: 'Nutrition' },
  nav_report: { id: 'Laporan', en: 'Report' },
  nav_settings: { id: 'Pengaturan', en: 'Settings' },

  // Home / Training
  search_placeholder: { id: 'Cari latihan atau gerakan...', en: 'Search workouts or moves...' },
  weekly_goal: { id: 'Target Mingguan', en: 'Weekly Goal' },
  challenge_heading: { id: 'Tantangan Utama', en: 'Challenges' },
  body_focus_heading: { id: 'Fokus Otot (Dumbbell & Rumah)', en: 'Body Focus (Dumbbell & Home)' },
  my_custom_heading: { id: 'Latihan Kustom Saya', en: 'My Custom Workouts' },
  create_custom_btn: { id: '+ Buat Latihan Kustom', en: '+ Create Custom Workout' },
  start_today: { id: 'Mulai Sesi Hari Ini', en: "Start Today's Session" },
  open_report: { id: 'Buka Laporan', en: 'Open Report' },
  ai_posture: { id: 'AI Postur', en: 'AI Posture' },
  log_run: { id: 'Catat Lari / GPX', en: 'Log Run / GPX' },
  min_mode: { id: 'Mode minimum 10 menit', en: '10-min minimum mode' },
  more_btn: { id: 'Lainnya >', en: 'More >' },
  mins: { id: 'menit', en: 'mins' },
  exercises: { id: 'Gerakan', en: 'Exercises' },
  start: { id: 'Mulai', en: 'Start' },
  start_day: { id: 'MULAI HARI', en: 'START DAY' },
  no_matches: { id: 'Tidak ada latihan yang cocok.', en: 'No matching workouts found.' },

  // Program Detail / How-To / Edit / Settings Sheet
  edit_link: { id: 'Ubah ›', en: 'Edit ›' },
  edit_plan: { id: 'Ubah Rencana', en: 'Edit plan' },
  reset: { id: 'Reset', en: 'Reset' },
  done: { id: 'Selesai', en: 'Done' },
  close: { id: 'TUTUP', en: 'CLOSE' },
  replace: { id: 'Ganti', en: 'Replace' },
  use_ex: { id: 'Pilih', en: 'Use' },
  exit: { id: 'Keluar', en: 'Exit' },
  workout_settings: { id: 'Pengaturan Latihan', en: 'Workout Settings' },
  sound_options: { id: 'Panduan Suara AI', en: 'AI Voice Guide' },
  reps_time_mode: { id: 'Mode Repetisi / Waktu', en: 'Reps/Time Mode' },
  rest_timer: { id: 'Waktu Istirahat', en: 'Rest Timer' },
  sec_warm_up: { id: 'Pemanasan', en: 'Warm Up' },
  sec_training: { id: 'Latihan Inti', en: 'Training' },
  sec_cool_down: { id: 'Pendinginan', en: 'Cool Down' },
  tab_animation: { id: 'Animasi 3D', en: '3D Animation' },
  tab_muscle: { id: 'Otot Target', en: 'Muscle' },
  tab_howto: { id: 'Cara Gerakan', en: 'How to do' },
  instructions: { id: 'Panduan Gerakan', en: 'Instructions' },
  focus_area: { id: 'Area Otot Target', en: 'Focus Area' },
  common_mistakes: { id: 'Kesalahan Umum', en: 'Common Mistakes' },
  breathing_tips: { id: 'Tips Pernapasan', en: 'Breathing Tips' },
  duration_lbl: { id: 'DURASI', en: 'DURATION' },
  reps_lbl: { id: 'REPETISI', en: 'REPS' },
  rest_heading: { id: 'Istirahat', en: 'Rest' },
  next_up: { id: 'Berikutnya:', en: 'Next:' },
  skip_rest: { id: 'Lewati Istirahat', en: 'Skip Rest' },
  workout_saved: { id: 'Tersimpan', en: 'Saved' },
  workout_complete: { id: 'Latihan Selesai', en: 'Workout Complete' },
  view_report: { id: 'Lihat Laporan', en: 'View Report' },

  // Body Focus Category Labels
  cat_Aerobic: { id: 'Aerobik', en: 'Aerobic' },
  cat_Abs: { id: 'Perut', en: 'Abs' },
  cat_Arm: { id: 'Lengan', en: 'Arm' },
  cat_Forearm: { id: 'Lengan Bawah', en: 'Forearm' },
  cat_Chest: { id: 'Dada', en: 'Chest' },
  cat_Leg: { id: 'Kaki', en: 'Leg' },
  cat_Glutes: { id: 'Bokong', en: 'Glutes' },
  cat_Back: { id: 'Punggung', en: 'Back' },
  cat_Shoulder: { id: 'Bahu', en: 'Shoulder' },
  'cat_Shoulder & Back': { id: 'Bahu & Punggung', en: 'Shoulder & Back' },
  'cat_Full Body': { id: 'Seluruh Tubuh', en: 'Full Body' },
  'cat_Fat Burn': { id: 'Bakar Lemak', en: 'Fat Burn' },
  cat_Mobility: { id: 'Peregangan', en: 'Mobility' },

  // Custom Workout Builder
  builder_title: { id: 'Buat Latihan Kustom', en: 'Custom Workout Builder' },
  builder_name: { id: 'Nama Program Latihan', en: 'Workout Name' },
  builder_name_ph: { id: 'contoh: Dumbbell Atas / Core & Aerobik', en: 'e.g. Upper Dumbbell / Core & Cardio' },
  builder_goal: { id: 'Tujuan Latihan', en: 'Training Goal' },
  builder_equip: { id: 'Peralatan di Rumah', en: 'Home Equipment' },
  builder_auto_btn: { id: 'Buat Otomatis (14 Gerakan)', en: 'Auto-Generate (14 Moves)' },
  builder_selected: { id: 'Gerakan Terpilih', en: 'Selected Exercises' },
  builder_library: { id: 'Pilih dari Pustaka Gerakan', en: 'Add from Exercise Library' },
  builder_save: { id: 'Simpan & Buka Latihan', en: 'Save & Open Workout' },
  builder_empty: { id: 'Tambahkan minimal 3 gerakan atau tekan Buat Otomatis.', en: 'Add at least 3 exercises or tap Auto-Generate.' },

  // Auth / Settings
  sign_in: { id: 'Masuk', en: 'Sign In' },
  create_account: { id: 'Buat Akun', en: 'Create Account' },
  display_name: { id: 'Nama Tampilan', en: 'Display Name' },
  username: { id: 'Username', en: 'Username' },
  password: { id: 'Kata Sandi', en: 'Password' },
  continue_offline: { id: 'Lanjut Offline', en: 'Continue Offline' },
  language_label: { id: 'Bahasa Panduan & Suara AI', en: 'Guide & AI Voice Language' },
};

export function t(key: string, lang: AppLanguage = currentLang): string {
  const entry = UI_STRINGS[key];
  if (!entry) return key;
  return entry[lang] ?? entry.en;
}

export function tFocus(focus: string, lang: AppLanguage = currentLang): string {
  return t(`cat_${focus}`, lang) === `cat_${focus}` ? focus : t(`cat_${focus}`, lang);
}

const PHASE_MAP_ID: Record<string, string> = {
  START: 'MULAI',
  'START POSITION': 'POSISI AWAL',
  'CONTROLLED LOWER': 'TURUN PERLAHAN',
  'DRIVE PHASE': 'DORONG / ANGKAT',
  'FULL DEPTH HIT': 'KEDALAMAN PENUH',
  'FULL TOP HIT': 'PUNCAK GERAKAN',
  'DRIVE TO LOCKOUT': 'DORONG KE ATAS',
  'CONTROLLED RETURN': 'KEMBALI PERLAHAN',
  'TRICEPS TO FLOOR': 'TURUN KE LANTAI',
  'PRESS TO LOCKOUT': 'DORONG KE ATAS',
  'SQUEEZE AT HIP': 'TARIK KE PINGGUL',
  'HINGED ROW': 'TARIK PUNGGUNG',
  'FULL CONTRACTION': 'KONTRAKSI PENUH',
  'PIN ELBOWS': 'TAHAN SIKU',
  'FULL LOCKOUT': 'LURUSKAN LENGAN',
  'CONTROLLED BEND': 'TEKUK PERLAHAN',
  'SHOULDER HEIGHT': 'SEJAJAR BAHU',
  'CONTROLLED RAISE': 'ANGKAT PERLAHAN',
  'FULL DRIVE': 'ANGKAT PENUH',
  'CORE CONTROL': 'KONTROL PERUT',
  'HOLD STEADY': 'TAHAN LURUS',
};

export function translatePhase(label: string, lang: AppLanguage = currentLang): string {
  if (lang === 'en') return label;
  return PHASE_MAP_ID[label] ?? label;
}

const VOICE_PHRASE_ID: ReadonlyArray<[RegExp, string]> = [
  [/^Paused\. Step fully into frame\.$/i, 'Jeda. Masuk sepenuhnya ke dalam kamera.'],
  [/^Voice guide on\.$/i, 'Panduan suara aktif.'],
  [/^Exercise complete\.$/i, 'Latihan selesai. Kerja bagus!'],
  [/^Hold complete\. Set logged\.$/i, 'Tahan selesai. Set berhasil dicatat.'],
  [/^Next exercise\.$/i, 'Latihan berikutnya.'],
  [/^Ready\. Begin squats\.$/i, 'Siap. Mulai squat.'],
  [/^Ready\. Goblet squat\.$/i, 'Siap. Mulai goblet squat.'],
  [/^Ready\. Begin push-ups\.$/i, 'Siap. Mulai push-up.'],
  [/^Ready\. Begin sit-ups\.$/i, 'Siap. Mulai sit-up.'],
  [/^Ready\. Begin lunges\.$/i, 'Siap. Mulai reverse lunge.'],
  [/^Ready\. Begin RDL\.$/i, 'Siap. Mulai Romanian deadlift.'],
  [/^Ready\. Begin overhead press\.$/i, 'Siap. Mulai overhead press.'],
  [/^Ready\. Begin floor press\.$/i, 'Siap. Mulai dumbbell floor press.'],
  [/^Ready\. Begin rows\.$/i, 'Siap. Mulai dumbbell row.'],
  [/^Ready\. Begin curls\.$/i, 'Siap. Mulai dumbbell curl.'],
  [/^Ready\. Begin tricep extensions\.$/i, 'Siap. Mulai ekstensi trisep.'],
  [/^Ready\. Begin raises\.$/i, 'Siap. Mulai lateral raise.'],
  [/^Ready\. Begin leg movement\.$/i, 'Siap. Mulai gerakan kaki dan perut.'],
  [/^Ready\. Hold straight posture\.$/i, 'Siap. Tahan postur lurus.'],
  [/^(\d+) seconds$/i, '$1 detik'],
  [/Sit hips lower to knee level/i, 'Tidak dihitung. Turunkan pinggul lebih rendah sejajar lutut.'],
  [/Keep chest tall, don't fold forward/i, 'Tidak dihitung. Tegakkan dada, jangan membungkuk ke depan.'],
  [/Keep your heels flat on the floor/i, 'Tidak dihitung. Jaga tumit tetap rata di lantai.'],
  [/Push knees out over your toes/i, 'Tidak dihitung. Dorong lutut keluar sejajar jari kaki.'],
  [/Keep the dumbbell tight against your chest/i, 'Tidak dihitung. Tahan dumbbell rapat di depan dada.'],
  [/Brace your core and stop your hips from sagging/i, 'Tidak dihitung. Kencangkan perut, jangan biarkan pinggul turun.'],
  [/Lower your hips into a straight plank line/i, 'Tidak dihitung. Turunkan pinggul agar badan lurus.'],
  [/Lower chest further until elbows hit ninety degrees/i, 'Tidak dihitung. Turunkan dada sampai siku sembilan puluh derajat.'],
  [/Sit all the way up toward your knees/i, 'Tidak dihitung. Bangun lebih tinggi mendekati lutut.'],
  [/Keep your feet flat on the floor/i, 'Tidak dihitung. Jaga telapak kaki menempel di lantai.'],
  [/Keep your torso tall during the lunge/i, 'Tidak dihitung. Tegakkan badan saat lunge.'],
  [/Press through your flat front heel/i, 'Tidak dihitung. Dorong lewat tumit depan yang menempel rata.'],
  [/Drop your back knee closer to the floor/i, 'Tidak dihitung. Turunkan lutut belakang mendekati lantai.'],
  [/Push hips back instead of bending knees like a squat/i, 'Tidak dihitung. Dorong pinggul ke belakang, jangan tekuk lutut seperti squat.'],
  [/Keep dumbbells close to your legs/i, 'Tidak dihitung. Dekatkan dumbbell menyusuri kaki.'],
  [/Hinge deeper/i, 'Tidak dihitung. Condongkan pinggul lebih dalam dengan punggung rata.'],
  [/Lock out overhead/i, 'Tidak dihitung. Dorong dumbbell lurus penuh di atas kepala.'],
  [/Do not arch your lower back/i, 'Tidak dihitung. Kencangkan perut, jangan melengkungkan punggung bawah.'],
  [/Keep knees straight/i, 'Tidak dihitung. Jaga lutut tetap lurus, jangan dorong dengan kaki.'],
  [/Lower your elbows until triceps touch the floor/i, 'Tidak dihitung. Turunkan siku sampai lengan menyentuh lantai.'],
  [/Keep your knees bent and lower back flat/i, 'Tidak dihitung. Jaga punggung bawah rata di lantai.'],
  [/Pull the dumbbell all the way toward your hip/i, 'Tidak dihitung. Tarik dumbbell lebih tinggi ke arah pinggul.'],
  [/Keep your torso hinged forward/i, 'Tidak dihitung. Pertahankan badan condong ke depan dengan punggung lurus.'],
  [/Curl all the way up to full contraction/i, 'Tidak dihitung. Angkat dumbbell lebih tinggi hingga kontraksi penuh.'],
  [/Stop swinging your elbows forward/i, 'Tidak dihitung. Tahan siku di samping tubuh, jangan diayun.'],
  [/Do not lean back to swing the weight/i, 'Tidak dihitung. Berdiri tegak, jangan ayunkan punggung.'],
  [/Bend your elbows further before locking out/i, 'Tidak dihitung. Tekuk siku lebih dalam lalu luruskan penuh.'],
  [/Keep your torso steady/i, 'Tidak dihitung. Jaga tubuh tetap stabil.'],
  [/Raise arms up to shoulder height/i, 'Tidak dihitung. Angkat lengan setinggi bahu.'],
  [/Stand still and lift with your shoulders/i, 'Tidak dihitung. Berdiri stabil, angkat dengan bahu tanpa mengayun.'],
  [/Bring your legs higher for a full rep/i, 'Tidak dihitung. Angkat kaki lebih tinggi untuk repetisi penuh.'],
  [/Straighten your body line/i, 'Luruskan garis tubuh dan kencangkan perut.'],
  [/Ready\. Begin jumping jacks\./i, 'Siap. Mulai jumping jacks. Lompat buka kaki dan angkat kedua tangan.'],
  [/Ready\. Begin high knees\./i, 'Siap. Mulai angkat lutut bergantian.'],
  [/Ready\. Begin glute bridges\./i, 'Siap. Mulai glute bridge. Dorong pinggul ke atas.'],
  [/Ready\. Begin burpees\./i, 'Siap. Mulai burpee.'],
  [/Ready\. Begin calf raises\./i, 'Siap. Mulai jinjit betis.'],
  [/Jump and open your feet wide while raising your arms/i, 'Tidak dihitung. Lompat dan buka kedua kaki selebar bahu saat mengangkat tangan.'],
  [/Raise both arms all the way overhead/i, 'Tidak dihitung. Angkat kedua tangan tinggi sampai di atas kepala.'],
  [/Complete the full jump with control/i, 'Tidak dihitung. Lakukan lompatan penuh dengan kontrol.'],
  [/Push your hips all the way up until torso and thighs form a straight line/i, 'Tidak dihitung. Dorong pinggul lebih tinggi sampai badan dan paha sejajar lurus.'],
  [/Drop all the way down into squat and plank before jumping up/i, 'Tidak dihitung. Turun penuh ke posisi squat dan plank sebelum melompat.'],
  [/Keep your knees straight instead of bouncing/i, 'Tidak dihitung. Jaga lutut tetap lurus, jangan memantul.'],
  [/Lower your hips to ninety degrees with your back flat against the wall/i, 'Turunkan pinggul sembilan puluh derajat dengan punggung rata di dinding.'],
  [/Get down into horizontal plank position on the mat/i, 'Turun ke posisi plank mendatar di atas matras terlebih dahulu.'],
];

export function translateVoiceCue(text: string, lang: AppLanguage = currentLang): string {
  if (lang === 'en') return text;
  const trimmed = text.trim();
  for (const [pattern, replacement] of VOICE_PHRASE_ID) {
    if (pattern.test(trimmed)) {
      return trimmed.replace(pattern, replacement);
    }
  }
  return trimmed;
}

const BANNER_MAP_ID: ReadonlyArray<[string, string]> = [
  ['PAUSED — STEP IN FRAME', 'JEDA — MASUK KE KAMERA'],
  ['PAUSED — STRAIGHTEN BODY', 'JEDA — LURUSKAN TUBUH'],
  ['PAUSED — GET INTO PLANK ON MAT', 'JEDA — POSISI PLANK DI MATRAS'],
  ['PAUSED — SIT AT 90 DEGREES', 'JEDA — DUDUK 90 DERAJAT'],
  ['STEP BACK — SHOW FULL BODY', 'MUNDUR — SELURUH TUBUH HARUS TERLIHAT'],
  ['STEP BACK — SHOW HIPS & KNEES', 'MUNDUR — PINGGUL & LUTUT HARUS TERLIHAT'],
  ['READY — JUMP & OPEN', 'SIAP — LOMPAT & BUKA KAKI'],
  ['JUMP WIDE + ARMS UP', 'LOMPAT BUKA KAKI + TANGAN KE ATAS'],
  ['FULL JACK — JUMP BACK IN', 'BUKAAN PAS — LOMPAT RAPATKAN'],
  ['JUMP FEET WIDE!', 'LOMPAT BUKA KAKI LEBAR!'],
  ['RAISE BOTH ARMS OVERHEAD!', 'ANGKAT KEDUA TANGAN KE ATAS!'],
  ['OPEN ARMS & JUMP FEET', 'ANGKAT TANGAN & LOMPAT BUKA KAKI'],
  ['NOT COUNTED — JUMP FEET WIDE', 'TIDAK DIHITUNG — LOMPAT BUKA KAKI'],
  ['NOT COUNTED — RAISE BOTH ARMS', 'TIDAK DIHITUNG — ANGKAT KEDUA TANGAN'],
  ['NOT COUNTED — FULL MOTION', 'TIDAK DIHITUNG — GERAKAN KURANG PENUH'],
  ['NOT COUNTED — LIFT HIPS HIGHER', 'TIDAK DIHITUNG — ANGKAT PINGGUL PENUH'],
  ['NOT COUNTED — DROP TO FLOOR', 'TIDAK DIHITUNG — TURUN KE LANTAI'],
  ['NOT COUNTED — KEEP KNEES STRAIGHT', 'TIDAK DIHITUNG — JAGA LUTUT LURUS'],
  ['HOLD 90° — TIMER RUNNING', 'TAHAN 90° — TIMER BERJALAN'],
  ['READY — DRIVE KNEES', 'SIAP — ANGKAT LUTUT BERGANTIAN'],
  ['READY — LIFT HIPS', 'SIAP — ANGKAT PINGGUL'],
  ['READY — BEGIN BURPEES', 'SIAP — MULAI BURPEE'],
  ['READY — RISE ON TOES', 'SIAP — JINJIT PENUH'],
  ['LIE ON MAT — BEND KNEES', 'BARING DI MATRAS — TEKUK LUTUT'],
  ['READY — BEGIN SQUAT', 'SIAP — MULAI SQUAT'],
  ['READY — LOWER CHEST', 'SIAP — TURUNKAN DADA'],
  ['READY — SIT UP', 'SIAP — MULAI SIT-UP'],
  ['READY — BEGIN', 'SIAP — MULAI'],
  ['READY — DESCEND', 'SIAP — TURUN'],
  ['READY — START REP', 'SIAP — MULAI REP'],
  ['HOLD STILL — CALIBRATING', 'TAHAN DIAM — KALIBRASI'],
  ['HOLD PLANK — CALIBRATING', 'TAHAN PLANK — KALIBRASI'],
  ['HOLD FLAT — CALIBRATING', 'BARING RATA — KALIBRASI'],
  ['HOLD — CALIBRATING', 'TAHAN — KALIBRASI'],
  ['HOLD STEADY', 'TAHAN STABIL'],
  ['STAND TALL TO START', 'BERDIRI TEGAK UNTUK MULAI'],
  ['LOCK OUT IN PLANK', 'LURUSKAN LENGAN POSISI PLANK'],
  ['PLACE PHONE AT FLOOR LEVEL', 'LETAKKAN HP SEJAJAR LANTAI'],
  ['LIE FLAT TO START', 'BARING RATA UNTUK MULAI'],
  ['DEPTH HIT — DRIVE UP', 'KEDALAMAN PAS — DORONG NAIK'],
  ['DEPTH HIT — PRESS UP', 'KEDALAMAN PAS — DORONG NAIK'],
  ['TOP HIT — LOWER BACK', 'PUNCAK PAS — TURUN PERLAHAN'],
  ['TOP HIT — SQUEEZE & LOWER', 'PUNCAK PAS — KENCANGKAN & TURUN'],
  ['TARGET HIT — RETURN', 'TARGET PAS — KEMBALI'],
  ['COUNTED — REP', 'DIHITUNG — REP'],
  ['NOT COUNTED — SIT LOWER', 'TIDAK DIHITUNG — TURUN LEBIH RENDAH'],
  ['NOT COUNTED — GO LOWER', 'TIDAK DIHITUNG — TURUN LEBIH RENDAH'],
  ['NOT COUNTED — CHEST TALL', 'TIDAK DIHITUNG — TEGAKKAN DADA'],
  ['NOT COUNTED — HEELS FLAT', 'TIDAK DIHITUNG — TUMIT RATA'],
  ['NOT COUNTED — KNEES OUT', 'TIDAK DIHITUNG — BUKA LUTUT'],
  ['NOT COUNTED — BELL AT CHEST', 'TIDAK DIHITUNG — DUMBBELL DI DADA'],
  ['NOT COUNTED — HIPS SAGGING', 'TIDAK DIHITUNG — PINGGUL TURUN'],
  ['NOT COUNTED — HIPS TOO HIGH', 'TIDAK DIHITUNG — PINGGUL TERLALU TINGGI'],
  ['NOT COUNTED — FEET DOWN', 'TIDAK DIHITUNG — KAKI MENEMPEL'],
  ['NOT COUNTED — SIT HIGHER', 'TIDAK DIHITUNG — BANGUN LEBIH TINGGI'],
  ['NOT COUNTED — PIN ELBOWS', 'TIDAK DIHITUNG — TAHAN SIKU'],
  ['NOT COUNTED — STAND TALL', 'TIDAK DIHITUNG — BERDIRI TEGAK'],
  ['NOT COUNTED — PULL HIGHER', 'TIDAK DIHITUNG — TARIK LEBIH TINGGI'],
  ['NOT COUNTED — HINGE FORWARD', 'TIDAK DIHITUNG — CONDONGKAN BADAN'],
  ['NOT COUNTED — LOWER DEEPER', 'TIDAK DIHITUNG — TURUN LEBIH DALAM'],
  ['NOT COUNTED — CURL HIGHER', 'TIDAK DIHITUNG — ANGKAT LEBIH TINGGI'],
  ['NOT COUNTED — LIFT HIGHER', 'TIDAK DIHITUNG — ANGKAT LEBIH TINGGI'],
  ['NOT COUNTED — NO SWINGING', 'TIDAK DIHITUNG — JANGAN MENGAYUN'],
  ['NOT COUNTED — TOO SHALLOW', 'TIDAK DIHITUNG — KURANG DALAM'],
  ['NOT COUNTED', 'TIDAK DIHITUNG'],
  ['LOWER DOWN', 'TURUN PERLAHAN'],
  ['LOWER CHEST', 'TURUNKAN DADA'],
  ['DRIVE UP', 'DORONG NAIK'],
  ['PRESS UP', 'DORONG KE ATAS'],
  ['STAND TALL', 'BERDIRI TEGAK'],
  ['FINISH LOCKOUT', 'LURUSKAN PENUH'],
  ['CONTROL MOTION', 'KONTROL GERAKAN'],
  ['RETURN WITH CONTROL', 'KEMBALI PERLAHAN'],
  ['FINISH REP', 'SELESAIKAN REP'],
];

export function translateBanner(banner: string, lang: AppLanguage = currentLang): string {
  if (lang === 'en') return banner;
  for (const [en, id] of BANNER_MAP_ID) {
    if (banner.startsWith(en)) {
      return banner.replace(en, id);
    }
  }
  return banner;
}

const FOCUS_MAP_ID: Record<string, string> = {
  Chest: 'Dada',
  'Upper Chest': 'Dada Atas',
  'Lower Chest': 'Dada Bawah',
  'Inner Chest': 'Dada Tengah',
  'Outer Chest': 'Dada Luar',
  Triceps: 'Trisep',
  Biceps: 'Bisep',
  Brachialis: 'Lengan Atas',
  Forearms: 'Lengan Bawah',
  'Forearm Flexors': 'Otot Fleksor Lengan Bawah',
  'Forearm Extensors': 'Otot Ekstensor Lengan Bawah',
  Grip: 'Cengkeraman',
  'Pinch Grip': 'Cengkeraman Jari',
  Wrists: 'Pergelangan Tangan',
  Shoulders: 'Bahu',
  'Front Delts': 'Bahu Depan',
  'Side Delts': 'Bahu Samping',
  'Rear Delts': 'Bahu Belakang',
  'All Delts': 'Seluruh Bahu',
  Lats: 'Sayap Punggung (Lats)',
  'Mid-Back': 'Punggung Tengah',
  'Upper Back': 'Punggung Atas',
  'Lower Back': 'Punggung Bawah',
  'Upper Traps': 'Trapezius Atas',
  Traps: 'Trapezius',
  Rhomboids: 'Punggung Dalam',
  Back: 'Punggung',
  'Back Stretch': 'Peregangan Punggung',
  Abs: 'Perut',
  'Upper Abs': 'Perut Atas',
  'Lower Abs': 'Perut Bawah',
  'Abs Stretch': 'Peregangan Perut',
  Obliques: 'Perut Samping (Obliques)',
  'Left Oblique': 'Perut Samping Kiri',
  'Right Oblique': 'Perut Samping Kanan',
  Core: 'Otot Inti (Core)',
  Quads: 'Paha Depan',
  Hamstrings: 'Paha Belakang',
  Glutes: 'Bokong (Glutes)',
  'Inner Thighs': 'Paha Dalam',
  Calves: 'Betis',
  Legs: 'Kaki',
  'Hip Flexors': 'Pinggul Depan',
  'Posterior Chain': 'Rantai Belakang',
  'Full Body': 'Seluruh Tubuh',
  Aerobic: 'Aerobik',
  Cardio: 'Kardio',
  Power: 'Daya Ledak',
  Endurance: 'Daya Tahan',
  Posture: 'Postur Tubuh',
  'Warm-up': 'Pemanasan',
  Cooldown: 'Pendinginan',
  'Spine Mobility': 'Mobilitas Tulang Belakang',
  Spine: 'Tulang Belakang',
  Arms: 'Lengan',
};

export function translateFocusArea(area: string, lang: AppLanguage = currentLang): string {
  if (lang === 'en') return area;
  return FOCUS_MAP_ID[area] ?? area;
}

export function buildLocalizedInstructions(
  name: string,
  enInstructions: string[],
  lang: AppLanguage = currentLang,
): string[] {
  if (lang === 'en') return enInstructions;
  const n = name.toLowerCase();
  if (n.includes('goblet')) {
    return [
      'Pegang satu dumbbell secara vertikal tepat di depan dada dengan siku masuk ke dalam.',
      'Turunkan pinggul hingga sejajar atau sedikit di bawah lutut sambil menjaga dada tetap tegak dan tumit rata di lantai.',
      'Dorong tubuh naik lewat tumit hingga berdiri tegak penuh.',
    ];
  }
  if (n.includes('bulgarian') || n.includes('split squat') || n.includes('lunge')) {
    return [
      'Berdiri tegak memegang dumbbell di samping tubuh, lalu langkahkan satu kaki ke belakang dengan kontrol.',
      'Turunkan lutut belakang mendekati lantai hingga kedua lutut membentuk sudut sekitar 90 derajat.',
      'Dorong tubuh kembali naik lewat tumit kaki depan sambil menjaga dada tetap tegak.',
    ];
  }
  if (n.includes('squat')) {
    return [
      'Buka kaki selebar bahu dengan jari kaki sedikit mengarah keluar dan dada tegak.',
      'Dorong pinggul ke belakang dan turun hingga lipatan pinggul sejajar lutut dengan tumit menempel lantai.',
      'Dorong kuat ke atas hingga berdiri tegak penuh dan kencangkan bokong.',
    ];
  }
  if (n.includes('rdl') || n.includes('deadlift')) {
    return [
      'Pegang dumbbell rapat di depan paha dengan lutut sedikit ditekuk dan punggung lurus rata.',
      'Dorong pinggul jauh ke belakang sambil menurunkan dumbbell menyusuri paha hingga pertengahan betis.',
      'Rasakan tarikan pada paha belakang, lalu dorong pinggul maju hingga berdiri tegak penuh.',
    ];
  }
  if (n.includes('floor press') || n.includes('squeeze press') || n.includes('floor fly')) {
    return [
      'Berbaring rata di atas matras dengan lutut ditekuk, telapak kaki rata, dan siku membentuk 45 derajat dari tubuh.',
      'Turunkan dumbbell perlahan selama 3 detik hingga bagian belakang lengan menyentuh lantai ringan.',
      'Jeda 1 detik lalu dorong kuat ke atas hingga lengan lurus penuh.',
    ];
  }
  if (n.includes('push-up') || n.includes('pushup') || n.includes('push up')) {
    return [
      'Ambil posisi plank tinggi dengan tangan di bawah bahu dan tubuh membentuk satu garis lurus.',
      'Turunkan dada perlahan dengan siku mengarah 45 derajat ke belakang hingga siku membentuk 90 derajat.',
      'Jaga pinggul tidak turun atau terlalu naik, lalu dorong kembali ke atas hingga lengan lurus.',
    ];
  }
  if (n.includes('row') || n.includes('reverse fly') || n.includes('shrug')) {
    return [
      'Condongkan tubuh ke depan sekitar 45 derajat dengan punggung lurus rata dan perut terkunci.',
      'Tarik siku ke belakang mengarah ke pinggul, rasakan kontraksi punggung selama 1 detik di puncak.',
      'Turunkan dumbbell perlahan dengan kontrol penuh tanpa mengayunkan badan.',
    ];
  }
  if (n.includes('overhead press') || n.includes('arnold') || n.includes('clean & press')) {
    return [
      'Berdiri tegak dengan perut dan bokong terkunci kuat, pegang dumbbell setinggi bahu.',
      'Dorong dumbbell lurus ke atas kepala hingga siku terkunci tanpa melengkungkan punggung bawah.',
      'Turunkan kembali perlahan ke posisi bahu dengan kontrol penuh.',
    ];
  }
  if (n.includes('tricep') || n.includes('kickback') || n.includes('dip') || n.includes('skullcrusher')) {
    return [
      'Kunci lengan atas agar tidak bergoyang, lalu tekuk siku penuh dengan kontrol.',
      'Luruskan lengan hingga kontraksi penuh pada trisep dan jeda sejenak di puncak.',
      'Kembali ke posisi awal secara perlahan tanpa momentum.',
    ];
  }
  if (n.includes('wrist') || n.includes('finger') || n.includes('pronation')) {
    return [
      'Sandarkan lengan bawah dengan stabil di atas paha atau jaga siku tetap diam di sisi tubuh.',
      'Gerakkan pergelangan tangan secara penuh naik dan turun menggunakan beban yang terkontrol.',
      'Jeda 1 detik di puncak kontraksi untuk memaksimalkan kekuatan lengan bawah.',
    ];
  }
  if (n.includes('curl') || n.includes('zottman')) {
    return [
      'Berdiri tegak dengan siku menempel rapat di sisi tulang rusuk dan dada terbuka.',
      'Angkat dumbbell ke arah bahu dengan kontrol penuh tanpa mengayunkan punggung atau siku.',
      'Turunkan kembali perlahan selama 2–3 detik hingga lengan lurus.',
    ];
  }
  if (n.includes('lateral') || n.includes('front raise')) {
    return [
      'Gunakan pelat dumbbell ringan agar tubuh tetap diam dan tidak mengayun.',
      'Angkat kedua lengan perlahan hingga sejajar bahu dengan siku sedikit ditekuk.',
      'Jeda 1 detik di atas, lalu turunkan perlahan selama 3 detik.',
    ];
  }
  if (n.includes('glute bridge') || n.includes('hip thrust')) {
    return [
      'Berbaring telentang dengan lutut ditekuk dan tumit dekat dengan bokong (letakkan dumbbell di pinggul jika perlu).',
      'Dorong lewat tumit hingga bahu, pinggul, dan lutut membentuk satu garis lurus.',
      'Kencangkan bokong keras selama 1–2 detik di atas, lalu turunkan perlahan.',
    ];
  }
  if (n.includes('plank') || n.includes('wall sit') || n.includes('hold') || n.includes('farmer') || n.includes('pinch')) {
    return [
      'Ambil posisi postur lurus dan stabil, kencangkan otot perut dan bokong.',
      'Pertahankan posisi tanpa membiarkan pinggul turun; AI Kamera hanya menghitung detik saat postur benar.',
      'Bernapas teratur dan dalam sepanjang durasi tahanan.',
    ];
  }
  if (n.includes('sit-up') || n.includes('situp') || n.includes('crunch') || n.includes('twist') || n.includes('v-up') || n.includes('heel touch')) {
    return [
      'Berbaring di matras dengan lutut ditekuk dan telapak kaki rata di lantai.',
      'Angkat bahu dan tubuh bagian atas menggunakan otot perut tanpa menarik leher.',
      'Turunkan kembali dengan kontrol penuh hingga bahu menyentuh matras.',
    ];
  }
  if (n.includes('leg raise') || n.includes('flutter') || n.includes('climber') || n.includes('high knee')) {
    return [
      'Kunci otot perut dan jaga punggung bawah tetap stabil sepanjang gerakan.',
      'Angkat kaki atau tarik lutut dengan ritme terkontrol tanpa menyentak.',
      'Kembalikan kaki perlahan sambil menjaga ketegangan perut.',
    ];
  }
  if (n.includes('stretch') || n.includes('pose') || n.includes('cobra') || n.includes('cat-cow')) {
    return [
      'Masuk ke posisi peregangan secara perlahan tanpa memaksakan sendi.',
      'Tarik napas dalam lewat hidung dan hembuskan perlahan agar otot benar-benar rileks.',
    ];
  }
  return [
    'Lakukan gerakan dengan tempo terkontrol, fokus pada otot target dan jaga postur tulang belakang tetap netral.',
    'Bernapas teratur: tarik napas saat menurunkan beban, hembuskan saat mendorong atau mengangkat.',
  ];
}

export function buildLocalizedMistakes(
  name: string,
  lang: AppLanguage = currentLang,
): Array<{ title: string; desc: string }> {
  const n = name.toLowerCase();
  if (lang === 'id') {
    if (n.includes('squat') || n.includes('lunge')) {
      return [
        { title: 'Lutut masuk ke dalam', desc: 'Dorong lutut sejajar ujung jari kaki saat turun dan naik.' },
        { title: 'Tumit terangkat dari lantai', desc: 'Tahan beban merata di telapak kaki dengan tumit menempel penuh.' },
        { title: 'Gerakan kurang dalam', desc: 'Turunkan pinggul sampai sejajar lutut agar hasil otot maksimal.' },
      ];
    }
    if (n.includes('push') || n.includes('press')) {
      return [
        { title: 'Pinggul turun atau melengkung', desc: 'Kencangkan perut dan bokong agar punggung tetap lurus dan aman.' },
        { title: 'Siku terlalu melebar 90°', desc: 'Arahkan siku sekitar 45° dari tubuh untuk melindungi sendi bahu.' },
        { title: 'Rentang gerak setengah', desc: 'Turunkan dengan kontrol penuh dan luruskan lengan di puncak.' },
      ];
    }
    if (n.includes('curl') || n.includes('row') || n.includes('raise')) {
      return [
        { title: 'Mengayunkan badan / momentum', desc: 'Gunakan beban yang tepat agar otot target bekerja penuh tanpa curang.' },
        { title: 'Siku bergeser terlalu jauh', desc: 'Jaga posisi siku tetap terkunci stabil di setiap repetisi.' },
        { title: 'Menurunkan beban terlalu cepat', desc: 'Tahan 2–3 detik saat menurunkan dumbbell untuk pertumbuhan otot terbaik.' },
      ];
    }
    if (n.includes('crunch') || n.includes('sit') || n.includes('plank') || n.includes('abs') || n.includes('twist')) {
      return [
        { title: 'Menarik leher dengan tangan', desc: 'Tempelkan ujung jari ringan di pelipis dan angkat dengan otot perut.' },
        { title: 'Menahan napas', desc: 'Hembuskan napas setiap kali mengangkat atau mengencangkan perut.' },
        { title: 'Kaki terangkat dari lantai', desc: 'Pastikan telapak kaki tetap menempel stabil di matras.' },
      ];
    }
    return [
      { title: 'Tempo terlalu terburu-buru', desc: 'Ambil 2 detik saat menurunkan untuk kontrol otot yang lebih baik.' },
      { title: 'Punggung bawah membungkuk', desc: 'Pertahankan dada terbuka dan tulang belakang netral.' },
      { title: 'Rentang gerak tidak penuh', desc: 'Selesaikan setiap repetisi dari awal hingga puncak kontraksi.' },
    ];
  }

  if (n.includes('squat') || n.includes('lunge')) {
    return [
      { title: 'Knees caving inward', desc: 'Push knees out in line with your toes throughout the descent and drive.' },
      { title: 'Lifting heels off floor', desc: 'Keep weight balanced across midfoot with heels planted flat.' },
      { title: 'Stopping too shallow', desc: 'Lower until your hip crease reaches knee height for full benefit.' },
    ];
  }
  if (n.includes('push') || n.includes('press')) {
    return [
      { title: 'Hips sagging or arching', desc: 'Brace your core and glutes to hold a neutral spine.' },
      { title: 'Flaring elbows out 90°', desc: 'Keep elbows tucked roughly 45° from your torso to protect shoulders.' },
      { title: 'Short range of motion', desc: 'Lower with control and press to full lockout on every rep.' },
    ];
  }
  if (n.includes('crunch') || n.includes('sit') || n.includes('abs') || n.includes('plank') || n.includes('twist')) {
    return [
      { title: 'Pulling on your neck', desc: 'Rest fingertips lightly by your temples and lead with your chest.' },
      { title: 'Using momentum', desc: 'Move smoothly and pause briefly at peak contraction.' },
      { title: 'Holding your breath', desc: 'Exhale steadily as you crunch or brace core.' },
    ];
  }
  return [
    { title: 'Rushing the tempo', desc: 'Take 2 seconds on the lowering phase for better muscle control.' },
    { title: 'Rounding the lower back', desc: 'Keep your chest proud and spine neutral throughout the movement.' },
    { title: 'Incomplete range', desc: 'Control both the bottom stretch and the full top contraction.' },
  ];
}

export function buildLocalizedBreathing(
  mode: 'reps' | 'time',
  lang: AppLanguage = currentLang,
): string[] {
  if (lang === 'id') {
    if (mode === 'time') {
      return [
        'Tarik napas pelan dan teratur melalui hidung lalu hembuskan lewat mulut.',
        'Jangan pernah menahan napas saat menahan posisi (hold).',
        'Hembuskan perlahan sambil mengencangkan otot perut.',
      ];
    }
    return [
      'Tarik napas saat fase menurunkan beban secara perlahan.',
      'Hembuskan napas kuat dan teratur saat mendorong atau mengangkat beban.',
      'Jeda sebentar di posisi awal untuk mengatur postur sebelum repetisi berikutnya.',
    ];
  }
  if (mode === 'time') {
    return [
      'Take slow, steady breaths through your nose and mouth.',
      'Never hold your breath during isometric holds.',
      'Exhale gently as you brace your core tighter.',
    ];
  }
  return [
    'Inhale on the easier lowering phase.',
    'Exhale steadily as you push, lift, or crunch upward.',
    'Pause briefly at lockout to reset posture before the next rep.',
  ];
}
