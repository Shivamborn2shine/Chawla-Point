/** Copies text and reports honestly whether it worked. Tries the synchronous way first, so it finishes before Google opens. */
export async function copyText(text: string): Promise<boolean> {
  const active = document.activeElement as HTMLElement | null;
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.readOnly = true;
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.append(ta);
  ta.select();
  ta.setSelectionRange(0, text.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* try the newer way */ }
  ta.remove();
  active?.focus({ preventScroll: true });
  if (ok) return true;
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}
