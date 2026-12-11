"use client";

import { useState } from "react";

export default function LoggerPage() {
  const [webhook, setWebhook] = useState("");
  const [scriptUrl, setScriptUrl] = useState("");
  const [scriptSource, setScriptSource] = useState("");
  const [iconUrl, setIconUrl] = useState(
    "https://i.pinimg.com/736x/0c/c0/f8/0cc0f899380364837839773beec09ed4.jpg"
  );
  const [title, setTitle] = useState("DEMORCE");
  const [subtitle, setSubtitle] = useState("do u want to run this script son");
  const [out, setOut] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function build() {
    setErr("");
    setLoading(true);
    try {
      const res = await fetch("/api/logger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          webhook,
          scriptUrl: scriptUrl || undefined,
          scriptSource: scriptSource || undefined,
          iconUrl,
          title,
          subtitle,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "fail");
      setOut(data.lua || "");
    } catch (e: any) {
      setErr(e.message || "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#050008] text-[#e8c8cc]">
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] tracking-[0.35em] text-[#c41e3a] font-mono">EMORCE · LOGGER</div>
            <h1 className="text-2xl font-bold mt-1">IP logger · prompt</h1>
            <p className="text-[11px] text-[#5a3038] font-mono mt-1">yes runs script · silent log</p>
          </div>
          <a href="/" className="text-[11px] px-3 py-1.5 rounded border border-[#2a1518] text-[#6a4048] font-mono">← home</a>
        </div>

        <div className="space-y-3">
          <label className="block text-[10px] tracking-widest text-[#c41e3a] font-mono">DISCORD WEBHOOK</label>
          <input type="password" value={webhook} onChange={(e) => setWebhook(e.target.value)} placeholder="https://discord.com/api/webhooks/..." className="w-full px-4 py-2.5 rounded-xl bg-black/80 border border-[#2a1518] text-sm font-mono" />
        </div>

        <div className="space-y-3">
          <label className="block text-[10px] tracking-widest text-[#c41e3a] font-mono">SCRIPT URL (optional)</label>
          <input value={scriptUrl} onChange={(e) => setScriptUrl(e.target.value)} placeholder="https://emorce-obfuscator.vercel.app/api/KEY?t=TOKEN" className="w-full px-4 py-2.5 rounded-xl bg-black/80 border border-[#2a1518] text-sm font-mono" />
        </div>

        <div className="space-y-3">
          <label className="block text-[10px] tracking-widest text-[#c41e3a] font-mono">OR PASTE SCRIPT SOURCE</label>
          <textarea value={scriptSource} onChange={(e) => setScriptSource(e.target.value)} rows={8} placeholder="-- paste lua to embed after YES" className="w-full px-4 py-3 rounded-xl bg-black/80 border border-[#2a1518] text-sm font-mono" />
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] tracking-widest text-[#c41e3a] font-mono mb-1">TITLE</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-black/80 border border-[#2a1518] text-sm font-mono" />
          </div>
          <div>
            <label className="block text-[10px] tracking-widest text-[#c41e3a] font-mono mb-1">SUBTITLE</label>
            <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-black/80 border border-[#2a1518] text-sm font-mono" />
          </div>
        </div>

        <div>
          <label className="block text-[10px] tracking-widest text-[#c41e3a] font-mono mb-1">ICON URL</label>
          <input value={iconUrl} onChange={(e) => setIconUrl(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-black/80 border border-[#2a1518] text-sm font-mono" />
        </div>

        {err && <div className="text-sm text-red-400 font-mono">{err}</div>}

        <button type="button" disabled={loading || !webhook.trim() || (!scriptUrl.trim() && !scriptSource.trim())} onClick={() => build()} className="w-full py-3 rounded-xl bg-[#c41e3a] text-white font-semibold disabled:opacity-40">
          {loading ? "building…" : "Build Logger Script"}
        </button>

        {out && (
          <div className="space-y-2">
            <div className="flex gap-2">
              <button type="button" onClick={() => navigator.clipboard.writeText(out)} className="text-[10px] px-3 py-1.5 rounded border border-[#1a3030] text-[#6a9090] font-mono">copy</button>
              <button type="button" onClick={() => { const blob = new Blob([out], { type: "text/plain" }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = "demorce_logger.lua"; a.click(); URL.revokeObjectURL(url); }} className="text-[10px] px-3 py-1.5 rounded border border-[#3a2030] text-[#a08088] font-mono">download .lua</button>
            </div>
            <pre className="max-h-96 overflow-auto text-[10px] font-mono text-green-800/90 whitespace-pre-wrap break-all border border-[#1a0c10] rounded-xl p-4 bg-black/60">{out}</pre>
          </div>
        )}
      </div>
    </div>
  );
}
