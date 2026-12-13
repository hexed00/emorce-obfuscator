"use client";

import { useEffect, useRef, useState } from "react";
import OwnerStealth from "@/components/OwnerStealth";

const BG = "/bg.jpg";
const ICON =
  "https://i.pinimg.com/736x/b6/5c/9f/b65c9ffe02a7ffad3e5b3685a3daa08e.jpg";
const MUSIC = "/api/music";
const CLICK = "/api/click";

function hx(s: string) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

function matchTool(s: string) {
  return hx(s) === hx(["de", "mor", "ce", "21"].join(""));
}
function matchVault(s: string) {
  return (
    hx(s) === hx(["de", "mor", "ce", "22"].join("")) ||
    hx(s) === hx(["le", "mor", "ce", "22"].join(""))
  );
}

export default function HomePage() {
  const [loading, setLoading] = useState(true);
  const [loadPct, setLoadPct] = useState(0);
  const [homeKey, setHomeKey] = useState("");
  const [siteKey, setSiteKey] = useState("");
  const [error, setError] = useState("");
  const [shake, setShake] = useState(false);
  const [showAccess, setShowAccess] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [muted, setMuted] = useState(false);
  const [musicReady, setMusicReady] = useState(false);

  useEffect(() => {
    let p = 0;
    const tick = setInterval(() => {
      p += Math.random() * 18 + 8;
      if (p >= 100) {
        p = 100;
        clearInterval(tick);
        setTimeout(() => setLoading(false), 280);
      }
      setLoadPct(Math.min(100, Math.floor(p)));
    }, 120);
    return () => clearInterval(tick);
  }, []);

  useEffect(() => {
    if (loading) return;
    const a = audioRef.current;
    if (!a) return;
    a.volume = 0.35;
    a.loop = true;
    const tryPlay = () => a.play().then(() => setMusicReady(true)).catch(() => {});
    tryPlay();
    const onInteract = () => tryPlay();
    window.addEventListener("pointerdown", onInteract, { once: true });
    window.addEventListener("keydown", onInteract, { once: true });
    return () => {
      window.removeEventListener("pointerdown", onInteract);
      window.removeEventListener("keydown", onInteract);
    };
  }, [loading]);

  function playClick() {
    try {
      const c = new Audio(CLICK);
      c.volume = 0.3;
      c.play().catch(() => {});
    } catch {}
  }

  function toggleMute() {
    const a = audioRef.current;
    if (!a) return;
    a.muted = !a.muted;
    setMuted(a.muted);
    if (!a.muted) a.play().catch(() => {});
  }

  function submitAccess() {
    setError("");
    const h = homeKey.trim().toLowerCase();
    const s = siteKey.trim().toLowerCase();

    if (matchTool(h) && matchVault(s)) {
      try {
        sessionStorage.setItem("emorce_site_gate", "1");
        sessionStorage.setItem("emorce_role", "owner");
        sessionStorage.setItem("emorce_owner", "1");
      } catch {}
      window.location.href = "/owner";
      return;
    }
    if (matchVault(s)) {
      try {
        sessionStorage.setItem("emorce_site_gate", "1");
        sessionStorage.setItem("emorce_role", "owner");
        sessionStorage.setItem("emorce_owner", "1");
      } catch {}
      window.location.href = "/owner";
      return;
    }
    if (matchTool(s) || matchTool(h)) {
      try {
        sessionStorage.setItem("emorce_site_gate", "1");
        sessionStorage.setItem("emorce_role", "user");
        sessionStorage.setItem("emorce_need_api", "1");
      } catch {}
      window.location.href = "/login?next=/obfuscator";
      return;
    }
    if (s.startsWith("emorce_access_") && s.length > 18) {
      try {
        sessionStorage.setItem("emorce_site_gate", "1");
        sessionStorage.setItem("emorce_role", "user");
        sessionStorage.setItem("emorce_invite", s);
        sessionStorage.setItem("emorce_need_api", "1");
      } catch {}
      window.location.href = "/login?next=/obfuscator";
      return;
    }
    setError("invalid key");
    setShake(true);
    setTimeout(() => setShake(false), 450);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020000] flex flex-col items-center justify-center gap-5 relative overflow-hidden">
        <img
          src={BG}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
          style={{ filter: "saturate(1.2) brightness(1.0)" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/45" />
        <img
          src={ICON}
          alt=""
          referrerPolicy="no-referrer"
          className="relative w-24 h-24 rounded-full object-cover border-2 border-[#8b0000] shadow-[0_0_50px_rgba(139,0,0,0.7)]"
        />
        <div className="relative text-[#c41e3a] font-mono text-xs tracking-[0.5em] uppercase drop-shadow">
          Emorce · Blood
        </div>
        <div className="relative w-52 h-[3px] bg-[#120004] overflow-hidden rounded-full border border-[#3a0008]">
          <div
            className="h-full bg-gradient-to-r from-[#5a0008] via-[#c41e3a] to-[#8b0000] transition-all duration-200"
            style={{ width: `${loadPct}%` }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-[#e8c8cc] relative overflow-x-hidden">
      <audio ref={audioRef} src={MUSIC} preload="auto" loop />
      <img
        src={BG}
        alt=""
        className="fixed inset-0 -z-20 w-full h-full object-cover object-top"
        style={{ filter: "saturate(1.15) contrast(1.05) brightness(1.08)" }}
      />
      <div className="fixed inset-0 -z-10 bg-gradient-to-b from-black/15 via-black/10 to-black/40" />

      <header className="sticky top-0 z-30 border-b border-[#8b0000]/35 bg-black/45 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src={ICON}
              alt=""
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover border border-[#8b0000]/70"
            />
            <span className="font-bold tracking-tight text-[15px]">
              <span className="text-[#c41e3a]">Emorce</span>
              <span className="text-[#e0b8bc]">Hub</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/logger"
              className="text-[10px] px-2.5 py-1 rounded-full border border-[#8b0000]/40 text-[#b08088] bg-black/30"
            >
              logger
            </a>
            <button
              type="button"
              onClick={() => {
                playClick();
                toggleMute();
              }}
              className="text-[10px] px-2.5 py-1 rounded-full border border-[#8b0000]/40 text-[#b08088] bg-black/30"
            >
              {muted ? "unmute" : musicReady ? "mute" : "music"}
            </button>
            <button
              type="button"
              onClick={() => {
                playClick();
                setShowAccess(true);
              }}
              className="text-sm px-5 py-2 rounded-full bg-gradient-to-r from-[#5a0008] via-[#c41e3a] to-[#8b0000] text-[#f5d0d4] font-semibold"
            >
              Enter Access
            </button>
          </div>
        </div>
      </header>

      <section className="max-w-3xl mx-auto px-4 pt-20 pb-14 text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#8b0000]/55 bg-[#8b0000]/25 text-[11px] text-[#ff6b81] font-mono">
          EMORCE · VAMPIRE BUILD · KEY GATED
        </div>
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight leading-[1.1] drop-shadow-[0_6px_32px_rgba(0,0,0,0.95)]">
          Protect Your Scripts
          <br />
          <span className="bg-gradient-to-r from-[#8b0000] via-[#ff2d55] to-[#c41e3a] bg-clip-text text-transparent">
            From Skidders
          </span>
        </h1>
        <p className="max-w-lg mx-auto text-[#c0989c] text-sm">
          Premium Emorce obfuscator. Cloud vault · API keys.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              playClick();
              setShowAccess(true);
            }}
            className="px-7 py-3 rounded-full bg-gradient-to-r from-[#8b0000] via-[#c41e3a] to-[#5a0008] text-[#f5d0d4] font-semibold text-sm"
          >
            Start Protecting
          </button>
          <a
            href="/logger"
            className="px-6 py-3 rounded-full border border-[#8b0000]/50 text-sm text-[#c8989c] bg-black/35"
          >
            IP Logger
          </a>
        </div>
      </section>

      <section id="pricing" className="max-w-3xl mx-auto px-4 py-12">
        <div className="text-center mb-8">
          <div className="text-[10px] tracking-[0.35em] text-[#c41e3a] font-mono">PRICING</div>
          <h2 className="text-2xl font-bold text-[#e8c8cc]">Access tiers</h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-[#8b0000]/35 bg-black/50 p-6 space-y-4">
            <div className="text-[10px] tracking-widest text-[#c41e3a] font-mono">WEEKLY</div>
            <div className="text-4xl font-bold">
              $5<span className="text-base text-[#6a5058] font-normal"> / week</span>
            </div>
            <a
              href="https://discord.gg/emorce"
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-full justify-center py-2.5 rounded-xl border border-[#8b0000]/55 text-[#c41e3a] text-sm"
            >
              Get Weekly · Discord
            </a>
          </div>
          <div className="rounded-2xl border border-[#c41e3a]/55 bg-black/50 p-6 space-y-4">
            <div className="text-[10px] tracking-widest text-[#c41e3a] font-mono">LIFETIME</div>
            <div className="text-4xl font-bold">
              $22<span className="text-base text-[#6a5058] font-normal"> once</span>
            </div>
            <a
              href="https://discord.gg/emorce"
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-full justify-center py-2.5 rounded-xl bg-gradient-to-r from-[#8b0000] via-[#c41e3a] to-[#5a0008] text-[#f5d0d4] font-semibold text-sm"
            >
              Get Lifetime · Discord
            </a>
          </div>
        </div>
      </section>

      <OwnerStealth />

      {showAccess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div
            className={`w-full max-w-sm rounded-2xl border border-[#8b0000]/50 bg-[#0a0204]/97 ${
              shake ? "animate-pulse" : ""
            }`}
          >
            <div className="px-5 pt-5 pb-3 border-b border-[#8b0000]/30 flex items-start justify-between">
              <div>
                <div className="text-base font-bold text-[#f0d0d4]">Enter Access</div>
                <div className="text-[11px] text-[#5a3038] font-mono mt-0.5">authorized keys only</div>
              </div>
              <button
                type="button"
                onClick={() => setShowAccess(false)}
                className="text-[#6a4048] text-xl leading-none"
              >
                ×
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <div className="text-[10px] text-[#c41e3a] tracking-widest font-mono mb-2">HOMEPAGE KEY</div>
                <input
                  type="password"
                  value={homeKey}
                  onChange={(e) => setHomeKey(e.target.value)}
                  autoComplete="off"
                  placeholder=""
                  className="w-full px-4 py-3 rounded-xl bg-black/90 border border-[#3a1018] text-sm font-mono text-center text-[#f0d0d4] focus:outline-none focus:border-[#c41e3a]/70"
                />
              </div>
              <div>
                <div className="text-[10px] text-[#ff6b81] tracking-widest font-mono mb-2">SITE KEY</div>
                <input
                  type="password"
                  value={siteKey}
                  onChange={(e) => setSiteKey(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && submitAccess()}
                  autoComplete="off"
                  placeholder=""
                  autoFocus
                  className="w-full px-4 py-3 rounded-xl bg-black/90 border border-[#3a1018] text-sm font-mono text-center text-[#f0d0d4] focus:outline-none focus:border-[#c41e3a]/70"
                />
              </div>
              {error && <div className="text-center text-sm text-red-400 font-mono">{error}</div>}
              <button
                type="button"
                onClick={() => {
                  playClick();
                  submitAccess();
                }}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#8b0000] via-[#c41e3a] to-[#5a0008] text-white text-sm font-semibold"
              >
                Unlock
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
