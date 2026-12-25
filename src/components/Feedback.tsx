"use client";

import { createContext, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { stopSpeech } from "@/lib/speech";

const categories = [
  ["translation", "Translation error"],
  ["pronunciation", "Pronunciation or audio"],
  ["technical", "Technical problem"],
  ["suggestion", "Suggestion"],
  ["other", "Other"],
];
const primary = "btn-3d rounded-xl border-brand-dark bg-brand px-5 py-3 font-bold text-on-accent";
const field = "mt-1 w-full rounded-lg border border-line-strong bg-background px-3 py-2 text-base font-normal text-ink";
const success = "Thank you for your feedback!";
const failure = "Feedback delivery not confirmed. Please try again.";
const Notify = createContext<(message: string) => void>(() => {});

// A request can finish after the exercise (and its dialog) has unmounted.
export function FeedbackNotices({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 6000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  return <Notify.Provider value={setNotice}>
    {children}
    <div role="status" className="pointer-events-none fixed inset-x-4 top-4 z-50 mx-auto max-w-md">
      {notice && <p className="rounded-lg border border-line bg-surface p-3 text-center font-bold text-ink shadow-lg">
        {notice}
      </p>}
    </div>
  </Notify.Provider>;
}

export default function Feedback({ exercise }: { exercise?: string }) {
  const notify = useContext(Notify);
  const dialog = useRef<HTMLDialogElement>(null);
  const request = useRef<string | null>(null);
  const [category, setCategory] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const sending = status === "sending";
  const valid = category && message.trim().length > 0 && message.length <= 1000;

  function edit() {
    request.current = null;
    setStatus("idle");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!valid || sending) return;
    setStatus("sending");
    try {
      const client = getSupabase();
      if (!client) throw new Error("Feedback unavailable");
      // Reuse the ID if a response was lost and the same draft is retried.
      request.current ??= crypto.randomUUID();
      const { error } = await client.rpc("submit_feedback", {
        p_id: request.current, p_category: category,
        p_message: message.trim(), p_exercise: exercise ?? null,
      }).abortSignal(AbortSignal.timeout(12000));
      if (error) throw error;
      setMessage("");
      setCategory("");
      request.current = null;
      setStatus("sent");
      if (!dialog.current?.open) notify(success);
    } catch {
      setStatus("error");
      if (!dialog.current?.open) notify(failure);
    }
  }

  return <>
    <button type="button" aria-haspopup="dialog" onClick={() => {
      stopSpeech();
      if (status === "sent") setStatus("idle");
      dialog.current?.showModal();
    }} className={exercise ? "shrink-0 py-2 text-sm font-bold text-muted underline underline-offset-4" :
      "rounded-2xl border-2 border-line bg-surface px-6 py-3 font-bold"}>
      {exercise ? "Report issue" : "Feedback"}
    </button>
    <dialog ref={dialog} aria-label="Feedback"
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-lg border border-line bg-surface p-5 text-left text-base font-normal text-ink shadow-xl backdrop:bg-black/50">
      {!isSupabaseConfigured || status === "sent" ? <div className="grid gap-4">
        <h2 role="status" className="text-xl font-bold">
          {isSupabaseConfigured ? success : "Feedback is unavailable in this version."}
        </h2>
        <button type="button" className={primary} onClick={() => dialog.current?.close()}>
          {isSupabaseConfigured ? "Done" : "Close"}
        </button>
      </div> : <form onSubmit={submit} className="grid min-w-0 grid-cols-1 gap-4">
        <h2 className="text-xl font-bold">{exercise ? "Report an issue" : "Share feedback"}</h2>
        <label className="font-bold">Category
          <select required className={field} disabled={sending} value={category}
            onChange={e => { edit(); setCategory(e.target.value); }}>
            <option value="" disabled>Choose a category</option>
            {categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="font-bold">Message
          <textarea required rows={4} maxLength={1000} className={field} disabled={sending} value={message}
            placeholder="What happened? What would you change?"
            onChange={e => { edit(); setMessage(e.target.value); }} />
        </label>
        <div className="flex items-start gap-3 text-sm text-muted">
          <p>{exercise && "Exercise ID included. "}Please leave out personal details.</p>
          <span className="ml-auto">{message.length}/1000</span>
        </div>
        {status === "error" && <p role="alert">{failure}</p>}
        <div className="flex items-center justify-between gap-2">
          <button type="button" className="py-3 font-bold underline" onClick={() => dialog.current?.close()}>
            {sending ? "Close" : "Cancel"}
          </button>
          <button className={primary} disabled={!valid || sending} type="submit">
            {sending ? "Sending..." : status === "error" ? "Retry" : "Send feedback"}
          </button>
        </div>
      </form>}
    </dialog>
  </>;
}
