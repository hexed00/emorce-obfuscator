import { NextRequest, NextResponse } from "next/server";
import {
  isOwnerKey,
  listOwnerScripts,
  accessLog,
  ownerScripts,
  pushAccess,
} from "@/lib/accesslog";
import { scripts, getByIdOrPath, deleteRecord } from "@/lib/store";

export const dynamic = "force-dynamic";

function clientIp(req: NextRequest) {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

function gatherScripts() {
  const scriptList = listOwnerScripts();
  const seen = new Set(scriptList.map((s) => s.id));
  for (const r of Array.from(scripts.values())) {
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
  return scriptList;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const key = String(body.key || body.password || "").trim().toLowerCase();
    if (!isOwnerKey(key)) {
      return NextResponse.json({ error: "denied" }, { status: 401 });
    }

    const action = String(body.action || "list").toLowerCase();
    const ip = clientIp(req);
    const ua = req.headers.get("user-agent") || "";

    if (action === "delete") {
      const id = String(body.id || body.scriptId || "").trim();
      if (!id) return NextResponse.json({ error: "missing id" }, { status: 400 });
      const rec = getByIdOrPath(id);
      if (rec) deleteRecord(rec);
      ownerScripts.delete(id);
      for (const [k, v] of Array.from(ownerScripts.entries())) {
        if (v.id === id) ownerScripts.delete(k);
      }
      pushAccess({ kind: "api_hit", key: id, ip, ua, extra: "owner_delete" });
      return NextResponse.json({ ok: true, deleted: id, scripts: gatherScripts() });
    }

    if (action === "recover") {
      const id = String(body.id || body.scriptId || "").trim();
      if (!id) return NextResponse.json({ error: "missing id" }, { status: 400 });
      const rec = getByIdOrPath(id);
      const source = rec?.source || null;
      const loader = rec?.loader || null;
      const passwordPlain =
        listOwnerScripts().find((s) => s.id === id || s.customPath === id)?.passwordPlain || null;
      pushAccess({ kind: "api_hit", key: id, ip, ua, extra: "owner_recover" });
      return NextResponse.json({
        ok: true,
        id,
        source,
        loader,
        passwordPlain,
        record: rec
          ? {
              id: rec.id,
              customPath: rec.customPath,
              strength: rec.strength,
              pasteId: rec.pasteId,
              chars: (rec.source || "").length,
            }
          : null,
        meta: listOwnerScripts().find((s) => s.id === id) || null,
      });
    }

    if (action === "wipe_access") {
      accessLog.length = 0;
      return NextResponse.json({ ok: true, access: [] });
    }

    const scriptList = gatherScripts();
    return NextResponse.json({
      ok: true,
      scripts: scriptList.slice(0, 500),
      access: accessLog.slice(0, 300),
      counts: {
        scripts: scriptList.length,
        access: accessLog.length,
        memory: scripts.size,
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "error" }, { status: 500 });
  }
}
