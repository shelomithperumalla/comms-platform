import { useState } from "react";
import type { FormEvent } from "react";
import axios from "axios";
import {
  BarChart3,
  Eye,
  EyeOff,
  Languages,
  Loader2,
  RadioTower,
  Send,
} from "lucide-react";
import { api } from "../api/client";

type Props = { onLogin: () => void };

const FEATURES = [
  { icon: Languages, text: "Reach people in their own language" },
  { icon: Send, text: "Send by SMS, email and WhatsApp" },
  { icon: BarChart3, text: "See what worked and how people responded" },
];

function LoginPage({ onLogin }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault(); // stop the page from reloading
    setError(null);
    setLoading(true);
    try {
      const res = await api.post("/auth/login/", { email, password });
      localStorage.setItem("access_token", res.data.access);
      localStorage.setItem("refresh_token", res.data.refresh);
      onLogin();
    } catch (err) {
      if (axios.isAxiosError(err) && err.response) {
        setError("Wrong email or password. Please try again.");
      } else {
        setError("Cannot reach the server. Check that the backend is running.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-[#f8f6f2]">
      {/* Left: branding panel (hidden on small screens) */}
      <aside className="hidden w-1/2 flex-col justify-between bg-[#1f5c4a] p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
            <RadioTower className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xl font-semibold leading-tight">Comms</p>
            <p className="text-xs tracking-[0.25em] text-white/70">PLATFORM</p>
          </div>
        </div>

        <div>
          <h2 className="text-4xl font-semibold leading-tight">
            Public awareness, in every language.
          </h2>
          <p className="mt-4 max-w-md text-white/80">
            Plan campaigns, create multilingual messages with AI, deliver them
            to the right people and learn from their feedback.
          </p>
          <ul className="mt-8 space-y-4">
            {FEATURES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-white/90">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10">
                  <Icon className="h-5 w-5" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-sm text-white/60">
          AI-Powered Multilingual Public Awareness Platform
        </p>
      </aside>

      {/* Right: sign-in form */}
      <main className="flex w-full items-center justify-center p-6 lg:w-1/2">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1f5c4a] text-white">
              <RadioTower className="h-5 w-5" />
            </div>
            <p className="text-lg font-semibold text-stone-900">Comms Platform</p>
          </div>

          <h1 className="text-3xl font-semibold text-stone-900">Welcome back</h1>
          <p className="mt-2 text-stone-500">Sign in to manage your campaigns.</p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-stone-700">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-stone-900 outline-none focus:border-[#1f5c4a] focus:ring-2 focus:ring-[#1f5c4a]/20"
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-stone-700">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 pr-11 text-stone-900 outline-none focus:border-[#1f5c4a] focus:ring-2 focus:ring-[#1f5c4a]/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-stone-500 hover:text-stone-800"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-lg border border-orange-200 bg-orange-50 px-3.5 py-2.5 text-sm text-orange-800">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1f5c4a] px-4 py-2.5 font-medium text-white transition hover:bg-[#194b3d] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

export default LoginPage;