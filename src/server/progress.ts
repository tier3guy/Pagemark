import { z } from "zod";
import { readProgress, writeProgress } from "./database";
import { auth } from "@clerk/nextjs/server";
import { schema } from "../lib/engine";
function json(value: unknown, status = 200) {
  return Response.json(value, { status, headers: { "Cache-Control": "private, no-store" } });
}
export async function GET() {
  const { userId } = await auth();
  if (!userId) return json({}, 401);
  const r = readProgress(userId);
  return json({
    owner: userId,
    revision: r?.revision ?? 0,
    data: r ? JSON.parse(String(r.data)) : null,
  });
}
const payload = z.object({
  owner: z.string(),
  revision: z.number().int().nonnegative(),
  data: schema,
});
export async function PUT(req: Request) {
  const { userId } = await auth();
  if (!userId) return json({}, 401);
  if (
    req.headers.get("sec-fetch-site") === "cross-site" ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return json({}, 403);
  if (Number(req.headers.get("content-length")) > 4000000) return json({}, 413);
  const raw = await req.text();
  if (raw.length > 4000000) return json({}, 413);
  const parsed = payload.safeParse(
    await Promise.resolve()
      .then(() => JSON.parse(raw))
      .catch(() => null),
  );
  if (!parsed.success) return json({}, 400);
  const { owner, revision, data } = parsed.data;
  if (owner !== userId) return json({}, 403);
  const result = writeProgress(userId, revision, data);
  return result.changes ? json({ revision: revision + 1 }) : json({}, 409);
}
