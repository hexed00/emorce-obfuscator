"use client";

import { useEffect, useRef, useState } from "react";

const MODES = [
  { id: "irvm", label: "IRVM", desc: "bytecode dual-stream · strongest" },
  { id: "hexedvm", label: "HEXED VM", desc: "LCG + S-box + integrity" },
  { id: "matcha", label: "Matcha", desc: "chunk shuffle · string table" },
  { id: "xenon", label: "Xenon", desc: "rolling XOR · hex pack" },
  { id: "poly", label: "Poly", desc: "hybrid XOR + double b64" },
  { id: "goo", label: "Goo", desc: "multi-layer b64 · junk locals" },
  { id: "volt", label: "Volt", desc: "anti-tamper environment shell" },
  { id: "honey", label: "Honey", desc: "anti-AI / anti-hook probes" },
  { id: "hardened", label: "Hardened", desc: "encoded + decoy layers" },
  { id: "encoded", label: "Encoded", desc: "fast base64 loader" },
  { id: "light", label: "Light", desc: "minimal wrap" },
] as const;

export default function ObfuscatorPage() {
  useEffect(() => {
    try {
      if (sessionStorage.getItem("emorce_site_gate") !== "1") {
        window.location.replace("/");
        return;
      }
      const k = localStorage.getItem("emorce_api_key");
      if (!k || !k.startsWith("emorce_")) {
        window.location.replace("/login?next=/obfuscator");
        return;
      }
      sessionStorage.setItem("emorce_session", "1");
    } catch {}
  }, []);

  const [source, setSource] = useState("");
  const [password, setPassword] = useState("");
  const [customPath, setCustomPath] = useState("");
  const [strength, setStrength] = useState<string>("irvm");
  const [useSiteStorage, setUseSiteStorage] = useState(true);
  const [groupId, setGroupId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [result, setResult] = useState<{
    loadstring: string;
    offlineLoadstring: string;
    apiUrl: string;
    key: string;
    strength: string;
    chars: number;
    cloud?: boolean;
  } | null>(null);

  function onFile(file: File | null) {
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => setSource(String(reader.result || ""));
    reader.onerror = () => setError("failed to read file");
    reader.readAsText(file);
  }

  async function protect() {
    setError("");
    setResult(null);
    setLoading(true);
    try {
      const apiKey =
        typeof localStorage !== "undefined" ? localStorage.getItem("emorce_api_key") || "" : "";
      if (!apiKey) {
        window.location.replace("/login?next=/obfuscator");
        return;
      }
      const res = await fetch("/api/scripts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-emorce-key": apiKey,
        },
        body: JSON.stringify({
          source,
          password,
          customPath: customPath || undefined,
          strength,
          apiKey,
          useSiteStorage,
          groupId: groupId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "failed");
      setResult({
        loadstring: data.loadstring,
        offlineLoadstring: data.offlineLoadstring,
        apiUrl: data.apiUrl,
        key: data.key,
        strength: data.strength,
        chars: data.chars,
        cloud: data.cloud,
      });
      try {
        const listKey = "emorce_scripts_" + apiKey.slice(0, 24);
        const prev = JSON.parse(localStorage.getItem(listKey) || "[]");
        const entry = {
          id: data.id || data.key,
          key: data.key,
          strength: data.strength,
          chars: data.chars,
          createdAt: Date.now(),
          customPath: data.customPath || null,
        };
        const next = [entry, ...prev.filter((s: any) => s.key !== entry.key)].slice(0, 200);
        localStorage.setItem(listKey, JSON.stringify(next));
      } catch {}
    } catch (e: any) {
      setError(e.message || "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#050008] text-[#e8c8cc]">
      <div className="max-w-4xl mx-auto px-4 py-10 space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] tracking-[0.35em] text-[#c41e3a] font-mono">EMORCE · TOOL</div>
            <h1 className="text-2xl font-bold mt-1">obfuscator</h1>
            <p className="text-[11px] text-[#5a3038] font-mono mt-1">cloud-saved · api-key bound · never lost</p>
          </div>
          <a href="/" className="text-[11px] px-3 py-1.5 rounded border border-[#2a1518] text-[#6a4048] font-mono">
            ← home
          </a>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[10px] tracking-widest text-[#c41e3a] font-mono">SOURCE</div>
            <div className="flex items-center gap-2">
              {fileName ? (
                <span className="text-[10px] text-[#6a5058] font-mono truncate max-w-[160px]">{fileName}</span>
              ) : null}
              <input
                ref={fileRef}
                type="file"
                accept=".lua,.txt,.luau,text/plain"
                className="hidden"
                onChange={(e) => onFile(e.target.files?.[0] || null)}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="text-[10px] px-3 py-1.5 rounded-lg border border-[#3a1518] text-[#c41e3a] font-mono hover:border-[#c41e3a]/60 bg-black/40"
              >
                + add file
              </button>
              {source ? (
                <button
                  type="button"
                  onClick={() => {
                    setSource("");
                    setFileName("");
                    if (fileRef.current) fileRef.current.value = "";
                  }}
                  className="text-[10px] px-2 py-1.5 rounded-lg border border-[#2a1518] text-[#6a4048] font-mono"
                >
                  clear
                </button>
              ) : null}
            </div>
          </div>
          <textarea
            value={source}
            onChange={(e) => setSource(e.target.value)}
            rows={12}
            placeholder="-- paste lua here or use + add file"
            className="w-full px-4 py-3 rounded-xl bg-black/80 border border-[#2a1518] text-sm font-mono text-[#e8c8cc] focus:outline-none focus:border-[#c41e3a]/50"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <div className="text-[10px] tracking-widest text-[#c41e3a] font-mono mb-2">PASSWORD</div>
            <input
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="5–20 chars"
              className="w-full px-4 py-2.5 rounded-xl bg-black/80 border border-[#2a1518] text-sm font-mono"
            />
          </div>
          <div>
            <div className="text-[10px] tracking-widest text-[#c41e3a] font-mono mb-2">CUSTOM PATH</div>
            <input
              type="text"
              value={customPath}
              onChange={(e) => setCustomPath(e.target.value)}
              placeholder="optional"
              className="w-full px-4 py-2.5 rounded-xl bg-black/80 border border-[#2a1518] text-sm font-mono"
            />
          </div>
        </div>

        <div>
          <div className="text-[10px] tracking-widest text-[#c41e3a] font-mono mb-3">STRENGTH</div>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-2">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setStrength(m.id)}
                className={`text-left px-3 py-2.5 rounded-xl border ${
                  strength === m.id ? "border-[#c41e3a]/60 bg-[#1a080c]" : "border-[#1a1014] bg-black/40"
                }`}
              >
                <div className={`text-sm font-medium ${strength === m.id ? "text-[#ff6b81]" : "text-[#e0e0ec]"}`}>{m.label}</div>
                <div className="text-[10px] text-[#6a5058] mt-0.5">{m.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-4 items-center text-[11px] font-mono text-[#7a5058]">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={useSiteStorage} onChange={(e) => setUseSiteStorage(e.target.checked)} />
            site storage + cloud
          </label>
          <input
            value={groupId}
            onChange={(e) => setGroupId(e.target.value)}
            placeholder="roblox group id"
            className="px-3 py-1.5 rounded-lg bg-black/80 border border-[#2a1518] text-xs"
          />
        </div>

        {error && <div className="text-sm text-red-400 font-mono">{error}</div>}

        <button
          type="button"
          disabled={loading || !source.trim() || !password.trim()}
          onClick={() => protect()}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-[#8b0000] via-[#c41e3a] to-[#5a0008] text-white font-semibold disabled:opacity-40"
        >
          {loading ? "protecting…" : "Protect Script"}
        </button>

        {result && (
          <div className="rounded-xl border border-[#1a3030] bg-[#040a0a] p-5 space-y-3">
            <div className="text-[11px] font-mono text-[#00e5ff]/80">
              {result.strength} · {result.chars}c · key {result.key}
              {result.cloud ? " · cloud" : ""}
            </div>
            <div className="text-[10px] text-[#6a5058] font-mono">loadstring</div>
            <pre className="text-[11px] font-mono text-[#c4a0a8] break-all whitespace-pre-wrap">{result.loadstring}</pre>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => navigator.clipboard.writeText(result.loadstring)} className="text-[10px] px-3 py-1.5 rounded border border-[#1a3030] text-[#6a9090] font-mono">
                copy loadstring
              </button>
              {result.offlineLoadstring ? (
                <button type="button" onClick={() => navigator.clipboard.writeText(result.offlineLoadstring)} className="text-[10px] px-3 py-1.5 rounded border border-[#1a3030] text-[#6a9090] font-mono">
                  copy offline
                </button>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
