export const MUTE_DURATION = 15 * 60_000;
const KEY = "thai-buddy-muted-until";
let inMemory: number | undefined;
let active: SpeechSynthesisUtterance | undefined;
let timeout: ReturnType<typeof setTimeout> | undefined;

export function mutedUntil() {
  if (inMemory !== undefined) return inMemory;
  try { return Number(sessionStorage.getItem(KEY)) || 0; }
  catch { return 0; }
}

export function setMutedUntil(until: number) {
  if (until) stopSpeech();
  inMemory = until;
  try { sessionStorage.setItem(KEY, String(until)); } catch { /* In-memory fallback. */ }
}

export function stopSpeech() {
  clearTimeout(timeout);
  active = undefined;
  if (typeof window !== "undefined") window.speechSynthesis?.cancel();
}

export function speakThai(text: string, onUnavailable?: () => void, rate = 0.85): boolean {
  if (typeof window === "undefined" || mutedUntil() > Date.now()) return false;
  stopSpeech();
  const synth = window.speechSynthesis;
  if (!synth || typeof SpeechSynthesisUtterance === "undefined") {
    onUnavailable?.();
    return false;
  }
  try {
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = synth.getVoices();
    const thai = voices.find(v => /^th(?:-|_|$)/i.test(v.lang));
    if (voices.length && !thai) {
      onUnavailable?.();
      return false;
    }
    active = utterance;
    utterance.lang = "th-TH";
    if (thai) utterance.voice = thai;
    utterance.rate = rate;
    // Cancelling an old prompt must not flag the next one as broken.
    utterance.onerror = () => {
      if (active !== utterance) return;
      clearTimeout(timeout);
      active = undefined;
      onUnavailable?.();
    };
    utterance.onstart = () => { if (active === utterance) clearTimeout(timeout); };
    utterance.onend = () => {
      if (active !== utterance) return;
      clearTimeout(timeout);
      active = undefined;
    };
    if (onUnavailable) timeout = setTimeout(() => {
      if (active !== utterance) return;
      stopSpeech();
      onUnavailable();
    }, 6000);
    synth.speak(utterance);
    return true;
  } catch {
    stopSpeech();
    onUnavailable?.();
    return false;
  }
}
