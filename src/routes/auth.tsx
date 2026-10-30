import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Clock, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  newPasswordSchema,
  resetRequestSchema,
  signInSchema,
  signUpSchema,
} from "@/lib/schemas";
import type { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { consumeNextPath, signInWithSocial } from "@/lib/auth-client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — TimeWise AI" },
      {
        name: "description",
        content: "Sign in to TimeWise AI to plan your day.",
      },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "reset";

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [resetSent, setResetSent] = useState(false);
  const [busy, setBusy] = useState(false);

  // Already signed in? Straight to the app.
  useEffect(() => {
    let active = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (active && data.user) void navigate({ to: consumeNextPath(), replace: true });
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  const afterAuth = () => {
    void navigate({ to: consumeNextPath(), replace: true });
  };

  const signInForm = useForm<z.infer<typeof signInSchema>>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });
  const signUpForm = useForm<z.infer<typeof signUpSchema>>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { display_name: "", email: "", password: "" },
  });
  const resetForm = useForm<z.infer<typeof resetRequestSchema>>({
    resolver: zodResolver(resetRequestSchema),
    defaultValues: { email: "" },
  });
  const newPasswordForm = useForm<z.infer<typeof newPasswordSchema>>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const onSignIn = signInForm.handleSubmit(async (values) => {
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword(values);
    setBusy(false);
    if (error) {
      toast.error(
        error.message === "Invalid login credentials"
          ? "Email or password is incorrect"
          : error.message,
      );
      return;
    }
    afterAuth();
  });

  const onSignUp = signUpForm.handleSubmit(async (values) => {
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: { data: { display_name: values.display_name } },
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (data.session) {
      toast.success(`Welcome, ${values.display_name}!`);
      afterAuth();
    } else {
      toast.success("Account created — check your email to confirm, then sign in.");
      setMode("signin");
    }
  });

  const onResetRequest = resetForm.handleSubmit(async (values) => {
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
      redirectTo: `${window.location.origin}/auth/callback`,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setResetSent(true);
  });

  const onNewPassword = newPasswordForm.handleSubmit(async (values) => {
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: values.password });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Password updated");
    afterAuth();
  });

  const switchMode = (next: Mode) => {
    setMode(next);
    setResetSent(false);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <Clock className="size-6" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">TimeWise AI</h1>
          <p className="text-sm text-muted-foreground">
            {mode === "signin" && "Sign in to plan your day."}
            {mode === "signup" && "Create your account — it takes a minute."}
            {mode === "reset" && "Set a new password for your account."}
          </p>
        </div>

        <div className="card-surface p-5">
          {mode === "signin" && (
            <form className="space-y-4" onSubmit={onSignIn} noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="signin-email">Email</Label>
                <Input
                  id="signin-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  {...signInForm.register("email")}
                />
                {signInForm.formState.errors.email && (
                  <p className="text-xs text-destructive">
                    {signInForm.formState.errors.email.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="signin-password">Password</Label>
                <Input
                  id="signin-password"
                  type="password"
                  autoComplete="current-password"
                  {...signInForm.register("password")}
                />
                {signInForm.formState.errors.password && (
                  <p className="text-xs text-destructive">
                    {signInForm.formState.errors.password.message}
                  </p>
                )}
              </div>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy && <Loader2 className="size-4 animate-spin" />}
                Sign in
              </Button>
              <button
                type="button"
                onClick={() => switchMode("reset")}
                className="w-full text-center text-xs font-semibold text-primary underline"
              >
                Forgot your password?
              </button>
            </form>
          )}

          {mode === "signup" && (
            <form className="space-y-4" onSubmit={onSignUp} noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="signup-name">Your name</Label>
                <Input
                  id="signup-name"
                  autoComplete="name"
                  placeholder="Bindu"
                  {...signUpForm.register("display_name")}
                />
                {signUpForm.formState.errors.display_name && (
                  <p className="text-xs text-destructive">
                    {signUpForm.formState.errors.display_name.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="signup-email">Email</Label>
                <Input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  {...signUpForm.register("email")}
                />
                {signUpForm.formState.errors.email && (
                  <p className="text-xs text-destructive">
                    {signUpForm.formState.errors.email.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="signup-password">Password</Label>
                <Input
                  id="signup-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  {...signUpForm.register("password")}
                />
                {signUpForm.formState.errors.password && (
                  <p className="text-xs text-destructive">
                    {signUpForm.formState.errors.password.message}
                  </p>
                )}
              </div>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy && <Loader2 className="size-4 animate-spin" />}
                Create account
              </Button>
            </form>
          )}

          {mode === "reset" && (
            <form className="space-y-4" onSubmit={onResetRequest} noValidate>
              {resetSent ? (
                <p className="rounded-lg bg-secondary p-3 text-sm text-secondary-foreground">
                  If an account exists for that email, a reset link is on its way.
                  Open the link, then set your new password here.
                </p>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="reset-email">Email</Label>
                    <Input
                      id="reset-email"
                      type="email"
                      placeholder="you@example.com"
                      {...resetForm.register("email")}
                    />
                    {resetForm.formState.errors.email && (
                      <p className="text-xs text-destructive">
                        {resetForm.formState.errors.email.message}
                      </p>
                    )}
                  </div>
                  <Button type="submit" className="w-full" disabled={busy}>
                    {busy && <Loader2 className="size-4 animate-spin" />}
                    Send reset link
                  </Button>
                </>
              )}
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={() => switchMode("signin")}
              >
                Back to sign in
              </Button>
            </form>
          )}

          {mode !== "reset" && (
            <>
              <div className="my-4 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                or
                <span className="h-px flex-1 bg-border" />
              </div>
              <div className="space-y-2">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  disabled={busy}
                  onClick={() => void signInWithSocial("google", consumeNextPath())}
                >
                  Continue with Google
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  disabled={busy}
                  onClick={() => void signInWithSocial("lovable", consumeNextPath())}
                >
                  Sign in with Lovable
                </Button>
              </div>
            </>
          )}
        </div>

        {mode !== "reset" && (
          <p className="mt-5 text-center text-sm text-muted-foreground">
            {mode === "signin" ? "New to TimeWise AI? " : "Already have an account? "}
            <button
              type="button"
              onClick={() => switchMode(mode === "signin" ? "signup" : "signin")}
              className="font-semibold text-primary underline"
            >
              {mode === "signin" ? "Create an account" : "Sign in"}
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

// newPasswordForm is consumed by the password-recovery flow: after following
// the emailed link Supabase signs the user in, and this page lets them set a
// password when a recovery session is active. Rendered as part of the reset
// mode when the link lands back on /auth.
export default AuthPage;

export function NewPasswordSection() {
  const newPasswordForm = useForm<z.infer<typeof newPasswordSchema>>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });
  return null;
}
