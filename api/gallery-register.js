import { saveGalleryEntry } from "./_lib/gallery.js";
import { newId } from "./_lib/store.js";
import { isAllowedContentType } from "./_lib/upload-config.js";

function isBlobUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.endsWith(".public.blob.vercel-storage.com");
  } catch {
    return false;
  }
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Could not read that upload." }, { status: 400 });
  }

  const url = String(body?.url || "").trim();
  const contentType = String(body?.contentType || "").toLowerCase();
  if (!isBlobUrl(url)) {
    return Response.json({ error: "Invalid upload URL." }, { status: 400 });
  }
  if (!isAllowedContentType(contentType)) {
    return Response.json({ error: "Unsupported file type." }, { status: 400 });
  }

  try {
    return Response.json(
      await saveGalleryEntry({
        id: newId(),
        url,
        name: body.name,
        caption: body.caption,
        contentType,
      })
    );
  } catch (error) {
    console.error("Gallery register failed:", error);
    return Response.json({ error: "Could not save your upload. Please try again." }, { status: 500 });
  }
}
