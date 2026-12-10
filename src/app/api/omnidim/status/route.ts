import { NextResponse } from "next/server";
import { getServerConfigStatus } from "@/lib/omnidim/server-client";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getServerConfigStatus());
}
