import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { handleApiError } from "@/lib/api/response";
import { getBuyerHolds } from "@/lib/inventory/queries";

export async function GET() {
  try {
    const auth = await requireApiAuth(["BUYER"]);
    if ("error" in auth) return auth.error;

    const holds = await getBuyerHolds(auth.user.userId);
    const activeCount = holds.filter((h) => h.holdStatus === "ACTIVE").length;

    return NextResponse.json({
      holds,
      activeCount,
      maxActiveHolds: 2,
    });
  } catch (error) {
    return handleApiError(error, "Failed to fetch buyer holds");
  }
}
