import { useState } from "react";
import { X, Mail, Lock, Loader2, CheckCircle, KeyRound } from "lucide-react";
import { signIn, signUp, confirmSignUp } from "../lib/cognito";
import { useAuth } from "../context/AuthContext";

interface AuthModalProps {
  onClose: () => void;
}

type Mode = "signin" | "signup" | "verify";

export default function AuthModal({ onClose }: AuthModalProps) {
  const { setToken } = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [verifyCode, setVerifyCode] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const switchMode = (next: Mode) => {
    setMode(next);
    setError("");
    setInfo("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (mode === "signup" && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsLoading(true);
    try {
      if (mode === "signup") {
        await signUp(email, password);
        setPassword("");
        setConfirmPassword("");
        setInfo("We sent a 6-digit code to " + email + ". Enter it below.");
        switchMode("verify");
      } else if (mode === "verify") {
        await confirmSignUp(email, verifyCode.trim());
        setVerifyCode("");
        setInfo("Email verified! You can now sign in.");
        switchMode("signin");
      } else {
        const token = await signIn(email, password);
        setToken(token);
        onClose();
      }
    } catch (err: any) {
      setError(err.message ?? "An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Backdrop>
      <div className="bg-slate-900 border border-slate-700 rounded-xl p-8 max-w-md w-full relative">
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-slate-400 hover:text-slate-200 transition-colors"
          aria-label="Close"
        >
          <X size={20} />
        </button>

        {/* Title */}
        <h2 className="text-2xl font-bold text-slate-100 mb-1">
          {mode === "signin" ? "Welcome back" : mode === "signup" ? "Create account" : "Verify your email"}
        </h2>
        <p className="text-slate-400 text-sm mb-6">
          {mode === "signin"
            ? "Sign in to upload and transcode videos."
            : mode === "signup"
            ? "Sign up to start transcoding."
            : "Enter the 6-digit code we emailed you."}
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email – hidden on verify screen (email already known) */}
          {mode !== "verify" && (
            <Field label="Email">
              <InputIcon icon={<Mail size={16} className="text-slate-500" />}>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="w-full bg-slate-800 border border-slate-700 text-slate-100 rounded-lg pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 placeholder-slate-600"
                />
              </InputIcon>
            </Field>
          )}

          {/* Password – only on signin / signup */}
          {mode !== "verify" && (
            <Field label="Password">
              <InputIcon icon={<Lock size={16} className="text-slate-500" />}>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  placeholder="••••••••"
                  className="w-full bg-slate-800 border border-slate-700 text-slate-100 rounded-lg pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 placeholder-slate-600"
                />
              </InputIcon>
            </Field>
          )}

          {/* Confirm Password (sign-up only) */}
          {mode === "signup" && (
            <Field label="Confirm Password">
              <InputIcon icon={<Lock size={16} className="text-slate-500" />}>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                  placeholder="••••••••"
                  className="w-full bg-slate-800 border border-slate-700 text-slate-100 rounded-lg pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 placeholder-slate-600"
                />
              </InputIcon>
            </Field>
          )}

          {/* Verification code (verify mode only) */}
          {mode === "verify" && (
            <Field label="Verification Code">
              <InputIcon icon={<KeyRound size={16} className="text-slate-500" />}>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, ""))}
                  required
                  autoComplete="one-time-code"
                  placeholder="123456"
                  className="w-full bg-slate-800 border border-slate-700 text-slate-100 rounded-lg pl-9 pr-4 py-2.5 text-sm tracking-widest focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 placeholder-slate-600"
                />
              </InputIcon>
            </Field>
          )}

          {/* Info */}
          {info && (
            <p className="text-sm text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2 flex items-center gap-2">
              <CheckCircle size={14} className="flex-shrink-0" />
              {info}
            </p>
          )}

          {/* Error */}
          {error && (
            <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors text-sm"
          >
            {isLoading && <Loader2 size={15} className="animate-spin" />}
            {mode === "signin" ? "Sign In" : mode === "signup" ? "Create Account" : "Verify Email"}
          </button>
        </form>

        {/* Toggle mode */}
        <p className="text-center text-slate-400 text-sm mt-6">
          {mode === "verify" ? (
            <>
              Wrong email?{" "}
              <button
                type="button"
                onClick={() => switchMode("signup")}
                className="text-blue-400 hover:underline font-medium"
              >
                Go back
              </button>
            </>
          ) : mode === "signin" ? (
            <>
              Don&apos;t have an account?{" "}
              <button
                type="button"
                onClick={() => switchMode("signup")}
                className="text-blue-400 hover:underline font-medium"
              >
                Sign up
              </button>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => switchMode("signin")}
                className="text-blue-400 hover:underline font-medium"
              >
                Sign in
              </button>
            </>
          )}
        </p>
      </div>
    </Backdrop>
  );
}

// ── Small layout helpers ──────────────────────────────────────────────────────

function Backdrop({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      {children}
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-300 mb-1.5">
        {label}
      </label>
      {children}
    </div>
  );
}

function InputIcon({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="relative">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
        {icon}
      </span>
      {children}
    </div>
  );
}
