import { NextRequest, NextResponse } from "next/server";
import {
  dispatchOmnidimCall,
  OmnidimServerError,
  validateDispatchPayloadServer,
} from "@/lib/omnidim/server-client";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json(
      { message: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  try {
    const payload = validateDispatchPayloadServer(rawBody);
    const result = await dispatchOmnidimCall(payload);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof OmnidimServerError) {
      return NextResponse.json(
        { message: err.message, details: err.details },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      { message: "Unexpected server error while dispatching call." },
      { status: 500 }
    );
  }
}
