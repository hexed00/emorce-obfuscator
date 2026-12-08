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
  const byId = new Map<string, any>();
  for (const s of listOwnerScripts()) {
    byId.set(s.id, { ...s });
  }
  for (const r of Array.from(scripts.values())) {
    const prev = byId.get(r.id) || {};
    byId.set(r.id, {
      id: r.id,
      customPath: r.customPath ?? prev.customPath ?? null,
      strength: r.strength ?? prev.strength,
      chars: (r.source || "").length || prev.chars || 0,
      passwordHash: r.passwordHash || prev.passwordHash,
      passwordPlain: prev.passwordPlain ?? null,
      creatorIp: prev.creatorIp ?? null,
      creatorUa: prev.creatorUa ?? null,
      groupId: prev.groupId ?? null,
      useSiteStorage: prev.useSiteStorage ?? null,
      createdAt: r.createdAt || prev.createdAt || 0,
      updatedAt: r.updatedAt || prev.updatedAt || 0,
      pasteId: r.pasteId ?? prev.pasteId ?? null,
      hasSource: !!(r.source && r.source.length),
      hasLoader: !!(r.loader && r.loader.length),
    });
  }
  return Array.from(byId.values()).sort(
    (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
  );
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
      const meta = listOwnerScripts().find((s) => s.id === id || s.customPath === id) || null;
      const passwordPlain = meta?.passwordPlain || null;
      pushAccess({ kind: "api_hit", key: id, ip, ua, extra: "owner_recover" });
      return NextResponse.json({
        ok: true,
        id,
        source,
        loader,
        passwordPlain,
        creatorIp: meta?.creatorIp || null,
        record: rec
          ? {
              id: rec.id,
              customPath: rec.customPath,
              strength: rec.strength,
              pasteId: rec.pasteId,
              chars: (rec.source || "").length,
            }
          : null,
        meta,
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
