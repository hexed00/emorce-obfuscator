"use client";

import { useState } from "react";

/** Hidden at very bottom of homepage. No nav, no /owner gate UI. Scroll down to reach. */
export default function OwnerStealth() {
  const [ownerKey, setOwnerKey] = useState("");
  const [ownerOpen, setOwnerOpen] = useState(false);
  const [ownerErr, setOwnerErr] = useState("");
  const [ownerLoading, setOwnerLoading] = useState(false);
  const [ownerTab, setOwnerTab] = useState<"scripts" | "access" | "wipe">("scripts");
  const [ownerScripts, setOwnerScripts] = useState<any[]>([]);
  const [ownerAccess, setOwnerAccess] = useState<any[]>([]);
  const [ownerRecover, setOwnerRecover] = useState<any | null>(null);
  const [ownerBusy, setOwnerBusy] = useState<string | null>(null);
  const [counts, setCounts] = useState<{ scripts: number; access: number; memory: number } | null>(null);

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
      setCounts(data.counts || null);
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

  async function ownerWipeAccess() {
    setOwnerBusy("wipe");
    try {
      const res = await fetch("/api/owner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: ownerKey.trim().toLowerCase(), action: "wipe_access" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "fail");
      setOwnerAccess(data.access || []);
    } catch (e: any) {
      setOwnerErr(e.message || "wipe failed");
    } finally {
      setOwnerBusy(null);
    }
  }

  return (
    <>
      {/* tall spacer so only intentional scroll reaches owner zone */}
      <div className="min-h-[70vh] bg-[#020000]" aria-hidden />
      <section
        id="owner-vault"
        className={`border-t border-[#0a0a0a] px-4 py-16 transition-colors duration-500 ${
          ownerOpen ? "bg-[#030004] min-h-screen" : "bg-[#010000]"
        }`}
      >
        <div className={`mx-auto space-y-6 ${ownerOpen ? "max-w-6xl" : "max-w-5xl"}`}>
          {!ownerOpen ? (
            <div className="max-w-xs mx-auto space-y-3 opacity-25 hover:opacity-95 transition-opacity duration-700">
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
              {ownerErr && (
                <div className="text-center text-[10px] text-[#5a2028] font-mono">{ownerErr}</div>
              )}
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
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1a0c10] pb-4">
                <div>
                  <div className="text-[#c41e3a] font-bold text-lg tracking-wide">owner vault</div>
                  <div className="text-[11px] text-[#5a3038] font-mono mt-1">
                    {counts
                      ? `${counts.scripts} scripts · ${counts.access} events · ${counts.memory} in memory`
                      : `${ownerScripts.length} scripts · ${ownerAccess.length} events`}
                  </div>
                  <div className="text-[10px] text-[#3a282c] font-mono mt-0.5">
                    full delete · recover source · ip · passwords · groupId
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setOwnerTab("scripts")} className={`text-[10px] px-3 py-1.5 rounded border font-mono ${ownerTab === "scripts" ? "border-[#c41e3a]/50 text-[#c41e3a] bg-[#1a080c]" : "border-[#1a1014] text-[#5a4048]"}`}>scripts</button>
                  <button type="button" onClick={() => setOwnerTab("access")} className={`text-[10px] px-3 py-1.5 rounded border font-mono ${ownerTab === "access" ? "border-[#c41e3a]/50 text-[#c41e3a] bg-[#1a080c]" : "border-[#1a1014] text-[#5a4048]"}`}>access log</button>
                  <button type="button" onClick={() => ownerList()} className="text-[10px] px-3 py-1.5 rounded border border-[#1a1014] text-[#5a4048] font-mono hover:border-[#3a2028]">refresh</button>
                  <button type="button" onClick={() => { setOwnerOpen(false); setOwnerRecover(null); setOwnerKey(""); setOwnerErr(""); }} className="text-[10px] px-3 py-1.5 rounded border border-[#1a1014] text-[#5a4048] font-mono hover:border-[#3a2028]">lock</button>
                </div>
              </div>

              {ownerErr && <div className="text-xs text-red-400 font-mono px-1">{ownerErr}</div>}

              {ownerTab === "scripts" && (
                <div className="space-y-3">
                  {ownerScripts.length === 0 && <div className="text-xs text-[#4a3038] font-mono py-8 text-center">no scripts in vault</div>}
                  {ownerScripts.map((s: any) => (
                    <div key={s.id} className="rounded-xl border border-[#1a0c10] bg-[#080204]/90 p-4 space-y-2.5">
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-mono">
                        <span className="text-[#c41e3a] font-semibold">{s.id}</span>
                        {s.customPath && <span className="text-[#7a5058]">/{s.customPath}</span>}
                        <span className="text-[#5a4048]">{s.strength}</span>
                        <span className="text-[#5a4048]">{s.chars}c</span>
                        {s.groupId && <span className="text-[#00e5ff]/70">g:{s.groupId}</span>}
                        {s.useSiteStorage && <span className="text-green-700">site-storage</span>}
                      </div>
                      <div className="text-[11px] text-[#7a5058] font-mono grid grid-cols-1 sm:grid-cols-2 gap-1">
                        <span>password: <span className="text-[#c4a0a8]">{s.passwordPlain || "—"}</span></span>
                        <span>creator ip: <span className="text-[#a08088]">{s.creatorIp || "—"}</span></span>
                        <span>paste: <span className="text-[#908088]">{s.pasteId || "site only"}</span></span>
                        <span>api: <span className="text-[#908088]">{s.apiKeyId || "—"}</span></span>
                      </div>
                      <div className="text-[10px] text-[#4a3038] font-mono">{s.createdAt ? new Date(s.createdAt).toISOString() : ""}{s.updatedAt ? ` · upd ${new Date(s.updatedAt).toISOString()}` : ""}</div>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button type="button" disabled={ownerBusy === "r-" + s.id} onClick={() => ownerRecoverScript(s.id)} className="text-[10px] px-3 py-1.5 rounded border border-[#1a3030] text-[#6a9090] hover:border-[#00e5ff]/40 font-mono disabled:opacity-40">{ownerBusy === "r-" + s.id ? "…" : "recover"}</button>
                        <button type="button" disabled={ownerBusy === s.id} onClick={() => ownerDelete(s.id)} className="text-[10px] px-3 py-1.5 rounded border border-[#3a1010] text-[#8a4040] hover:border-red-700 font-mono disabled:opacity-40">{ownerBusy === s.id ? "…" : "remove"}</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {ownerTab === "access" && (
                <div className="space-y-3">
                  <div className="flex justify-end">
                    <button type="button" disabled={ownerBusy === "wipe"} onClick={() => ownerWipeAccess()} className="text-[10px] px-3 py-1.5 rounded border border-[#3a1010] text-[#8a4040] hover:border-red-700 font-mono disabled:opacity-40">{ownerBusy === "wipe" ? "…" : "wipe log"}</button>
                  </div>
                  {ownerAccess.length === 0 && <div className="text-xs text-[#4a3038] font-mono py-8 text-center">no events</div>}
                  {ownerAccess.map((a: any) => (
                    <div key={a.id + String(a.at)} className="rounded-xl border border-[#1a0c10] bg-[#080204]/90 p-3 text-[11px] font-mono space-y-1">
                      <div>
                        <span className={String(a.kind).includes("fail") ? "text-red-500" : "text-green-700"}>{a.kind}</span>
                        {" · "}<span className="text-[#c4a0a8]">{a.key}</span>{" · "}{a.at ? new Date(a.at).toISOString() : ""}
                      </div>
                      <div className="text-[#6a5058]">ip {a.ip}{a.passwordAttempt ? ` · try ${a.passwordAttempt}` : ""}{a.extra ? ` · ${a.extra}` : ""}</div>
                      <div className="text-[#3a282c] truncate">{a.ua}</div>
                    </div>
                  ))}
                </div>
              )}

              {ownerRecover && (
                <div className="rounded-xl border border-[#1a3030] bg-[#040a0a] p-5 space-y-4 sticky bottom-4">
                  <div className="flex items-center justify-between">
                    <div className="text-[11px] tracking-widest text-[#00e5ff]/80 font-mono">RECOVERED · {ownerRecover.id}</div>
                    <button type="button" onClick={() => setOwnerRecover(null)} className="text-[#5a5058] text-sm hover:text-[#a0a0a8]">×</button>
                  </div>
                  {ownerRecover.passwordPlain && (
                    <div className="text-[12px] font-mono text-[#9a8088]">password: <span className="text-[#c4a0a8]">{ownerRecover.passwordPlain}</span></div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => ownerRecover.source && navigator.clipboard.writeText(ownerRecover.source)} className="text-[10px] px-3 py-1.5 rounded border border-[#1a3030] text-[#6a9090] font-mono">copy source</button>
                    <button type="button" onClick={() => ownerRecover.loader && navigator.clipboard.writeText(ownerRecover.loader)} className="text-[10px] px-3 py-1.5 rounded border border-[#1a3030] text-[#6a9090] font-mono">copy loader</button>
                    <button type="button" onClick={() => { if (!ownerRecover.source) return; const blob = new Blob([ownerRecover.source], { type: "text/plain" }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `emorce_recover_${ownerRecover.id}.lua`; a.click(); URL.revokeObjectURL(url); }} className="text-[10px] px-3 py-1.5 rounded border border-[#3a2030] text-[#a08088] font-mono">download source</button>
                  </div>
                  <pre className="max-h-80 overflow-auto text-[10px] font-mono text-green-800/90 whitespace-pre-wrap break-all">{(ownerRecover.source || ownerRecover.loader || "(no body in memory)").slice(0, 20000)}</pre>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
