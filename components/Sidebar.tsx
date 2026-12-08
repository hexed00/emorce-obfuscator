"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  {
    section: "MAIN",
    items: [
      { href: "/obfuscator", label: "Obfuscator", icon: "◈" },
      { href: "/saved", label: "Saved Scripts", icon: "◈" },
      { href: "/keys", label: "Key Manager", icon: "◈" },
      { href: "/integrations", label: "Integrations", icon: "◈" },
    ],
  },
  {
    section: "TOOLS",
    items: [
      { href: "/shared", label: "Shared", icon: "◈" },
      { href: "/collab", label: "Collab", icon: "◈" },
      { href: "/analytics", label: "Analytics", icon: "◈" },
      { href: "/key-status", label: "Key Status", icon: "◈" },
    ],
  },
  {
    section: "ACCOUNT",
    items: [
      { href: "/owner", label: "Owner Vault", icon: "◈" },
      { href: "/settings", label: "Settings", icon: "◈" },
      { href: "/login", label: "API Key Login", icon: "◈" },
    ],
  },
  {
    section: "LEGAL",
    items: [
      { href: "/tos", label: "Terms of Service", icon: "◈" },
      { href: "/privacy", label: "Privacy Policy", icon: "◈" },
      { href: "/about", label: "Help", icon: "◈" },
    ],
  },
];

export default function Sidebar({ user }: { user?: { name: string } | null }) {
  const path = usePathname();
  return (
    <aside className="w-60 shrink-0 border-r border-[#1a1a24] bg-[#08080e]/95 backdrop-blur-md min-h-screen flex flex-col shadow-[4px_0_24px_rgba(0,0,0,0.35)]">
      <div className="px-4 py-4 border-b border-[#1a1a24] flex items-center gap-2.5">
        <img
          src="https://i.pinimg.com/736x/b6/5c/9f/b65c9ffe02a7ffad3e5b3685a3daa08e.jpg"
          alt=""
          className="w-8 h-8 rounded-full object-cover border border-[#c41e3a]/50 shadow-[0_0_14px_rgba(196,30,58,0.35)]"
        />
        <div>
          <div className="text-sm font-bold tracking-tight">
            <span className="text-[#c41e3a]">Emorce</span>
            <span className="text-[#e0e0ec]">Hub</span>
          </div>
          <div className="text-[10px] text-[#6b6b80] font-mono">{user?.name || "session"}</div>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-4">
        {NAV.map((sec) => (
          <div key={sec.section}>
            <div className="px-2 mb-1.5 text-[9px] tracking-[0.2em] text-[#4a4a5a] font-mono">{sec.section}</div>
            <div className="space-y-0.5">
              {sec.items.map((item) => {
                const active = path === item.href || path.startsWith(item.href + "/");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-sm transition ${
                      active
                        ? "bg-[#c41e3a]/15 text-[#ff6b81] border border-[#c41e3a]/25"
                        : "text-[#9a9ab0] hover:bg-[#12121a] hover:text-[#e0e0ec] border border-transparent"
                    }`}
                  >
                    <span className="text-[10px] opacity-70">{item.icon}</span>
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  );
}
