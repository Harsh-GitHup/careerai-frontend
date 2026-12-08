import { useEffect, useState, type FormEvent } from "react";
import { Eye, EyeOff, Loader2, X } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { useToast } from "@/contexts/ToastContext";
import { api } from "@/lib/api";
import { getGoogleClientId, triggerGoogleSignIn } from "@/lib/googleAuth";

export function AuthModal() {
  const { authModalOpen, authModalMode, closeAuthModal, refreshAuthMe } = useApp();
  const { showToast } = useToast();

  const [mode, setMode] = useState<"login" | "register">(authModalMode);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setMode(authModalMode);
    setPassword("");
    setShowPassword(false);
    setErrorMsg(null);
  }, [authModalMode, authModalOpen]);

  if (!authModalOpen) return null;

  const handleClose = () => {
    setPassword("");
    setShowPassword(false);
    setErrorMsg(null);
    closeAuthModal();
  };

  const googleEnabled = Boolean(getGoogleClientId());

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!username.trim() || !password) {
      setErrorMsg("Username and password are required.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "login") {
        await api.login({ username: username.trim(), password });
        showToast("Successfully logged in!", "success");
      } else {
        await api.register({
          username: username.trim(),
          email: email.trim(),
          password,
        });
        showToast("Account created successfully!", "success");
      }
      await refreshAuthMe();
      setPassword("");
      closeAuthModal();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Authentication failed.";
      setErrorMsg(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = () => {
    setErrorMsg(null);
    void triggerGoogleSignIn(
      async (token) => {
        setSubmitting(true);
        try {
          await api.socialLogin(token);
          await refreshAuthMe();
          showToast("Successfully signed in with Google!", "success");
          closeAuthModal();
        } catch (err) {
          setErrorMsg(
            err instanceof Error ? err.message : "Google Sign-In failed.",
          );
        } finally {
          setSubmitting(false);
        }
      },
      (reason) => {
        setErrorMsg(reason);
      },
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-[100] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl border border-indigo-100 shadow-2xl w-full max-w-md p-6 relative">
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close authentication modal"
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <h2
          id="auth-modal-title"
          className="text-xl font-bold text-[#0d1b3e] font-display mb-1"
        >
          {mode === "login" ? "Welcome back to CareerAI" : "Create your CareerAI account"}
        </h2>
        <p className="text-xs text-slate-500 mb-5">
          {mode === "login"
            ? "Sign in to sync your profile, bookmarks, cover letters, and interview history."
            : "Save your resume analyses, career roadmaps, and mock interview evaluations."}
        </p>

        <div className="flex border-b border-slate-200 mb-5">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setPassword("");
              setShowPassword(false);
              setErrorMsg(null);
            }}
            className={`w-1/2 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
              mode === "login"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-500 hover:text-[#0d1b3e]"
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setPassword("");
              setShowPassword(false);
              setErrorMsg(null);
            }}
            className={`w-1/2 py-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
              mode === "register"
                ? "border-indigo-600 text-indigo-600"
                : "border-transparent text-slate-500 hover:text-[#0d1b3e]"
            }`}
          >
            Register
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="auth-username"
              className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5"
            >
              Username
            </label>
            <input
              id="auth-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={mode === "login" ? "Enter username" : "Choose a username"}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              required
            />
          </div>

          {mode === "register" && (
            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5"
              >
                Email (optional)
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-password"
              className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === "login" ? "Enter password" : "Create password"}
                className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-indigo-600 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-[#0d1b3e] hover:bg-[#1a2f5e] disabled:opacity-60 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>

        {googleEnabled && (
          <>
            <div className="flex items-center my-4">
              <div className="flex-1 border-t border-slate-200" />
              <span className="px-3 text-xs font-mono text-slate-400">OR</span>
              <div className="flex-1 border-t border-slate-200" />
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={handleGoogleSignIn}
              className="w-full py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[#0d1b3e] text-sm font-medium transition-colors cursor-pointer"
            >
              Continue with Google
            </button>
          </>
        )}
      </div>
    </div>
  );
}
