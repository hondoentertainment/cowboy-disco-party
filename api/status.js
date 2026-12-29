import { isModerationEnabled } from "./_lib/admin.js";

export async function GET() {
  return Response.json({ moderationEnabled: isModerationEnabled() });
}
