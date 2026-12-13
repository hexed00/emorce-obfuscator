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
import { cloudHydrate, cloudRecoverBodies, getCloudIndexId, cloudSave } from "@/lib/cloud";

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
      apiKeyId: prev.apiKeyId ?? null,
      groupId: prev.groupId ?? null,
      useSiteStorage: prev.useSiteStorage ?? null,
      disabled: prev.disabled ?? false,
      disabledAt: prev.disabledAt ?? null,
      notes: prev.notes ?? null,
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
      try { await cloudHydrate(true); } catch {}
      return NextResponse.json({ ok: true, deleted: id, scripts: gatherScripts() });
    }

    if (action === "disable" || action === "enable") {
      const id = String(body.id || body.scriptId || "").trim();
      if (!id) return NextResponse.json({ error: "missing id" }, { status: 400 });
      const meta = listOwnerScripts().find((s) => s.id === id || s.customPath === id);
      if (!meta) return NextResponse.json({ error: "not found" }, { status: 404 });
      upsertOwnerScript({
        ...meta,
        disabled: action === "disable",
        disabledAt: action === "disable" ? Date.now() : undefined,
      });
      pushAccess({ kind: "api_hit", key: id, ip, ua, extra: "owner_" + action });
      return NextResponse.json({ ok: true, scripts: gatherScripts() });
    }

    if (action === "ban_ip") {
      const target = String(body.ip || "").trim();
      if (!target) return NextResponse.json({ error: "missing ip" }, { status: 400 });
      banIp(target);
      pushAccess({ kind: "api_hit", key: target, ip, ua, extra: "ban_ip" });
      return NextResponse.json({ ok: true, banned: listBanned() });
    }

    if (action === "unban_ip") {
      unbanIp(String(body.ip || "").trim());
      return NextResponse.json({ ok: true, banned: listBanned() });
    }

    if (action === "ban_key") {
      const target = String(body.targetKey || body.scriptKey || "").trim();
      if (!target) return NextResponse.json({ error: "missing key" }, { status: 400 });
      banKey(target);
      return NextResponse.json({ ok: true, banned: listBanned() });
    }

    if (action === "unban_key") {
      unbanKey(String(body.targetKey || body.scriptKey || "").trim());
      return NextResponse.json({ ok: true, banned: listBanned() });
    }

    if (action === "banned") {
      return NextResponse.json({ ok: true, banned: listBanned() });
    }

    if (action === "recover") {
      const id = String(body.id || body.scriptId || "").trim();
      if (!id) return NextResponse.json({ error: "missing id" }, { status: 400 });
      try { await cloudHydrate(true); } catch {}
      const rec = getByIdOrPath(id);
      let source = rec?.source || null;
      let loader = rec?.loader || null;
      try {
        const bodies = await cloudRecoverBodies(id);
        if (bodies.source) source = bodies.source;
        if (bodies.loader) loader = bodies.loader;
      } catch {}
      const meta = listOwnerScripts().find((s) => s.id === id || s.customPath === id) || null;
      pushAccess({ kind: "api_hit", key: id, ip, ua, extra: "owner_recover" });
      return NextResponse.json({
        ok: true,
        id,
        source,
        loader,
        passwordPlain: meta?.passwordPlain || null,
        creatorIp: meta?.creatorIp || null,
        apiKeyId: meta?.apiKeyId || null,
        cloudIndex: getCloudIndexId(),
        record: rec
          ? { id: rec.id, customPath: rec.customPath, strength: rec.strength, pasteId: rec.pasteId, chars: (source || "").length }
          : null,
        meta,
      });
    }

    if (action === "export") {
      try { await cloudHydrate(true); } catch {}
      const list = gatherScripts();
      return NextResponse.json({
        ok: true,
        export: {
          exportedAt: Date.now(),
          count: list.length,
          scripts: list,
          access: accessLog.slice(0, 500),
          banned: listBanned(),
          cloudIndex: getCloudIndexId(),
        },
      });
    }

    if (action === "stats") {
      try { await cloudHydrate(true); } catch {}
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

    // default list — always force-hydrate from cloud so scripts never vanish after updates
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
