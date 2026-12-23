"use client";

import { useSyncExternalStore } from "react";
import { audioSpeed, setAudioSpeed, subscribeSpeed } from "@/lib/speech";

export function AudioSpeed() {
  const speed = useSyncExternalStore(subscribeSpeed, audioSpeed, () => 1);
  return (
    <div role="group" aria-label="Playback speed"
      className="inline-flex shrink-0 rounded-full border border-line bg-surface p-0.5 text-sm font-bold">
      {([1, 0.75] as const).map(rate => (
        <button type="button" key={rate} aria-pressed={speed === rate}
          className="min-h-10 min-w-12 rounded-full px-2 aria-pressed:bg-brand aria-pressed:text-white"
          onClick={() => setAudioSpeed(rate)}>{rate}×</button>
      ))}
    </div>
  );
}
