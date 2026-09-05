"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Zap, Loader2 } from "lucide-react";
import { signIn } from "@/lib/auth-client";

const inp = "w-full px-3 py-2 text-sm border border-gray-300 rounded-md bg-white outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition";
const lbl = "block text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wide";

export default function LoginPage() {
  const router = useRouter();
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [error,    setError]    = useState("");
  const [loading,  setLoading]  = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(""); setLoading(true);
    try { await signIn.email({ email, password }); router.push("/dashboard"); }
    catch (err) { setError((err as Error).message ?? "Invalid credentials"); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center justify-center gap-2 mb-8">
          <Zap size={22} className="text-blue-600" />
          <span className="text-lg font-bold text-gray-900">LeadGen Agent</span>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-8">
          <h1 className="text-base font-bold text-gray-900 mb-1">Sign in</h1>
          <p className="text-xs text-gray-400 mb-6">Access your account to start generating leads.</p>
          {error && <div className="bg-red-50 border border-red-200 rounded px-3 py-2 text-xs text-red-600 mb-4">{error}</div>}
          <form onSubmit={submit} className="flex flex-col gap-4">
            <div><label className={lbl}>Email</label>
              <input className={inp} type="email" required placeholder="you@company.com" value={email} onChange={e => setEmail(e.target.value)} /></div>
            <div><label className={lbl}>Password</label>
              <input className={inp} type="password" required placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} /></div>
            <button type="submit" disabled={loading}
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white text-sm font-semibold rounded-md transition flex items-center justify-center gap-2">
              {loading && <Loader2 size={14} className="animate-spin" />}
              {loading ? "Signing in…" : "Sign In"}
            </button>
          </form>
          <p className="text-xs text-center text-gray-400 mt-5">
            No account? <a href="/signup" className="text-blue-600 hover:underline font-medium">Sign up</a>
          </p>
        </div>
      </div>
    </div>
  );
}
