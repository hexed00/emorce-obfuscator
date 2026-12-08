import { NextRequest, NextResponse } from "next/server";
import {
  isOwnerKey,
  listOwnerScripts,
  accessLog,
} from "@/lib/accesslog";
import { scripts } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const key = String(body.key || body.password || "").trim().toLowerCase();
    if (!isOwnerKey(key)) {
      return NextResponse.json({ error: "denied" }, { status: 401 });
    }

    const scriptList = listOwnerScripts();
    const seen = new Set(scriptList.map((s) => s.id));
    for (const r of scripts.values()) {
      if (seen.has(r.id)) continue;
      seen.add(r.id);
      scriptList.push({
        id: r.id,
        customPath: r.customPath,
        strength: r.strength,
        chars: (r.source || "").length,
        passwordHash: r.passwordHash,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
        pasteId: r.pasteId,
      });
    }

    return NextResponse.json({
      ok: true,
      scripts: scriptList.slice(0, 500),
      access: accessLog.slice(0, 300),
      counts: {
        scripts: scriptList.length,
        access: accessLog.length,
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "error" }, { status: 500 });
  }
}
