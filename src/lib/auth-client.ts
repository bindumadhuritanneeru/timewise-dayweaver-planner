// Client-side auth helpers: social sign-in with destination preservation.
// The intended destination is stored in sessionStorage (same-origin only)
// and consumed after the session is confirmed — never passed through OAuth
// redirect URIs as a protected route.
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";

const NEXT_KEY = "timewise:next";

/** Accepts only same-origin relative paths like "/home". */
export function sanitizeNextPath(next: string | null | undefined): string | null {
  if (!next) return null;
  if (!next.startsWith("/") || next.startsWith("//")) return null;
  if (next.startsWith("/auth")) return null;
  return next;
}

export function storeNextPath(next: string | null | undefined): void {
  const safe = sanitizeNextPath(next);
  if (safe) sessionStorage.setItem(NEXT_KEY, safe);
}

export function consumeNextPath(fallback = "/home"): string {
  const stored = sessionStorage.getItem(NEXT_KEY);
  sessionStorage.removeItem(NEXT_KEY);
  return sanitizeNextPath(stored) ?? fallback;
}

export async function signInWithSocial(
  provider: "google" | "lovable",
  nextPath?: string | null,
) {
  storeNextPath(nextPath);
  return lovable.auth.signInWithOAuth(provider, {
    redirect_uri: nextPath
      ? `${window.location.origin}/auth/callback`
      : window.location.origin,
  });
}

export async function signOut() {
  await supabase.auth.signOut();
}
