import { connection } from "next/server";
import { database } from "@/lib/db";

const headers = { "Cache-Control": "no-store" };

export async function GET() {
  await connection();
  try {
    await database().$queryRaw`SELECT 1`;
    return Response.json({ status: "ok" }, { headers });
  } catch {
    return Response.json({ status: "unavailable" }, { status: 503, headers });
  }
}
