import { NextResponse } from "next/server";
import { sqlOne } from "@/lib/core/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await sqlOne("SELECT 1");
    return NextResponse.json({ status: "ok" });
  } catch {
    return NextResponse.json({ status: "degraded", database: "unreachable" }, { status: 503 });
  }
}
