import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { consumeNextPath } from "@/lib/auth-client";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/auth/callback")({
  head: () => ({
    meta: [
      { title: "Signing in… — TimeWise AI" },
      { name: "description", content: "Complete your secure sign-in to TimeWise AI." },
      { property: "og:title", content: "Signing in… — TimeWise AI" },
      { property: "og:description", content: "Complete your secure sign-in to TimeWise AI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthCallback,
});

function AuthCallback() {
  const navigate = useNavigate();
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let subscription: { unsubscribe: () => void } | undefined;

    const finish = () => {
      if (cancelled) return;
      subscription?.unsubscribe();
      void navigate({ to: consumeNextPath(), replace: true });
    };

    void supabase.auth.getSession().then(({ data }) => {
      if (data.session && !cancelled) {
        finish();
        return;
      }
      const { data: listener } = supabase.auth.onAuthStateChange((event) => {
        if (event === "SIGNED_IN" || event === "INITIAL_SESSION") {
          void supabase.auth.getSession().then(({ data: s }) => {
            if (s.session) finish();
          });
        }
      });
      subscription = listener.subscription;
    });

    const timer = setTimeout(() => {
      if (!cancelled) setStuck(true);
    }, 8000);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      subscription?.unsubscribe();
    };
  }, [navigate]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-6 text-center">
      <Loader2 className="size-6 animate-spin text-primary" />
      <p className="text-sm text-muted-foreground">
        {stuck
          ? "This is taking longer than expected. You can close this page and sign in again."
          : "Signing you in…"}
      </p>
      {stuck && (
        <a href="/auth" className="text-sm font-semibold text-primary underline">
          Back to sign in
        </a>
      )}
    </div>
  );
}
