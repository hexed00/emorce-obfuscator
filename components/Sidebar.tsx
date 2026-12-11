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
      { href: "/logger", label: "IP Logger", icon: "◈" },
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
      { href: "/settings", label: "Settings", icon: "◈" },
      { href: "/login", label: "API Key Login", icon: "◈" },
      { href: "/owner", label: "Owner Vault", icon: "◈" },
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

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-56 shrink-0 border-r border-[#1a0c10] bg-[#080204] min-h-screen py-4 px-3 hidden md:block">
      <div className="text-[10px] tracking-[0.3em] text-[#c41e3a] font-mono px-2 mb-4">EMORCE</div>
      {NAV.map((sec) => (
        <div key={sec.section} className="mb-5">
          <div className="text-[9px] tracking-widest text-[#4a3038] font-mono px-2 mb-2">{sec.section}</div>
          <div className="space-y-0.5">
            {sec.items.map((item) => {
              const active = pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-[12px] font-mono transition ${
                    active
                      ? "bg-[#1a080c] text-[#c41e3a] border border-[#c41e3a]/40"
                      : "text-[#7a5058] hover:text-[#c4a0a8] border border-transparent"
                  }`}
                >
                  <span className="opacity-60">{item.icon}</span>
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </aside>
  );
}
