"use client";

import { useState } from "react";

type ScriptRow = {
  id: string;
  customPath: string | null;
  strength: string;
  chars: number;
  passwordPlain?: string;
  passwordHash: string;
  createdAt: number;
  pasteId: string | null;
  creatorIp?: string;
  groupId?: string;
  useSiteStorage?: boolean;
};

type AccessRow = {
  id: string;
  at: number;
  kind: string;
  key: string;
  ip: string;
  ua: string;
  passwordAttempt?: string;
  strength?: string;
};

export default function OwnerVaultPage() {
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [scripts, setScripts] = useState<ScriptRow[]>([]);
  const [access, setAccess] = useState<AccessRow[]>([]);
  const [unlocked, setUnlocked] = useState(false);
  const [tab, setTab] = useState<"scripts" | "access">("scripts");

  async function unlock() {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/owner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "denied");
      setScripts(data.scripts || []);
      setAccess(data.access || []);
      setUnlocked(true);
    } catch (e: any) {
      setError(e.message || "denied");
    } finally {
      setLoading(false);
    }
  }

  if (!unlocked) {
    return (
      <div className="min-h-screen bg-[#050508] text-[#e8e8f0] flex items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-4">
          <div className="text-center">
            <div className="text-[#c41e3a] font-bold text-lg">EmorceHub · Owner Vault</div>
            <div className="text-[10px] text-[#6b6b80] tracking-widest font-mono mt-1">// OWNER KEY REQUIRED</div>
          </div>
          <div className="rounded-xl border border-[#1a1a24] bg-[#0c0c12] p-5 space-y-3">
            <input
              type="password"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && unlock()}
              placeholder="owner key..."
              className="w-full px-3 py-2.5 rounded-lg bg-[#050508] border border-[#1a1a24] text-sm font-mono focus:outline-none focus:border-[#c41e3a]/50"
            />
            {error && <div className="text-sm text-red-400">{error}</div>}
            <button
              type="button"
              disabled={loading || !key}
              onClick={unlock}
              className="w-full py-2.5 rounded-lg bg-[#c41e3a] text-white text-sm font-medium disabled:opacity-50"
            >
              {loading ? "..." : "Open Vault"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050508] text-[#e8e8f0] p-6">
      <div className="max-w-5xl mx-auto space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[#c41e3a] font-bold">Owner Vault</div>
            <div className="text-[11px] text-[#6b6b80] font-mono">
              {scripts.length} scripts · {access.length} access events
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setTab("scripts")} className={`text-xs px-3 py-1.5 rounded-lg border ${tab === "scripts" ? "border-[#c41e3a] text-[#c41e3a]" : "border-[#1a1a24] text-[#9a9ab0]"}`}>scripts</button>
            <button type="button" onClick={() => setTab("access")} className={`text-xs px-3 py-1.5 rounded-lg border ${tab === "access" ? "border-[#c41e3a] text-[#c41e3a]" : "border-[#1a1a24] text-[#9a9ab0]"}`}>access log</button>
            <button type="button" onClick={unlock} className="text-xs px-3 py-1.5 rounded-lg border border-[#1a1a24] text-[#9a9ab0]">refresh</button>
          </div>
        </div>

        {tab === "scripts" && (
          <div className="space-y-2">
            {scripts.length === 0 && <div className="text-sm text-[#6b6b80]">no scripts in memory yet</div>}
            {scripts.map((s) => (
              <div key={s.id} className="rounded-xl border border-[#1a1a24] bg-[#0c0c12] p-4 text-sm space-y-1">
                <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs">
                  <span className="text-[#c41e3a]">{s.id}</span>
                  {s.customPath && <span className="text-[#9a9ab0]">path:{s.customPath}</span>}
                  <span className="text-[#6b6b80]">{s.strength}</span>
                  <span className="text-[#6b6b80]">{s.chars}c</span>
                  {s.groupId && <span className="text-[#00e5ff]">group:{s.groupId}</span>}
                  {s.useSiteStorage && <span className="text-green-400">site-storage</span>}
                </div>
                <div className="text-xs text-[#9a9ab0] font-mono">
                  pw: {s.passwordPlain || "(hash only)"} · hash {s.passwordHash?.slice(0, 16)}…
                </div>
                <div className="text-xs text-[#6b6b80] font-mono">
                  ip: {s.creatorIp || "—"} · paste: {s.pasteId || "site"} · {new Date(s.createdAt).toISOString()}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "access" && (
          <div className="space-y-2">
            {access.length === 0 && <div className="text-sm text-[#6b6b80]">no access events yet</div>}
            {access.map((a) => (
              <div key={a.id + a.at} className="rounded-xl border border-[#1a1a24] bg-[#0c0c12] p-3 text-xs font-mono space-y-0.5">
                <div>
                  <span className={a.kind.includes("fail") ? "text-red-400" : "text-green-400"}>{a.kind}</span> · key {a.key} · {new Date(a.at).toISOString()}
                </div>
                <div className="text-[#9a9ab0]">ip {a.ip}{a.passwordAttempt ? ` · pw attempt: ${a.passwordAttempt}` : ""}</div>
                <div className="text-[#4a4a5a] truncate">{a.ua}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
