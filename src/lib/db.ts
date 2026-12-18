import { getSupabase } from "./supabase/client";
import { normalizeProgress, type ProgressState } from "./progress-state";
import type { Gender, Level } from "./types";

/** Shape of a row in the `profiles` table. */
export interface ProfileRow {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_emoji: string | null;
  gender: "female" | "male" | null;
  placed: boolean;
  level: number;
  xp: number;
  streak: number;
  last_active_date: string | null;
  daily_goal: number;
  today_date: string | null;
  today_xp: number;
  completed_lessons: string[] | null;
  srs: Record<string, unknown> | null;
  updated_at: string | null;
  xp_sessions?: string[];
}

export interface PublicProfile {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_emoji: string | null;
  xp: number;
}

/** Map a progress snapshot to the columns we persist (display_name = the name). */
export function stateToRow(s: ProgressState): Partial<ProfileRow> {
  return {
    display_name: s.name,
    gender: s.gender,
    placed: s.placed,
    level: s.level,
    xp: s.xp,
    streak: s.streak,
    last_active_date: s.lastActiveDate,
    daily_goal: s.dailyGoal,
    today_date: s.todayDate,
    today_xp: s.todayXp,
    completed_lessons: s.completedLessons,
    // Private JSON metadata, ignored by the legacy card parser.
    srs: s.recommendedLevel ? { ...s.srs, __placement: s.recommendedLevel } : s.srs,
  };
}

export function rowToState(row: ProfileRow): Partial<ProgressState> {
  return normalizeProgress({
    name: row.display_name || row.username,
    gender: row.gender ?? "female",
    placed: row.placed,
    level: (row.level as Level) ?? 1,
    xp: row.xp ?? 0,
    streak: row.streak ?? 0,
    lastActiveDate: row.last_active_date,
    dailyGoal: row.daily_goal ?? 30,
    todayDate: row.today_date,
    todayXp: row.today_xp ?? 0,
    completedLessons: row.completed_lessons ?? [],
    recommendedLevel: row.srs?.__placement,
    srs: row.srs,
  });
}

export async function loadProfile(userId: string): Promise<ProfileRow | null> {
  const sb = getSupabase();
  if (!sb) throw new Error("Accounts are not configured.");
  const { data, error } = await sb.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (error) throw new Error("Your account progress could not be loaded. No changes were uploaded.");
  return (data as ProfileRow) ?? null;
}

export class ProgressConflict extends Error {
  constructor() { super("Your account changed on another device. Review both versions before saving."); }
}

export async function saveProgress(userId: string, s: ProgressState, revision: string | null, sessions?: string[]): Promise<string> {
  const sb = getSupabase();
  if (!sb) throw new Error("Accounts are not configured.");
  const patch = stateToRow(normalizeProgress(s));
  // The optimistic update commits the receipt and its XP together.
  if (sessions) patch.xp_sessions = sessions;
  let query = sb.from("profiles").update(patch).eq("id", userId);
  query = revision === null ? query.is("updated_at", null) : query.eq("updated_at", revision);
  const { data, error } = await query.select("updated_at").maybeSingle();
  if (error) throw new Error("Cloud save failed. Your changes are kept on this device. Try again.");
  if (!data) throw new ProgressConflict();
  return data.updated_at;
}

export async function setUsername(
  userId: string,
  username: string,
  gender?: Gender,
): Promise<{ error: string | null }> {
  const sb = getSupabase();
  if (!sb) return { error: "Not configured" };
  const clean = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
  if (clean.length < 3) return { error: "Username must be at least 3 characters" };
  if (clean.length > 20) return { error: "Username must be at most 20 characters" };
  const { data, error } = await sb.from("profiles").update({ username: clean, ...(gender ? { gender } : {}) }).eq("id", userId).select("id").maybeSingle();
  if (error) {
    return { error: error.code === "23505" ? "That username is taken" : error.message };
  }
  if (!data) return { error: "Your profile was not updated. Please reload and try again." };
  return { error: null };
}

/* ----------------------------- friends ----------------------------- */

async function myId(): Promise<string | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const { data } = await sb.auth.getUser();
  return data.user?.id ?? null;
}

export async function searchUsers(query: string): Promise<PublicProfile[]> {
  const sb = getSupabase();
  const me = await myId();
  const prefix = query.trim().toLowerCase();
  if (!sb || !me || !/^[a-z0-9_]{2,20}$/.test(prefix)) return [];
  const { data, error } = await sb
    .from("public_profiles")
    .select("id, username, display_name, avatar_emoji, xp")
    .ilike("username", `${prefix.replace(/_/g, "\\_")}%`)
    .neq("id", me)
    .limit(10);
  if (error) throw new Error("Friend search is unavailable. Please try again.");
  return (data as PublicProfile[]) ?? [];
}

export interface Friendship {
  requester_id: string;
  addressee_id: string;
  status: "pending" | "accepted";
}

export async function sendFriendRequest(addresseeId: string): Promise<{ error: string | null }> {
  const sb = getSupabase();
  const me = await myId();
  if (!sb || !me) return { error: "Not signed in" };
  if (me === addresseeId) return { error: "You cannot add yourself." };

  // If they already requested us, accept instead of creating a duplicate.
  const { data: reverse, error: reverseError } = await sb
    .from("friendships")
    .select("requester_id")
    .eq("requester_id", addresseeId)
    .eq("addressee_id", me)
    .maybeSingle();
  if (reverseError) return { error: "Could not check friend requests. Please try again." };
  if (reverse) return acceptFriendRequest(addresseeId);

  const { error } = await sb
    .from("friendships")
    .insert({ requester_id: me, addressee_id: addresseeId, status: "pending" });
  if (error?.code === "23505") return { error: "A friendship or request already exists. Refresh the page." };
  return { error: error?.message ?? null };
}

export async function acceptFriendRequest(requesterId: string): Promise<{ error: string | null }> {
  const sb = getSupabase();
  const me = await myId();
  if (!sb || !me) return { error: "Not signed in" };
  const { data, error } = await sb
    .from("friendships")
    .update({ status: "accepted" })
    .eq("requester_id", requesterId)
    .eq("addressee_id", me).select("requester_id").maybeSingle();
  return { error: error?.message ?? (!data ? "The request could not be updated. Refresh and try again." : null) };
}

/** Incoming pending requests with the requester's public profile. */
export async function incomingRequests(): Promise<PublicProfile[]> {
  const sb = getSupabase();
  const me = await myId();
  if (!sb || !me) return [];
  const { data, error } = await sb
    .from("friendships")
    .select("requester_id")
    .eq("addressee_id", me)
    .eq("status", "pending");
  if (error) throw new Error("Friend requests could not be loaded.");
  if (!data?.length) return [];
  const profiles = await sb.from("public_profiles").select("id, username, display_name, avatar_emoji, xp").in("id", data.map((r: Pick<Friendship, 'requester_id'>) => r.requester_id));
  if (profiles.error) throw new Error("Friend profiles could not be loaded.");
  return (profiles.data as PublicProfile[]) ?? [];
}

/** Accepted friends + the current user, ready for a leaderboard (xp desc). */
export async function leaderboard(): Promise<PublicProfile[]> {
  const sb = getSupabase();
  const me = await myId();
  if (!sb || !me) return [];

  const { data: links, error: linksError } = await sb
    .from("friendships")
    .select("requester_id, addressee_id")
    .eq("status", "accepted");
  if (linksError) throw new Error("Friends could not be loaded.");

  const friendIds = new Set<string>();
  for (const l of (links ?? []) as Friendship[]) {
    friendIds.add(l.requester_id === me ? l.addressee_id : l.requester_id);
  }
  const ids = [me, ...friendIds];

  const { data, error } = await sb
    .from("public_profiles")
    .select("id, username, display_name, avatar_emoji, xp")
    .in("id", ids);
  if (error) throw new Error("Leaderboard could not be loaded.");

  return ((data as PublicProfile[]) ?? []).sort((a, b) => b.xp - a.xp);
}
