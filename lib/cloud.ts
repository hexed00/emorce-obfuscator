/**
 * Emorce cloud vault — durable across deploys via Pastefy index chain.
 */

import { createPaste, getPasteRaw } from "./pastefy";
import type { OwnerScriptMeta } from "./accesslog";
import { upsertOwnerScript, listOwnerScripts } from "./accesslog";
import type { ScriptRecord } from "./store";
import { saveRecord, scripts } from "./store";

const INDEX_ENV = process.env.EMORCE_CLOUD_INDEX || "";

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
};

function getIndexId(): string | null {
  return g.__emorceCloudIndexId || INDEX_ENV || null;
}

export function setIndexId(id: string) {
  g.__emorceCloudIndexId = id;
}

async function loadIndex(): Promise<CloudIndex> {
  const id = getIndexId();
  if (!id) return { v: 1, updatedAt: 0, entries: [], prevIndexId: null };
  const raw = await getPasteRaw(id);
  if (!raw) return { v: 1, updatedAt: 0, entries: [], prevIndexId: null };
  try {
    const parsed = JSON.parse(raw) as CloudIndex;
    if (!parsed || !Array.isArray(parsed.entries)) {
      return { v: 1, updatedAt: 0, entries: [], prevIndexId: null };
    }
    return parsed;
  } catch {
    return { v: 1, updatedAt: 0, entries: [], prevIndexId: null };
  }
}

async function writeIndex(idx: CloudIndex): Promise<string | null> {
  idx.updatedAt = Date.now();
  if (idx.entries.length > 2000) idx.entries = idx.entries.slice(0, 2000);
  const paste = await createPaste(
    `emorce-cloud-index-${Date.now()}`,
    JSON.stringify(idx)
  );
  if (!paste) return null;
  setIndexId(paste.id);
  return paste.id;
}

export async function cloudSave(
  record: ScriptRecord,
  meta: Partial<OwnerScriptMeta> & { passwordPlain?: string }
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
    metaPasteId: record.metaPasteId,
    creatorIp: meta.creatorIp,
    creatorUa: meta.creatorUa,
    groupId: meta.groupId,
    useSiteStorage: meta.useSiteStorage,
    disabled: meta.disabled,
    notes: meta.notes,
  };

  const idx = await loadIndex();
  idx.entries = idx.entries.filter((e) => e.id !== entry.id);
  idx.entries.unshift(entry);
  if (getIndexId()) idx.prevIndexId = getIndexId();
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
    groupId: entry.groupId,
    useSiteStorage: entry.useSiteStorage,
    disabled: entry.disabled,
    notes: entry.notes,
  });

  return { sourcePasteId, indexId };
}

export async function cloudHydrate(force = false): Promise<{ loaded: number; indexId: string | null }> {
  if (g.__emorceCloudHydrated && !force) {
    return { loaded: listOwnerScripts().length, indexId: getIndexId() };
  }
  if (g.__emorceCloudHydrating) {
    await g.__emorceCloudHydrating;
    return { loaded: listOwnerScripts().length, indexId: getIndexId() };
  }

  g.__emorceCloudHydrating = (async () => {
    const idx = await loadIndex();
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
      (scripts.get(e.id) as any).__sourcePasteId = e.sourcePasteId;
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
  await cloudHydrate();
  const idx = await loadIndex();
  const e = idx.entries.find((x) => x.id === id || x.customPath === id);
  let source: string | null = null;
  let loader: string | null = null;
  if (e?.sourcePasteId) source = await getPasteRaw(e.sourcePasteId);
  if (e?.pasteId) loader = await getPasteRaw(e.pasteId);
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
