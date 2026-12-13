"use client";

import { useState } from "react";

export default function OwnerPage() {
  const [key, setKey] = useState("");
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"scripts" | "access" | "banned" | "stats">("scripts");
  const [scripts, setScripts] = useState<any[]>([]);
  const [access, setAccess] = useState<any[]>([]);
  const [banned, setBanned] = useState<{ ips: string[]; keys: string[] }>({ ips: [], keys: [] });
  const [stats, setStats] = useState<any | null>(null);
  const [recover, setRecover] = useState<any | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [counts, setCounts] = useState<{ scripts: number; access: number; memory: number } | null>(null);
  const [search, setSearch] = useState("");
  const [banIpInput, setBanIpInput] = useState("");
  const [cloudIndex, setCloudIndex] = useState<string | null>(null);

  async function api(action: string, extra: Record<string, any> = {}) {
    const res = await fetch("/api/owner", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: key.trim().toLowerCase(), action, ...extra }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "fail");
    return data;
  }

  async function doList(k?: string) {
    const useKey = (k ?? key).trim().toLowerCase();
    setErr("");
    setLoading(true);
    try {
      const res = await fetch("/api/owner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: useKey, action: "list", q: search }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "denied");
      setScripts(data.scripts || []);
      setAccess(data.access || []);
      setBanned(data.banned || { ips: [], keys: [] });
      setCounts(data.counts || null);
      if (data.cloudIndex) setCloudIndex(data.cloudIndex);
      setOpen(true);
      try {
        sessionStorage.setItem("emorce_owner", "1");
      } catch {}
    } catch (e: any) {
      setErr(e.message || "denied");
      setOpen(false);
    } finally {
      setLoading(false);
    }
  }

  async function doDelete(id: string) {
    setBusy(id);
    try {
      const data = await api("delete", { id });
      setScripts(data.scripts || []);
      if (recover?.id === id) setRecover(null);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(null);
    }
  }

  async function doToggle(id: string, disable: boolean) {
    setBusy((disable ? "d-" : "e-") + id);
    try {
      const data = await api(disable ? "disable" : "enable", { id });
      setScripts(data.scripts || []);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(null);
    }
  }

  async function doRecover(id: string) {
    setBusy("r-" + id);
    try {
      const data = await api("recover", { id });
      setRecover(data);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(null);
    }
  }

  async function doWipe() {
    setBusy("wipe");
    try {
      const data = await api("wipe_access");
      setAccess(data.access || []);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(null);
    }
  }

  async function doExport() {
    setBusy("export");
    try {
      const data = await api("export");
      const blob = new Blob([JSON.stringify(data.export, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `emorce_vault_${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(null);
    }
  }

  async function doStats() {
    setBusy("stats");
    try {
      const data = await api("stats");
      setStats(data.stats);
      setTab("stats");
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(null);
    }
  }

  async function doBanIp(ip?: string) {
    const target = (ip || banIpInput).trim();
    if (!target) return;
    setBusy("banip");
    try {
      const data = await api("ban_ip", { ip: target });
      setBanned(data.banned || { ips: [], keys: [] });
      setBanIpInput("");
      setTab("banned");
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(null);
    }
  }

  async function doUnbanIp(ip: string) {
    setBusy("u-" + ip);
    try {
      const data = await api("unban_ip", { ip });
      setBanned(data.banned || { ips: [], keys: [] });
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(null);
    }
  }

  function lock() {
    setOpen(false);
    setRecover(null);
    setKey("");
    setErr("");
    try {
      sessionStorage.removeItem("emorce_owner");
    } catch {}
  }

  function downloadText(name: string, text: string) {
    if (!text) return;
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-[#030004] text-[#e8c8cc]">
      <div className="max-w-6xl mx-auto px-4 py-10 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/icon.jpg"
              alt=""
              className="w-10 h-10 rounded-full object-cover border border-[#c41e3a]/60"
            />
            <div>
              <div className="text-[10px] tracking-[0.35em] text-[#c41e3a] font-mono">EMORCE · OWNER</div>
              <h1 className="text-2xl font-bold text-[#f0d0d4] mt-0.5">vault control</h1>
              <p className="text-[11px] text-[#5a3038] font-mono mt-1">
                cloud vault · never wiped · recover · ban · export
              </p>
            </div>
          </div>
          <a href="/" className="text-[11px] px-3 py-1.5 rounded border border-[#2a1518] text-[#6a4048] font-mono">
            ← home
          </a>
        </div>

        {!open ? (
          <div className="max-w-sm mx-auto space-y-4 py-16">
            <div className="flex justify-center">
              <img src="/icon.jpg" alt="" className="w-16 h-16 rounded-full object-cover border-2 border-[#c41e3a]/70 shadow-[0_0_40px_rgba(196,30,58,0.45)]" />
            </div>
            <div className="text-center text-[11px] text-[#5a3038] font-mono tracking-widest">OWNER KEY</div>
            <input
              type="password"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && doList()}
              placeholder="owner key"
              autoFocus
              className="w-full px-4 py-3 rounded-xl bg-black/90 border border-[#3a1018] text-sm font-mono text-center text-[#e8c8cc] focus:outline-none focus:border-[#c41e3a]/80"
              autoComplete="off"
            />
            {err && <div className="text-center text-sm text-[#ff4d6d] font-mono">{err}</div>}
            <button
              type="button"
              disabled={loading || !key.trim()}
              onClick={() => doList()}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#8b0000] via-[#c41e3a] to-[#5a0008] text-[#f5d0d4] text-sm font-semibold disabled:opacity-40"
            >
              {loading ? "…" : "Unlock Vault"}
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#1a0c10] pb-4">
              <div>
                <div className="text-[#c41e3a] font-bold text-lg">owner vault</div>
                <div className="text-[11px] text-[#5a3038] font-mono mt-1">
                  {counts ? `${counts.scripts} scripts · ${counts.access} events` : `${scripts.length} scripts`}
                  {cloudIndex ? ` · cloud ${cloudIndex}` : ""}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {(["scripts", "access", "banned", "stats"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setTab(t);
                      if (t === "stats") doStats();
                    }}
                    className={`text-[10px] px-3 py-1.5 rounded border font-mono ${
                      tab === t
                        ? "border-[#c41e3a]/50 text-[#c41e3a] bg-[#1a080c]"
                        : "border-[#1a1014] text-[#5a4048]"
                    }`}
                  >
                    {t}
                  </button>
                ))}
                <button type="button" onClick={() => doList()} className="text-[10px] px-3 py-1.5 rounded border border-[#1a1014] text-[#5a4048] font-mono">
                  refresh
                </button>
                <button type="button" disabled={busy === "export"} onClick={() => doExport()} className="text-[10px] px-3 py-1.5 rounded border border-[#1a3030] text-[#6a9090] font-mono">
                  {busy === "export" ? "…" : "export"}
                </button>
                <button type="button" onClick={lock} className="text-[10px] px-3 py-1.5 rounded border border-[#1a1014] text-[#5a4048] font-mono">
                  lock
                </button>
              </div>
            </div>

            {err && <div className="text-xs text-red-400 font-mono">{err}</div>}

            {tab === "scripts" && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && doList()}
                    placeholder="search id / path / ip / api key / password"
                    className="flex-1 px-3 py-2 rounded-lg bg-black/80 border border-[#2a1518] text-xs font-mono"
                  />
                  <button type="button" onClick={() => doList()} className="text-[10px] px-3 py-2 rounded border border-[#2a1518] text-[#8a6068] font-mono">
                    search
                  </button>
                </div>
                {scripts.length === 0 && (
                  <div className="text-xs text-[#4a3038] font-mono py-10 text-center">no scripts in cloud yet</div>
                )}
                {scripts.map((s: any) => (
                  <div
                    key={s.id}
                    className={`rounded-xl border bg-[#080204]/90 p-4 space-y-2 ${
                      s.disabled ? "border-[#3a1010] opacity-70" : "border-[#1a0c10]"
                    }`}
                  >
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-mono">
                      <span className="text-[#c41e3a] font-semibold">{s.id}</span>
                      {s.customPath && <span className="text-[#7a5058]">/{s.customPath}</span>}
                      <span className="text-[#5a4048]">{s.strength}</span>
                      <span className="text-[#5a4048]">{s.chars}c</span>
                      {s.disabled && <span className="text-red-500">DISABLED</span>}
                    </div>
                    <div className="text-[11px] text-[#7a5058] font-mono grid sm:grid-cols-2 gap-1">
                      <span>
                        password:{" "}
                        <span className="text-[#c4a0a8]">{s.passwordPlain || "—"}</span>
                        {s.passwordPlain ? (
                          <button
                            type="button"
                            className="ml-2 text-[10px] text-[#c41e3a]"
                            onClick={() => navigator.clipboard.writeText(s.passwordPlain)}
                          >
                            copy
                          </button>
                        ) : null}
                      </span>
                      <span>
                        api key: <span className="text-[#a08088]">{s.apiKeyId || "—"}</span>
                      </span>
                      <span>
                        ip: <span className="text-[#a08088]">{s.creatorIp || "—"}</span>
                        {s.creatorIp ? (
                          <button type="button" className="ml-2 text-[10px] text-red-500/80" onClick={() => doBanIp(s.creatorIp)}>
                            ban
                          </button>
                        ) : null}
                      </span>
                      <span>created: {s.createdAt ? new Date(s.createdAt).toISOString() : "—"}</span>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        disabled={busy === "r-" + s.id}
                        onClick={() => doRecover(s.id)}
                        className="text-[10px] px-3 py-1.5 rounded border border-[#1a3030] text-[#6a9090] font-mono"
                      >
                        {busy === "r-" + s.id ? "…" : "recover"}
                      </button>
                      <button
                        type="button"
                        onClick={() => doToggle(s.id, !s.disabled)}
                        className="text-[10px] px-3 py-1.5 rounded border border-[#3a2a10] text-[#a08040] font-mono"
                      >
                        {s.disabled ? "enable" : "disable"}
                      </button>
                      <button
                        type="button"
                        disabled={busy === s.id}
                        onClick={() => doDelete(s.id)}
                        className="text-[10px] px-3 py-1.5 rounded border border-[#3a1010] text-[#8a4040] font-mono"
                      >
                        {busy === s.id ? "…" : "delete"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === "access" && (
              <div className="space-y-3">
                <div className="flex justify-end">
                  <button type="button" onClick={() => doWipe()} className="text-[10px] px-3 py-1.5 rounded border border-[#3a1010] text-[#8a4040] font-mono">
                    wipe log
                  </button>
                </div>
                {access.map((a: any) => (
                  <div key={a.id + String(a.at)} className="rounded-xl border border-[#1a0c10] bg-[#080204]/90 p-3 text-[11px] font-mono space-y-1">
                    <div>
                      <span className={String(a.kind).includes("fail") ? "text-red-500" : "text-green-700"}>{a.kind}</span> ·{" "}
                      <span className="text-[#c4a0a8]">{a.key}</span> · {a.at ? new Date(a.at).toISOString() : ""}
                    </div>
                    <div className="text-[#6a5058]">
                      ip {a.ip}
                      {a.ip && a.ip !== "unknown" ? (
                        <button type="button" className="ml-2 text-red-500/70" onClick={() => doBanIp(a.ip)}>
                          ban
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === "banned" && (
              <div className="rounded-xl border border-[#1a0c10] bg-[#080204]/90 p-4 space-y-3">
                <div className="text-[11px] text-[#c41e3a] font-mono">BAN IP</div>
                <div className="flex gap-2">
                  <input
                    value={banIpInput}
                    onChange={(e) => setBanIpInput(e.target.value)}
                    placeholder="1.2.3.4"
                    className="flex-1 px-3 py-2 rounded-lg bg-black/80 border border-[#2a1518] text-xs font-mono"
                  />
                  <button type="button" onClick={() => doBanIp()} className="text-[10px] px-3 py-2 rounded border border-[#3a1010] text-[#c41e3a] font-mono">
                    ban
                  </button>
                </div>
                {(banned.ips || []).map((ip) => (
                  <div key={ip} className="flex justify-between text-[11px] font-mono text-[#a08088]">
                    <span>{ip}</span>
                    <button type="button" onClick={() => doUnbanIp(ip)} className="text-[#6a9090]">
                      unban
                    </button>
                  </div>
                ))}
                {(banned.ips || []).length === 0 && <div className="text-[11px] text-[#4a3038] font-mono">no banned ips</div>}
              </div>
            )}

            {tab === "stats" && stats && (
              <div className="rounded-xl border border-[#1a0c10] bg-[#080204]/90 p-5 space-y-2 text-[12px] font-mono">
                <div>scripts: {stats.scripts}</div>
                <div>with ip: {stats.withIp}</div>
                <div>disabled: {stats.disabled}</div>
                <div>access events: {stats.accessEvents}</div>
                <div className="pt-2 text-[10px] text-[#c41e3a]">BY STRENGTH</div>
                {Object.entries(stats.byStrength || {}).map(([k, v]) => (
                  <div key={k}>
                    {k}: {String(v)}
                  </div>
                ))}
              </div>
            )}

            {recover && (
              <div className="rounded-xl border border-[#1a3030] bg-[#040a0a] p-5 space-y-4">
                <div className="flex justify-between">
                  <div className="text-[11px] text-[#00e5ff]/80 font-mono">RECOVERED · {recover.id}</div>
                  <button type="button" onClick={() => setRecover(null)}>
                    ×
                  </button>
                </div>
                {recover.passwordPlain && (
                  <div className="text-[12px] font-mono">
                    password: {recover.passwordPlain}{" "}
                    <button type="button" className="text-[#c41e3a] text-[10px]" onClick={() => navigator.clipboard.writeText(recover.passwordPlain)}>
                      copy
                    </button>
                  </div>
                )}
                {recover.apiKeyId && <div className="text-[11px] font-mono text-[#6a5058]">api key: {recover.apiKeyId}</div>}
                {recover.creatorIp && <div className="text-[11px] font-mono text-[#6a5058]">ip: {recover.creatorIp}</div>}
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => recover.source && navigator.clipboard.writeText(recover.source)} className="text-[10px] px-3 py-1.5 rounded border border-[#1a3030] text-[#6a9090] font-mono">
                    copy source
                  </button>
                  <button type="button" onClick={() => downloadText(`emorce_${recover.id}.lua`, recover.source || "")} className="text-[10px] px-3 py-1.5 rounded border border-[#3a2030] text-[#a08088] font-mono">
                    download source
                  </button>
                  <button type="button" onClick={() => downloadText(`emorce_loader_${recover.id}.lua`, recover.loader || "")} className="text-[10px] px-3 py-1.5 rounded border border-[#3a2030] text-[#a08088] font-mono">
                    download loader
                  </button>
                </div>
                <pre className="max-h-80 overflow-auto text-[10px] font-mono text-green-800/90 whitespace-pre-wrap break-all">
                  {(recover.source || recover.loader || "(empty)").slice(0, 20000)}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
