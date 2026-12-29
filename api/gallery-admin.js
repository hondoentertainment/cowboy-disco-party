import { verifyAdminCode } from "./_lib/admin.js";
import { dedupePhotos } from "./_lib/gallery.js";
import { readRecords, saveRecord } from "./_lib/store.js";

const NEXT_STATUS = { approve: "approved", reject: "rejected" };

function denied(request) {
  return verifyAdminCode(request)
    ? null
    : Response.json({ error: "Invalid admin code." }, { status: 401 });
}

/** Photos for the host: waiting ones to approve, and shown ones that can be taken down. */
export async function GET(request) {
  const refusal = denied(request);
  if (refusal) return refusal;

  try {
    const photos = dedupePhotos((await readRecords("gallery/")).map((record) => record.value)).sort(
      (a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt)
    );
    return Response.json({
      pending: photos.filter((photo) => photo.status === "pending"),
      shown: photos.filter((photo) => photo.status !== "pending" && photo.status !== "rejected"),
    });
  } catch (error) {
    console.error("Failed to list photos for review:", error);
    return Response.json({ error: "Could not load the photos." }, { status: 503 });
  }
}

export async function POST(request) {
  const refusal = denied(request);
  if (refusal) return refusal;

  let body;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  const id = String(body?.id || "").trim();
  const status = Object.hasOwn(NEXT_STATUS, body?.action) ? NEXT_STATUS[body.action] : null;
  if (!id || !status) {
    return Response.json(
      { error: "Provide a photo id and action (approve or reject)." },
      { status: 400 }
    );
  }

  try {
    // Older records were stored under a name with a random ending, so match on
    // the id inside the record and write back to wherever it was found.
    const matches = (await readRecords("gallery/")).filter((record) => record.value.id === id);
    if (matches.length === 0) {
      return Response.json({ error: "Photo not found." }, { status: 404 });
    }
    const reviewedAt = new Date().toISOString();
    await Promise.all(
      matches.map(({ pathname, value }) =>
        saveRecord(pathname, { ...value, status, reviewedAt }, { overwrite: true })
      )
    );
    return Response.json({ ok: true, id, status });
  } catch (error) {
    console.error("Gallery admin action failed:", error);
    return Response.json({ error: "Action failed." }, { status: 500 });
  }
}
