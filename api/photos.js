import { visiblePhotos } from "./_lib/gallery.js";
import { readRecords } from "./_lib/store.js";

export async function GET() {
  try {
    const records = await readRecords("gallery/");
    return Response.json({ photos: visiblePhotos(records.map((record) => record.value)) });
  } catch (error) {
    console.error("Failed to list photos:", error);
    return Response.json({ error: "The gallery is not available right now." }, { status: 503 });
  }
}
