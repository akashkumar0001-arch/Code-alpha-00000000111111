import React, { useState } from "react";
import { Sparkles, Lock, User, ShieldCheck, ArrowRight } from "lucide-react";
import { User as UserType } from "../types";

interface AuthPageProps {
  onAuthSuccess: (user: UserType, token: string) => void;
}

export default function AuthPage({ onAuthSuccess }: AuthPageProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const endpoint = isLogin ? "/api/auth/login" : "/api/auth/register";
    const payload = isLogin
      ? { username, password }
      : { username, password, displayName, bio };

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Something went wrong. Please try again.");
      }

      onAuthSuccess(data.user, data.token);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Demo account quick login helper
  const handleQuickLogin = async (demoUsername: string) => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: demoUsername, password: "password123" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      onAuthSuccess(data.user, data.token);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#050507] text-white relative overflow-hidden px-4">
      {/* Background Neon Gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-violet-600/10 blur-[120px] animate-pulse"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-cyan-500/10 blur-[120px] animate-pulse"></div>

      <div className="w-full max-w-lg">
        {/* Logo and Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-gradient-to-tr from-violet-600 to-cyan-400 mb-4 shadow-lg shadow-violet-500/25">
            <Sparkles className="w-8 h-8 text-white animate-spin-slow" />
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-violet-400 via-blue-400 to-cyan-400 bg-clip-text text-transparent font-display">
            CODE-ALPHA
          </h1>
          <p className="text-zinc-400 mt-2 text-sm max-w-xs mx-auto">
            The premium social platform for web architects, creators, and visual builders.
          </p>
        </div>

        {/* Auth Box */}
        <div className="bg-white/[0.02] border border-white/10 rounded-3xl p-8 backdrop-blur-md shadow-2xl relative glow-purple glass">
          <div className="flex justify-between items-center mb-6 border-b border-white/10 pb-4">
            <button
              onClick={() => {
                setIsLogin(true);
                setError("");
              }}
              className={`text-lg font-bold font-display transition-all pb-2 relative ${
                isLogin ? "text-white" : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              Log In
              {isLogin && (
                <div className="absolute bottom-[-1px] left-0 right-0 h-[2px] bg-gradient-to-r from-violet-500 to-cyan-400"></div>
              )}
            </button>
            <button
              onClick={() => {
                setIsLogin(false);
                setError("");
              }}
              className={`text-lg font-bold font-display transition-all pb-2 relative ${
                !isLogin ? "text-white" : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              Sign Up
              {!isLogin && (
                <div className="absolute bottom-[-1px] left-0 right-0 h-[2px] bg-gradient-to-r from-violet-500 to-cyan-400"></div>
              )}
            </button>
          </div>

          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                    Display Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-4 top-3.5 w-4 h-4 text-zinc-500" />
                    <input
                      type="text"
                      placeholder="e.g. John Doe"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 focus:border-violet-500 rounded-xl py-3 pl-11 pr-4 text-sm text-white placeholder-zinc-500 outline-none transition-all"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                    Bio
                  </label>
                  <input
                    type="text"
                    placeholder="Tell us about yourself..."
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 focus:border-violet-500 rounded-xl py-3 px-4 text-sm text-white placeholder-zinc-500 outline-none transition-all"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Username
              </label>
              <div className="relative">
                <User className="absolute left-4 top-3.5 w-4 h-4 text-zinc-500" />
                <input
                  type="text"
                  placeholder="elena_dev"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 focus:border-violet-500 rounded-xl py-3 pl-11 pr-4 text-sm text-white placeholder-zinc-500 outline-none transition-all"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-3.5 w-4 h-4 text-zinc-500" />
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 focus:border-violet-500 rounded-xl py-3 pl-11 pr-4 text-sm text-white placeholder-zinc-500 outline-none transition-all"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 hover:opacity-90 active:scale-[0.98] rounded-xl text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-violet-600/20 mt-6 cursor-pointer"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  {isLogin ? "Access Platform" : "Create Account"}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Accounts Toggle */}
          <div className="mt-8 border-t border-white/10 pt-6">
            <p className="text-center text-xs text-zinc-500 font-medium mb-3">
              🚀 Explore Instantly with a Demo Account (Pass: <code className="text-zinc-400 bg-white/5 px-1 py-0.5 rounded">password123</code>):
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleQuickLogin("elena_dev")}
                className="py-2 px-3 bg-white/5 border border-white/10 hover:border-violet-500/50 hover:bg-white/10 rounded-lg text-xs font-medium text-violet-400 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Elena (Tech Lead)
              </button>
              <button
                onClick={() => handleQuickLogin("marcus_design")}
                className="py-2 px-3 bg-white/5 border border-white/10 hover:border-cyan-500/50 hover:bg-white/10 rounded-lg text-xs font-medium text-cyan-400 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Marcus (UI Architect)
              </button>
            </div>
          </div>
        </div>

        <div className="text-center mt-6">
          <p className="text-xs text-zinc-600">
            Secure sandbox environment. Hashed credentials via bcrypt + stateless JWT tokens.
          </p>
        </div>
      </div>
    </div>
  );
}
