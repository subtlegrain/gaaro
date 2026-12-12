// Share ladder: PNG file → text → clipboard. Every call is guarded: inside a sandboxed
// iframe any of these can throw, and the in-page text with its Copy button is always there.
export type ShareResult = 'files' | 'text' | 'copied' | 'none';

export async function shareQuote(blob: Blob | null, text: string, filename: string): Promise<ShareResult> {
  try {
    if (blob && typeof File !== 'undefined' && navigator.canShare) {
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], text });
        return 'files';
      }
    }
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') return 'none';
  }
  try {
    if (navigator.share) {
      await navigator.share({ text });
      return 'text';
    }
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') return 'none';
  }
  return (await copyText(text)) ? 'copied' : 'none';
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* fall through */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}
