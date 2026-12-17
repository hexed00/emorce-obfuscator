/**
 * Emorce cloud vault — durable across deploys via Pastefy index chain.
 * EMORCE_CLOUD_INDEX points at head (or any node). Hydrate walks prevIndexId chain.
 * Every save writes a FULL snapshot + meta paste (password) so vault never empties.
 */

import { createPaste, getPasteRaw } from "./pastefy";
import type { OwnerScriptMeta } from "./accesslog";
import { upsertOwnerScript, listOwnerScripts } from "./accesslog";
import type { ScriptRecord } from "./store";
import { saveRecord, scripts } from "./store";

const INDEX_ENV = process.env.EMORCE_CLOUD_INDEX || "";
const VERCEL_TOKEN = process.env.VERCEL_TOKEN || process.env.EMORCE_VERCEL_TOKEN || "";
const VERCEL_PROJECT_ID =
  process.env.VERCEL_PROJECT_ID ||
  process.env.EMORCE_VERCEL_PROJECT_ID ||
  "prj_9SwuegsZPrh6DHS21Pd5lr6n5nTB";
const VERCEL_TEAM = process.env.VERCEL_TEAM_ID || process.env.EMORCE_VERCEL_TEAM || "";

const g = globalThis as unknown as {
  __emorceCloudIndexId?: string;
  __emorceCloudHydrated?: boolean;
  __emorceCloudHydrating?: Promise<void> | null;
};

export type CloudEntry = {
  id: string;
  customPath: string | null;
  strength: string;
  chars: number;
  passwordPlain?: string;
  passwordHash: string;
  createdAt: number;
  updatedAt: number;
  pasteId: string | null;
  sourcePasteId?: string | null;
  metaPasteId?: string | null;
  creatorIp?: string;
  creatorUa?: string;
  apiKeyId?: string;
  groupId?: string;
  useSiteStorage?: boolean;
  disabled?: boolean;
  notes?: string;
};

type CloudIndex = {
  v: 1;
  updatedAt: number;
  entries: CloudEntry[];
  prevIndexId?: string | null;
  head?: string | null;
};

function getIndexId(): string | null {
  return g.__emorceCloudIndexId || INDEX_ENV || null;
}

export function setIndexId(id: string) {
  g.__emorceCloudIndexId = id;
}

async function fetchIndex(id: string): Promise<CloudIndex | null> {
  const raw = await getPasteRaw(id);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as CloudIndex;
    if (!parsed || !Array.isArray(parsed.entries)) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function loadIndexMerged(): Promise<CloudIndex> {
  const start = getIndexId();
  if (!start) return { v: 1, updatedAt: 0, entries: [], prevIndexId: null };

  const byId = new Map<string, CloudEntry>();
  let cur: string | null = start;
  let guard = 0;
  let newest: CloudIndex | null = null;

  while (cur && guard < 80) {
    guard++;
    const idx = await fetchIndex(cur);
    if (!idx) break;
    if (!newest) newest = idx;
    if (idx.head && idx.head !== cur && guard < 3) {
      cur = idx.head;
      continue;
    }
    for (const e of idx.entries) {
      if (!byId.has(e.id)) byId.set(e.id, e);
    }
    cur = idx.prevIndexId || null;
  }

  const entries = Array.from(byId.values()).sort(
    (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
  );
  return {
    v: 1,
    updatedAt: newest?.updatedAt || Date.now(),
    entries,
    prevIndexId: start,
  };
}

async function pinHeadToVercel(headId: string): Promise<void> {
  if (!VERCEL_TOKEN) return;
  const qs = VERCEL_TEAM ? `?teamId=${encodeURIComponent(VERCEL_TEAM)}` : "";
  const listRes = await fetch(
    `https://api.vercel.com/v9/projects/${VERCEL_PROJECT_ID}/env${qs}`,
    { headers: { Authorization: `Bearer ${VERCEL_TOKEN}` } }
  );
  if (!listRes.ok) return;
  const list = await listRes.json();
  const envs = (list.envs || list) as any[];
  const existing = Array.isArray(envs)
    ? envs.find((e) => e.key === "EMORCE_CLOUD_INDEX")
    : null;
  if (existing?.id) {
    await fetch(
      `https://api.vercel.com/v9/projects/${VERCEL_PROJECT_ID}/env/${existing.id}${qs}`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${VERCEL_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ value: headId }),
      }
    );
  }
}

async function writeIndex(idx: CloudIndex): Promise<string | null> {
  idx.updatedAt = Date.now();
  if (idx.entries.length > 3000) idx.entries = idx.entries.slice(0, 3000);
  const paste = await createPaste(
    `emorce-cloud-index-${Date.now()}`,
    JSON.stringify(idx)
  );
  if (!paste) return null;
  setIndexId(paste.id);
  try {
    await pinHeadToVercel(paste.id);
  } catch {}
  return paste.id;
}

export async function cloudSave(
  record: ScriptRecord,
  meta: Partial<OwnerScriptMeta> & { passwordPlain?: string; apiKeyId?: string }
): Promise<{ sourcePasteId: string | null; indexId: string | null }> {
  let sourcePasteId: string | null = null;
  try {
    if (record.source) {
      const sp = await createPaste(`emorce-source-${record.id}`, record.source);
      if (sp) sourcePasteId = sp.id;
    }
  } catch {}

  if (!record.pasteId && record.loader) {
    try {
      const lp = await createPaste(`emorce-loader-${record.id}`, record.loader);
      if (lp) record.pasteId = lp.id;
    } catch {}
  }

  let metaPasteId: string | null = record.metaPasteId || null;
  try {
    const mp = await createPaste(
      `emorce-meta-${record.id}`,
      JSON.stringify({
        id: record.id,
        passwordPlain: meta.passwordPlain,
        passwordHash: record.passwordHash,
        strength: record.strength,
        customPath: record.customPath,
        creatorIp: meta.creatorIp,
        apiKeyId: meta.apiKeyId,
        sourcePasteId,
        pasteId: record.pasteId,
        createdAt: record.createdAt,
      })
    );
    if (mp) metaPasteId = mp.id;
  } catch {}

  const entry: CloudEntry = {
    id: record.id,
    customPath: record.customPath,
    strength: record.strength,
    chars: (record.source || "").length || meta.chars || 0,
    passwordPlain: meta.passwordPlain,
    passwordHash: record.passwordHash,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt || Date.now(),
    pasteId: record.pasteId,
    sourcePasteId,
    metaPasteId,
    creatorIp: meta.creatorIp,
    creatorUa: meta.creatorUa,
    apiKeyId: meta.apiKeyId,
    groupId: meta.groupId,
    useSiteStorage: meta.useSiteStorage,
    disabled: meta.disabled,
    notes: meta.notes,
  };

  const idx = await loadIndexMerged();
  idx.entries = idx.entries.filter((e) => e.id !== entry.id);
  idx.entries.unshift(entry);
  const prev = getIndexId();
  if (prev) idx.prevIndexId = prev;
  const indexId = await writeIndex(idx);

  saveRecord(record);
  upsertOwnerScript({
    id: entry.id,
    customPath: entry.customPath,
    strength: entry.strength,
    chars: entry.chars,
    passwordPlain: entry.passwordPlain,
    passwordHash: entry.passwordHash,
    createdAt: entry.createdAt,
    updatedAt: entry.updatedAt,
    pasteId: entry.pasteId,
    creatorIp: entry.creatorIp,
    creatorUa: entry.creatorUa,
    apiKeyId: entry.apiKeyId,
    groupId: entry.groupId,
    useSiteStorage: entry.useSiteStorage,
    disabled: entry.disabled,
    notes: entry.notes,
  });

  return { sourcePasteId, indexId };
}

export async function cloudHydrate(
  force = false
): Promise<{ loaded: number; indexId: string | null }> {
  if (g.__emorceCloudHydrated && !force) {
    return { loaded: listOwnerScripts().length, indexId: getIndexId() };
  }
  if (g.__emorceCloudHydrating) {
    await g.__emorceCloudHydrating;
    return { loaded: listOwnerScripts().length, indexId: getIndexId() };
  }

  g.__emorceCloudHydrating = (async () => {
    const idx = await loadIndexMerged();
    for (const e of idx.entries) {
      upsertOwnerScript({
        id: e.id,
        customPath: e.customPath,
        strength: e.strength,
        chars: e.chars,
        passwordPlain: e.passwordPlain,
        passwordHash: e.passwordHash,
        createdAt: e.createdAt,
        updatedAt: e.updatedAt,
        pasteId: e.pasteId,
        creatorIp: e.creatorIp,
        creatorUa: e.creatorUa,
        apiKeyId: e.apiKeyId,
        groupId: e.groupId,
        useSiteStorage: e.useSiteStorage,
        disabled: e.disabled,
        notes: e.notes,
      });
      if (!scripts.has(e.id)) {
        saveRecord({
          id: e.id,
          customPath: e.customPath,
          passwordHash: e.passwordHash,
          source: "",
          loader: "",
          strength: (e.strength as any) || "irvm",
          pasteId: e.pasteId,
          metaPasteId: e.metaPasteId || null,
          createdAt: e.createdAt,
          updatedAt: e.updatedAt,
        });
      }
      const rec = scripts.get(e.id) as any;
      if (rec) {
        rec.__sourcePasteId = e.sourcePasteId;
        rec.metaPasteId = e.metaPasteId || rec.metaPasteId;
      }
    }
    g.__emorceCloudHydrated = true;
  })();

  try {
    await g.__emorceCloudHydrating;
  } finally {
    g.__emorceCloudHydrating = null;
  }
  return { loaded: listOwnerScripts().length, indexId: getIndexId() };
}

export async function cloudRecoverBodies(id: string): Promise<{
  source: string | null;
  loader: string | null;
  sourcePasteId: string | null;
  pasteId: string | null;
}> {
  await cloudHydrate(true);
  const idx = await loadIndexMerged();
  const e = idx.entries.find((x) => x.id === id || x.customPath === id);
  let source: string | null = null;
  let loader: string | null = null;
  if (e?.sourcePasteId) source = await getPasteRaw(e.sourcePasteId);
  if (e?.pasteId) loader = await getPasteRaw(e.pasteId);
  if (e?.metaPasteId) {
    try {
      const raw = await getPasteRaw(e.metaPasteId);
      if (raw) {
        const meta = JSON.parse(raw);
        if (!source && meta.sourcePasteId) source = await getPasteRaw(meta.sourcePasteId);
      }
    } catch {}
  }
  const mem = scripts.get(id);
  if (!source && mem?.source) source = mem.source;
  if (!loader && mem?.loader) loader = mem.loader;
  if (source && mem) {
    mem.source = source;
    if (loader) mem.loader = loader;
    saveRecord(mem);
  }
  return {
    source,
    loader,
    sourcePasteId: e?.sourcePasteId || null,
    pasteId: e?.pasteId || null,
  };
}

export function getCloudIndexId() {
  return getIndexId();
}
