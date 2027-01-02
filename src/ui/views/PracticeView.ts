import { CAMERA_EXERCISE_ORDER, getCameraExerciseSpec } from '../../cv/exercises';
import type { CameraExerciseId } from '../../cv/types';
import { CameraCoachPanel } from '../components/CameraCoachPanel';
import type { AppContext } from '../context';

import { getLang } from '../../i18n/translations';

export class PracticeViewController {
  private panel: CameraCoachPanel | null = null;
  private selectedId: CameraExerciseId = 'jumping_jacks';

  render(container: HTMLElement, ctx: AppContext): void {
    this.dispose();
    const isId = getLang() === 'id';
    const specs = CAMERA_EXERCISE_ORDER.map((id) => getCameraExerciseSpec(id));

    container.innerHTML = `
      <div class="stack">
        <div class="panel stack-sm">
          <div class="kicker">${isId ? `Pelatih Kamera AI (${specs.length} Gerakan)` : `AI Camera Form Coach (${specs.length} Movements)`}</div>
          <h1 style="margin:0">${isId ? 'Latihan & Uji Postur Kamera AI' : 'Practice AI Posture Analysis'}</h1>
          <p class="small muted" style="margin:0">${
            isId
              ? 'Setiap gerakan menampilkan contoh postur benar terlebih dahulu, lalu AI hanya menghitung repetisi penuh yang akurat dan memberi koreksi suara instan bila postur salah.'
              : 'Every movement demonstrates clean form first, then strictly counts only full-range valid reps with instant voice corrections.'
          }</p>
          <div class="scroll-strip">
            ${specs
              .map(
                (s) =>
                  `<button class="btn btn-sm ${s.id === this.selectedId ? 'btn-active' : ''}" data-ex-id="${s.id}">${s.name}</button>`,
              )
              .join('')}
          </div>
          <div id="practice-last-result" class="small muted"></div>
        </div>
        <div id="practice-panel-host"></div>
      </div>
    `;

    for (const btn of container.querySelectorAll<HTMLButtonElement>('[data-ex-id]')) {
      btn.addEventListener('click', () => {
        const id = btn.dataset['exId'] as CameraExerciseId | undefined;
        if (!id) return;
        this.selectedId = id;
        this.render(container, ctx);
      });
    }

    const host = container.querySelector<HTMLElement>('#practice-panel-host');
    const resultEl = container.querySelector<HTMLElement>('#practice-last-result');
    if (host) {
      this.panel = new CameraCoachPanel({
        container: host,
        exerciseId: this.selectedId,
        targetRepsLabel: 'Practice set (unlimited)',
        voiceCoach: ctx.voiceCoach,
        debugDefault: ctx.profile.debugOverlayDefault,
        guideDefault: ctx.profile.targetGuideDefault,
        wearable: ctx.wearable,
        userAgeYears: ctx.profile.ageYears,
        onCompleteSet: (res) => {
          if (resultEl) {
            resultEl.textContent = `Saved practice summary (${getCameraExerciseSpec(this.selectedId).name}): ${res.validReps} valid rep(s), ${res.rejectedReps} uncounted fault(s), logged via ${res.loggedVia}.`;
          }
          this.mountPanel(host, resultEl, ctx);
        },
      });
    }
  }

  private mountPanel(
    host: HTMLElement,
    resultEl: HTMLElement | null,
    ctx: AppContext,
  ): void {
    this.panel?.dispose();
    this.panel = new CameraCoachPanel({
      container: host,
      exerciseId: this.selectedId,
      targetRepsLabel: 'Practice set (unlimited)',
      voiceCoach: ctx.voiceCoach,
      debugDefault: ctx.profile.debugOverlayDefault,
      guideDefault: ctx.profile.targetGuideDefault,
      wearable: ctx.wearable,
      userAgeYears: ctx.profile.ageYears,
      onCompleteSet: (res) => {
        if (resultEl) {
          resultEl.textContent = `Saved practice summary (${getCameraExerciseSpec(this.selectedId).name}): ${res.validReps} valid rep(s), ${res.rejectedReps} uncounted fault(s), logged via ${res.loggedVia}.`;
        }
        this.mountPanel(host, resultEl, ctx);
      },
    });
  }

  dispose(): void {
    this.panel?.dispose();
    this.panel = null;
  }
}
