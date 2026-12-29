import { getLang } from '../../i18n/translations';

export interface ShareCardPayload {
  userName: string;
  workoutTitle: string;
  dateISO: string;
  durationMin: number;
  kcal: number;
  completedExercises: number;
  totalExercises: number;
  aiCleanReps: number;
  aiFaultReps: number;
  rpe?: number;
}

/**
 * Generates a high-resolution 900x1125 athletic workout summary card on an offscreen canvas
 * and shares via Web Share API or downloads cleanly as PNG (works on Web & Android).
 */
export async function generateAndShareWorkoutCard(payload: ShareCardPayload): Promise<'shared' | 'downloaded' | 'preview'> {
  const isId = getLang() === 'id';
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 1125;
  const ctx = canvas.getContext('2d');
  if (!ctx) return 'preview';

  // Deep luxury athletic dark gradient (Whoop / Nike Run Club aesthetic)
  const bg = ctx.createLinearGradient(0, 0, 900, 1125);
  bg.addColorStop(0, '#0a1020');
  bg.addColorStop(0.55, '#0f172a');
  bg.addColorStop(1, '#1e293b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 900, 1125);

  // Subtle glowing accent orbs
  const orb1 = ctx.createRadialGradient(780, 140, 20, 780, 140, 340);
  orb1.addColorStop(0, 'rgba(37, 99, 235, 0.42)');
  orb1.addColorStop(1, 'rgba(37, 99, 235, 0)');
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, 900, 1125);

  const orb2 = ctx.createRadialGradient(140, 980, 20, 140, 980, 320);
  orb2.addColorStop(0, 'rgba(249, 115, 22, 0.28)');
  orb2.addColorStop(1, 'rgba(249, 115, 22, 0)');
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, 900, 1125);

  // Outer frame
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(42, 42, 816, 1041, 36);
  ctx.stroke();

  // Brand pill
  ctx.fillStyle = 'rgba(37, 99, 235, 0.22)';
  ctx.beginPath();
  ctx.roundRect(78, 88, 295, 48, 24);
  ctx.fill();
  ctx.fillStyle = '#93c5fd';
  ctx.font = '800 20px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('SAITAMA COACH • AI POSTURE', 102, 119);

  // Date & user
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 22px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(`${payload.userName.toUpperCase()}  •  ${payload.dateISO}`, 78, 184);

  // Workout Title
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 50px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const titleLines: string[] = [];
  const words = payload.workoutTitle.split(/\s+/);
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width > 740) {
      if (cur) titleLines.push(cur);
      cur = w;
    } else {
      cur = next;
    }
  }
  if (cur) titleLines.push(cur);
  titleLines.slice(0, 2).forEach((line, i) => {
    ctx.fillText(line, 78, 256 + i * 62);
  });

  // Hero Badge
  ctx.fillStyle = '#22c55e';
  ctx.font = '700 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(isId ? '✓ LATIHAN TUNTAS' : '✓ WORKOUT COMPLETED', 78, 392);

  // 4 Metric Cards
  const totalReps = payload.aiCleanReps + payload.aiFaultReps;
  const aiScore = totalReps > 0 ? Math.round((payload.aiCleanReps / totalReps) * 100) : 100;
  const stats = [
    { label: isId ? 'DURASI' : 'DURATION', value: `${payload.durationMin} ${isId ? 'mnt' : 'min'}`, color: '#60a5fa' },
    { label: isId ? 'KALORI' : 'CALORIES', value: `${payload.kcal} kkal`, color: '#fb923c' },
    { label: isId ? 'GERAKAN' : 'EXERCISES', value: `${payload.completedExercises}/${payload.totalExercises}`, color: '#a78bfa' },
    { label: isId ? 'SKOR POSTUR AI' : 'AI FORM SCORE', value: `${aiScore}%`, color: '#34d399' },
  ];

  stats.forEach((st, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 78 + col * 380;
    const y = 440 + row * 195;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.beginPath();
    ctx.roundRect(x, y, 360, 170, 26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 18px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(st.label, x + 28, y + 48);

    ctx.fillStyle = st.color;
    ctx.font = '800 54px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(st.value, x + 28, y + 124);
  });

  // Footer strip
  ctx.fillStyle = 'rgba(37, 99, 235, 0.16)';
  ctx.beginPath();
  ctx.roundRect(78, 862, 744, 122, 26);
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const rpeTxt = payload.rpe ? `  •  RPE ${payload.rpe}/10` : '';
  ctx.fillText(
    `${isId ? 'Rep AI Benar' : 'Clean AI Reps'}: ${payload.aiCleanReps}${rpeTxt}`,
    112,
    915,
  );
  ctx.fillStyle = '#93c5fd';
  ctx.font = '600 20px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('www.coachsaitama.my.id  •  Home Dumbbell & AI Posture Coach', 112, 956);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return 'preview';

  const fileName = `saitama-${payload.dateISO}.png`;
  const file = new File([blob], fileName, { type: 'image/png' });

  if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title: `Saitama Coach — ${payload.workoutTitle}`,
        text: isId
          ? `Baru saja menyelesaikan ${payload.workoutTitle} (${payload.durationMin} menit, ${payload.kcal} kkal, Skor AI ${aiScore}%)!`
          : `Just crushed ${payload.workoutTitle} (${payload.durationMin} mins, ${payload.kcal} kcal, AI Form ${aiScore}%)!`,
        files: [file],
      });
      return 'shared';
    } catch {
      // Fall back to direct download
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return 'downloaded';
}
