import React, { useState } from "react";
import { Link, useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ArrowRight, CheckSquare } from "lucide-react";

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (user) return <Navigate to="/app" replace />;

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await register(name, email, password);
    setLoading(false);
    if (res.ok) {
      toast.success("Account created");
      navigate("/app");
    } else {
      setError(res.error);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-paper">
      <div className="hidden lg:flex flex-col justify-between p-12 bg-ink text-paper relative overflow-hidden">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 grid place-items-center bg-paper text-ink rounded-sm">
            <CheckSquare className="h-4 w-4" strokeWidth={2.5} />
          </div>
          <span className="font-display font-black text-xl tracking-tight">Task Manager Pro</span>
        </div>
        <div>
          <p className="tracking-label text-paper/60 mb-6">Get started</p>
          <h1 className="font-display font-black text-5xl leading-[1.05] tracking-tight max-w-md">
            Your day, in one decisive list.
          </h1>
          <p className="mt-6 text-paper/70 max-w-md leading-relaxed">
            Capture tasks, set priorities, and track what actually matters today.
          </p>
        </div>
        <div className="text-xs tracking-label text-paper/40">© 2026 · Built for makers</div>
      </div>

      <div className="flex items-center justify-center p-8 sm:p-12">
        <form onSubmit={onSubmit} className="w-full max-w-sm" data-testid="register-form">
          <p className="tracking-label text-ink-muted mb-3">02 / Create account</p>
          <h2 className="font-display font-black text-3xl sm:text-4xl mb-2">Start fresh.</h2>
          <p className="text-sm text-ink-muted mb-8">
            Already have one?{" "}
            <Link to="/login" className="text-ink underline underline-offset-4" data-testid="goto-login">
              Sign in
            </Link>
          </p>

          <div className="space-y-5">
            <div>
              <Label htmlFor="name" className="tracking-label text-ink-muted">Name</Label>
              <Input
                id="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className="mt-2 h-11 bg-white"
                data-testid="register-name-input"
              />
            </div>
            <div>
              <Label htmlFor="email" className="tracking-label text-ink-muted">Email</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@work.com"
                className="mt-2 h-11 bg-white"
                data-testid="register-email-input"
              />
            </div>
            <div>
              <Label htmlFor="password" className="tracking-label text-ink-muted">Password</Label>
              <Input
                id="password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                className="mt-2 h-11 bg-white"
                data-testid="register-password-input"
              />
            </div>

            {error ? (
              <div
                data-testid="register-error"
                className="text-sm bg-red-50 text-red-700 border border-red-200 px-3 py-2 rounded-md"
              >
                {error}
              </div>
            ) : null}

            <Button
              type="submit"
              disabled={loading}
              data-testid="register-submit-btn"
              className="h-11 w-full bg-ink hover:bg-ink-soft text-paper font-medium rounded-md group"
            >
              {loading ? "Creating account..." : (
                <span className="inline-flex items-center gap-2">
                  Create account
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
