export function resolveAppBaseUrl(): string {
  if (typeof document !== 'undefined') {
    const manifestEl = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    if (manifestEl?.href) {
      return new URL('.', manifestEl.href).href;
    }
  }
  if (typeof window !== 'undefined') {
    return new URL('./', window.location.href).href;
  }
  return './';
}
