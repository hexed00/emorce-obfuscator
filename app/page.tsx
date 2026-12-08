"use client";

import { useEffect, useRef, useState } from "react";
import OwnerStealth from "@/components/OwnerStealth";

const BG = "https://i.pinimg.com/1200x/28/0e/29/280e299d50cb92f5612cbf54a42623ab.jpg";
const ICON = "https://i.pinimg.com/736x/b6/5c/9f/b65c9ffe02a7ffad3e5b3685a3daa08e.jpg";
const MUSIC = "/api/music";
const CLICK = "/api/click";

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
    a.volume = 0.38;
    a.loop = true;
    const tryPlay = () => {
      a.play().then(() => setMusicReady(true)).catch(() => {});
    };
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
      c.volume = 0.32;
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

    // OWNER -> /owner
    if (s === "demorce22" || s === "lemorce22" || h === "demorce22" || h === "lemorce22") {
      try {
        sessionStorage.setItem("emorce_site_gate", "1");
        sessionStorage.setItem("emorce_role", "owner");
        sessionStorage.setItem("emorce_owner", "1");
      } catch {}
      window.location.href = "/owner";
      return;
    }

    // OBF ACCESS -> /obfuscator
    if (s === "demorce21" || h === "demorce21") {
      try {
        sessionStorage.setItem("emorce_site_gate", "1");
        sessionStorage.setItem("emorce_role", "user");
        sessionStorage.setItem("emorce_invite", "demorce21");
      } catch {}
      window.location.href = "/obfuscator";
      return;
    }

    if (s.startsWith("emorce_access_") && s.length > 18) {
      try {
        sessionStorage.setItem("emorce_site_gate", "1");
        sessionStorage.setItem("emorce_role", "user");
        sessionStorage.setItem("emorce_invite", s);
      } catch {}
      window.location.href = "/obfuscator";
      return;
    }

    setError("invalid key");
    setShake(true);
    setTimeout(() => setShake(false), 450);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050000] flex flex-col items-center justify-center gap-6 relative overflow-hidden">
        <img src={BG} alt="" referrerPolicy="no-referrer" className="absolute inset-0 w-full h-full object-cover" style={{ filter: "saturate(1.1) brightness(0.9)" }} />
        <div className="absolute inset-0 bg-black/40" />
        <img src={ICON} alt="" referrerPolicy="no-referrer" className="relative w-24 h-24 rounded-full object-cover border-2 border-[#8b0000] shadow-[0_0_40px_rgba(139,0,0,0.7)]" />
        <div className="relative text-[#c41e3a] font-mono text-xs tracking-[0.4em] uppercase">Emorce</div>
        <div className="relative w-48 h-[2px] bg-[#1a0004] overflow-hidden rounded-full">
          <div className="h-full bg-[#c41e3a] transition-all duration-200" style={{ width: `${loadPct}%` }} />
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
        referrerPolicy="no-referrer"
        className="fixed inset-0 -z-20 w-full h-full object-cover object-center"
        style={{ filter: "saturate(1.08) brightness(0.92)" }}
      />
      <div className="fixed inset-0 -z-10 bg-gradient-to-b from-black/30 via-black/20 to-black/55" />

      <header className="sticky top-0 z-30 border-b border-white/5 bg-black/50 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src={ICON} alt="" referrerPolicy="no-referrer" className="w-8 h-8 rounded-full object-cover border border-[#8b0000]/70" />
            <span className="font-semibold tracking-tight text-[15px]">
              <span className="text-[#c41e3a]">Emorce</span>
              <span className="text-[#d0b0b4]">Hub</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playClick();
                toggleMute();
              }}
              className="text-[10px] px-2.5 py-1 rounded-full border border-white/10 text-[#a08088]"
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

      <section className="max-w-3xl mx-auto px-4 pt-24 pb-16 text-center space-y-5">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#8b0000]/50 bg-black/40 text-[10px] text-[#ff6b81] font-mono tracking-wider">
          EMORCE · KEY GATED
        </div>
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight leading-tight drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)]">
          Protect Your Scripts
          <br />
          <span className="text-[#ff2d55]">From Skidders</span>
        </h1>
        <p className="text-[#b8989c] text-sm max-w-md mx-auto">
          IRVM · HEXED · Honey · Volt
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              playClick();
              setShowAccess(true);
            }}
            className="px-7 py-3 rounded-full bg-gradient-to-r from-[#8b0000] via-[#c41e3a] to-[#5a0008] text-[#f5d0d4] font-semibold text-sm shadow-[0_0_28px_rgba(139,0,0,0.45)]"
          >
            Start Protecting
          </button>
          <a
            href="#pricing"
            className="px-6 py-3 rounded-full border border-white/15 text-sm text-[#c8989c] bg-black/30 hover:border-[#c41e3a]/50"
          >
            View Pricing
          </a>
        </div>
      </section>

      <section id="pricing" className="max-w-3xl mx-auto px-4 py-12">
        <div className="text-center mb-8">
          <div className="text-[10px] tracking-[0.3em] text-[#c41e3a] font-mono">PRICING</div>
          <h2 className="text-xl font-bold text-[#e8c8cc]">Access tiers</h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-white/10 bg-black/50 p-5 space-y-3 backdrop-blur-sm">
            <div className="text-[10px] tracking-widest text-[#c41e3a] font-mono">WEEKLY</div>
            <div className="text-3xl font-bold">
              $5<span className="text-sm text-[#6a5058] font-normal"> / week</span>
            </div>
            <a
              href="https://discord.gg/emorce"
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-full justify-center py-2.5 rounded-xl border border-[#8b0000]/50 text-[#c41e3a] text-sm"
            >
              Get Weekly · Discord
            </a>
          </div>
          <div className="rounded-2xl border border-[#c41e3a]/40 bg-black/50 p-5 space-y-3 backdrop-blur-sm">
            <div className="text-[10px] tracking-widest text-[#c41e3a] font-mono">LIFETIME</div>
            <div className="text-3xl font-bold">
              $22<span className="text-sm text-[#6a5058] font-normal"> once</span>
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div
            className={`w-full max-w-sm rounded-2xl border border-[#8b0000]/50 bg-[#0a0204]/95 ${
              shake ? "animate-pulse" : ""
            }`}
          >
            <div className="px-5 pt-5 pb-3 border-b border-[#8b0000]/30 flex items-center justify-between">
              <div>
                <div className="text-sm font-bold text-[#f0d0d4]">Enter Access</div>
                <div className="text-[10px] text-[#5a3038] font-mono">homepage + site key</div>
              </div>
              <button type="button" onClick={() => setShowAccess(false)} className="text-[#6a4048] text-lg">
                ×
              </button>
            </div>
            <div className="p-5 space-y-3.5">
              <div>
                <div className="text-[10px] text-[#c41e3a] tracking-widest font-mono mb-1.5">// HOMEPAGE KEY</div>
                <input
                  type="password"
                  value={homeKey}
                  onChange={(e) => setHomeKey(e.target.value)}
                  placeholder="optional"
                  className="w-full px-4 py-2.5 rounded-xl bg-black/90 border border-[#3a1018] text-sm font-mono text-center text-[#f0d0d4] focus:outline-none focus:border-[#c41e3a]/70"
                />
              </div>
              <div>
                <div className="text-[10px] text-[#ff6b81] tracking-widest font-mono mb-1.5">// SITE KEY</div>
                <input
                  type="password"
                  value={siteKey}
                  onChange={(e) => setSiteKey(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && submitAccess()}
                  placeholder="site / access key"
                  autoFocus
                  className="w-full px-4 py-2.5 rounded-xl bg-black/90 border border-[#3a1018] text-sm font-mono text-center text-[#f0d0d4] focus:outline-none focus:border-[#c41e3a]/70"
                />
              </div>
              {error && <div className="text-center text-sm text-red-400 font-mono">{error}</div>}
              <button
                type="button"
                onClick={() => {
                  playClick();
                  submitAccess();
                }}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#8b0000] via-[#c41e3a] to-[#5a0008] text-[#f8e8ea] text-sm font-semibold"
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
