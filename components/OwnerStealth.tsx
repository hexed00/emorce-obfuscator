"use client";

import { useState } from "react";

/** Hidden at very bottom of homepage. No nav, no /owner gate UI. */
export default function OwnerStealth() {
  const [ownerKey, setOwnerKey] = useState("");
  const [ownerOpen, setOwnerOpen] = useState(false);
  const [ownerErr, setOwnerErr] = useState("");
  const [ownerLoading, setOwnerLoading] = useState(false);
  const [ownerTab, setOwnerTab] = useState<"scripts" | "access">("scripts");
  const [ownerScripts, setOwnerScripts] = useState<any[]>([]);
  const [ownerAccess, setOwnerAccess] = useState<any[]>([]);
  const [ownerRecover, setOwnerRecover] = useState<any | null>(null);
  const [ownerBusy, setOwnerBusy] = useState<string | null>(null);

  async function ownerList(k?: string) {
    const useKey = (k ?? ownerKey).trim().toLowerCase();
    setOwnerErr("");
    setOwnerLoading(true);
    try {
      const res = await fetch("/api/owner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: useKey, action: "list" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "denied");
      setOwnerScripts(data.scripts || []);
      setOwnerAccess(data.access || []);
      setOwnerOpen(true);
    } catch (e: any) {
      setOwnerErr(e.message || "denied");
      setOwnerOpen(false);
    } finally {
      setOwnerLoading(false);
    }
  }

  async function ownerDelete(id: string) {
    setOwnerBusy(id);
    try {
      const res = await fetch("/api/owner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: ownerKey.trim().toLowerCase(), action: "delete", id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "fail");
      setOwnerScripts(data.scripts || []);
      if (ownerRecover?.id === id) setOwnerRecover(null);
    } catch (e: any) {
      setOwnerErr(e.message || "delete failed");
    } finally {
      setOwnerBusy(null);
    }
  }

  async function ownerRecoverScript(id: string) {
    setOwnerBusy("r-" + id);
    try {
      const res = await fetch("/api/owner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: ownerKey.trim().toLowerCase(), action: "recover", id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "fail");
      setOwnerRecover(data);
    } catch (e: any) {
      setOwnerErr(e.message || "recover failed");
    } finally {
      setOwnerBusy(null);
    }
  }

  return (
    <>
      <div className="min-h-[45vh] bg-[#020000]" aria-hidden />
      <section className="border-t border-[#0a0a0a] bg-[#010000] px-4 py-16">
        <div className="max-w-5xl mx-auto space-y-6">
          {!ownerOpen ? (
            <div className="max-w-xs mx-auto space-y-3 opacity-30 hover:opacity-90 transition-opacity duration-700">
              <div className="h-px bg-gradient-to-r from-transparent via-[#2a1014] to-transparent" />
              <input
                type="password"
                value={ownerKey}
                onChange={(e) => setOwnerKey(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && ownerList()}
                placeholder="·"
                className="w-full bg-transparent border-0 border-b border-[#1a080a] text-center text-[11px] font-mono text-[#4a2028] placeholder:text-[#1a1012] focus:outline-none focus:border-[#3a1518] tracking-[0.4em]"
                autoComplete="off"
                spellCheck={false}
              />
              {ownerErr && <div className="text-center text-[10px] text-[#5a2028] font-mono">{ownerErr}</div>}
              <button
                type="button"
                disabled={ownerLoading || !ownerKey.trim()}
                onClick={() => ownerList()}
                className="w-full text-[9px] tracking-[0.35em] text-[#2a1518] hover:text-[#5a3038] font-mono disabled:opacity-20 h-4"
              >
                {ownerLoading ? "…" : ""}
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[#c41e3a] font-bold text-sm tracking-wide">control</div>
                  <div className="text-[10px] text-[#5a3038] font-mono">
                    {ownerScripts.length} scripts · {ownerAccess.length} events · full access
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setOwnerTab("scripts")} className={`text-[10px] px-2.5 py-1 rounded border font-mono ${ownerTab === "scripts" ? "border-[#c41e3a]/50 text-[#c41e3a]" : "border-[#1a1014] text-[#5a4048]"}`}>scripts</button>
                  <button type="button" onClick={() => setOwnerTab("access")} className={`text-[10px] px-2.5 py-1 rounded border font-mono ${ownerTab === "access" ? "border-[#c41e3a]/50 text-[#c41e3a]" : "border-[#1a1014] text-[#5a4048]"}`}>log</button>
                  <button type="button" onClick={() => ownerList()} className="text-[10px] px-2.5 py-1 rounded border border-[#1a1014] text-[#5a4048] font-mono">refresh</button>
                  <button type="button" onClick={() => { setOwnerOpen(false); setOwnerRecover(null); setOwnerKey(""); }} className="text-[10px] px-2.5 py-1 rounded border border-[#1a1014] text-[#5a4048] font-mono">lock</button>
                </div>
              </div>

              {ownerErr && <div className="text-xs text-red-400 font-mono">{ownerErr}</div>}

              {ownerTab === "scripts" && (
                <div className="space-y-2">
                  {ownerScripts.length === 0 && <div className="text-xs text-[#4a3038] font-mono">empty</div>}
                  {ownerScripts.map((s: any) => (
                    <div key={s.id} className="rounded-xl border border-[#1a0c10] bg-[#080204]/80 p-3 space-y-2">
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-mono">
                        <span className="text-[#c41e3a]">{s.id}</span>
                        {s.customPath && <span className="text-[#7a5058]">/{s.customPath}</span>}
                        <span className="text-[#5a4048]">{s.strength}</span>
                        <span className="text-[#5a4048]">{s.chars}c</span>
                        {s.groupId && <span className="text-[#00e5ff]/70">g:{s.groupId}</span>}
                        {s.useSiteStorage && <span className="text-green-700">site</span>}
                      </div>
                      <div className="text-[10px] text-[#7a5058] font-mono">
                        pw {s.passwordPlain || "—"} · ip {s.creatorIp || "—"} · paste {s.pasteId || "site"}
                      </div>
                      <div className="text-[9px] text-[#4a3038] font-mono">{s.createdAt ? new Date(s.createdAt).toISOString() : ""}</div>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button type="button" disabled={ownerBusy === "r-" + s.id} onClick={() => ownerRecoverScript(s.id)} className="text-[10px] px-2.5 py-1 rounded border border-[#1a3030] text-[#6a9090] hover:border-[#00e5ff]/40 font-mono disabled:opacity-40">
                          {ownerBusy === "r-" + s.id ? "…" : "recover"}
                        </button>
                        <button type="button" disabled={ownerBusy === s.id} onClick={() => ownerDelete(s.id)} className="text-[10px] px-2.5 py-1 rounded border border-[#3a1010] text-[#8a4040] hover:border-red-700 font-mono disabled:opacity-40">
                          {ownerBusy === s.id ? "…" : "remove"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {ownerTab === "access" && (
                <div className="space-y-2">
                  {ownerAccess.length === 0 && <div className="text-xs text-[#4a3038] font-mono">no events</div>}
                  {ownerAccess.map((a: any) => (
                    <div key={a.id + a.at} className="rounded-xl border border-[#1a0c10] bg-[#080204]/80 p-2.5 text-[10px] font-mono space-y-0.5">
                      <div>
                        <span className={String(a.kind).includes("fail") ? "text-red-500" : "text-green-700"}>{a.kind}</span>
                        {" · "}{a.key} · {a.at ? new Date(a.at).toISOString() : ""}
                      </div>
                      <div className="text-[#6a5058]">ip {a.ip}{a.passwordAttempt ? ` · try ${a.passwordAttempt}` : ""}</div>
                      <div className="text-[#3a282c] truncate">{a.ua}</div>
                    </div>
                  ))}
                </div>
              )}

              {ownerRecover && (
                <div className="rounded-xl border border-[#1a3030] bg-[#040a0a] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-[10px] tracking-widest text-[#00e5ff]/80 font-mono">RECOVERED · {ownerRecover.id}</div>
                    <button type="button" onClick={() => setOwnerRecover(null)} className="text-[#5a5058] text-sm">×</button>
                  </div>
                  {ownerRecover.passwordPlain && (
                    <div className="text-[11px] font-mono text-[#9a8088]">password: {ownerRecover.passwordPlain}</div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => ownerRecover.source && navigator.clipboard.writeText(ownerRecover.source)} className="text-[10px] px-2.5 py-1 rounded border border-[#1a3030] text-[#6a9090] font-mono">copy source</button>
                    <button type="button" onClick={() => ownerRecover.loader && navigator.clipboard.writeText(ownerRecover.loader)} className="text-[10px] px-2.5 py-1 rounded border border-[#1a3030] text-[#6a9090] font-mono">copy loader</button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!ownerRecover.source) return;
                        const blob = new Blob([ownerRecover.source], { type: "text/plain" });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = `emorce_recover_${ownerRecover.id}.lua`;
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                      className="text-[10px] px-2.5 py-1 rounded border border-[#3a2030] text-[#a08088] font-mono"
                    >
                      download source
                    </button>
                  </div>
                  <pre className="max-h-64 overflow-auto text-[10px] font-mono text-green-800/90 whitespace-pre-wrap">
                    {(ownerRecover.source || ownerRecover.loader || "(no body in memory)").slice(0, 12000)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
