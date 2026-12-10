import { NextResponse } from "next/server";
import {
  fetchOmnidimPhoneNumbers,
  OmnidimServerError,
} from "@/lib/omnidim/server-client";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const phoneNumbers = await fetchOmnidimPhoneNumbers();
    return NextResponse.json({ phoneNumbers });
  } catch (err) {
    if (err instanceof OmnidimServerError) {
      return NextResponse.json(
        { message: err.message, details: err.details },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      { message: "Unexpected error while loading phone numbers." },
      { status: 500 }
    );
  }
}
