import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import bcrypt from "bcryptjs";
import { getByIdOrPath, saveRecord, persistToPastefy } from "@/lib/store";
import {
  lightProtect,
  buildEncodedLoader,
  buildHardenedLoader,
  buildHoneyLoader,
  buildVoltLoader,
  buildHexedVmLoader,
  buildIrVmLoader,
} from "@/lib/obfuscate";
import {
  buildMatchaLoader,
  buildXenonLoader,
  buildGooLoader,
  buildPolyLoader,
} from "@/lib/extra-loaders";
import { makeToken } from "@/lib/token";
import { addScriptToAccount } from "@/lib/auth";
import { pushAccess, upsertOwnerScript } from "@/lib/accesslog";
import { cloudSave, getCloudIndexId } from "@/lib/cloud";

export const dynamic = "force-dynamic";

function buildOfflineBootstrap(host: string, key: string, token: string): string {
  const execUrl = `https://${host}/api/${key}/exec?t=${token}`;
  return `-- Emorce Hub · Bootstrap\nlocal G = (type(getgenv) == "function" and getgenv()) or _G\nlocal url = G.EmorcePayloadUrl or "${execUrl}"\nlocal function httpget(u)\n\tlocal body\n\tlocal ok = pcall(function()\n\t\tif type(syn) == "table" and type(syn.request) == "function" then\n\t\t\tlocal r = syn.request({Url = u, Method = "GET"})\n\t\t\tbody = r and r.Body\n\t\telseif type(http_request) == "function" then\n\t\t\tlocal r = http_request({Url = u, Method = "GET"})\n\t\t\tbody = r and r.Body\n\t\telseif type(request) == "function" then\n\t\t\tlocal r = request({Url = u, Method = "GET"})\n\t\t\tbody = r and r.Body\n\t\telseif game and type(game.HttpGet) == "function" then\n\t\t\tbody = game:HttpGet(u)\n\t\telse\n\t\t\terror("no HTTP")\n\t\tend\n\tend)\n\tif not ok or type(body) ~= "string" or #body < 10 then return nil end\n\treturn body\nend\nlocal body = httpget(url)\nif not body then error("EmorceHub: payload fail", 0) end\nlocal L = loadstring or load\nlocal fn, cerr = L(body)\nif type(fn) ~= "function" then error("EmorceHub: compile", 0) end\nfn()\n`;
}

function clientIp(req: NextRequest) {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const source: string = (body.source || "").trim();
    const password: string = (body.password || "").trim();
    let customPath: string | null = (body.customPath || "").trim() || null;
    const allowed = ["light","encoded","hardened","honey","volt","hexedvm","irvm","matcha","xenon","goo","poly"] as const;
    type Str = (typeof allowed)[number];
    const strength: Str = (allowed as readonly string[]).includes(body.strength) ? body.strength : "irvm";
    const useSiteStorage = Boolean(body.useSiteStorage);
    const groupId = String(body.groupId || "").trim() || undefined;

    if (!source) return NextResponse.json({ error: "Script source required" }, { status: 400 });
    if (!password || password.length < 5 || password.length > 20) {
      return NextResponse.json({ error: "Password must be 5–20 characters" }, { status: 400 });
    }

    if (customPath) {
      if (!/^[a-zA-Z0-9_-]{3,20}$/.test(customPath)) {
        return NextResponse.json({ error: "Custom path: 3–20 letters, numbers, - _ only" }, { status: 400 });
      }
      if (getByIdOrPath(customPath)) {
        return NextResponse.json({ error: "That custom path is already taken" }, { status: 409 });
      }
    }

    const id = nanoid(12);
    const passwordHash = await bcrypt.hash(password, 10);
    const now = Date.now();
    const ip = clientIp(req);
    const ua = req.headers.get("user-agent") || "";

    let loader: string;
    if (strength === "light") loader = lightProtect(source, id);
    else if (strength === "hardened") loader = buildHardenedLoader(source, id);
    else if (strength === "honey") loader = buildHoneyLoader(source, id);
    else if (strength === "volt") loader = buildVoltLoader(source, id);
    else if (strength === "hexedvm") loader = buildHexedVmLoader(source, id);
    else if (strength === "irvm") loader = buildIrVmLoader(source, id);
    else if (strength === "matcha") loader = buildMatchaLoader(source, id);
    else if (strength === "xenon") loader = buildXenonLoader(source, id);
    else if (strength === "goo") loader = buildGooLoader(source, id);
    else if (strength === "poly") loader = buildPolyLoader(source, id);
    else loader = buildEncodedLoader(source, id);

    let record = {
      id,
      customPath,
      passwordHash,
      source,
      loader,
      strength: strength as any,
      pasteId: null as string | null,
      metaPasteId: null as string | null,
      createdAt: now,
      updatedAt: now,
    };

    try {
      record = await persistToPastefy(record);
    } catch {}
    saveRecord(record);

    const apiKeyHeader =
      req.headers.get("x-emorce-key") ||
      (typeof body.apiKey === "string" ? body.apiKey : "") ||
      "";
    const apiKeyId = apiKeyHeader.startsWith("emorce_")
      ? apiKeyHeader.slice(0, 16) + "…"
      : undefined;

    upsertOwnerScript({
      id: record.id,
      customPath: record.customPath,
      strength: record.strength,
      chars: source.length,
      passwordPlain: password,
      passwordHash: record.passwordHash,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
      pasteId: record.pasteId,
      creatorIp: ip,
      creatorUa: ua.slice(0, 200),
      apiKeyId,
      groupId,
      useSiteStorage,
    });

    try {
      await cloudSave(record, {
        passwordPlain: password,
        creatorIp: ip,
        creatorUa: ua.slice(0, 200),
        apiKeyId,
        groupId,
        useSiteStorage,
        chars: source.length,
      } as any);
    } catch {}

    pushAccess({
      kind: "protect",
      key: record.customPath || record.id,
      ip,
      ua,
      strength: record.strength,
      scriptId: record.id,
      extra: "cloud",
    });

    if (apiKeyHeader.startsWith("emorce_")) {
      await addScriptToAccount(apiKeyHeader, {
        id: record.id,
        key: record.pasteId || record.customPath || record.id,
        strength: record.strength,
        chars: source.length,
        createdAt: record.createdAt,
        customPath: record.customPath,
      });
    }

    const publicKey = record.pasteId || customPath || id;
    const host = req.headers.get("host") || "emorce-obfuscator.vercel.app";
    const protocol = host.includes("localhost") ? "http" : "https";
    const token = makeToken(publicKey);
    const apiUrl = `${protocol}://${host}/api/${publicKey}?t=${token}`;
    const loadstring = `loadstring(game:HttpGet("${apiUrl}"))()`;
    const offlineLoadstring = buildOfflineBootstrap(host, publicKey, token);

    return NextResponse.json({
      id,
      customPath,
      key: publicKey,
      apiUrl,
      loadstring,
      offlineLoadstring,
      pasteId: record.pasteId,
      chars: source.length,
      strength,
      cloud: true,
      cloudIndex: getCloudIndexId() || null,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Server error" }, { status: 500 });
  }
}
