import { NextResponse } from "next/server";
import { databaseReachable } from "@/lib/core/health";

export const dynamic = "force-dynamic";

export async function GET() {
  return (await databaseReachable())
    ? NextResponse.json({ status: "ok" })
    : NextResponse.json({ status: "degraded", database: "unreachable" }, { status: 503 });
}
