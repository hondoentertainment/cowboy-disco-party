import { list, put } from "@vercel/blob";

const vercelBlob = {
  list,
  put,
  async readJson(url) {
    const response = await fetch(url, { cache: "no-store" });
    return response.ok ? response.json() : null;
  },
};

let backend = vercelBlob;

/** Swap the storage, for tests and the local dev server. */
export function setBackend(next) {
  backend = next || vercelBlob;
}

export function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/** Trim, collapse spaces and cap the length of text a guest typed. */
export function cleanText(value, maxLength) {
  return String(value ?? "")
    .trim()
    .replace(/[^\S\n]+/g, " ")
    .slice(0, maxLength);
}

/** Every blob under a prefix. One list call stops at 1,000. */
export async function listAll(prefix) {
  const blobs = [];
  let cursor;
  do {
    const page = await backend.list({ prefix, cursor, limit: 1000 });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return blobs;
}

/** Every readable JSON record under a prefix, with the path it is stored at. */
export async function readRecords(prefix) {
  const blobs = (await listAll(prefix)).filter((blob) => blob.pathname.endsWith(".json"));
  const records = await Promise.all(
    blobs.map(async (blob) => ({
      pathname: blob.pathname,
      value: await backend.readJson(blob.url).catch(() => null),
    }))
  );
  return records.filter((record) => record.value);
}

export async function saveRecord(pathname, value, { overwrite = false } = {}) {
  return backend.put(pathname, JSON.stringify(value), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: overwrite,
    // The default is a month, which would hide a host's changes that long.
    cacheControlMaxAge: 60,
  });
}

export async function saveFile(pathname, file, contentType) {
  return backend.put(pathname, file, { access: "public", contentType, addRandomSuffix: true });
}
