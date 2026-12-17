"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import TopBar from "@/components/TopBar";
import BottomNav from "@/components/BottomNav";
import { useProgress } from "@/lib/progress";
import { useAuth } from "@/lib/auth";
import {
  acceptFriendRequest,
  incomingRequests,
  leaderboard,
  PublicProfile,
  searchUsers,
  sendFriendRequest,
} from "@/lib/db";

export default function Leaderboard() {
  const { state, hydrated, openSignIn } = useProgress();
  const { configured, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (hydrated && !configured && (!state.name || !state.placed)) router.replace("/");
  }, [hydrated, configured, state.name, state.placed, router]);

  if (!hydrated) return null;

  return (
    <div className="flex min-h-screen flex-col">
      <TopBar />
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-5">
        <h1 className="mb-1 text-2xl font-extrabold">🏆 Friends</h1>
        {configured && user ? (
          <CloudFriends key={user.id} />
        ) : (
          <section className="py-6">
            <p>Friends and cloud saves require an account.</p>
            {configured && <button className="mt-4 font-bold text-brand-dark"
              onClick={() => { openSignIn(); router.push("/"); }}>Sign in or create an account</button>}
          </section>
        )}
      </main>
      <BottomNav />
    </div>
  );
}

/* ------------------------- Supabase-backed friends ------------------------- */

function CloudFriends() {
  const { user } = useAuth();
  const { username } = useProgress();
  const [board, setBoard] = useState<PublicProfile[]>([]);
  const [requests, setRequests] = useState<PublicProfile[]>([]);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PublicProfile[]>([]);
  const [pendingSent, setPendingSent] = useState<Set<string>>(new Set());

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(async () => {
    try {
      const [friends, incoming] = await Promise.all([leaderboard(), incomingRequests()]);
      setBoard(friends);
      setRequests(incoming);
    } catch { setError("Could not load friends. Please retry."); }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  useEffect(() => {
    let active = true;
    const t = setTimeout(async () => {
      try {
        const matches = await searchUsers(query);
        if (active) setResults(matches);
      } catch { if (active) setError("Search failed. Please try again."); }
    }, 300);
    return () => { active = false; clearTimeout(t); };
  }, [query]);

  async function request(id: string, accept: boolean) {
    setBusy(true);
    setError("");
    try {
      const result = await (accept ? acceptFriendRequest(id) : sendFriendRequest(id));
      if (result.error) return setError(result.error);
      if (!accept) setPendingSent(s => new Set(s).add(id));
      await refresh();
    } catch { setError("Request failed. Please try again."); }
    finally { setBusy(false); }
  }

  return (
    <>
      {error && <p role="alert">{error} <button onClick={() => { setError(""); void refresh(); }}>Reload friends</button></p>}
      <p className="mb-4 text-sm text-muted">Add friends by username and compare XP.</p>

      {/* search */}
      <input
        value={query}
        onChange={(e) => { setQuery(e.target.value); setResults([]); setError(""); }}
        placeholder="Search by username…"
        className="mb-3 w-full rounded-2xl border-2 border-line px-4 py-3 outline-none focus:border-brand"
      />
      {results.length > 0 && (
        <ul className="mb-5 flex flex-col gap-2">
          {results.map((u) => (
            <li key={u.id} className="flex items-center gap-3 rounded-2xl border-2 border-line px-4 py-2">
              <span className="text-2xl">{u.avatar_emoji ?? "🧑‍🎓"}</span>
              <span className="flex-1 font-bold">{u.username ?? u.display_name}</span>
              <button
                onClick={() => request(u.id, false)}
                disabled={busy || pendingSent.has(u.id)}
                className="btn-3d rounded-xl border-brand-dark bg-brand px-3 py-1.5 text-sm font-extrabold text-on-accent disabled:opacity-50"
              >
                {pendingSent.has(u.id) ? "Sent" : "Add"}
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* incoming requests */}
      {requests.length > 0 && (
        <section className="mb-5">
          <h2 className="mb-2 text-sm font-extrabold uppercase text-muted">Friend requests</h2>
          <ul className="flex flex-col gap-2">
            {requests.map((u) => (
              <li key={u.id} className="flex items-center gap-3 rounded-2xl border-2 border-brand bg-brand-soft px-4 py-2">
                <span className="text-2xl">{u.avatar_emoji ?? "🧑‍🎓"}</span>
                <span className="flex-1 font-bold">{u.username ?? u.display_name}</span>
                <button
                  onClick={() => request(u.id, true)} disabled={busy}
                  className="btn-3d rounded-xl border-brand-dark bg-brand px-3 py-1.5 text-sm font-extrabold text-on-accent"
                >
                  Accept
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* leaderboard */}
      <h2 className="mb-2 text-sm font-extrabold uppercase text-muted">Total XP</h2>
      <ol className="flex flex-col gap-2">
        {board.map((r, i) => (
          <Row
            key={r.id}
            rank={i + 1}
            name={r.username ?? r.display_name ?? "?"}
            emoji={r.avatar_emoji ?? "🧑‍🎓"}
            xp={r.xp}
            you={r.id === user?.id}
          />
        ))}
        {board.length === 0 && (
          <li className="rounded-2xl border-2 border-line px-4 py-6 text-center text-muted">
            No friends yet — search above to add some, or share your username.
          </li>
        )}
      </ol>
      {board.length <= 1 && board.length > 0 && (
        <p className="mt-3 text-center text-xs text-muted">It&apos;s just you so far — add a friend to compete!</p>
      )}
      {username && (
        <p className="mt-4 text-center text-xs text-muted">
          Share your username: <b className="text-ink">{username}</b>
        </p>
      )}
    </>
  );
}

function Row({
  rank,
  name,
  emoji,
  xp,
  you,
}: {
  rank: number;
  name: string;
  emoji: string;
  xp: number;
  you: boolean;
}) {
  return (
    <li
      className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3 ${
        you ? "border-brand bg-brand-soft" : "border-line bg-surface"
      }`}
    >
      <span className="w-6 text-center text-lg font-extrabold text-muted">{rank}</span>
      <span className="text-2xl">{emoji}</span>
      <span className="flex-1 font-bold">
        {name} {you && <span className="text-xs text-brand-dark">(you)</span>}
      </span>
      <span className="font-extrabold text-gold">{xp} XP</span>
    </li>
  );
}
