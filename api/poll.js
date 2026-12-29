import { verifyAdminCode } from "./_lib/admin.js";
import { cleanText, newId, readRecords, saveRecord } from "./_lib/store.js";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Could not read that response." }, { status: 400 });
  }

  const picked = Array.isArray(body?.dates) ? body.dates : [];
  const dates = [...new Set(picked.slice(0, 40).map((date) => cleanText(date, 80)).filter(Boolean))];
  if (dates.length === 0) {
    return Response.json({ error: "Please pick at least one date." }, { status: 400 });
  }

  try {
    const id = newId();
    await saveRecord(`poll/${id}.json`, {
      id,
      name: cleanText(body.name, 80) || "Anonymous",
      email: cleanText(body.email, 200),
      dates,
      feedback: cleanText(body.feedback, 2000),
      submittedAt: new Date().toISOString(),
    });
    return Response.json({ ok: true, message: "Thanks — your poll response was saved!" });
  } catch (error) {
    console.error("Poll submission failed:", error);
    return Response.json({ error: "Could not save your response. Please try again." }, { status: 500 });
  }
}

export async function GET(request) {
  if (!verifyAdminCode(request)) {
    return Response.json({ error: "Invalid admin code." }, { status: 401 });
  }

  try {
    const entries = (await readRecords("poll/"))
      .map((record) => record.value)
      .sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));

    const dateCounts = {};
    for (const entry of entries) {
      for (const date of entry.dates || []) {
        dateCounts[date] = (dateCounts[date] || 0) + 1;
      }
    }
    const rankedDates = Object.entries(dateCounts)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => b.count - a.count || a.date.localeCompare(b.date));

    return Response.json({ entries, rankedDates, totalResponses: entries.length });
  } catch (error) {
    console.error("Poll results failed:", error);
    return Response.json({ error: "Could not load the poll results." }, { status: 503 });
  }
}
