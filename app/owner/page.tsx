"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function OwnerRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/");
  }, [router]);
  return (
    <div className="min-h-screen bg-[#050508] flex items-center justify-center text-[#2a2a30] text-xs font-mono">
      ·
    </div>
  );
}
