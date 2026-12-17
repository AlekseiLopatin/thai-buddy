import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";
import { safeAuthDestination } from "@/lib/auth-redirect";

/** OAuth / email-confirmation redirect target: exchanges the code for a session. */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeAuthDestination(searchParams.get("next"));
  const providerError = searchParams.get("error_description") ?? searchParams.get("error");

  const fail = (reason: string) =>
    NextResponse.redirect(`${origin}/?auth_error=${encodeURIComponent(reason)}`);

  if (providerError) return fail(providerError);
  if (!code) return fail("No code returned from provider");

  const supabase = await getServerSupabase();
  if (!supabase) return fail("Supabase not configured on the server");

  try {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return fail("Sign-in could not be completed. Please start again in this browser.");
  } catch {
    return fail("Sign-in service is unavailable. Please try again.");
  }

  return NextResponse.redirect(`${origin}${next}`);
}
