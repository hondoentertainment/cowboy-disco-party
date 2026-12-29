/** Blob storage that lives in memory, for tests and the local dev server. */
export function createMemoryStore({ pageSize = 1000 } = {}) {
  const files = new Map();
  return {
    files,
    async list({ prefix = "", cursor }) {
      const start = Number(cursor || 0);
      const names = [...files.keys()].filter((name) => name.startsWith(prefix)).sort();
      const end = start + pageSize;
      return {
        blobs: names.slice(start, end).map((pathname) => ({ pathname, url: files.get(pathname).url })),
        hasMore: end < names.length,
        cursor: end < names.length ? String(end) : undefined,
      };
    },
    async put(pathname, body, options = {}) {
      const name = options.addRandomSuffix
        ? pathname.replace(/(\.[^.]+)?$/, `-${Math.random().toString(36).slice(2, 10)}$1`)
        : pathname;
      if (files.has(name) && !options.allowOverwrite) {
        throw new Error("This blob already exists.");
      }
      const data = typeof body === "string" ? Buffer.from(body) : Buffer.from(await body.arrayBuffer());
      const url = "/local-blob/" + name;
      files.set(name, { url, data, contentType: options.contentType });
      return { pathname: name, url };
    },
    async readJson(url) {
      const file = files.get(url.replace("/local-blob/", ""));
      return file ? JSON.parse(file.data.toString()) : null;
    },
  };
}
