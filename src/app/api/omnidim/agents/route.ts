import { NextResponse } from "next/server";
import {
  fetchOmnidimAgents,
  OmnidimServerError,
} from "@/lib/omnidim/server-client";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const agents = await fetchOmnidimAgents();
    return NextResponse.json({ agents });
  } catch (err) {
    if (err instanceof OmnidimServerError) {
      return NextResponse.json(
        { message: err.message, details: err.details },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      { message: "Unexpected error while loading agents." },
      { status: 500 }
    );
  }
}
