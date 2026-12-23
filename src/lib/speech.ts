import recordings from "./recordings.json";

export const MUTE_DURATION = 15 * 60_000;
const SPEED_KEY = "thai-buddy-audio-speed";
export type Speed = 1 | 0.75;
let speed: Speed | undefined;
let player: HTMLAudioElement | undefined;
const clips = new Map(Object.entries(recordings));

export function audioSpeed(): Speed {
  if (speed !== undefined) return speed;
  try { return localStorage.getItem(SPEED_KEY) === "0.75" ? 0.75 : 1; }
  catch { return 1; }
}

export function setAudioSpeed(value: Speed) {
  speed = value;
  try { localStorage.setItem(SPEED_KEY, String(value)); } catch { /* Session only */ }
  if (player) player.playbackRate = value;
  window.dispatchEvent(new Event(SPEED_KEY));
}

export function subscribeSpeed(update: () => void) {
  function sync(event: StorageEvent) {
    if (event.key === SPEED_KEY || event.key === null) {
      speed = undefined;
      update();
    }
  }
  window.addEventListener(SPEED_KEY, update);
  window.addEventListener("storage", sync);
  return () => {
    window.removeEventListener(SPEED_KEY, update);
    window.removeEventListener("storage", sync);
  };
}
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
  const previous = player;
  player = undefined;
  previous?.pause();
  active = undefined;
  if (typeof window !== "undefined") window.speechSynthesis?.cancel();
}

export function speakThai(text: string, onUnavailable?: () => void, rate: Speed = audioSpeed()): boolean {
  if (typeof window === "undefined" || mutedUntil() > Date.now()) return false;
  stopSpeech();
  const src = clips.get(text.trim());
  if (!src || !window.Audio) return synthesize(text, onUnavailable, rate);

  const audio = new Audio();
  player = audio;
  function fallback() {
    if (player !== audio) return;
    const currentRate = audio.playbackRate;
    stopSpeech();
    synthesize(text, onUnavailable, currentRate);
  }
  audio.onerror = fallback;
  audio.onplaying = () => { if (player === audio) clearTimeout(timeout); };
  audio.onended = () => { if (player === audio) stopSpeech(); };
  try {
    audio.src = src;
    audio.defaultPlaybackRate = audio.playbackRate = rate;
    timeout = setTimeout(fallback, 6000);
    audio.play().catch(error => {
      if (player !== audio) return;
      // Autoplay restrictions are not a missing voice. Keep manual replay available.
      if (error.name === "NotAllowedError") stopSpeech();
      else fallback();
    });
  } catch {
    fallback();
  }
  return true;
}

function synthesize(text: string, onUnavailable: (() => void) | undefined, rate: number) {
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
