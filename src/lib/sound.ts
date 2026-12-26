/** Spoken cues, chimes and keeping the screen on. Each one is optional: the player works without them. */
let audio: AudioContext | null = null;

/** Browsers only allow sound after a tap, so call this from one. */
export function unlockSound() {
  try {
    audio ??= new AudioContext();
    void audio.resume();
  } catch {
    audio = null;
  }
}

export function chime(times = 1) {
  if (!audio) return;
  for (let i = 0; i < times; i++) {
    const at = audio.currentTime + i * 1.4;
    for (const [pitch, volume] of [[528, 0.16], [1056, 0.05]]) {
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      tone.frequency.value = pitch;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(volume, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.8);
      tone.connect(gain).connect(audio.destination);
      tone.start(at);
      tone.stop(at + 1.9);
    }
  }
}

export const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

export function speak(text: string) {
  if (!canSpeak) return;
  window.speechSynthesis.cancel();
  const words = new SpeechSynthesisUtterance(text);
  words.lang = "en-US";
  words.rate = 0.92;
  window.speechSynthesis.speak(words);
}

export function hush() {
  if (canSpeak) window.speechSynthesis.cancel();
}

/** Keeps the screen on until the returned function is called. */
export function keepAwake(): () => void {
  let lock: WakeLockSentinel | null = null;
  let done = false;
  const request = async () => {
    if (done || document.visibilityState !== "visible" || !("wakeLock" in navigator)) return;
    try {
      lock = await navigator.wakeLock.request("screen");
      if (done) void lock.release();
    } catch {
      // Low battery mode can refuse. Practice carries on.
    }
  };
  // The browser drops the lock whenever the tab is hidden.
  document.addEventListener("visibilitychange", request);
  void request();
  return () => {
    done = true;
    document.removeEventListener("visibilitychange", request);
    void lock?.release();
  };
}
