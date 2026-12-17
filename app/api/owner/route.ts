import { NextRequest, NextResponse } from "next/server";
import {
  isOwnerKey,
  listOwnerScripts,
  accessLog,
  ownerScripts,
  pushAccess,
  banIp,
  unbanIp,
  banKey,
  unbanKey,
  listBanned,
  upsertOwnerScript,
} from "@/lib/accesslog";
import { scripts, getByIdOrPath, deleteRecord } from "@/lib/store";
import { cloudHydrate, cloudRecoverBodies, getCloudIndexId } from "@/lib/cloud";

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
    byId.set(s.id, {
      ...s,
      hasSource: !!(s as any).hasSource || !!(s.pasteId),
      hasLoader: !!(s as any).hasLoader || !!(s.pasteId),
    });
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
      apiKeyId: prev.apiKeyId ?? null,
      groupId: prev.groupId ?? null,
      useSiteStorage: prev.useSiteStorage ?? null,
      disabled: prev.disabled ?? false,
      disabledAt: prev.disabledAt ?? null,
      notes: prev.notes ?? null,
      createdAt: r.createdAt || prev.createdAt || 0,
      updatedAt: r.updatedAt || prev.updatedAt || 0,
      pasteId: r.pasteId ?? prev.pasteId ?? null,
      hasSource: !!(r.source && r.source.length) || !!(prev.pasteId || r.pasteId || prev.hasSource),
      hasLoader: !!(r.loader && r.loader.length) || !!(prev.pasteId || r.pasteId || prev.hasLoader),
      sourcePasteHint: prev.sourcePasteId || (r as any).__sourcePasteId || null,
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
      pushAccess({ kind: "api_hit", key: id, ip, ua, scriptId: id, extra: "owner_delete" });
      return NextResponse.json({ ok: true, deleted: id });
    }

    if (action === "disable" || action === "enable") {
      const id = String(body.id || body.scriptId || "").trim();
      if (!id) return NextResponse.json({ error: "missing id" }, { status: 400 });
      const list = listOwnerScripts();
      const found = list.find((s) => s.id === id || s.customPath === id);
      if (!found) return NextResponse.json({ error: "not found" }, { status: 404 });
      const disabled = action === "disable";
      upsertOwnerScript({
        ...found,
        disabled,
        disabledAt: disabled ? Date.now() : undefined,
      });
      return NextResponse.json({ ok: true, id: found.id, disabled });
    }

    if (action === "recover") {
      const id = String(body.id || body.scriptId || "").trim();
      if (!id) return NextResponse.json({ error: "missing id" }, { status: 400 });
      try {
        await cloudHydrate(true);
      } catch {}
      const bodies = await cloudRecoverBodies(id);
      const meta = listOwnerScripts().find((s) => s.id === id || s.customPath === id);
      const rec = getByIdOrPath(id);
      pushAccess({ kind: "api_hit", key: id, ip, ua, scriptId: id, extra: "owner_recover" });
      return NextResponse.json({
        ok: true,
        id,
        source: bodies.source,
        loader: bodies.loader,
        passwordPlain: meta?.passwordPlain ?? null,
        creatorIp: meta?.creatorIp ?? null,
        apiKeyId: (meta as any)?.apiKeyId ?? null,
        cloudIndex: getCloudIndexId(),
        record: rec
          ? { id: rec.id, strength: rec.strength, pasteId: rec.pasteId, chars: (rec.source || "").length }
          : null,
        meta: meta || null,
      });
    }

    if (action === "ban_ip") {
      const target = String(body.target || body.ip || "").trim();
      if (!target) return NextResponse.json({ error: "missing target" }, { status: 400 });
      banIp(target);
      return NextResponse.json({ ok: true, banned: listBanned() });
    }
    if (action === "unban_ip") {
      unbanIp(String(body.target || body.ip || "").trim());
      return NextResponse.json({ ok: true, banned: listBanned() });
    }
    if (action === "ban_key") {
      banKey(String(body.target || body.scriptKey || "").trim());
      return NextResponse.json({ ok: true, banned: listBanned() });
    }
    if (action === "unban_key") {
      unbanKey(String(body.target || body.scriptKey || "").trim());
      return NextResponse.json({ ok: true, banned: listBanned() });
    }

    if (action === "export") {
      try {
        await cloudHydrate(true);
      } catch {}
      return NextResponse.json({
        ok: true,
        export: {
          exportedAt: Date.now(),
          count: gatherScripts().length,
          scripts: gatherScripts(),
          access: accessLog.slice(0, 500),
          banned: listBanned(),
          cloudIndex: getCloudIndexId(),
        },
      });
    }

    if (action === "stats") {
      try {
        await cloudHydrate(true);
      } catch {}
      const list = gatherScripts();
      const byStrength: Record<string, number> = {};
      let withIp = 0;
      let disabled = 0;
      for (const s of list) {
        byStrength[s.strength || "unknown"] = (byStrength[s.strength || "unknown"] || 0) + 1;
        if (s.creatorIp) withIp++;
        if (s.disabled) disabled++;
      }
      const kinds: Record<string, number> = {};
      for (const a of accessLog) kinds[a.kind] = (kinds[a.kind] || 0) + 1;
      return NextResponse.json({
        ok: true,
        stats: {
          scripts: list.length,
          withIp,
          disabled,
          byStrength,
          accessEvents: accessLog.length,
          accessKinds: kinds,
          banned: listBanned(),
          cloudIndex: getCloudIndexId(),
        },
      });
    }

    if (action === "wipe_access") {
      accessLog.length = 0;
      return NextResponse.json({ ok: true, access: [] });
    }

    try {
      await cloudHydrate(true);
    } catch {}
    const scriptList = gatherScripts();
    const q = String(body.q || body.search || "").toLowerCase().trim();
    const filtered = q
      ? scriptList.filter(
          (s) =>
            String(s.id).includes(q) ||
            String(s.customPath || "").includes(q) ||
            String(s.creatorIp || "").includes(q) ||
            String(s.apiKeyId || "").includes(q) ||
            String(s.groupId || "").includes(q) ||
            String(s.strength || "").includes(q) ||
            String(s.passwordPlain || "").includes(q)
        )
      : scriptList;

    return NextResponse.json({
      ok: true,
      scripts: filtered.slice(0, 500),
      access: accessLog.slice(0, 300),
      banned: listBanned(),
      cloudIndex: getCloudIndexId(),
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
