import React, { useState } from "react";
import { Link, useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ArrowRight, CheckSquare } from "lucide-react";

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (user) return <Navigate to="/app" replace />;

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await login(email, password);
    setLoading(false);
    if (res.ok) {
      toast.success("Welcome back");
      navigate("/app");
    } else {
      setError(res.error);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-paper">
      {/* Left panel: brand + image */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-ink text-paper relative overflow-hidden">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 grid place-items-center bg-paper text-ink rounded-sm">
            <CheckSquare className="h-4 w-4" strokeWidth={2.5} />
          </div>
          <span className="font-display font-black text-xl tracking-tight">Task Manager Pro</span>
        </div>
        <div className="relative z-10">
          <p className="tracking-label text-paper/60 mb-6">A productivity discipline</p>
          <h1 className="font-display font-black text-5xl leading-[1.05] tracking-tight max-w-md">
            Finish what you start. Without the noise.
          </h1>
          <p className="mt-6 text-paper/70 max-w-md leading-relaxed">
            Plan, prioritize and complete daily workflows in a workspace built around focus.
          </p>
        </div>
        <div className="text-xs tracking-label text-paper/40">© 2026 · Built for makers</div>
        <div
          className="absolute inset-0 opacity-[0.08] pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
      </div>

      {/* Right panel: form */}
      <div className="flex items-center justify-center p-8 sm:p-12">
        <form onSubmit={onSubmit} className="w-full max-w-sm" data-testid="login-form">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="h-7 w-7 grid place-items-center bg-ink text-paper rounded-sm">
              <CheckSquare className="h-4 w-4" />
            </div>
            <span className="font-display font-black text-lg">Task Manager Pro</span>
          </div>
          <p className="tracking-label text-ink-muted mb-3">01 / Sign in</p>
          <h2 className="font-display font-black text-3xl sm:text-4xl mb-2">Welcome back.</h2>
          <p className="text-sm text-ink-muted mb-8">
            New here?{" "}
            <Link to="/register" className="text-ink underline underline-offset-4" data-testid="goto-register">
              Create an account
            </Link>
          </p>

          <div className="space-y-5">
            <div>
              <Label htmlFor="email" className="tracking-label text-ink-muted">Email</Label>
              <Input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@work.com"
                className="mt-2 h-11 bg-white border-border focus-visible:ring-1 focus-visible:ring-ink"
                data-testid="login-email-input"
              />
            </div>
            <div>
              <Label htmlFor="password" className="tracking-label text-ink-muted">Password</Label>
              <Input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-2 h-11 bg-white border-border focus-visible:ring-1 focus-visible:ring-ink"
                data-testid="login-password-input"
              />
            </div>

            {error ? (
              <div
                data-testid="login-error"
                className="text-sm bg-red-50 text-red-700 border border-red-200 px-3 py-2 rounded-md"
              >
                {error}
              </div>
            ) : null}

            <Button
              type="submit"
              disabled={loading}
              data-testid="login-submit-btn"
              className="h-11 w-full bg-ink hover:bg-ink-soft text-paper font-medium rounded-md group"
            >
              {loading ? "Signing in..." : (
                <span className="inline-flex items-center gap-2">
                  Sign in
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              )}
            </Button>
          </div>

          <div className="mt-10 text-xs text-ink-muted">
            Demo: <span className="font-mono">admin@taskmanagerpro.com</span> /{" "}
            <span className="font-mono">Admin@12345</span>
          </div>
        </form>
      </div>
    </div>
  );
}
