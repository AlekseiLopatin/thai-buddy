"use client";

import { useState } from "react";
import { SHORT_TWENTIES } from "@/data/market";
import { politeParticle } from "@/lib/polite";
import { speakThai } from "@/lib/speech";
import type { Gender, Word } from "@/lib/types";
import { useAudioMode } from "./AudioMode";

type Example = { label: string; thai: string; roman: string; speech?: string };

function examples(word: Word, gender: Gender): Example[] {
  const short = SHORT_TWENTIES[word.id];
  if (short) {
    const thai = word.thai + "บาท";
    return [
      { label: "Full price · ฿" + word.emoji, thai, roman: word.roman + " bàat" },
      { label: "Fast speech · ฿" + word.emoji, thai, roman: short.roman + " bàat", speech: short.speech + "บาท" },
    ];
  }
  const ending = politeParticle(gender, "statement");
  switch (word.id) {
    case "i_m": return [{label:"At a stall · I'd like water", thai:"เอาน้ำ" + ending.thai, roman:"ao náam " + ending.roman}];
    case "i_f": return [{label:"May, speaking about herself · I'm hungry", thai:"เมย์หิว", roman:"mee hǐu"}];
    case "you": return [{label:"To a friend · Have you eaten yet?", thai:"กินข้าวหรือยัง", roman:"gin khâao rǔue yang"}];
    case "we": return [
      {label:"One friend speaking · I'm hungry", thai:"เราหิว", roman:"rao hǐu"},
      {label:"Speaking for two · We're both hungry", thai:"เราสองคนหิว", roman:"rao sǎawng khon hǐu"},
    ];
    default: return [];
  }
}

export default function SpokenExamples({word, gender}: {word: Word; gender: Gender}) {
  const {muted} = useAudioMode();
  const [failed, setFailed] = useState(false);
  const items = examples(word, gender);
  if (!items.length) return null;
  return (
    <div className="grid w-full max-w-sm gap-2 pb-4">
      {word.id === "n21" && (
        <aside className="rounded-lg bg-brand-soft px-4 py-3 text-left text-sm leading-relaxed">
          <h2 className="font-extrabold">Real Thai · 21</h2>
          <p lang="th" className="font-thai text-2xl leading-relaxed"><strong className="underline decoration-brand underline-offset-4">ยี่สิบ</strong>เอ็ด</p>
          <p>Standard: <b>yîi-sìp</b>-èt</p>
          <p>Fast: <b>yîip</b>-èt</p>
          <p className="mt-2">In casual speech, the first two syllables can merge into one for 21–29. You still hear the final p before èt. Both forms are natural. The spelling stays the same.</p>
        </aside>
      )}
      {items.map(item => (
        <button key={item.label} disabled={muted}
          onClick={() => speakThai(item.speech ?? item.thai, () => setFailed(true))}
          className="rounded-xl border-2 border-line bg-surface px-3 py-2 text-left">
          <span className="block text-sm font-bold">{item.label} {!muted && "🔊"}</span>
          <span lang="th" className="font-thai block text-xl leading-relaxed">{item.thai}</span>
          <span className="block text-sm text-muted">{item.roman}</span>
        </button>
      ))}
      {failed && <p role="alert" className="text-center text-sm">Thai audio is unavailable.</p>}
    </div>
  );
}
