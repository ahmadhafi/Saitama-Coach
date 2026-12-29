/**
 * Shared security, native-bridge file export, and modal/back-button utilities.
 */

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function downloadTextFile(
  filename: string,
  content: string,
  mimeType = 'application/json',
): void {
  const bridge = (
    window as unknown as {
      SaitamaAndroid?: {
        saveFile?: (filename: string, content: string, mimeType: string) => void;
      };
    }
  ).SaitamaAndroid;

  if (bridge && typeof bridge.saveFile === 'function') {
    try {
      bridge.saveFile(filename, content, mimeType);
      return;
    } catch {
      // Fall through to web download
    }
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

type BackHandler = () => boolean;
const backHandlers: BackHandler[] = [];

export function registerBackHandler(handler: BackHandler): () => void {
  backHandlers.push(handler);
  return () => {
    const idx = backHandlers.lastIndexOf(handler);
    if (idx >= 0) backHandlers.splice(idx, 1);
  };
}

export function installGlobalBackBridge(): void {
  if (typeof window === 'undefined') return;
  (window as unknown as { __saitamaHandleBack?: () => boolean }).__saitamaHandleBack = () => {
    for (let i = backHandlers.length - 1; i >= 0; i -= 1) {
      try {
        if (backHandlers[i]!()) return true;
      } catch {
        // Ignore
      }
    }
    return false;
  };
}

export function setBodyScrollLocked(locked: boolean): void {
  if (typeof document === 'undefined') return;
  document.body.classList.toggle('modal-open', locked);
}
