"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";

function LoginInner() {
  const search = useSearchParams();
  const next = search.get("next") || "/obfuscator";
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [name, setName] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [resultKey, setResultKey] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    try {
      const k = localStorage.getItem("emorce_api_key");
      if (k && k.startsWith("emorce_") && sessionStorage.getItem("emorce_site_gate") === "1") {
        sessionStorage.setItem("emorce_session", "1");
        sessionStorage.removeItem("emorce_need_api");
        window.location.replace(next);
      }
    } catch {}
  }, [next]);

  async function signup() {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name || "user" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "failed");
      setResultKey(data.apiKey);
      localStorage.setItem("emorce_api_key", data.apiKey);
      localStorage.setItem("emorce_user", JSON.stringify({ id: data.id, name: data.name }));
      sessionStorage.setItem("emorce_session", "1");
      sessionStorage.removeItem("emorce_need_api");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function login() {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "failed");
      localStorage.setItem("emorce_api_key", apiKey);
      localStorage.setItem("emorce_user", JSON.stringify({ id: data.id, name: data.name }));
      sessionStorage.setItem("emorce_session", "1");
      sessionStorage.removeItem("emorce_need_api");
      window.location.replace(next);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#050008] text-[#e8c8cc]">
      <div className="h-40 bg-cover bg-center relative border-b border-[#1a0c10]" style={{ backgroundImage: "url(/banner.jpg)" }}>
        <div className="absolute inset-0 bg-gradient-to-t from-[#050008] via-[#050008]/70 to-transparent" />
        <div className="absolute bottom-4 left-6">
          <div className="text-[10px] tracking-[0.35em] text-[#c41e3a] font-mono">SECOND GATE</div>
          <div className="text-2xl font-bold text-white mt-1">API Key</div>
          <div className="text-sm text-[#9a8090]">your key = your scripts forever</div>
        </div>
      </div>

      <div className="max-w-md mx-auto p-6 space-y-6">
        <div className="flex gap-2 p-1 rounded-xl bg-[#080204] border border-[#1a0c10]">
          <button type="button" onClick={() => setMode("signup")} className={`flex-1 py-2.5 rounded-lg text-sm font-medium ${mode === "signup" ? "bg-gradient-to-r from-[#c41e3a] to-[#a01830] text-white" : "text-[#9a8090]"}`}>Sign up</button>
          <button type="button" onClick={() => setMode("login")} className={`flex-1 py-2.5 rounded-lg text-sm font-medium ${mode === "login" ? "bg-gradient-to-r from-[#c41e3a] to-[#a01830] text-white" : "text-[#9a8090]"}`}>Login</button>
        </div>

        {mode === "signup" ? (
          <div className="space-y-3 rounded-xl border border-[#1a0c10] bg-[#0a0406] p-5">
            <div className="text-[10px] text-[#6b4050] tracking-widest font-mono">DISPLAY NAME</div>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="name" className="w-full px-3 py-2 rounded-lg bg-black/80 border border-[#2a1518] text-sm font-mono" />
            <button type="button" disabled={loading} onClick={signup} className="w-full py-3 rounded-xl bg-gradient-to-r from-[#c41e3a] to-[#8b0000] text-white text-sm font-semibold disabled:opacity-40">
              {loading ? "…" : "Create API Key"}
            </button>
            {resultKey && (
              <div className="space-y-2 pt-2">
                <div className="text-[10px] text-[#c41e3a] font-mono tracking-widest">SAVE THIS KEY</div>
                <pre className="text-[11px] font-mono text-[#c4a0a8] break-all bg-black/60 p-3 rounded-lg border border-[#1a0c10]">{resultKey}</pre>
                <button type="button" onClick={() => navigator.clipboard.writeText(resultKey)} className="text-[10px] px-3 py-1.5 rounded border border-[#2a1518] text-[#6a9090] font-mono">copy key</button>
                <button type="button" onClick={() => window.location.replace(next)} className="w-full py-3 rounded-xl bg-[#c41e3a] text-white text-sm font-semibold">Continue → Tool</button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3 rounded-xl border border-[#1a0c10] bg-[#0a0406] p-5">
            <div className="text-[10px] text-[#6b4050] tracking-widest font-mono">API KEY</div>
            <input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="emorce_…" className="w-full px-3 py-2 rounded-lg bg-black/80 border border-[#2a1518] text-sm font-mono" />
            <button type="button" disabled={loading || !apiKey.trim()} onClick={login} className="w-full py-3 rounded-xl bg-gradient-to-r from-[#c41e3a] to-[#8b0000] text-white text-sm font-semibold disabled:opacity-40">
              {loading ? "…" : "Login"}
            </button>
          </div>
        )}
        {error && <div className="text-sm text-red-400 font-mono">{error}</div>}
        <a href="/" className="block text-center text-[11px] text-[#5a4048] font-mono">← home</a>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#050008]" />}>
      <LoginInner />
    </Suspense>
  );
}
