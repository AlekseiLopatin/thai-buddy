"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { MUTE_DURATION, mutedUntil, setMutedUntil } from "@/lib/speech";

const AudioMode = createContext({ muted: false, manualResume: 0, mute: () => {}, resume: () => {} });
export const useAudioMode = () => useContext(AudioMode);

export default function AudioModeProvider({ children }: { children: React.ReactNode }) {
  // Only an explicit resume may replay a prompt already on screen.
  const [manualResume, setManualResume] = useState(0);
  const [until, setUntil] = useState(() => {
    const saved = mutedUntil();
    return saved > Date.now() ? saved : 0;
  });

  function change(deadline: number) {
    setMutedUntil(deadline);
    setUntil(deadline);
  }

  useEffect(() => {
    if (!until) return;
    const expire = () => { if (Date.now() >= until) change(0); };
    const timer = setTimeout(expire, Math.max(0, until - Date.now()));
    document.addEventListener("visibilitychange", expire);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", expire);
    };
  }, [until]);

  return (
    <AudioMode.Provider value={{ muted: !!until, manualResume,
      mute: () => change(Date.now() + MUTE_DURATION),
      resume: () => { change(0); setManualResume(n => n + 1); } }}>
      {children}
    </AudioMode.Provider>
  );
}

export function MuteNotice() {
  const { muted, resume } = useAudioMode();
  if (!muted) return null;
  return (
    <div className="flex items-center justify-center gap-4 bg-brand-soft px-3 py-2 text-sm">
      <span role="status">Audio paused</span>
      <button className="py-1 font-bold underline" onClick={resume}>Resume audio</button>
    </div>
  );
}
