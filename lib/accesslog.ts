/** In-memory + durable access logs for owner vault */

export type AccessEvent = {
  id: string;
  at: number;
  kind: "view_ok" | "view_fail" | "protect" | "api_hit";
  key: string;
  ip: string;
  ua: string;
  passwordAttempt?: string;
  strength?: string;
  scriptId?: string;
  extra?: string;
};

export type OwnerScriptMeta = {
  id: string;
  customPath: string | null;
  strength: string;
  chars: number;
  passwordPlain?: string;
  passwordHash: string;
  createdAt: number;
  updatedAt: number;
  pasteId: string | null;
  creatorIp?: string;
  creatorUa?: string;
  apiKeyId?: string;
  groupId?: string;
  useSiteStorage?: boolean;
};

const g = globalThis as unknown as {
  __emorceAccessLog?: AccessEvent[];
  __emorceOwnerScripts?: Map<string, OwnerScriptMeta>;
};

if (!g.__emorceAccessLog) g.__emorceAccessLog = [];
if (!g.__emorceOwnerScripts) g.__emorceOwnerScripts = new Map();

export const accessLog = g.__emorceAccessLog;
export const ownerScripts = g.__emorceOwnerScripts;

const MAX_LOG = 2000;

export function pushAccess(ev: Omit<AccessEvent, "id" | "at"> & { id?: string; at?: number }) {
  const full: AccessEvent = {
    id: ev.id || Math.random().toString(36).slice(2, 10),
    at: ev.at || Date.now(),
    kind: ev.kind,
    key: ev.key,
    ip: ev.ip,
    ua: (ev.ua || "").slice(0, 200),
    passwordAttempt: ev.passwordAttempt,
    strength: ev.strength,
    scriptId: ev.scriptId,
    extra: ev.extra,
  };
  accessLog.unshift(full);
  if (accessLog.length > MAX_LOG) accessLog.length = MAX_LOG;
  return full;
}

export function upsertOwnerScript(meta: OwnerScriptMeta) {
  ownerScripts.set(meta.id, meta);
  if (meta.customPath) ownerScripts.set(meta.customPath, meta);
}

export function listOwnerScripts(): OwnerScriptMeta[] {
  const seen = new Set<string>();
  const out: OwnerScriptMeta[] = [];
  for (const v of Array.from(ownerScripts.values())) {
    if (seen.has(v.id)) continue;
    seen.add(v.id);
    out.push(v);
  }
  return out.sort((a, b) => b.createdAt - a.createdAt);
}

export const OWNER_KEYS = new Set(["lemorce22", "demorce22"]);

export function isOwnerKey(k: string) {
  return OWNER_KEYS.has(String(k || "").trim().toLowerCase());
}
